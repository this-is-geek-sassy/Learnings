# Lecturo

A Coursera-style web app for watching your own lecture videos. It runs on your machine and reads videos straight from your folders.

It scans the course folders, turns them into courses, modules and lessons, and tracks your progress. A lecture gets a green tick once you have **actually watched 90%** of it. Skipping ahead by seeking does not count.

## Run

```bash
./run.sh
```

This opens http://127.0.0.1:8765. The first run builds the frontend (pnpm through corepack) and probes video durations in the background.

Requirements: Python ≥ 3.11 with `uv`, Node ≥ 18 (corepack), and `ffmpeg`/`ffprobe`.

Video plays natively in the browser. The `.mkv` files are H.264/AAC, so use Chrome or Chromium.

## Course folders

The defaults are set in `backend/config.py`:

| Library    | Path                                       |
|------------|--------------------------------------------|
| FOML       | `/run/media/andromeda/Expansion/FOML`       |
| Coursera   | `/run/media/andromeda/Expansion/Coursera`   |
| GO Classes | `/run/media/andromeda/Expansion/go_classes` |

To use different folders:

```bash
LECTURO_ROOTS="FOML=/path/a;Coursera=/path/b;GO Classes=/path/c" ./run.sh
```

If the drive is not mounted, the app shows a banner. Mount it, then press **Rescan library** at the bottom of the home page.

### How folders become courses

* A folder whose name looks like a module (`01 - Week 1…`, `2. Case Study`, `Week 3`) is treated as a **module** or **lesson**. The first folder above it whose name doesn't look like that is the **course**.
* Flat folders with many videos are split into modules of 10 lectures.
* A `.vtt` file next to a video becomes its captions and interactive transcript.
* PDF, HTML and TXT files inside a lesson become **readings**. Folders that contain only notes become the course's **Resources**.

To check what was detected:

```bash
uv run python -m backend.scanner --dump        # add -v for every module/lecture
```

### Renaming or hiding a course

Edit `courses.override.json`. Keys are `<library-id>/<course folder relative to the library>`:

```json
{ "courses": { "go-classes/goclasses-cn/GO CN": { "title": "Computer Networks", "partner": "GO Classes", "hidden": false } } }
```

Then press **Rescan library**, or restart the app.

## Progress data

Progress and notes are stored in `data/progress.sqlite`. Durations and thumbnails are cached in `data/`. Progress is keyed by each file's path inside its library, so it survives remounts and rescans. Renaming a video file resets that one video's progress.

## Player shortcuts

| Key | Action |
|---|---|
| `Space` / `K` | Play/pause |
| `J` / `L` | Back/forward 10 s |
| `←` / `→` | Back/forward 5 s |
| `<` / `>` | Slower/faster |
| `C` | Captions |
| `F` | Fullscreen |
| `M` | Mute |

## Development

```bash
uv run uvicorn backend.main:app --reload --port 8765   # API
cd frontend && corepack pnpm dev                       # http://localhost:5173 (proxies /api)
```
