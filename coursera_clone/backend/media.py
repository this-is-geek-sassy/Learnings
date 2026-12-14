"""ffprobe durations (cached, background) and ffmpeg thumbnails (on demand)."""
from __future__ import annotations

import json
import subprocess
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from .config import DURATION_CACHE, THUMB_DIR
from .scanner import Item


class Durations:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._cache: dict[str, dict] = {}
        self._dirty = 0
        self._pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="ffprobe")
        self.pending = 0
        try:
            self._cache = json.loads(DURATION_CACHE.read_text())
        except Exception:  # noqa: BLE001
            self._cache = {}

    @staticmethod
    def _key(item: Item) -> str:
        return f"{item.root}/{item.rel}"

    def get(self, item: Item) -> float | None:
        e = self._cache.get(self._key(item))
        if e and e.get("size") == item.size and abs(e.get("mtime", 0) - item.mtime) < 1:
            return e.get("duration")
        return None

    def probe_all(self, items: list[Item], resolve) -> None:
        todo = [i for i in items if i.type == "video" and self.get(i) is None]
        self.pending = len(todo)
        for it in todo:
            self._pool.submit(self._probe, it, resolve(it))

    def _probe(self, item: Item, path: Path) -> None:
        dur = None
        try:
            out = subprocess.run(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)],
                capture_output=True, text=True, timeout=60,
            )
            dur = float(json.loads(out.stdout)["format"]["duration"])
        except Exception:  # noqa: BLE001
            pass
        with self._lock:
            self.pending = max(0, self.pending - 1)
            if dur is not None:
                self._cache[self._key(item)] = {"size": item.size, "mtime": item.mtime, "duration": dur}
                self._dirty += 1
            if self._dirty >= 25 or self.pending == 0:
                self._flush()

    def _flush(self) -> None:
        tmp = DURATION_CACHE.with_suffix(".tmp")
        tmp.write_text(json.dumps(self._cache))
        tmp.replace(DURATION_CACHE)
        self._dirty = 0


_thumb_sem = threading.Semaphore(3)


def thumbnail(course_id: str, video_path: Path, duration: float | None) -> Path | None:
    out = THUMB_DIR / f"{course_id}.jpg"
    if out.exists() and out.stat().st_size > 0:
        return out
    at = max(5.0, (duration or 600) * 0.1)
    with _thumb_sem:
        if out.exists() and out.stat().st_size > 0:
            return out
        tmp = out.with_suffix(".tmp.jpg")
        try:
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-ss", f"{at:.1f}", "-i", str(video_path),
                 "-frames:v", "1", "-vf", "scale=640:-2", "-q:v", "4", str(tmp)],
                capture_output=True, timeout=60, check=True,
            )
            tmp.replace(out)
            return out
        except Exception:  # noqa: BLE001
            tmp.unlink(missing_ok=True)
            return None
