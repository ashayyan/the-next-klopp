"""Recipe ``wyscout-moments``: committed moments of Premier League 2017/18 as short event Scenes.

``pipeline/clips/moments.json`` lists moments by facts a person can check: home team, away team,
date, period, minute and kind (goal, shot, corner, throw-in, free kick, goal kick, kick-off, cross),
plus the team when it matters. The recipe resolves each moment to exactly one Wyscout event during
the learner's run (ADR 0008, 08-RESEARCH Pattern 14 option A) and fails loudly, naming the moment,
when no event or more than one event fits. No Node reader of the raw zips exists, and agents never
run this code: pytest runs it on synthetic data in CI.

Clock rule: ``minute`` counts whole minutes elapsed on the match clock, so the second half starts at
45 and a goal shown as 77' is minute 76. ``spanMin`` widens the search to ``spanMin`` minutes from
``minute`` (default 1). ``occurrence`` picks the nth fitting event (1 is the earliest) when more than
one fits; without it a second fitting event is an error. ``box`` limits shots to those taken from
inside or outside the penalty area (Wyscout x 84.3 to 100 and y 20.4 to 79.6 is inside).

One Scene per moment is built from the window ``[anchor - before_s, anchor + after_s]`` of one
period. Both teams' passes and shots in the window become events, in the static home-away frame
(the home team attacks left to right, the away team right to left). Frames come from event starts
(the actor and the ball, plus the previous actor still at his own start), like ``wyscout-goal``.
A window that would start before the period starts is clamped to the period start.
"""

from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path
from typing import Annotated, Any, Literal

from kloppy.domain import EventDataset, EventType, Ground, Orientation, PassResult
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from klopp_pipeline import standardise
from klopp_pipeline.fetch import fetch_source
from klopp_pipeline.recipes.wyscout_goal import (
    ATTRIBUTION,
    LICENCE,
    LICENCE_URL,
    SHOT_FRAME_DELAY,
    SOURCE_IDS,
    RecipeError,
    _date_label,
    _half,
    _initials,
    _surname,
    _xy,
    attack_direction,
    kebab,
)
from klopp_pipeline.scene import (
    Clock,
    Entity,
    Event,
    Frame,
    PassEvent,
    Pitch,
    Point,
    Scene,
    ShotEvent,
    Source,
    Team,
)
from klopp_pipeline.sources import AllowListFile

RECIPE_NAME = "wyscout-moments"
# pipeline/src/klopp_pipeline/recipes/wyscout_moments.py -> parents[3] is the pipeline folder
MOMENTS_PATH = Path(__file__).resolve().parents[3] / "clips" / "moments.json"

KEBAB = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
Kind = Literal["goal", "shot", "corner", "throw-in", "free-kick", "goal-kick", "kick-off", "cross"]
KINDS: tuple[str, ...] = (
    "goal",
    "shot",
    "corner",
    "throw-in",
    "free-kick",
    "goal-kick",
    "kick-off",
    "cross",
)
Purpose = Literal["watch-gym", "lesson"]

# Wyscout v2 ids (kloppy's wyscout_events module holds the same numbers).
PASS_EVENT, SHOT_EVENT, FREE_KICK_EVENT = 8, 10, 3
SUB_CORNER, SUB_FREE_KICK, SUB_FREE_KICK_CROSS, SUB_FREE_KICK_SHOT = 30, 31, 32, 33
SUB_GOAL_KICK, SUB_THROW_IN, SUB_CROSS = 34, 36, 80
TAG_GOAL = 101
# Wyscout units (0 to 100) around (50, 50). Real kick-offs are tagged up to 3 units off the spot
# (Spurs v Man United, 31 Jan 2018: the opening pass starts at x 49, y 52).
CENTRE_SPOT_TOLERANCE = 3.0
BOX_X_MIN, BOX_Y_MIN, BOX_Y_MAX = 84.3, 20.4, 79.6  # 16.5 m and 40.32 m of a 105 x 68 m pitch
PERIOD_LABEL = {1: "1H", 2: "2H"}
KIND_WORD = {
    "goal": "goal",
    "shot": "shot",
    "corner": "corner",
    "throw-in": "throw-in",
    "free-kick": "free kick",
    "goal-kick": "goal kick",
    "kick-off": "kick-off",
    "cross": "cross",
}


class Moment(BaseModel):
    """One checkable moment (a row of ``moments.json``)."""

    model_config = ConfigDict(extra="forbid")

    id: Annotated[str, Field(pattern=KEBAB, max_length=48)]
    home: Annotated[str, Field(min_length=1, max_length=60)]
    away: Annotated[str, Field(min_length=1, max_length=60)]
    date: Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]  # the match date in UTC
    period: Literal[1, 2]
    minute: Annotated[int, Field(ge=0, le=130)]
    kind: Kind
    team: Annotated[str, Field(min_length=1, max_length=60)] | None  # None: either team
    before_s: Annotated[float, Field(ge=0, le=30)]
    after_s: Annotated[float, Field(ge=0, le=30)]
    label: Annotated[str, Field(min_length=1, max_length=120)]  # authoring note, never shown as fact
    purpose: Purpose
    matchId: int | None = None
    spanMin: Annotated[int, Field(ge=1, le=60)] = 1
    occurrence: Annotated[int, Field(ge=1, le=20)] | None = None
    box: Literal["inside", "outside"] | None = None

    @model_validator(mode="after")
    def _check(self) -> Moment:
        if self.before_s + self.after_s <= 0:
            raise ValueError("before_s + after_s must be above zero")
        if self.box is not None and self.kind not in ("goal", "shot"):
            raise ValueError("box applies to goal and shot moments only")
        return self


class MomentsFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schemaVersion: Literal[1]
    about: str | None = None
    moments: Annotated[list[Moment], Field(min_length=1)]

    @field_validator("moments")
    @classmethod
    def _unique_ids(cls, moments: list[Moment]) -> list[Moment]:
        ids = [m.id for m in moments]
        dupes = sorted({i for i in ids if ids.count(i) > 1})
        if dupes:
            raise ValueError(f"duplicate moment id(s): {', '.join(dupes)}")
        return moments


def load_moments(path: Path = MOMENTS_PATH) -> list[Moment]:
    """The committed moments, validated. A bad file raises pydantic's ValidationError."""
    return MomentsFile.model_validate_json(path.read_bytes()).moments


def known_match_ids(path: Path = MOMENTS_PATH) -> tuple[int, ...]:
    """Match ids written in the moments file. Moments without one resolve at run time.

    Never raises: the CLI imports the registry on every command, so a missing or damaged file must
    not break unrelated commands. ``build`` reports the real problem.
    """
    try:
        found = {m.matchId for m in load_moments(path) if m.matchId is not None}
    except (OSError, ValueError):
        return ()
    return tuple(sorted(found))


# --- reading raw Wyscout records (the event-name filters below never need kloppy) ---------------


def _num(value: Any) -> int | None:
    """An id as int, whether the file stores 85 or "85"; None for "" and other text."""
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _tags(raw: dict[str, Any]) -> set[int | None]:
    return {_num(t.get("id")) for t in raw.get("tags") or [] if isinstance(t, dict)}


def _start(raw: dict[str, Any]) -> tuple[float, float] | None:
    positions = raw.get("positions") or []
    if not positions:
        return None
    try:
        return float(positions[0]["x"]), float(positions[0]["y"])
    except (KeyError, TypeError, ValueError):
        return None


def _at_centre_spot(raw: dict[str, Any]) -> bool:
    start = _start(raw)
    if start is None:
        return False
    return (
        abs(start[0] - 50.0) <= CENTRE_SPOT_TOLERANCE and abs(start[1] - 50.0) <= CENTRE_SPOT_TOLERANCE
    )


def _in_box(raw: dict[str, Any]) -> bool:
    start = _start(raw)
    return start is not None and start[0] >= BOX_X_MIN and BOX_Y_MIN <= start[1] <= BOX_Y_MAX


def _is_kind(raw: dict[str, Any], kind: str) -> bool:
    event, sub = _num(raw.get("eventId")), _num(raw.get("subEventId"))
    if kind == "goal":
        shot_like = event == SHOT_EVENT or (event == FREE_KICK_EVENT and sub == SUB_FREE_KICK_SHOT)
        return shot_like and TAG_GOAL in _tags(raw)
    if kind == "shot":
        return event == SHOT_EVENT
    if kind == "corner":
        return event == FREE_KICK_EVENT and sub == SUB_CORNER
    if kind == "throw-in":
        return event == FREE_KICK_EVENT and sub == SUB_THROW_IN
    if kind == "goal-kick":
        return event == FREE_KICK_EVENT and sub == SUB_GOAL_KICK
    if kind == "free-kick":
        return event == FREE_KICK_EVENT and sub in (SUB_FREE_KICK, SUB_FREE_KICK_CROSS, SUB_FREE_KICK_SHOT)
    if kind == "cross":
        return event == PASS_EVENT and sub == SUB_CROSS
    if kind == "kick-off":
        return event == PASS_EVENT and _at_centre_spot(raw)
    return False


def elapsed_minute(raw: dict[str, Any]) -> int | None:
    """Whole minutes elapsed on the match clock (second half starts at 45); None outside 1H and 2H."""
    period = {"1H": 1, "2H": 2}.get(str(raw.get("matchPeriod")))
    try:
        seconds = float(raw["eventSec"])
    except (KeyError, TypeError, ValueError):
        return None
    if period is None:
        return None
    return int(seconds // 60) + (45 if period == 2 else 0)


def _same_team(wanted: str, actual: str) -> bool:
    a, b = kebab(wanted), kebab(actual)
    return bool(a) and bool(b) and (a == b or a in b or b in a)


def describe(moment: Moment) -> str:
    box = f" {moment.box} the box" if moment.box else ""
    last = moment.minute + moment.spanMin - 1
    minutes = f"minute {moment.minute}" if moment.spanMin == 1 else f"minutes {moment.minute}-{last}"
    team = f" by {moment.team}" if moment.team else ""
    return f"{KIND_WORD[moment.kind]}{box}{team} in period {moment.period}, {minutes}"


def resolve_match_id(moment: Moment, matches: list[dict[str, Any]], teams: dict[int, str]) -> int:
    """The Wyscout match id for the moment's home team, away team and date."""
    if moment.matchId is not None:
        return moment.matchId
    found: list[int] = []
    same_fixture: list[str] = []
    for match in matches:
        data = match.get("teamsData") or {}
        sides = {info.get("side"): tid for tid, info in data.items() if isinstance(info, dict)}
        home_id, away_id = sides.get("home"), sides.get("away")
        if home_id is None or away_id is None:
            continue
        home_name, away_name = teams.get(_num(home_id) or -1, ""), teams.get(_num(away_id) or -1, "")
        if not (_same_team(moment.home, home_name) and _same_team(moment.away, away_name)):
            continue
        date = str(match.get("dateutc") or "")[:10]
        same_fixture.append(date)
        if date == moment.date:
            found.append(int(match["wyId"]))
    if len(found) == 1:
        return found[0]
    fixture = f"{moment.home} v {moment.away} on {moment.date}"
    if not found:
        seen = f" (that fixture is dated {', '.join(sorted(same_fixture))})" if same_fixture else ""
        raise RecipeError(f"moment {moment.id}: no match for {fixture}{seen}")
    raise RecipeError(f"moment {moment.id}: two matches fit {fixture}")


def _team_id(extract: dict[str, Any], moment: Moment) -> str | None:
    """The extract's team id for ``moment.team`` (None when the moment names no team)."""
    if moment.team is None:
        return None
    hits = [tid for tid, meta in extract["match"]["teams"].items() if _same_team(moment.team, meta["name"])]
    if len(hits) != 1:
        names = ", ".join(meta["name"] for meta in extract["match"]["teams"].values())
        raise RecipeError(f"moment {moment.id}: team {moment.team!r} is not one of {names}")
    return hits[0]


def find_candidates(extract: dict[str, Any], moment: Moment) -> list[dict[str, Any]]:
    """Raw events that fit the moment, earliest first."""
    team_id = _team_id(extract, moment)
    first, last = moment.minute, moment.minute + moment.spanMin - 1
    found: list[dict[str, Any]] = []
    for raw in extract["events"]:
        if raw.get("matchPeriod") != PERIOD_LABEL[moment.period]:
            continue
        minute = elapsed_minute(raw)
        if minute is None or not first <= minute <= last:
            continue
        if team_id is not None and str(raw.get("teamId")) != team_id:
            continue
        if not _is_kind(raw, moment.kind):
            continue
        if moment.box is not None and _in_box(raw) != (moment.box == "inside"):
            continue
        found.append(raw)
    found.sort(key=lambda r: float(r["eventSec"]))
    return found


def resolve_anchor(extract: dict[str, Any], moment: Moment) -> dict[str, Any]:
    """The one raw event of the moment. Zero fits or an unplanned second fit is a RecipeError."""
    found = find_candidates(extract, moment)
    if not found:
        raise RecipeError(f"moment {moment.id}: no event matches {describe(moment)}")
    if moment.occurrence is not None:
        if moment.occurrence > len(found):
            raise RecipeError(
                f"moment {moment.id}: occurrence {moment.occurrence} asked, "
                f"but only {len(found)} event(s) match {describe(moment)}"
            )
        return found[moment.occurrence - 1]
    if len(found) > 1:
        count = "two" if len(found) == 2 else str(len(found))
        raise RecipeError(
            f"moment {moment.id}: {count} events match {describe(moment)}; "
            "narrow the minute or set occurrence"
        )
    return found[0]


# --- building the Scene -------------------------------------------------------------------------


def _window_entities(
    window: list[Any], team_ids: dict[str, str]
) -> tuple[list[Entity], dict[str, str]]:
    """Player entities in order of first appearance (both teams) and a player id to entity id map."""
    players: dict[str, tuple[Any, str]] = {}
    for event in window:
        if event.player is not None:
            players.setdefault(event.player.player_id, (event.player, team_ids[event.team.team_id]))

    ids: dict[str, str] = {}
    used: set[str] = {"ball"}
    for pid, (player, _team) in players.items():
        base = kebab(_surname(player)) or f"player-{pid}"
        candidate = base
        if candidate in used:
            candidate = kebab(f"{_surname(player)} {player.first_name or ''}") or f"{base}-{pid}"
        if candidate in used:
            candidate = f"{base}-{pid}"
        used.add(candidate)
        ids[pid] = candidate

    initials = {pid: _initials(player) for pid, (player, _team) in players.items()}
    for pid, (player, _team) in players.items():
        if list(initials.values()).count(initials[pid]) > 1:
            initials[pid] = _surname(player)[:2].capitalize()

    entities = [
        Entity(
            id=ids[pid],
            type="player",
            team=team,
            label=initials[pid],
            name=" ".join(part for part in (player.first_name, player.last_name) if part).strip()
            or None,
        )
        for pid, (player, team) in players.items()
    ]
    entities.append(Entity(id="ball", type="ball"))
    return entities, ids


def _scene_label(extract: dict[str, Any], anchor: Any, moment: Moment) -> str:
    meta = extract["match"]["teams"]
    home_id = next(tid for tid, m in meta.items() if m["side"] == "home")
    away_id = next(tid for tid, m in meta.items() if m["side"] == "away")
    word = KIND_WORD[moment.kind]
    if moment.kind in ("goal", "shot") and anchor.player is not None:
        word = f"{_surname(anchor.player)} {word}"
    text = (
        f"{meta[home_id]['name']} {meta[home_id]['score']}-{meta[away_id]['score']} "
        f"{meta[away_id]['name']}, {_date_label(extract['match'].get('dateUtc'))}: "
        f"{word}, {_half(moment.period)}"
    )
    return text[:120]


def window_to_scene(
    dataset: EventDataset,
    extract: dict[str, Any],
    anchor: Any,
    moment: Moment,
    match_id: str,
) -> Scene:
    """The window around ``anchor`` (a kloppy event) as a reconstruction Scene."""
    period = anchor.period.id
    anchor_t = anchor.timestamp.total_seconds()
    start = max(0.0, anchor_t - moment.before_s)
    end = anchor_t + moment.after_s
    duration = round(end - start, 2)
    window = [
        e
        for e in dataset.events
        if e.period.id == period
        and e.event_type in (EventType.PASS, EventType.SHOT)
        and e.coordinates is not None
        and start <= e.timestamp.total_seconds() <= end
    ]
    if not any(e.event_id == anchor.event_id for e in window):
        raise RecipeError(f"moment {moment.id}: event {anchor.event_id} is not a pass or a shot")

    meta = extract["match"]["teams"]
    home_id = next(tid for tid, m in meta.items() if m["side"] == "home")
    away_id = next(tid for tid, m in meta.items() if m["side"] == "away")
    team_ids = {tid: kebab(m["name"]) for tid, m in meta.items()}
    teams = [
        Team(
            id=team_ids[home_id],
            name=meta[home_id]["name"],
            side="a",
            venue="home",
            attack={str(period): attack_direction(dataset, Ground.HOME, period)},
        ),
        Team(
            id=team_ids[away_id],
            name=meta[away_id]["name"],
            side="b",
            venue="away",
            attack={str(period): attack_direction(dataset, Ground.AWAY, period)},
        ),
    ]
    direction = {team_ids[home_id]: teams[0].attack[str(period)], team_ids[away_id]: teams[1].attack[str(period)]}
    pitch_length = float(dataset.metadata.pitch_dimensions.pitch_length or 105)

    entities, ids = _window_entities(window, team_ids)
    actor = {e.event_id: ids[e.player.player_id] for e in window if e.player is not None}

    def t_of(event: Any) -> float:
        return round(event.timestamp.total_seconds() - start, 2)

    events: list[Event] = []
    timed: list[tuple[float, dict[str, Point], str | None]] = []
    previous: tuple[str, Point] | None = None
    for index, event in enumerate(window):
        point = _xy(event.coordinates)
        who = actor.get(event.event_id)
        team = team_ids[event.team.team_id]
        eid = f"ev-{event.event_id}"
        positions = {"ball": point}
        if who is not None:
            positions[who] = point
        if previous is not None and previous[0] != who:
            positions[previous[0]] = previous[1]
        timed.append((t_of(event), positions, who))
        if who is not None:
            previous = (who, point)
        if event.event_type == EventType.SHOT:
            result = event.result_coordinates
            goal_x = pitch_length if direction[team] == "ltr" else 0.0
            end_point = _xy(result) if result is not None else Point(x=goal_x, y=34.0)
            events.append(
                ShotEvent(
                    id=eid,
                    type="shot",
                    t=t_of(event),
                    team=team,
                    player=who,
                    start=point,
                    end=end_point,
                    goal=getattr(event.result, "name", "") == "GOAL",
                    endApprox=True,
                    ref=str(event.event_id),
                )
            )
            after = {"ball": end_point}
            if who is not None:
                after[who] = point
            timed.append((round(t_of(event) + SHOT_FRAME_DELAY, 2), after, None))
        else:
            receiver_point = event.receiver_coordinates
            end_point = _xy(receiver_point) if receiver_point is not None else point
            following = window[index + 1] if index + 1 < len(window) else None
            receiver = None
            if (
                event.result == PassResult.COMPLETE
                and following is not None
                and following.team.team_id == event.team.team_id
            ):
                next_actor = actor.get(following.event_id)
                receiver = next_actor if next_actor != who else None
            events.append(
                PassEvent(
                    id=eid,
                    type="pass",
                    t=t_of(event),
                    team=team,
                    player=who,
                    receiver=receiver,
                    start=point,
                    end=end_point,
                    ref=str(event.event_id),
                )
            )

    # Frames: sorted, equal times merged, none past the window, one at 0 and one at the window end.
    timed.sort(key=lambda item: item[0])
    frames: list[Frame] = []
    for t, positions, owner in timed:
        if t > duration:
            continue
        if frames and t <= frames[-1].t:
            last = frames[-1]
            frames[-1] = Frame(
                t=last.t,
                positions={**last.positions, **positions},
                ballOwner=owner if owner is not None else last.ballOwner,
            )
        else:
            frames.append(Frame(t=t, positions=positions, ballOwner=owner))
    if frames[0].t > 0:
        first = frames[0]
        frames.insert(0, Frame(t=0.0, positions=dict(first.positions), ballOwner=first.ballOwner))
    if frames[-1].t < duration:
        final = {"ball": events[-1].end}
        if events[-1].player is not None:
            final[events[-1].player] = events[-1].start
        frames.append(Frame(t=duration, positions=final))

    clock_start = round(start, 2)
    return Scene(
        id=f"wyscout-{match_id}-{moment.id}",
        schemaVersion=1,
        kind="reconstruction",
        label=_scene_label(extract, anchor, moment),
        pitch=Pitch(length=105, width=68),
        teams=teams,
        entities=entities,
        frames=frames,
        events=events,
        annotations=[],
        source=Source(
            type="open-data",
            provider="wyscout",
            sourceIds=SOURCE_IDS,
            licence=LICENCE,
            licenceUrl=LICENCE_URL,
            attribution=ATTRIBUTION,
            shippable=True,
            matchId=match_id,
            clock=Clock(period=period, offsetSec=clock_start),
            recipe=RECIPE_NAME,
        ),
    )


def load_match(extract: dict[str, Any]) -> EventDataset:
    """The extract in kloppy, 105 x 68 m, with the home team always attacking left to right."""
    return standardise.load_wyscout_match(extract, orientation=Orientation.STATIC_HOME_AWAY)


def build_moment_scene(
    extract: dict[str, Any], moment: Moment, dataset: EventDataset | None = None
) -> Scene:
    """Resolve one moment on one match extract and build its Scene (pure: no network, no disk)."""
    raw = resolve_anchor(extract, moment)
    dataset = dataset if dataset is not None else load_match(extract)
    anchor = next((e for e in dataset.events if e.event_id == str(raw["id"])), None)
    if anchor is None:
        raise RecipeError(f"moment {moment.id}: event {raw['id']} has no standardised counterpart")
    return window_to_scene(dataset, extract, anchor, moment, str(extract["match"]["matchId"]))


def build_scenes_from(
    moments: list[Moment],
    matches: list[dict[str, Any]],
    teams: dict[int, str],
    extract_of: Callable[[int], dict[str, Any]],
) -> list[Scene]:
    """Scenes for ``moments`` in order. Every unresolvable moment is reported in one RecipeError."""
    errors: list[str] = []
    by_match: dict[int, list[Moment]] = {}
    for moment in moments:
        try:
            by_match.setdefault(resolve_match_id(moment, matches, teams), []).append(moment)
        except RecipeError as exc:
            errors.append(str(exc))

    built: dict[str, Scene] = {}
    for match_id, group in by_match.items():
        extract = extract_of(match_id)
        dataset = load_match(extract)
        for moment in group:
            try:
                built[moment.id] = build_moment_scene(extract, moment, dataset)
            except RecipeError as exc:
                errors.append(str(exc))
    if errors:
        raise RecipeError(
            f"{len(errors)} moment(s) could not be resolved:\n  - " + "\n  - ".join(errors)
        )
    return [built[m.id] for m in moments]


def _reference_data(
    raw_root: Path, offline: bool, allow: AllowListFile | None
) -> tuple[list[dict[str, Any]], dict[int, str]]:
    """The Wyscout matches list and the team names, from the verified raw files."""
    paths = fetch_source("wyscout", allow=allow, raw_root=raw_root, offline=offline)
    matches = standardise.read_zip_json(paths["matches.zip"], standardise.MATCHES_MEMBER)
    teams = {t["wyId"]: t["name"] for t in json.loads(paths["teams.json"].read_bytes())}
    return matches, teams


def build_many(raw_root: Path, offline: bool, allow: AllowListFile | None = None) -> list[Scene]:
    """Every committed moment as a Scene (the learner's one data run)."""
    matches, teams = _reference_data(raw_root, offline, allow)

    def extract_of(match_id: int) -> dict[str, Any]:
        return standardise.wyscout_match_extract(
            match_id, raw_root=raw_root, offline=offline, allow=allow
        )

    return build_scenes_from(load_moments(), matches, teams, extract_of)


def build(raw_root: Path, offline: bool, allow: AllowListFile | None = None) -> Scene:
    """The first committed moment as one Scene (the single-scene fallback of a many-scene recipe)."""
    matches, teams = _reference_data(raw_root, offline, allow)

    def extract_of(match_id: int) -> dict[str, Any]:
        return standardise.wyscout_match_extract(
            match_id, raw_root=raw_root, offline=offline, allow=allow
        )

    return build_scenes_from(load_moments()[:1], matches, teams, extract_of)[0]


def resolve_extract_ids(
    raw_root: Path, offline: bool, allow: AllowListFile | None = None
) -> tuple[int, ...]:
    """Match ids of every moment, resolved from home, away and date (for ``standardise``)."""
    matches, teams = _reference_data(raw_root, offline, allow)
    ids: set[int] = set()
    errors: list[str] = []
    for moment in load_moments():
        try:
            ids.add(resolve_match_id(moment, matches, teams))
        except RecipeError as exc:
            errors.append(str(exc))
    if errors:
        raise RecipeError(
            f"{len(errors)} moment(s) could not be resolved:\n  - " + "\n  - ".join(errors)
        )
    return tuple(sorted(ids))
