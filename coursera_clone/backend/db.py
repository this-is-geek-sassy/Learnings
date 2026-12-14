"""SQLite persistence for watch progress and per-lecture notes."""
from __future__ import annotations

import json
import sqlite3
import threading
import time

from .config import COMPLETE_FRACTION, DB_PATH

_lock = threading.Lock()
_conn = sqlite3.connect(DB_PATH, check_same_thread=False)
_conn.row_factory = sqlite3.Row
_conn.executescript(
    """
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS progress (
        item_id      TEXT PRIMARY KEY,
        course_id    TEXT NOT NULL,
        position     REAL NOT NULL DEFAULT 0,
        duration     REAL NOT NULL DEFAULT 0,
        ranges       TEXT NOT NULL DEFAULT '[]',
        watched      REAL NOT NULL DEFAULT 0,
        completed    INTEGER NOT NULL DEFAULT 0,
        completed_at REAL,
        updated_at   REAL NOT NULL
    );
    CREATE INDEX IF NOT EXISTS progress_course ON progress(course_id);
    CREATE TABLE IF NOT EXISTS notes (
        item_id    TEXT PRIMARY KEY,
        body       TEXT NOT NULL,
        updated_at REAL NOT NULL
    );
    """
)


def merge_ranges(ranges: list[list[float]]) -> list[list[float]]:
    rs = sorted([float(a), float(b)] for a, b in ranges if b > a)
    out: list[list[float]] = []
    for a, b in rs:
        if out and a <= out[-1][1] + 1.0:  # tolerate 1 s gaps
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def _row(r: sqlite3.Row | None) -> dict | None:
    if r is None:
        return None
    return {
        "itemId": r["item_id"],
        "position": r["position"],
        "duration": r["duration"],
        "ranges": json.loads(r["ranges"]),
        "watched": r["watched"],
        "completed": bool(r["completed"]),
        "completedAt": r["completed_at"],
        "updatedAt": r["updated_at"],
    }


def get(item_id: str) -> dict | None:
    with _lock:
        return _row(_conn.execute("SELECT * FROM progress WHERE item_id=?", (item_id,)).fetchone())


def all_progress() -> dict[str, dict]:
    with _lock:
        return {r["item_id"]: _row(r) for r in _conn.execute("SELECT * FROM progress")}


def update(item_id: str, course_id: str, position: float, duration: float, ranges: list[list[float]]) -> dict:
    now = time.time()
    with _lock:
        cur = _row(_conn.execute("SELECT * FROM progress WHERE item_id=?", (item_id,)).fetchone())
        merged = merge_ranges((cur["ranges"] if cur else []) + ranges)
        if duration > 0:
            merged = [[max(0, a), min(duration, b)] for a, b in merged if a < duration]
        watched = sum(b - a for a, b in merged)
        duration = duration or (cur["duration"] if cur else 0)
        completed = bool(cur and cur["completed"])
        completed_at = cur["completedAt"] if cur else None
        if not completed and duration > 0 and watched >= COMPLETE_FRACTION * duration:
            completed, completed_at = True, now
        _conn.execute(
            """INSERT INTO progress(item_id, course_id, position, duration, ranges, watched, completed, completed_at, updated_at)
               VALUES(?,?,?,?,?,?,?,?,?)
               ON CONFLICT(item_id) DO UPDATE SET course_id=excluded.course_id, position=excluded.position,
                 duration=excluded.duration, ranges=excluded.ranges, watched=excluded.watched,
                 completed=excluded.completed, completed_at=excluded.completed_at, updated_at=excluded.updated_at""",
            (item_id, course_id, position, duration, json.dumps(merged), watched, int(completed), completed_at, now),
        )
        _conn.commit()
    return get(item_id)  # type: ignore[return-value]


def set_completed(item_id: str, course_id: str, completed: bool) -> dict:
    now = time.time()
    with _lock:
        _conn.execute(
            """INSERT INTO progress(item_id, course_id, completed, completed_at, updated_at) VALUES(?,?,?,?,?)
               ON CONFLICT(item_id) DO UPDATE SET completed=excluded.completed,
                 completed_at=excluded.completed_at, updated_at=excluded.updated_at""",
            (item_id, course_id, int(completed), now if completed else None, now),
        )
        if not completed:  # start the 90% count afresh, otherwise the next save re-completes it
            _conn.execute("UPDATE progress SET ranges='[]', watched=0 WHERE item_id=?", (item_id,))
        _conn.commit()
    return get(item_id)  # type: ignore[return-value]


def reset_course(course_id: str) -> None:
    with _lock:
        _conn.execute("DELETE FROM progress WHERE course_id=?", (course_id,))
        _conn.commit()


def get_note(item_id: str) -> str:
    with _lock:
        r = _conn.execute("SELECT body FROM notes WHERE item_id=?", (item_id,)).fetchone()
    return r["body"] if r else ""


def set_note(item_id: str, body: str) -> None:
    with _lock:
        if body.strip():
            _conn.execute(
                "INSERT INTO notes(item_id, body, updated_at) VALUES(?,?,?) "
                "ON CONFLICT(item_id) DO UPDATE SET body=excluded.body, updated_at=excluded.updated_at",
                (item_id, body, time.time()),
            )
        else:
            _conn.execute("DELETE FROM notes WHERE item_id=?", (item_id,))
        _conn.commit()
