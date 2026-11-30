"""The wyscout-moments recipe on synthetic Wyscout-shaped data (no provider records, no network).

The synthetic match (id 777, Alpha City at home, Beta United away) holds, besides the goal chain of
the wyscout-goal tests: an Alpha City kick-off at 3 s and a corner in minute 9 of the first half,
two Beta United throw-ins in minute 20, and an Alpha City second-half kick-off in minute 45.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
import synthetic as syn
from pydantic import ValidationError

from klopp_pipeline import standardise
from klopp_pipeline.recipes import RECIPES
from klopp_pipeline.recipes import wyscout_goal
from klopp_pipeline.recipes.wyscout_goal import RecipeError
from klopp_pipeline.recipes.wyscout_moments import (
    MOMENTS_PATH,
    Moment,
    MomentsFile,
    build_moment_scene,
    build_scenes_from,
    elapsed_minute,
    known_match_ids,
    load_moments,
    resolve_anchor,
    resolve_match_id,
)
from klopp_pipeline.scene import Scene, dump_scene


def make_extract() -> dict[str, Any]:
    return standardise.build_extract(
        syn.MATCH_ID,
        events_zip=syn.events_zip(with_set_pieces=True),
        matches_zip=syn.matches_zip(),
        players_json=json.dumps(syn.players()).encode("utf-8"),
        teams_json=json.dumps(syn.teams()).encode("utf-8"),
    )


EXTRACT = make_extract()
TEAMS = {t["wyId"]: t["name"] for t in syn.teams()}
BASE: dict[str, Any] = {
    "home": "Alpha City",
    "away": "Beta United",
    "date": "2017-09-09",
    "team": "Alpha City",
    "before_s": 4.0,
    "after_s": 8.0,
    "label": "synthetic moment",
    "purpose": "lesson",
}


def moment(**fields: Any) -> Moment:
    return Moment(**{**BASE, **fields})


CORNER = moment(id="alpha-corner", period=1, minute=9, kind="corner")
GOAL = moment(id="alpha-goal", period=2, minute=46, kind="goal", before_s=12.0, after_s=4.0)
KICK_OFF = moment(id="alpha-kick-off", period=2, minute=45, kind="kick-off", before_s=0.0, after_s=10.0)


def times(scene: Scene) -> list[float]:
    return [f.t for f in scene.frames]


def test_one_moment_resolves_to_one_event_and_becomes_one_scene() -> None:
    assert resolve_anchor(EXTRACT, CORNER)["id"] == 4101
    scene = build_moment_scene(EXTRACT, CORNER)
    assert scene.id == "wyscout-777-alpha-corner"
    assert scene.kind == "reconstruction"
    assert [e.ref for e in scene.events] == ["4101", "4102"]
    assert [e.type for e in scene.events] == ["pass", "pass"]
    assert scene.events[0].player == "de-vries"
    assert scene.events[0].receiver == "sane"  # the next Alpha City event is Sané's head pass
    assert scene.label == "Alpha City 5-0 Beta United, 9 Sep 2017: corner, first half"
    assert [(t.id, t.side, t.venue) for t in scene.teams] == [
        ("alpha-city", "a", "home"),
        ("beta-united", "b", "away"),
    ]


def test_a_moment_with_no_matching_event_names_the_moment() -> None:
    nothing = moment(id="alpha-throw-in", period=1, minute=20, kind="throw-in")  # only Beta takes them
    with pytest.raises(RecipeError, match="moment alpha-throw-in: no event matches"):
        resolve_anchor(EXTRACT, nothing)


def test_two_matching_events_are_refused_unless_an_occurrence_is_chosen() -> None:
    two = moment(id="beta-throw-in", team="Beta United", period=1, minute=20, kind="throw-in")
    with pytest.raises(RecipeError, match="moment beta-throw-in: two events match"):
        resolve_anchor(EXTRACT, two)
    assert resolve_anchor(EXTRACT, two.model_copy(update={"occurrence": 1}))["id"] == 4201
    assert resolve_anchor(EXTRACT, two.model_copy(update={"occurrence": 2}))["id"] == 4202
    with pytest.raises(RecipeError, match="occurrence 3 asked"):
        resolve_anchor(EXTRACT, two.model_copy(update={"occurrence": 3}))


def test_scene_duration_equals_the_window() -> None:
    goal = build_moment_scene(EXTRACT, GOAL)
    assert times(goal)[0] == 0
    assert times(goal)[-1] == pytest.approx(GOAL.before_s + GOAL.after_s)
    assert times(goal) == pytest.approx([0.0, 2.8, 4.3, 6.8, 10.3, 12.0, 12.6, 14.8, 16.0])

    corner = build_moment_scene(EXTRACT, CORNER)
    assert times(corner) == pytest.approx([0.0, 4.0, 7.0, 12.0])
    assert times(corner)[-1] == pytest.approx(CORNER.before_s + CORNER.after_s)

    kick_off = build_moment_scene(EXTRACT, KICK_OFF)  # before_s 0: the first frame is the kick-off
    assert times(kick_off) == pytest.approx([0.0, 10.0])
    assert kick_off.source.clock is not None and kick_off.source.clock.offsetSec == pytest.approx(2.0)


def test_a_goal_moment_holds_both_teams_and_ends_in_the_goal() -> None:
    scene = build_moment_scene(EXTRACT, GOAL)
    assert [e.ref for e in scene.events] == ["5001", "5002", "5004", "5006", "5007", "5008"]
    shot = next(e for e in scene.events if e.type == "shot")
    assert shot.goal is True and shot.player == "sane" and shot.team == "alpha-city"
    assert {e.id for e in scene.entities} == {
        "lindgren", "da-costa", "de-vries", "sane", "marsh", "quill", "ball",
    }
    assert next(e for e in scene.entities if e.id == "marsh").team == "beta-united"
    assert [(t.id, t.attack) for t in scene.teams] == [
        ("alpha-city", {"2": "ltr"}),
        ("beta-united", {"2": "rtl"}),
    ]


def test_kinds_find_their_event_from_the_raw_record() -> None:
    def anchor(**fields: Any) -> int:
        return resolve_anchor(EXTRACT, moment(id="probe", **fields))["id"]

    assert anchor(period=1, minute=0, kind="kick-off") == 4001  # the pass from the centre spot
    assert anchor(period=2, minute=46, kind="cross") == 5006  # sub-event "80" is stored as text
    assert anchor(period=2, minute=46, kind="shot", box="inside") == 5007
    with pytest.raises(RecipeError, match="no event matches"):
        anchor(period=2, minute=46, kind="shot", box="outside")
    assert anchor(period=1, minute=0, spanMin=15, kind="corner", team=None) == 4101


def test_the_scene_is_valid_and_credits_the_data() -> None:
    for chosen in (CORNER, GOAL, KICK_OFF):
        scene = build_moment_scene(EXTRACT, chosen)
        blob = dump_scene(scene)
        assert blob.endswith(b"\n") and b"\r" not in blob
        assert Scene.model_validate_json(blob) == scene
        ts = times(scene)
        assert ts[0] == 0 and all(b > a for a, b in zip(ts, ts[1:]))
        in_frames = {key for f in scene.frames for key in f.positions}
        assert {e.id for e in scene.entities} <= in_frames
        team_of = {e.id: e.team for e in scene.entities}
        assert all(team_of[e.player] == e.team for e in scene.events if e.player is not None)
        points = [p for f in scene.frames for p in f.positions.values()]
        assert all(-3 <= p.x <= 108 and -3 <= p.y <= 71 for p in points)

        src = scene.source
        assert src.attribution == wyscout_goal.ATTRIBUTION
        assert (src.licence, src.licenceUrl) == ("CC-BY-4.0", wyscout_goal.LICENCE_URL)
        assert src.provider == "wyscout" and src.shippable is True
        assert src.sourceIds == wyscout_goal.SOURCE_IDS
        assert src.recipe == "wyscout-moments" and src.matchId == "777"


def test_a_match_is_found_by_home_away_and_date() -> None:
    assert resolve_match_id(CORNER, syn.matches(), TEAMS) == syn.MATCH_ID
    wrong_day = CORNER.model_copy(update={"date": "2017-09-10"})
    with pytest.raises(RecipeError, match="no match for Alpha City v Beta United on 2017-09-10"):
        resolve_match_id(wrong_day, syn.matches(), TEAMS)
    swapped = CORNER.model_copy(update={"home": "Beta United", "away": "Alpha City"})
    with pytest.raises(RecipeError, match="no match for"):
        resolve_match_id(swapped, syn.matches(), TEAMS)
    pinned = CORNER.model_copy(update={"matchId": 2499754})
    assert resolve_match_id(pinned, syn.matches(), TEAMS) == 2499754


def test_every_unresolvable_moment_is_reported_in_one_error() -> None:
    bad_one = moment(id="bad-one", period=1, minute=20, kind="throw-in")
    bad_two = moment(id="bad-two", date="2017-09-10", period=1, minute=9, kind="corner")
    with pytest.raises(RecipeError) as raised:
        build_scenes_from([CORNER, bad_one, bad_two], syn.matches(), TEAMS, lambda _id: EXTRACT)
    text = str(raised.value)
    assert "2 moment(s) could not be resolved" in text
    assert "moment bad-one: no event matches" in text and "moment bad-two: no match for" in text


def test_the_minute_counts_from_the_start_of_the_match_clock() -> None:
    def raw(period: str, sec: float) -> dict[str, Any]:
        return {"matchPeriod": period, "eventSec": sec}

    assert elapsed_minute(raw("1H", 59.9)) == 0
    assert elapsed_minute(raw("1H", 2830.0)) == 47  # first-half stoppage time
    assert elapsed_minute(raw("2H", 0.0)) == 45
    assert elapsed_minute(raw("2H", 1871.28)) == 76  # a goal shown as 77'
    assert elapsed_minute(raw("E1", 10.0)) is None


def test_a_moment_file_is_checked_when_it_is_read() -> None:
    row = {**BASE, "id": "ok-row", "period": 1, "minute": 3, "kind": "corner"}
    assert MomentsFile.model_validate({"schemaVersion": 1, "moments": [row]}).moments[0].id == "ok-row"
    with pytest.raises(ValidationError, match="duplicate moment id"):
        MomentsFile.model_validate({"schemaVersion": 1, "moments": [row, row]})
    with pytest.raises(ValidationError, match="box applies"):
        Moment(**{**row, "box": "inside"})
    with pytest.raises(ValidationError):
        Moment(**{**row, "kind": "penalty"})
    with pytest.raises(ValidationError):
        Moment(**{k: v for k, v in row.items() if k != "team"})  # team is required (null is allowed)


def test_the_recipe_is_registered_and_the_committed_moments_file_is_valid() -> None:
    recipe = RECIPES["wyscout-moments"]
    assert (recipe.source_id, recipe.dataset) == ("wyscout", "wyscout")
    assert 2499754 in recipe.extract_ids
    moments = load_moments(MOMENTS_PATH)
    assert len({m.id for m in moments}) == len(moments) >= 1
    assert 2499754 in known_match_ids(MOMENTS_PATH)
    assert known_match_ids(MOMENTS_PATH.with_name("missing.json")) == ()


# --- the real pinned goal (gated: needs the 77 MB Wyscout cache from `klopp-pipeline fetch wyscout`) ---

REAL_EVENTS_ZIP = Path(__file__).resolve().parents[1] / "data" / "raw" / "wyscout" / "events.zip"


@pytest.mark.skipif(
    not REAL_EVENTS_ZIP.exists(),
    reason="run `uv run --project pipeline klopp-pipeline fetch wyscout` once to cache the real data",
)
def test_the_first_committed_moment_finds_the_pinned_city_goal_in_the_real_data() -> None:
    from klopp_pipeline.fetch import RAW_ROOT

    first = load_moments()[0]
    real = standardise.wyscout_match_extract(first.matchId or 0, raw_root=RAW_ROOT, offline=True)
    assert str(resolve_anchor(real, first)["id"]) == wyscout_goal.SHOT_EVENT_ID
