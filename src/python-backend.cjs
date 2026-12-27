// Desktop-only integration hooks; the CLI checkout remains unchanged.
module.exports = String.raw`
import asyncio, json, os, sys, threading, signal
from pathlib import Path
sys.path.insert(0, os.environ['PARALLAX_CLI_DIR'])
from parallax.cli import _load_workspace, _load_agent, _load_vertex
from parallax import server
from parallax.modes.chat_mode import ToolDispatcher

workspace = _load_workspace(os.environ['PARALLAX_WORKSPACE'])
agent = _load_agent(workspace, 'chat', None)
client = _load_vertex(workspace)
if type(client).__name__ != 'CodexClient':
    raise RuntimeError('Desktop testing requires the Codex-enabled CLI checkout')

# The CLI server currently executes tools immediately. Gate side-effecting
# tools here, before dispatch, until the desktop explicitly approves them.
READ_TOOLS = {'file_read', 'grep_files', 'tree', 'diff_read', 'symbol_lookup', 'codebase_search'}
pending = {}
original_send = server._send_event
original_dispatch = ToolDispatcher.dispatch

async def send_event(ws, event):
    if event.method == server.Events.TOOL_CALL:
        params = event.params
        needs_approval = params['tool_name'] not in READ_TOOLS
        params['requires_approval'] = needs_approval
        if needs_approval:
            pending[params['request_id']] = {'event': threading.Event(), 'accepted': False, 'name': params['tool_name']}
    await original_send(ws, event)


def dispatch(self, name, args):
    if name not in READ_TOOLS:
        entry = next(((key, item) for key, item in pending.items() if item['name'] == name), None)
        if entry is None:
            return 'Tool error: desktop approval unavailable; tool was not executed'
        key, item = entry
        accepted = item['event'].wait(300) and item['accepted']
        pending.pop(key, None)
        if not accepted:
            return 'Tool error: user declined or cancelled this tool; tool was not executed'
    return original_dispatch(self, name, args)


def controls():
    for line in sys.stdin:
        try:
            message = json.loads(line)
            if message.get('method') == 'approve':
                item = pending.get(message.get('id'))
                if item:
                    item['accepted'] = message.get('approve') is True
                    item['event'].set()
            elif message.get('method') == 'cancel':
                for item in list(pending.values()):
                    item['event'].set()
        except Exception:
            pass
    # Parent disconnected. No pending operation may continue unattended.
    shutdown()

def shutdown(*_):
    for item in list(pending.values()):
        item['event'].set()
    client.close()
    os._exit(0)

signal.signal(signal.SIGTERM, shutdown)
signal.signal(signal.SIGINT, shutdown)
server._send_event = send_event
ToolDispatcher.dispatch = dispatch
threading.Thread(target=controls, daemon=True).start()
app = server.create_app(workspace, agent, client, os.environ['PARALLAX_BACKEND_TOKEN'])
import uvicorn
uvicorn.run(app, host='127.0.0.1', port=int(os.environ['PARALLAX_BACKEND_PORT']), log_level='warning')
`;
