const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID, randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');
const { EventEmitter } = require('node:events');
const WebSocket = require('ws');
const pythonSource = require('./python-backend.cjs');

const ALLOWED_ORIGINS = new Set(['http://localhost:3000', 'http://127.0.0.1:3000', 'app://localhost']);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); });
});

class Backend extends EventEmitter {
    constructor(root, options) {
        super();
        this.root = root;
        this.options = options;
        this.pending = new Map();
        this.approvals = new Set();
        this.closed = false;
    }
    async start() {
        const cliDir = this.options.cliDir;
        if (!cliDir || !fs.existsSync(path.join(cliDir, 'parallax', 'inference', 'codex.py'))) {
            throw new Error('Set PARALLAX_CLI_DIR to the parallax-cli-2 checkout with Codex support.');
        }
        const python = this.options.python || path.join(cliDir, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
        const port = await freePort();
        const token = randomBytes(32).toString('hex');
        this.process = spawn(python, ['-u', '-c', pythonSource], {
            cwd: this.root, windowsHide: true, detached: process.platform !== 'win32', stdio: ['pipe', 'pipe', 'pipe'],
            env: { ...process.env, PARALLAX_PROVIDER: 'codex', PARALLAX_CLI_DIR: cliDir,
                PARALLAX_WORKSPACE: this.root, PARALLAX_BACKEND_TOKEN: token, PARALLAX_BACKEND_PORT: String(port) },
        });
        let startupError;
        let output = '';
        const collect = data => { output = (output + data.toString()).slice(-6000); };
        this.process.stdout.on('data', collect);
        this.process.stderr.on('data', collect);
        this.process.on('error', error => { startupError = error; });
        this.process.on('exit', () => { this.closed = true; this.fail(new Error('Parallax backend stopped. Restart the test server.')); });
        const started = Date.now();
        while (Date.now() - started < 30000) {
            if (startupError) throw startupError;
            if (this.closed) throw new Error(`Python backend could not start: ${output}`);
            try {
                await new Promise((resolve, reject) => {
                    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws?token=${token}`);
                    const timer = setTimeout(() => { socket.terminate(); reject(new Error('Connection timeout')); }, 1000);
                    socket.once('error', error => { clearTimeout(timer); reject(error); });
                    socket.once('open', () => { clearTimeout(timer); this.socket = socket; resolve(); });
                });
                break;
            } catch { await delay(150); }
        }
        if (!this.socket) throw new Error(`Python backend did not become ready within 30 seconds: ${output}`);
        this.socket.on('message', raw => {
            let message;
            try { message = JSON.parse(raw.toString()); } catch { return; }
            if (message.id && this.pending.has(message.id)) {
                const pending = this.pending.get(message.id);
                this.pending.delete(message.id);
                clearTimeout(pending.timer);
                message.error ? pending.reject(new Error(message.error)) : pending.resolve(message.result);
            } else if (message.method) {
                if (message.method === 'tool.call' && message.params.requires_approval) this.approvals.add(message.params.request_id);
                if (message.method === 'tool.result') this.approvals.delete(message.params.request_id);
                this.emit('event', message);
            }
        });
        this.socket.on('close', () => { this.closed = true; this.fail(new Error('Parallax connection closed. Retry the request.')); });
        this.socket.on('error', () => this.fail(new Error('Parallax connection failed. Retry the request.')));
        this.snapshot = await this.request('snapshot.get');
        return this;
    }
    fail(error) {
        for (const pending of this.pending.values()) { clearTimeout(pending.timer); pending.reject(error); }
        this.pending.clear();
        this.emit('disconnected', error);
    }
    request(method, params = {}) {
        return new Promise((resolve, reject) => {
            if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return reject(new Error('Backend is disconnected. Restart the test server.'));
            const id = randomUUID();
            const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`Backend request timed out: ${method}`)); }, 15000);
            this.pending.set(id, { resolve, reject, timer });
            this.socket.send(JSON.stringify({ id, method, params }));
        });
    }
    approve(id, approve) {
        if (!this.approvals.has(id)) throw new Error('This approval request is no longer pending.');
        this.approvals.delete(id);
        this.process.stdin.write(JSON.stringify({ method: 'approve', id, approve }) + '\n');
    }
    close() {
        this.closed = true;
        this.socket?.close();
        if (this.process && this.process.exitCode === null) {
            this.process.stdin.end();
            if (process.platform === 'win32') spawn('taskkill', ['/pid', String(this.process.pid), '/T', '/F'], { windowsHide: true });
            else { try { process.kill(-this.process.pid, 'SIGTERM'); } catch {} }
            const child = this.process;
            const timer = setTimeout(() => { if (child.exitCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch {} } }, 2000);
            timer.unref();
        }
        this.fail(new Error('Backend closed.'));
    }
}

function blocksFromMessages(messages) {
    const blocks = [];
    const tools = [];
    for (const [index, message] of messages.entries()) {
        const id = `history-${index}`;
        if (message.type === 'user' || message.type === 'assistant') blocks.push({ type: message.type, id, text: message.content || '' });
        else if (message.type === 'tool_call') {
            const block = { type: 'tool-call', id, call: { id, name: message.toolName, args: message.toolArgs || {}, status: 'done' } };
            tools.push(block); blocks.push(block);
        } else if (message.type === 'tool_result') {
            const block = tools.find(tool => tool.call.name === message.toolName && tool.call.result === undefined);
            if (block) block.call.result = message.error || message.content;
        }
    }
    return blocks;
}

function createBridge(options = {}) {
    const config = {
        cliDir: process.env.PARALLAX_CLI_DIR,
        python: process.env.PARALLAX_PYTHON,
        root: process.env.PARALLAX_WORKSPACE || process.cwd(),
        stateDir: process.env.PARALLAX_STATE_DIR || path.join(os.homedir(), '.parallax'),
        ...options,
    };
    const indexPath = path.join(config.stateDir, 'desktop-sessions.json');
    let sessionRoots = {};
    let sessionModes = {};
    try {
        const saved = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
        sessionRoots = saved.roots || saved; // Read the first test bridge's root-only index.
        sessionModes = saved.modes || {};
    } catch {}
    const backends = new Map();
    let activeRoot = fs.realpathSync(config.root);
    let activeStream = null;
    let closing = false;
    let preparing = false;
    const saveIndex = () => {
        fs.mkdirSync(config.stateDir, { recursive: true });
        fs.writeFileSync(indexPath, JSON.stringify({ roots: sessionRoots, modes: sessionModes }), { mode: 0o600 });
    };
    async function backendFor(root = activeRoot) {
        root = fs.realpathSync(root);
        if (!fs.statSync(root).isDirectory()) throw new Error('Choose an existing workspace directory.');
        let promise = backends.get(root);
        if (!promise) {
            const backend = new (config.BackendClass || Backend)(root, config);
            promise = backend.start().catch(error => { backend.close(); backends.delete(root); throw error; });
            backends.set(root, promise);
        }
        const backend = await promise;
        if (closing) { backend.close(); throw new Error('Bridge is shutting down.'); }
        if (backend.closed) { backends.delete(root); return backendFor(root); }
        return backend;
    }
    function remember(id, root) { sessionRoots[id] = root; saveIndex(); }
    const json = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    async function body(req) {
        let input = '';
        for await (const chunk of req) {
            input += chunk;
            if (input.length > 2 * 1024 * 1024) throw new Error('Request is too large.');
        }
        return input ? JSON.parse(input) : {};
    }
    const server = http.createServer(async (req, res) => {
        const origin = req.headers.origin;
        const host = req.headers.host || '';
        // Validate Host as well as Origin to stop DNS rebinding and cross-site calls.
        if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || (origin && !ALLOWED_ORIGINS.has(origin))) return json(res, 403, { error: 'Origin is not allowed.' });
        if (origin) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Vary', 'Origin');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        }
        if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
        if ((req.method !== 'GET' || req.url.startsWith('/history/')) && !ALLOWED_ORIGINS.has(origin)) return json(res, 403, { error: 'A trusted desktop origin is required.' });
        const url = new URL(req.url, 'http://localhost');
        let ownsPreparation = false;
        try {
            if (req.method === 'GET' && url.pathname === '/ping') {
                const backend = await backendFor();
                const list = await backend.request('thread.list');
                const id = list.active_thread_id || list.threads[0]?.id || (await backend.request('thread.create')).thread.id;
                remember(id, backend.root);
                return json(res, 200, { sessionId: id, cwd: backend.root, provider: 'codex' });
            }
            if (req.method === 'GET' && url.pathname === '/models') return json(res, 200, [{ id: 'codex:default', label: 'Codex default', provider: 'openai', group: 'Codex' }]);
            if (req.method === 'GET' && url.pathname === '/sessions') {
                const roots = new Set([activeRoot, ...Object.values(sessionRoots)]);
                const sessions = [];
                for (const root of roots) {
                    // A deleted/unmounted workspace must not hide the others.
                    if (!fs.existsSync(root)) continue;
                    const backend = await backendFor(root);
                    const { threads } = await backend.request('thread.list');
                    for (const thread of threads) {
                        sessionRoots[thread.id] = backend.root;
                        sessions.push({ id: thread.id, mtime: Number(thread.updated_at) * 1000, messageCount: thread.message_count, displayName: thread.title, cwd: backend.root });
                    }
                }
                sessions.sort((a, b) => b.mtime - a.mtime);
                saveIndex();
                return json(res, 200, sessions);
            }
            if (req.method === 'POST' && url.pathname === '/sessions') {
                if (activeStream || preparing) return json(res, 409, { error: 'Stop the current response before changing workspaces.' });
                const data = await body(req);
                const backend = await backendFor(data.cwd || activeRoot);
                const { thread } = await backend.request('thread.create');
                activeRoot = backend.root;
                remember(thread.id, backend.root);
                return json(res, 200, { sessionId: thread.id, cwd: backend.root });
            }
            if (req.method === 'GET' && url.pathname.startsWith('/history/')) {
                if (activeStream || preparing) return json(res, 409, { error: 'Stop the current response before switching sessions.' });
                const id = decodeURIComponent(url.pathname.slice('/history/'.length));
                const backend = await backendFor(sessionRoots[id] || activeRoot);
                const result = await backend.request('thread.switch', { thread_id: id });
                activeRoot = backend.root; remember(id, backend.root);
                return json(res, 200, { blocks: blocksFromMessages(result.messages || []), mode: sessionModes[id] || 'agent', todos: [], cwd: backend.root });
            }
            if (req.method === 'DELETE' && /^\/sessions\/[^/]+$/.test(url.pathname)) {
                const id = decodeURIComponent(url.pathname.split('/')[2]);
                if (activeStream || preparing) return json(res, 409, { error: 'Stop the current response before deleting a session.' });
                const backend = await backendFor(sessionRoots[id] || activeRoot);
                await backend.request('thread.delete', { thread_id: id });
                delete sessionRoots[id]; delete sessionModes[id]; saveIndex(); return json(res, 200, { ok: true });
            }
            if (req.method === 'POST' && url.pathname === '/confirm') {
                const data = await body(req);
                if (!activeStream) throw new Error('There is no active response awaiting approval.');
                activeStream.backend.approve(data.toolCallId, data.approve === true);
                return json(res, 200, { ok: true });
            }
            if (req.method === 'POST' && url.pathname === '/cancel') {
                const data = await body(req);
                if (preparing && (!data.sessionId || !preparing.id || data.sessionId === preparing.id)) preparing.cancelled = true;
                if (activeStream && (!data.sessionId || data.sessionId === activeStream.id)) activeStream.cancel();
                return json(res, 200, { ok: true });
            }
            if (req.method === 'POST' && url.pathname === '/prompt') {
                if (activeStream || preparing) return json(res, 409, { error: 'Another response is active. Stop it before sending a message.' });
                preparing = { id: null, cancelled: false }; ownsPreparation = true;
                const preparation = preparing;
                res.on('close', () => { preparation.cancelled = true; });
                const data = await body(req);
                if (typeof data.prompt !== 'string' || !data.prompt.trim() || typeof data.sessionId !== 'string') throw new Error('A prompt and session ID are required.');
                preparation.id = data.sessionId;
                const backend = await backendFor(data.cwd || sessionRoots[data.sessionId] || activeRoot);
                remember(data.sessionId, backend.root); activeRoot = backend.root;
                await backend.request('thread.switch', { thread_id: data.sessionId });
                await backend.request('agent.set', { agent_id: data.mode === 'plan' ? 'planner' : 'chat' });
                // The server advertises legacy Gemini models; never pass one to Codex.
                if (data.model && data.model !== 'codex:default') throw new Error('Select Codex default to use your Codex CLI model configuration.');
                sessionModes[data.sessionId] = data.mode === 'plan' ? 'plan' : 'agent'; saveIndex();
                if (res.destroyed) return;
                if (preparation.cancelled) {
                    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
                    return res.end('data: {"type":"done","cancelled":true}\n\n');
                }
                let textId = randomUUID();
                const send = event => { if (!res.destroyed && !res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`); };
                const finish = () => { backend.removeListener('event', listener); backend.removeListener('disconnected', disconnected); if (activeStream?.response === res) activeStream = null; res.end(); };
                const cancel = () => { send({ type: 'done', cancelled: true }); finish(); backends.delete(backend.root); backend.close(); };
                const disconnected = error => { send({ type: 'error', message: error.message }); finish(); };
                const listener = event => {
                    const p = event.params || {};
                    if (p.thread_id && p.thread_id !== data.sessionId) return;
                    if (event.method === 'chat.chunk' && !p.is_thinking) send({ type: 'text-delta', id: textId, text: p.delta });
                    else if (event.method === 'tool.call') send({ type: 'tool-call', id: p.request_id, name: p.tool_name, input: p.tool_args, awaitConfirm: p.requires_approval === true });
                    else if (event.method === 'tool.result') {
                        send({ type: 'tool-result', id: p.request_id, output: p.error || p.result });
                        textId = randomUUID();
                    }
                    else if (event.method === 'chat.done') { send({ type: 'done' }); finish(); }
                    else if (event.method === 'chat.error') { send({ type: 'error', message: p.error }); finish(); }
                };
                res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
                res.flushHeaders();
                activeStream = { id: data.sessionId, response: res, backend, cancel };
                backend.on('event', listener); backend.on('disconnected', disconnected);
                res.on('close', () => { if (activeStream?.response === res) cancel(); });
                try { await backend.request('chat.send', { message: data.prompt, thread_id: data.sessionId }); }
                catch (error) { disconnected(error); }
                return;
            }
            return json(res, 404, { error: 'This action is not available in the Codex desktop bridge.' });
        } catch (error) {
            if (!res.headersSent) json(res, 400, { error: error.message });
            else res.end();
        } finally {
            if (ownsPreparation) preparing = false;
        }
    });
    return {
        async listen(port = Number(process.env.PORT || 3555)) {
            // Reserve the bridge port before starting any child processes.
            await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
            try { await backendFor(); } catch (error) { await this.close(); throw error; }
            return server.address();
        },
        async close() {
            closing = true;
            activeStream?.cancel();
            for (const promise of backends.values()) { const backend = await promise.catch(() => null); backend?.close(); }
            backends.clear();
            server.closeAllConnections();
            await new Promise(resolve => server.close(resolve));
        },
    };
}

module.exports = { createBridge, Backend, blocksFromMessages };
if (require.main === module) {
    const bridge = createBridge();
    bridge.listen().then(address => console.log(`Parallax Codex bridge ready at http://localhost:${address.port}`)).catch(error => { console.error(error.message); process.exitCode = 1; });
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => bridge.close().then(() => process.exit(0)));
}
