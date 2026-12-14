"""Turn arbitrary folders of lecture videos into Coursera-like course trees.

Course  -> Modules (weeks) -> Lessons -> Items (videos / readings)

Detection: for every folder that directly holds videos, walk *up* while the
folder name looks like a module ("01 - Week 1", "2. Case Study", "Week 3" ...).
The first non-module ancestor is the course. Whatever lies between the course
and the file becomes module / lesson.

Run `python -m backend.scanner --dump` to print what was detected.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
from urllib.parse import quote
from dataclasses import dataclass, field
from pathlib import Path

from .config import OVERRIDES_PATH, Root, load_roots

VIDEO_EXT = {".mp4", ".mkv", ".webm", ".m4v", ".mov"}
READING_EXT = {".pdf", ".htm", ".html", ".txt", ".md"}
CAPTION_EXT = {".vtt"}

FLAT_CHUNK = 10  # flat courses with many videos get split into modules of this size
FLAT_CHUNK_THRESHOLD = 12

_MODULE_RE = re.compile(
    r"^\s*(\d+[a-z]?\s*[-._)]|\d+\s+\S|(week|module|section|lecture|chapter|unit|part)[\s_-]*\d+)",
    re.I,
)
_GENERIC_DIR = re.compile(r"^(videos?|lectures?|recordings?|content|course)$", re.I)


def natural_key(s: str):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]


def short_id(*parts: str) -> str:
    return hashlib.sha1("/".join(parts).encode()).hexdigest()[:12]


def is_module_name(name: str) -> bool:
    return bool(_MODULE_RE.match(name))


# --------------------------------------------------------------------- titles

def clean_dir_title(name: str) -> str:
    """'01 - Week 1 - Intro' -> 'Week 1 - Intro';  '2. Case Study' -> 'Case Study'."""
    t = name.replace("_", " ")
    t = re.sub(r"^\s*\d+[a-z]?\s*[-._)]\s*", "", t)
    t = re.sub(r"\s+", " ", t).strip(" -")
    return t or name


def split_partner(name: str) -> tuple[str, str | None]:
    """'[GeeksForGeeks] Low Level Design' -> ('Low Level Design', 'GeeksForGeeks')."""
    partner = None
    m = re.match(r"^\s*\[([^\]]+)\]\s*(.*)$", name)
    if m:
        partner, name = m.group(1).strip(), m.group(2)
    name = re.sub(r"\[@[^\]]*\]|\[Updated Videos\]", "", name, flags=re.I)
    name = re.sub(r"\s+", " ", name.replace("_", " ")).strip(" -")
    if partner and partner.isupper():
        partner = partner.title()
    return name, partner


def clean_item_title(filename: str) -> str:
    stem = Path(filename).stem
    if stem.lower().endswith(".en"):
        stem = stem[:-3]
    t = stem.replace("_", " ")
    t = re.sub(r"-?getstudyfever", "", t, flags=re.I)
    t = re.sub(r"\((g|live\w*)\)?", "", t, flags=re.I)
    # leading "007. " / "02 - " / "1. " numbering
    t = re.sub(r"^\s*\d+\s*[-.)]\s*", "", t)
    t = re.sub(r"^\s*\d{2,}\s+(?=\S)", "", t)
    t = re.sub(r"^\s*\(?\s*", "", t)
    t = re.sub(r"^Python Programming(?=Lecture)", "", t)
    t = re.sub(r"^Recording\s*[-:]?\s*", "", t, flags=re.I)
    t = re.sub(r"([a-z])(Lecture)", r"\1 \2", t)
    t = re.sub(r"[\s(]+$", "", t)
    # drop unbalanced parens / trailing junk
    while t.count(")") > t.count("("):
        i = t.rfind(")")
        t = t[:i] + t[i + 1:]
    while t.count("(") > t.count(")"):
        i = t.rfind("(")
        t = t[:i] + t[i + 1:]
    t = re.sub(r"\s+", " ", t).strip(" -._")
    t = re.sub(r"\s+([,:])", r"\1", t)
    if not t:
        t = stem
    if t.isdigit():
        t = f"Lecture {t}"
    t = re.sub(r"^(Tutorial)\s*-\s*(\d+)$", r"\1 \2", t, flags=re.I)
    t = re.sub(r"^(Lecture\s+\d+[a-z]?)\s*[-:.]?\s+(?=\S)", r"\1: ", t, flags=re.I)
    return t[:1].upper() + t[1:]


# --------------------------------------------------------------------- model

@dataclass
class Item:
    id: str
    type: str  # "video" | "reading"
    title: str
    root: str  # root id
    rel: str  # path relative to root
    ext: str
    size: int
    mtime: float
    captions: str | None = None  # rel path of .vtt
    course_id: str = ""
    module_id: str = ""

    def public(self, duration: float | None = None) -> dict:
        return {
            "id": self.id,
            "type": self.type,
            "title": self.title,
            "ext": self.ext,
            "size": self.size,
            "url": f"/api/raw/{self.root}/{quote(self.rel)}",
            "captions": f"/api/raw/{self.root}/{quote(self.captions)}" if self.captions else None,
            "duration": duration,
        }


@dataclass
class Lesson:
    id: str
    title: str
    items: list[Item] = field(default_factory=list)


@dataclass
class Module:
    id: str
    title: str
    lessons: list[Lesson] = field(default_factory=list)

    def items(self):
        for l in self.lessons:
            yield from l.items


@dataclass
class Course:
    id: str
    root: str
    root_name: str
    rel: str  # course dir relative to root ("" if root itself)
    title: str
    partner: str | None
    specialization: str | None
    specialization_raw: str | None = None
    modules: list[Module] = field(default_factory=list)
    resources: list[Item] = field(default_factory=list)
    hidden: bool = False

    def items(self):
        for m in self.modules:
            yield from m.items()

    def videos(self):
        return [i for i in self.items() if i.type == "video"]


@dataclass
class Library:
    roots: list[Root]
    mounted: dict[str, bool]
    courses: dict[str, Course]
    items: dict[str, Item]


# --------------------------------------------------------------------- scan

def _load_overrides() -> dict:
    try:
        return json.loads(OVERRIDES_PATH.read_text())
    except FileNotFoundError:
        return {}
    except Exception as e:  # noqa: BLE001
        print(f"[scanner] bad {OVERRIDES_PATH.name}: {e}", file=sys.stderr)
        return {}


def _walk_files(base: Path):
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for f in filenames:
            if f.startswith(".") or f.startswith("._"):
                continue
            yield Path(dirpath) / f


def _find_course_dir(rel_dir: tuple[str, ...]) -> tuple[str, ...]:
    d = rel_dir
    while d and is_module_name(d[-1]):
        d = d[:-1]
    return d


def scan(roots: list[Root] | None = None) -> Library:
    roots = roots or load_roots()
    overrides = _load_overrides()
    courses: dict[str, Course] = {}
    items: dict[str, Item] = {}
    mounted: dict[str, bool] = {}

    for root in roots:
        mounted[root.id] = root.path.is_dir()
        if not mounted[root.id]:
            continue

        files = list(_walk_files(root.path))
        rels = [f.relative_to(root.path) for f in files]
        stats: dict[Path, os.stat_result] = {}
        for f, r in zip(files, rels):
            try:
                stats[r] = f.stat()
            except OSError:
                pass

        # 1. which directories are courses?
        course_dirs: set[tuple[str, ...]] = set()
        for r in rels:
            if r.suffix.lower() in VIDEO_EXT:
                course_dirs.add(_find_course_dir(r.parent.parts))

        # 2. group every file under its (deepest) course dir
        captions_by_stem: dict[tuple[str, ...], dict[str, str]] = {}
        for r in rels:
            if r.suffix.lower() in CAPTION_EXT:
                stem = r.name.split(".")[0] if False else re.sub(r"(\.[a-z]{2}(-[A-Za-z]+)?)?\.vtt$", "", r.name, flags=re.I)
                captions_by_stem.setdefault(r.parent.parts, {})[stem] = r.as_posix()

        by_course: dict[tuple[str, ...], list[Path]] = {c: [] for c in course_dirs}
        for r in rels:
            ext = r.suffix.lower()
            if ext not in VIDEO_EXT and ext not in READING_EXT:
                continue
            parts = r.parent.parts
            owner = None
            for n in range(len(parts), -1, -1):
                if parts[:n] in by_course:
                    owner = parts[:n]
                    break
            if owner is None:
                continue
            by_course[owner].append(r)

        for cdir, cfiles in by_course.items():
            course = _build_course(root, cdir, cfiles, stats, captions_by_stem, rels)
            specs = overrides.get("specializations", {})
            raw_spec = course.specialization_raw
            if raw_spec and raw_spec in specs:
                course.specialization = specs[raw_spec].get("title", course.specialization)
                course.partner = specs[raw_spec].get("partner", course.partner)
            ov = overrides.get("courses", {}).get(f"{root.id}/{'/'.join(cdir)}")
            if ov:
                course.title = ov.get("title", course.title)
                course.partner = ov.get("partner", course.partner)
                course.specialization = ov.get("specialization", course.specialization)
                course.hidden = bool(ov.get("hidden", False))
            if course.hidden:
                continue
            courses[course.id] = course
            for it in list(course.items()) + course.resources:
                it.course_id = course.id
                items[it.id] = it
            for m in course.modules:
                for it in m.items():
                    it.module_id = m.id

    return Library(roots=roots, mounted=mounted, courses=courses, items=items)


def _make_item(root: Root, r: Path, stats, captions_by_stem) -> Item:
    ext = r.suffix.lower()
    st = stats.get(r)
    cap = None
    if ext in VIDEO_EXT:
        cap = captions_by_stem.get(r.parent.parts, {}).get(r.stem)
    return Item(
        id=short_id(root.id, r.as_posix()),
        type="video" if ext in VIDEO_EXT else "reading",
        title=clean_item_title(r.name),
        root=root.id,
        rel=r.as_posix(),
        ext=ext.lstrip("."),
        size=st.st_size if st else 0,
        mtime=st.st_mtime if st else 0,
        captions=cap,
    )


def _build_course(root: Root, cdir, cfiles, stats, captions_by_stem, all_rels) -> Course:
    n = len(cdir)
    # --- title / partner / specialization
    raw_name = cdir[-1] if cdir else root.name
    siblings = {r.parts[n - 1] for r in all_rels if n and len(r.parts) > n and r.parts[: n - 1] == cdir[:-1]}
    title_src = raw_name
    spec_idx = n - 2
    if n >= 2 and (len(siblings) == 1 or _GENERIC_DIR.match(raw_name)):
        title_src = cdir[-2]
        spec_idx = n - 3
    elif n == 1 and _GENERIC_DIR.match(raw_name):
        title_src = root.name
    title, partner = split_partner(title_src)
    specialization = None
    specialization_raw = cdir[spec_idx] if spec_idx >= 0 else None
    if spec_idx >= 0:
        specialization, sp_partner = split_partner(cdir[spec_idx])
        partner = partner or sp_partner

    course = Course(
        id=short_id(root.id, *cdir) if cdir else short_id(root.id, "."),
        root=root.id,
        root_name=root.name,
        rel="/".join(cdir),
        title=title,
        partner=partner,
        specialization=specialization,
        specialization_raw=specialization_raw,
    )

    # --- bucket files: module dir -> lesson dir -> files
    flat: list[Path] = []
    mods: dict[str, dict[str, list[Path]]] = {}
    for r in cfiles:
        sub = r.parent.parts[n:]
        mod_parts = []
        for p in sub:
            if is_module_name(p):
                mod_parts.append(p)
            else:
                break
        if not mod_parts:
            if not sub:
                flat.append(r)
            elif r.suffix.lower() in READING_EXT:
                course.resources.append(_make_item(root, r, stats, captions_by_stem))
            else:
                flat.append(r)
            continue
        mod = mod_parts[0]
        lesson = " / ".join(mod_parts[1:])
        mods.setdefault(mod, {}).setdefault(lesson, []).append(r)

    def sort_files(fs):
        return sorted(fs, key=lambda r: natural_key(r.as_posix().replace("_", " ")))

    # flat files directly in the course folder
    flat_videos = [r for r in sort_files(flat) if r.suffix.lower() in VIDEO_EXT]
    flat_readings = [r for r in sort_files(flat) if r.suffix.lower() not in VIDEO_EXT]
    if flat_videos:
        if not mods and len(flat_videos) > FLAT_CHUNK_THRESHOLD:
            for ci in range(0, len(flat_videos), FLAT_CHUNK):
                chunk = flat_videos[ci : ci + FLAT_CHUNK]
                mid = short_id(course.id, f"chunk{ci}")
                title = f"Lectures {ci + 1}–{ci + len(chunk)}"
                course.modules.append(
                    Module(mid, title, [Lesson(short_id(mid, ""), "", [_make_item(root, r, stats, captions_by_stem) for r in chunk])])
                )
        else:
            mid = short_id(course.id, "_flat")
            course.modules.append(
                Module(mid, "Course videos" if mods else "Lectures",
                       [Lesson(short_id(mid, ""), "", [_make_item(root, r, stats, captions_by_stem) for r in flat_videos])])
            )
    for r in flat_readings:
        course.resources.append(_make_item(root, r, stats, captions_by_stem))

    for mod in sorted(mods, key=natural_key):
        mid = short_id(course.id, mod)
        m = Module(mid, clean_dir_title(mod))
        for lesson in sorted(mods[mod], key=natural_key):
            fs = sort_files(mods[mod][lesson])
            ltitle = " / ".join(clean_dir_title(p) for p in lesson.split(" / ")) if lesson else ""
            m.lessons.append(Lesson(short_id(mid, lesson), ltitle, [_make_item(root, r, stats, captions_by_stem) for r in fs]))
        # modules that only contain readings are resources, not course material
        if any(i.type == "video" for i in m.items()):
            course.modules.append(m)
        else:
            course.resources.extend(m.items())

    course.resources.sort(key=lambda i: natural_key(i.rel))
    return course


# --------------------------------------------------------------------- cli

def _dump(lib: Library) -> None:
    total = 0
    for root in lib.roots:
        print(f"\n=== {root.name}  ({root.path})  mounted={lib.mounted.get(root.id)}")
        cs = sorted((c for c in lib.courses.values() if c.root == root.id), key=lambda c: natural_key((c.specialization or "") + c.title))
        for c in cs:
            vids = len(c.videos())
            total += vids
            reads = sum(1 for i in c.items() if i.type == "reading")
            spec = f"  [{c.specialization}]" if c.specialization else ""
            partner = f"  by {c.partner}" if c.partner else ""
            print(f"  - {c.title}{spec}{partner}: {len(c.modules)} modules, {vids} videos, {reads} readings, {len(c.resources)} resources  ({c.rel or '.'})")
            if "-v" in sys.argv:
                for m in c.modules:
                    print(f"      * {m.title}")
                    for l in m.lessons:
                        if l.title:
                            print(f"          > {l.title}")
                        for i in l.items:
                            cap = " [cc]" if i.captions else ""
                            print(f"            {i.type[0]} {i.title}{cap}")
    print(f"\nTotal videos: {total}, courses: {len(lib.courses)}")


if __name__ == "__main__":
    _dump(scan())
