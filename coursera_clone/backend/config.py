"""Runtime configuration.

Override the course roots with LECTURO_ROOTS, e.g.
    LECTURO_ROOTS="FOML=/path/a;Coursera=/path/b;GO Classes=/path/c"
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("LECTURO_DATA", APP_DIR / "data"))
THUMB_DIR = DATA_DIR / "thumbs"
DB_PATH = DATA_DIR / "progress.sqlite"
DURATION_CACHE = DATA_DIR / "durations.json"
OVERRIDES_PATH = APP_DIR / "courses.override.json"
FRONTEND_DIST = APP_DIR / "frontend" / "dist"

HOST = os.environ.get("LECTURO_HOST", "127.0.0.1")
PORT = int(os.environ.get("LECTURO_PORT", "8765"))

# Fraction of a video that must actually be watched to mark it complete.
COMPLETE_FRACTION = 0.90

_DEFAULT_ROOTS = (
    "FOML=/run/media/andromeda/Expansion/FOML;"
    "Coursera=/run/media/andromeda/Expansion/Coursera;"
    "GO Classes=/run/media/andromeda/Expansion/go_classes"
)


@dataclass(frozen=True)
class Root:
    id: str  # url-safe slug
    name: str  # display name
    path: Path


def _slug(s: str) -> str:
    return "".join(c.lower() if c.isalnum() else "-" for c in s).strip("-")


def load_roots() -> list[Root]:
    spec = os.environ.get("LECTURO_ROOTS", _DEFAULT_ROOTS)
    roots: list[Root] = []
    for part in spec.split(";"):
        part = part.strip()
        if not part or "=" not in part:
            continue
        name, path = part.split("=", 1)
        roots.append(Root(id=_slug(name), name=name.strip(), path=Path(path.strip())))
    return roots


DATA_DIR.mkdir(parents=True, exist_ok=True)
THUMB_DIR.mkdir(parents=True, exist_ok=True)
