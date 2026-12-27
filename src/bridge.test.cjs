const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createBridge, blocksFromMessages } = require('./bridge.cjs');
const origin = { Origin: 'http://localhost:3000', 'Content-Type': 'application/json' };

class FakeBackend extends EventEmitter {
    constructor(root) { super(); this.root = root; this.threads = []; this.closed = false; this.approved = []; }
    async start() { return this; }
    async request(method, params = {}) {
        if (method === 'thread.list') return { threads: this.threads, active_thread_id: this.active };
        if (method === 'thread.create') { const thread = { id: `thread-${FakeBackend.next++}`, title: 'New thread', message_count: 0, updated_at: '1' }; this.threads.push(thread); this.active = thread.id; return { thread }; }
        if (method === 'thread.switch') { this.active = params.thread_id; return { messages: [{ type: 'user', content: 'Hello' }, { type: 'assistant', content: 'Hi' }] }; }
        if (method === 'thread.delete') { this.threads = this.threads.filter(t => t.id !== params.thread_id); return {}; }
        if (method === 'chat.send') {
            setTimeout(() => {
                this.emit('event', { method: 'chat.chunk', params: { thread_id: params.thread_id, delta: 'Before tool.' } });
                this.emit('event', { method: 'tool.call', params: { thread_id: params.thread_id, request_id: 'approval-1', tool_name: 'create_file', tool_args: { path: 'new.txt' }, requires_approval: true } });
            }, 10);
            return {};
        }
        return {};
    }
    approve(id, approve) {
        this.approved.push({ id, approve });
        this.emit('event', { method: 'tool.result', params: { thread_id: this.active, request_id: id, result: approve ? 'written' : 'declined' } });
        this.emit('event', { method: 'chat.chunk', params: { thread_id: this.active, delta: 'Finished.' } });
        this.emit('event', { method: 'chat.done', params: { thread_id: this.active } });
    }
    close() { this.closed = true; this.emit('disconnected', new Error('closed')); }
}
FakeBackend.next = 1;

async function fixture(t) {
    const stateDir = mkdtempSync(path.join(tmpdir(), 'parallax-bridge-'));
    const bridge = createBridge({ root: process.cwd(), stateDir, BackendClass: FakeBackend });
    const address = await bridge.listen(0);
    const url = `http://127.0.0.1:${address.port}`;
    t.after(async () => { await bridge.close(); rmSync(stateDir, { recursive: true, force: true }); });
    const request = async (route, data, method = data ? 'POST' : 'GET') => fetch(url + route, { method, headers: origin, body: data ? JSON.stringify(data) : undefined });
    return { bridge, url, request };
}

test('bridge limits origins and exposes no backend credentials', async t => {
    const { url, request } = await fixture(t);
    const ping = await (await request('/ping')).json();
    assert.ok(ping.sessionId); assert.equal(ping.provider, 'codex'); assert.equal(ping.token, undefined);
    assert.equal((await fetch(url + '/prompt', { method: 'POST', headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await fetch(url + '/sessions', { method: 'POST' })).status, 403);
    const badHost = await new Promise(resolve => { require('node:http').get(url + '/ping', { headers: { Host: 'evil.example' } }, response => { response.resume(); resolve(response.statusCode); }); });
    assert.equal(badHost, 403);
    const models = await (await request('/models')).json();
    assert.deepEqual(models.map(m => m.id), ['codex:default']);
});

test('SSE maps tools and requires an explicit approval decision', async t => {
    const { request } = await fixture(t);
    const { sessionId } = await (await request('/ping')).json();
    const response = await request('/prompt', { sessionId, prompt: 'write a file', model: 'codex:default', mode: 'plan' });
    const reader = response.body.getReader();
    const first = new TextDecoder().decode((await reader.read()).value);
    assert.match(first, /"awaitConfirm":true/);
    assert.match(first, /"id":"approval-1"/);
    assert.equal((await request('/prompt', { sessionId, prompt: 'second' })).status, 409);
    assert.equal((await request('/confirm', { toolCallId: 'approval-1', approve: false })).status, 200);
    let rest = '';
    while (true) { const chunk = await reader.read(); if (chunk.done) break; rest += new TextDecoder().decode(chunk.value); }
    assert.match(rest, /declined/); assert.match(rest, /text-delta/); assert.match(rest, /"type":"done"/);
    const events = (first + rest).split('\n').filter(line => line.startsWith('data: ')).map(line => JSON.parse(line.slice(6)));
    const text = events.filter(event => event.type === 'text-delta');
    assert.equal(text.length, 2);
    assert.notEqual(text[0].id, text[1].id, 'assistant text after a tool must render after its result');
    assert.equal((await (await request(`/history/${sessionId}`)).json()).mode, 'plan');
});

test('new sessions, history and deletion map to native threads', async t => {
    const { request } = await fixture(t);
    const { sessionId } = await (await request('/sessions', {})).json();
    const history = await (await request(`/history/${sessionId}`)).json();
    assert.deepEqual(history.blocks.map(block => block.text), ['Hello', 'Hi']);
    assert.equal((await (await request('/sessions')).json()).length, 1);
    assert.equal((await request(`/sessions/${sessionId}`, undefined, 'DELETE')).status, 200);
    assert.equal((await (await request('/sessions')).json()).length, 0);
});

test('Python approval gate rejects side effects before invoking dispatcher', () => {
    // Execute the exact gate code with a counted dispatcher, independent of inference.
    const source = require('./python-backend.cjs');
    const start = source.indexOf('READ_TOOLS =');
    const end = source.indexOf('\ndef controls():');
    const code = `import asyncio, threading\nfrom types import SimpleNamespace\ncount = 0\nclass Dispatcher:\n def dispatch(self, name, args):\n  global count\n  count += 1\n  return 'executed'\nToolDispatcher = Dispatcher\nasync def noop(ws, event): pass\nserver = SimpleNamespace(_send_event=noop, Events=SimpleNamespace(TOOL_CALL='tool.call'))\n${source.slice(start, end)}\nitem = {'event': threading.Event(), 'accepted': False, 'name': 'create_file'}\npending['rejected'] = item\nitem['event'].set()\nassert 'not executed' in dispatch(Dispatcher(), 'create_file', {})\nassert count == 0\nitem = {'event': threading.Event(), 'accepted': True, 'name': 'create_file'}\npending['accepted'] = item\nitem['event'].set()\nassert dispatch(Dispatcher(), 'create_file', {}) == 'executed'\nassert count == 1\nassert dispatch(Dispatcher(), 'file_read', {}) == 'executed'\nassert count == 2\n`;
    const result = spawnSync(process.env.PARALLAX_PYTHON || 'python3', ['-c', code], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
});

test('history keeps tool results attached to their call', () => {
    const blocks = blocksFromMessages([{ type: 'tool_call', toolName: 'tree', toolArgs: {} }, { type: 'tool_result', toolName: 'tree', content: 'files' }]);
    assert.equal(blocks[0].call.result, 'files');
});

test('sessions remain visible after opening a second workspace', async t => {
    const { request } = await fixture(t);
    const first = await (await request('/sessions', {})).json();
    const otherRoot = mkdtempSync(path.join(tmpdir(), 'parallax-other-workspace-'));
    t.after(() => rmSync(otherRoot, { recursive: true, force: true }));
    const second = await (await request('/sessions', { cwd: otherRoot })).json();
    const sessions = await (await request('/sessions')).json();
    assert.deepEqual(new Set(sessions.map(session => session.id)), new Set([first.sessionId, second.sessionId]));
    const restored = await (await request(`/history/${first.sessionId}`)).json();
    assert.equal(restored.cwd, first.cwd);
});

test('concurrent prompts are rejected while backend preparation is pending', async t => {
    const stateDir = mkdtempSync(path.join(tmpdir(), 'parallax-race-'));
    let release;
    class SlowBackend extends FakeBackend {
        async request(method, params) {
            if (method === 'thread.switch') await new Promise(resolve => { release = resolve; });
            return super.request(method, params);
        }
    }
    const bridge = createBridge({ root: process.cwd(), stateDir, BackendClass: SlowBackend });
    const address = await bridge.listen(0);
    t.after(async () => { await bridge.close(); rmSync(stateDir, { recursive: true, force: true }); });
    const url = `http://127.0.0.1:${address.port}`;
    const first = fetch(url + '/prompt', { method: 'POST', headers: origin, body: JSON.stringify({ sessionId: 'race', prompt: 'first' }) });
    while (!release) await new Promise(resolve => setImmediate(resolve));
    const second = await fetch(url + '/prompt', { method: 'POST', headers: origin, body: JSON.stringify({ sessionId: 'race', prompt: 'second' }) });
    assert.equal(second.status, 409);
    release();
    const response = await first;
    await fetch(url + '/cancel', { method: 'POST', headers: origin, body: JSON.stringify({ sessionId: 'race' }) });
    assert.match(await response.text(), /"type":"done"/);
});


test('Stop during preparation prevents chat.send', async t => {
    const stateDir = mkdtempSync(path.join(tmpdir(), 'parallax-cancel-'));
    let release;
    let sends = 0;
    class SlowBackend extends FakeBackend {
        async request(method, params) {
            if (method === 'thread.switch') await new Promise(resolve => { release = resolve; });
            if (method === 'chat.send') sends++;
            return super.request(method, params);
        }
    }
    const bridge = createBridge({ root: process.cwd(), stateDir, BackendClass: SlowBackend });
    const address = await bridge.listen(0);
    t.after(async () => { await bridge.close(); rmSync(stateDir, { recursive: true, force: true }); });
    const url = `http://127.0.0.1:${address.port}`;
    const response = fetch(url + '/prompt', { method: 'POST', headers: origin, body: JSON.stringify({ sessionId: 'cancel', prompt: 'must not start' }) });
    while (!release) await new Promise(resolve => setImmediate(resolve));
    const cancelled = await fetch(url + '/cancel', { method: 'POST', headers: origin, body: JSON.stringify({ sessionId: 'cancel' }) });
    assert.equal(cancelled.status, 200);
    release();
    assert.match(await (await response).text(), /"type":"done"/);
    assert.equal(sends, 0);
});
