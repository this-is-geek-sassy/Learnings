"""Lecturo — FastAPI backend: catalog, media streaming, progress, SPA hosting."""
from __future__ import annotations

import mimetypes
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import db
from .config import COMPLETE_FRACTION, FRONTEND_DIST, load_roots
from .media import Durations, thumbnail
from .scanner import Course, Item, Library, scan

mimetypes.add_type("video/x-matroska", ".mkv")
mimetypes.add_type("video/mp4", ".m4v")
mimetypes.add_type("text/vtt", ".vtt")

ROOTS = {r.id: r for r in load_roots()}
durations = Durations()
_lib_lock = threading.Lock()
lib: Library = Library(roots=list(ROOTS.values()), mounted={}, courses={}, items={})


def resolve(item: Item) -> Path:
    return ROOTS[item.root].path / item.rel


def rescan() -> Library:
    global lib
    new = scan(list(ROOTS.values()))
    with _lib_lock:
        lib = new
    durations.probe_all(list(new.items.values()), resolve)
    return new


@asynccontextmanager
async def lifespan(_app: FastAPI):
    rescan()
    yield


app = FastAPI(title="Lecturo", lifespan=lifespan)


# ------------------------------------------------------------------ helpers

def _item_progress(item: Item, prog: dict[str, dict]) -> dict:
    p = prog.get(item.id)
    dur = durations.get(item) if item.type == "video" else None
    if not p:
        return {"completed": False, "fraction": 0.0, "position": 0.0, "updatedAt": None}
    d = p["duration"] or dur or 0
    return {
        "completed": p["completed"],
        "fraction": min(1.0, p["watched"] / d) if d else (1.0 if p["completed"] else 0.0),
        "position": p["position"],
        "updatedAt": p["updatedAt"],
    }


def _course_summary(c: Course, prog: dict[str, dict]) -> dict:
    items = list(c.items())
    videos = [i for i in items if i.type == "video"]
    total_secs = sum(durations.get(v) or 0 for v in videos)
    done = [i for i in items if prog.get(i.id, {}).get("completed")]
    touched = [(prog[i.id]["updatedAt"], i) for i in items if i.id in prog]
    last = max(touched, key=lambda t: t[0])[1] if touched else None
    # Resume target: the last item touched if it is unfinished, otherwise the next unfinished one
    resume = None
    if last is not None:
        idx = items.index(last)
        if not prog[last.id]["completed"]:
            resume = last
        else:
            resume = next((i for i in items[idx + 1 :] if not prog.get(i.id, {}).get("completed")), None)
            resume = resume or next((i for i in items if not prog.get(i.id, {}).get("completed")), None)
    else:
        resume = items[0] if items else None
    return {
        "id": c.id,
        "title": c.title,
        "partner": c.partner or c.root_name,
        "specialization": c.specialization,
        "provider": c.root,
        "providerName": c.root_name,
        "thumb": f"/api/thumb/{c.id}",
        "modules": len(c.modules),
        "videos": len(videos),
        "readings": len(items) - len(videos),
        "items": len(items),
        "completedItems": len(done),
        "completedVideos": sum(1 for v in videos if prog.get(v.id, {}).get("completed")),
        "totalSeconds": total_secs,
        "progress": (len(done) / len(items)) if items else 0,
        "lastAccessed": max((t[0] for t in touched), default=None),
        "resumeItemId": resume.id if resume else None,
        "resumeItemType": resume.type if resume else None,
        "resumeItemTitle": resume.title if resume else None,
        "started": bool(touched),
    }


def _get_item(item_id: str) -> Item:
    it = lib.items.get(item_id)
    if not it:
        raise HTTPException(404, "Unknown item")
    return it


# ------------------------------------------------------------------ catalog

@app.get("/api/catalog")
def catalog():
    prog = db.all_progress()
    providers = []
    for r in lib.roots:
        cs = [c for c in lib.courses.values() if c.root == r.id]
        cs.sort(key=lambda c: ((c.specialization or "~").lower(), c.title.lower()))
        providers.append({
            "id": r.id,
            "name": r.name,
            "mounted": lib.mounted.get(r.id, False),
            "courses": [_course_summary(c, prog) for c in cs],
        })
    return {
        "providers": providers,
        "mounted": any(lib.mounted.values()),
        "durationsPending": durations.pending,
        "completeFraction": COMPLETE_FRACTION,
    }


@app.get("/api/courses/{course_id}")
def course_detail(course_id: str):
    c = lib.courses.get(course_id)
    if not c:
        raise HTTPException(404, "Unknown course")
    prog = db.all_progress()

    def item_json(i: Item) -> dict:
        d = i.public(durations.get(i) if i.type == "video" else None)
        d["progress"] = _item_progress(i, prog)
        d["moduleId"] = i.module_id
        return d

    modules = []
    for n, m in enumerate(c.modules, 1):
        lessons = [{"id": l.id, "title": l.title, "items": [item_json(i) for i in l.items]} for l in m.lessons]
        its = list(m.items())
        modules.append({
            "id": m.id,
            "index": n,
            "title": m.title,
            "lessons": lessons,
            "items": len(its),
            "completedItems": sum(1 for i in its if prog.get(i.id, {}).get("completed")),
            "totalSeconds": sum(durations.get(i) or 0 for i in its if i.type == "video"),
        })
    return {
        **_course_summary(c, prog),
        "moduleList": modules,
        "resources": [item_json(i) for i in c.resources],
    }


@app.get("/api/search")
def search(q: str = ""):
    q = q.strip().lower()
    if len(q) < 2:
        return {"courses": [], "items": []}
    prog = db.all_progress()
    courses = [_course_summary(c, prog) for c in lib.courses.values()
               if q in c.title.lower() or q in (c.specialization or "").lower() or q in (c.partner or "").lower()]
    items = []
    for i in lib.items.values():
        if q in i.title.lower():
            c = lib.courses[i.course_id]
            items.append({"id": i.id, "type": i.type, "title": i.title, "courseId": c.id, "courseTitle": c.title,
                          "duration": durations.get(i), "completed": prog.get(i.id, {}).get("completed", False)})
            if len(items) >= 60:
                break
    return {"courses": courses, "items": items}


@app.post("/api/rescan")
def do_rescan():
    new = rescan()
    return {"courses": len(new.courses), "items": len(new.items), "mounted": new.mounted}


@app.post("/api/courses/{course_id}/reset")
def reset_course(course_id: str):
    db.reset_course(course_id)
    return {"ok": True}


# ------------------------------------------------------------------ progress

class ProgressIn(BaseModel):
    position: float = 0
    duration: float = 0
    ranges: list[list[float]] = []


class CompleteIn(BaseModel):
    completed: bool = True


@app.get("/api/progress/{item_id}")
def get_progress(item_id: str):
    _get_item(item_id)
    return db.get(item_id) or {"itemId": item_id, "position": 0, "ranges": [], "watched": 0, "completed": False}


@app.api_route("/api/progress/{item_id}", methods=["PUT", "POST"])
async def put_progress(item_id: str, request: Request):
    it = _get_item(item_id)
    # sendBeacon posts text/plain, so parse the body ourselves
    body = ProgressIn.model_validate_json(await request.body())
    p = db.update(item_id, it.course_id, body.position, body.duration, body.ranges)
    return p


@app.post("/api/progress/{item_id}/complete")
def mark_complete(item_id: str, body: CompleteIn):
    it = _get_item(item_id)
    return db.set_completed(item_id, it.course_id, body.completed)


class NoteIn(BaseModel):
    body: str


@app.get("/api/notes/{item_id}")
def get_note(item_id: str):
    return {"body": db.get_note(item_id)}


@app.put("/api/notes/{item_id}")
def put_note(item_id: str, note: NoteIn):
    _get_item(item_id)
    db.set_note(item_id, note.body)
    return {"ok": True}


# ------------------------------------------------------------------ files

@app.get("/api/thumb/{course_id}")
def course_thumb(course_id: str):
    c = lib.courses.get(course_id)
    if not c:
        raise HTTPException(404)
    vids = c.videos()
    if not vids:
        raise HTTPException(404)
    out = thumbnail(c.id, resolve(vids[0]), durations.get(vids[0]))
    if not out:
        raise HTTPException(404)
    return FileResponse(out, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=604800"})


@app.get("/api/raw/{root_id}/{rel:path}")
def raw_file(root_id: str, rel: str):
    root = ROOTS.get(root_id)
    if not root:
        raise HTTPException(404)
    base = root.path.resolve()
    target = (base / rel).resolve()
    if base not in target.parents or not target.is_file():
        raise HTTPException(404)
    mt, _ = mimetypes.guess_type(target.name)
    if target.suffix.lower() in {".txt", ".md"}:
        mt = "text/plain; charset=utf-8"
    return FileResponse(target, media_type=mt or "application/octet-stream", content_disposition_type="inline")


# ------------------------------------------------------------------ SPA

if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def spa(full_path: str):
    if full_path.startswith("api/"):
        return JSONResponse({"detail": "Not found"}, status_code=404)
    f = FRONTEND_DIST / full_path
    if full_path and f.is_file() and FRONTEND_DIST in f.resolve().parents:
        return FileResponse(f)
    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return FileResponse(index, headers={"Cache-Control": "no-cache"})
    return Response("Frontend not built. Run ./run.sh (or: cd frontend && corepack pnpm build)", media_type="text/plain")
