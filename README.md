# Parallax Desktop

This is the front-end for the Parallax AI agent. It hooks into the local `parallax-cli` daemon to show you exactly what your agent is thinking and doing in real time.

We built this because terminal output gets messy when agents start executing huge file diffs and deep reasoning chains. The web UI gives you collapsible reasoning blocks, side-by-side file patching, and session management, all wrapped in a brutalist, data-first aesthetic.

## Testing with the Codex CLI

The desktop app can connect to the Python `parallax-cli-2` backend, including
its Codex provider. Use the CLI checkout containing the Codex support changes.
The older TypeScript `parallax-cli` daemon is not used by this development path.

You need Node.js 22+, pnpm, Python 3.11+, and Codex CLI 0.180.0 or newer.
Sign in once with `codex login`. Install the Python CLI's dependencies in its
own virtual environment:

```sh
cd /path/to/parallax-cli-2
uv venv
uv pip install -e .
```

Then, from this desktop checkout:

```sh
pnpm install --frozen-lockfile
export PARALLAX_CLI_DIR=/path/to/parallax-cli-2
export PARALLAX_PROVIDER=codex
pnpm dev:web
```

Open `http://localhost:3000` to test the desktop interface in a browser.
`pnpm dev:web` starts both the web app and the desktop bridge on loopback.
For the Electron window, run `pnpm dev` with the same environment instead.
`PARALLAX_PYTHON` can override the Python executable; by default the bridge uses
the CLI checkout's `.venv/bin/python` (`.venv/Scripts/python.exe` on Windows).
The `codex` executable must be on `PATH`.

The bridge keeps the Python server's authentication token outside the renderer.
Tools that can change files or run commands ask for approval before execution.
Stop cancels the active turn. Saved threads stay in the selected workspace's
Parallax storage. In a browser, Open asks for an absolute folder path; Electron
uses the native folder picker.

The model picker uses Codex's configured default rather than the old Gemini
model list. Packaged installers still need a separate Python runtime distribution;
this setup is for development and local testing.

## What's actually in here

- **Live Reasoning:** The agent's thought process streams in real-time, tucked into collapsible blocks so it doesn't blow up your chat history.
- **Diff Viewer:** If the agent rewrites a file, you get an inline patch viewer. You can see exact line additions and deletions before approving the tool call.
- **YOLO Mode:** A toggle for when you trust the agent enough to let it run file operations completely headless.
- **Icon Routing:** Every tool call gets its own specific Phosphor icon, so a web search looks visually distinct from a system command or a file edit.

## Architecture

It's a Next.js 16 app. We use React 19, Tailwind CSS, and a custom SSE parser to handle the raw stream from the CLI. You don't need to configure a database—the UI pulls session history straight from your local Parallax workspace files.
