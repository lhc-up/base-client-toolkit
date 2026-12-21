import { createRequire } from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const source = fs.readFileSync(new URL('../src/main/libs/pkg/index.js', import.meta.url), 'utf8');
const session = {};
let request;
let requestFactory;
let fetchJson;

beforeEach(() => {
    vi.useFakeTimers();
    request = new EventEmitter();
    request.end = vi.fn();
    request.abort = vi.fn(() => request.emit('error', new Error('aborted')));
    requestFactory = vi.fn(() => request);
    const stubs = {
        electron: { app: {}, net: { request: requestFactory }, session: { defaultSession: session } },
        '../logger': {}, '../download': { createDownload: () => ({ start() {} }) },
        '../../paths': {}, '../resourceRoot': {}, '../../../shared/hostKeys': {},
        './createPkgLib': { createPkgLib: deps => deps }, './readPkgDescriptor': {},
        '../../frameContract': {}, 'fs-extra': {}, semver: {},
    };
    const module = { exports: {} };
    vm.runInNewContext(source, {
        module, exports: module.exports, Buffer, Error, setTimeout, clearTimeout,
        require(id) {
            if (Object.hasOwn(stubs, id)) return stubs[id];
            if (['path', 'os', 'crypto', 'url'].includes(id)) return require(id);
            throw new Error(`Unexpected dependency ${id}`);
        },
    });
    fetchJson = module.exports.fetchJson;
});
afterEach(() => { vi.useRealTimers(); });

function response(statusCode = 200) {
    const stream = new EventEmitter();
    stream.statusCode = statusCode;
    stream.resume = vi.fn();
    request.emit('response', stream);
    return stream;
}

it('dev descriptor uses Chromium/defaultSession and decodes streamed JSON', async () => {
    const pending = fetchJson('http://localhost:8023/pkg.json');
    expect(requestFactory).toHaveBeenCalledWith({ url: 'http://localhost:8023/pkg.json', method: 'GET', session, redirect: 'manual' });
    const stream = response();
    stream.emit('data', Buffer.from('{"name":'));
    stream.emit('data', Buffer.from('"demo"}'));
    stream.emit('end');
    await expect(pending).resolves.toEqual({ name: 'demo' });
    expect(vi.getTimerCount()).toBe(0);
});

it('non-200 remains an HTTP error', async () => {
    const pending = fetchJson('https://example.test/pkg.json');
    const stream = response(404);
    await expect(pending).rejects.toThrow('HTTP 404');
    expect(stream.resume).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
});

it('redirect remains an HTTP error and is never followed', async () => {
    const pending = fetchJson('https://example.test/pkg.json');
    request.emit('redirect', 302, 'GET', 'https://other.test/pkg.json');
    await expect(pending).rejects.toThrow('HTTP 302');
    expect(request.abort).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
});

it('invalid JSON rejects at the caller', async () => {
    const pending = fetchJson('https://example.test/pkg.json');
    const stream = response();
    stream.emit('data', Buffer.from('invalid'));
    stream.emit('end');
    await expect(pending).rejects.toThrow();
    expect(vi.getTimerCount()).toBe(0);
});

it.each(['request', 'response'])('%s errors preserve the original failure', async stage => {
    const pending = fetchJson('https://example.test/pkg.json');
    const error = new Error('network failure');
    (stage === 'request' ? request : response()).emit('error', error);
    await expect(pending).rejects.toBe(error);
    expect(vi.getTimerCount()).toBe(0);
});

it.each(['headers', 'body'])('timeout waiting for %s aborts and keeps the timeout error', async stage => {
    const pending = fetchJson('https://example.test/pkg.json');
    if (stage === 'body') {
        const stream = response();
        vi.advanceTimersByTime(4000);
        stream.emit('data', Buffer.from('{'));
        vi.advanceTimersByTime(4000);
    }
    vi.advanceTimersByTime(5000);
    await expect(pending).rejects.toThrow('5000ms');
    expect(request.abort).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
});

it.each(['create', 'end'])('synchronous %s errors reject without leaving timers', async stage => {
    const fail = () => { throw new Error('net unavailable'); };
    if (stage === 'create') requestFactory.mockImplementation(fail);
    else request.end.mockImplementation(fail);
    await expect(fetchJson('https://example.test/pkg.json')).rejects.toThrow('net unavailable');
    expect(vi.getTimerCount()).toBe(0);
});
