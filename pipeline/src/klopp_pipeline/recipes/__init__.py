"""Recipes turn standardised provider data into Scenes. Recipes are additive and registered by name."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from klopp_pipeline.scene import Scene
from klopp_pipeline.sources import AllowListFile


class Builder(Protocol):
    """``allow`` is the allow-list the run was started with; None means the default file."""

    def __call__(self, raw_root: Path, offline: bool, allow: AllowListFile | None = None) -> Scene: ...


class ManyBuilder(Protocol):
    """Like ``Builder``, for a recipe that writes several scenes into one version."""

    def __call__(
        self, raw_root: Path, offline: bool, allow: AllowListFile | None = None
    ) -> list[Scene]: ...


class ExtractIdResolver(Protocol):
    """Match ids a recipe can only know once the raw files are present (for ``standardise``)."""

    def __call__(
        self, raw_root: Path, offline: bool, allow: AllowListFile | None = None
    ) -> tuple[int, ...]: ...


@dataclass(frozen=True)
class Recipe:
    """A named, reproducible way to build one Scene from an allow-listed source."""

    name: str
    source_id: str  # an id in pipeline/sources.allow.json
    dataset: str  # output folder under data/<dataset>/ (used by the versioned writer)
    build: Builder  # (raw_root, offline, allow) -> Scene
    extract_ids: tuple[int, ...] = ()  # matches the `standardise` command extracts for this recipe
    # Optional many-scene path: when set, `recipe` and `run-all` write every returned scene into one
    # version (one manifest) and `build` is only the single-scene fallback. Existing recipes leave it None.
    build_many: ManyBuilder | None = None
    resolve_extract_ids: ExtractIdResolver | None = None  # extra match ids found at run time


def _registry() -> dict[str, Recipe]:
    # Imported here so the recipe modules can import klopp_pipeline.scene without a cycle.
    from klopp_pipeline.recipes import statsbomb_shot, wyscout_goal, wyscout_moments

    return {
        wyscout_goal.RECIPE_NAME: Recipe(
            name=wyscout_goal.RECIPE_NAME,
            source_id="wyscout",
            dataset="wyscout",
            build=wyscout_goal.build,
            extract_ids=(wyscout_goal.MATCH_ID,),
        ),
        # Committed moments (pipeline/clips/moments.json), one Scene per moment (D-28).
        wyscout_moments.RECIPE_NAME: Recipe(
            name=wyscout_moments.RECIPE_NAME,
            source_id="wyscout",
            dataset="wyscout",
            build=wyscout_moments.build,
            extract_ids=wyscout_moments.known_match_ids(),
            build_many=wyscout_moments.build_many,
            resolve_extract_ids=wyscout_moments.resolve_extract_ids,
        ),
        # Local-only (ADR 0008): written to data/statsbomb/, never published.
        statsbomb_shot.RECIPE_NAME: Recipe(
            name=statsbomb_shot.RECIPE_NAME,
            source_id=statsbomb_shot.SOURCE_ID,
            dataset="statsbomb",
            build=statsbomb_shot.build,
        ),
    }


RECIPES: dict[str, Recipe] = _registry()
