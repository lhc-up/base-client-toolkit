import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { Readable, PassThrough, Writable } from 'node:stream';
const require = createRequire(import.meta.url);
const { createZip } = require('../src/main/libs/archive');
const Parse = require('unzipper/lib/parse');
const source = fs.readFileSync(new URL('../src/main/libs/archive/index.js', import.meta.url), 'utf8');
let root;
let zip;
let active;

beforeEach(async () => {
    active = [];
    root = await fsp.mkdtemp(path.join(os.tmpdir(), 'bc-archive-flush-'));
    const file = path.join(root, 'entry.txt');
    await fsp.writeFile(file, 'synthetic content');
    const output = path.join(root, 'input.zip');
    await createZip({ sources: [file], output });
    zip = await fsp.readFile(output);
});

afterEach(async () => {
    for (const item of active) item.controller.abort();
    await Promise.allSettled(active.map(item => item.result));
    vi.useRealTimers();
    expect(path.dirname(path.resolve(root))).toBe(path.resolve(os.tmpdir()));
    expect(path.basename(root).startsWith('bc-archive-flush-')).toBe(true);
    await fsp.rm(root, { recursive: true, force: true });
});

function slowDiskArchive() {
    const state = { finalizers: [], finishedParsing: false, closedWrites: 0 };
    const mod = { exports: {} };
    vm.runInNewContext(source, {
        module: mod, AbortController,
        setTimeout: (...args) => setTimeout(...args),
        clearTimeout: handle => clearTimeout(handle),
        require(name) {
            if (name === 'node:fs') return { ...fs, createWriteStream(file) {
                const fd = fs.openSync(file, 'wx');
                return new Writable({
                    write(chunk, encoding, callback) {
                        fs.write(fd, chunk, error => callback(error));
                    },
                    final(callback) { state.finalizers.push(callback); },
                    destroy(error, callback) {
                        fs.close(fd, closeError => {
                            state.closedWrites++;
                            callback(error || closeError);
                        });
                    },
                });
            } };
            if (name === 'unzipper/lib/parse') return (...args) => {
                const parser = Parse(...args);
                parser.once('finish', () => { state.finishedParsing = true; });
                return parser;
            };
            return require(name);
        },
    });
    return { extractZip(options) {
        const controller = new AbortController();
        const result = mod.exports.extractZip({ ...options, signal: controller.signal });
        result.catch(() => {});
        active.push({ controller, result });
        return result;
    }, state };
}

async function waitFor(predicate) {
    const deadline = performance.now() + 4000;
    while (!predicate() && performance.now() < deadline) await new Promise(resolve => setImmediate(resolve));
    expect(predicate()).toBe(true);
}

describe('ZIP file-write timeout after parsing', () => {
    it('does not time out slow input, and allows writes to finish within the later deadline', async () => {
        const { extractZip, state } = slowDiskArchive();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const input = new PassThrough();
        let settled = false;
        const destinationDir = path.join(root, 'result');
        const result = extractZip({ input, destinationDir, flushTimeoutMs: 3000 });
        result.then(() => { settled = true; }, () => { settled = true; });
        await waitFor(() => input.listenerCount('data') > 0);
        await vi.advanceTimersByTimeAsync(45_000);
        expect(settled).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
        input.end(zip);
        await waitFor(() => state.finishedParsing && state.finalizers.length === 1 && vi.getTimerCount() === 1);
        await vi.advanceTimersByTimeAsync(2999);
        expect(settled).toBe(false);
        state.finalizers[0]();
        await result;
        expect(await fsp.readFile(path.join(destinationDir, 'entry.txt'), 'utf8')).toBe('synthetic content');
        expect(state.closedWrites).toBe(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('times out stalled writes, closes their handles and removes staging without replacing old content', async () => {
        const { extractZip, state } = slowDiskArchive();
        const destinationDir = path.join(root, 'result');
        await fsp.mkdir(destinationDir);
        await fsp.writeFile(path.join(destinationDir, 'keep.txt'), 'old content');
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        const result = extractZip({ input: Readable.from([zip]), destinationDir, flushTimeoutMs: 3000 });
        const rejected = result.catch(error => error);
        await waitFor(() => state.finishedParsing && state.finalizers.length === 1 && vi.getTimerCount() === 1);
        await vi.advanceTimersByTimeAsync(3000);
        expect((await rejected).code).toBe('ARCHIVE_FLUSH_TIMEOUT');
        expect(state.closedWrites).toBe(1);
        expect(await fsp.readFile(path.join(destinationDir, 'keep.txt'), 'utf8')).toBe('old content');
        expect((await fsp.readdir(root)).filter(name => name.startsWith('.result.staging-'))).toEqual([]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('preserves unlimited write waiting for existing callers that omit the option', async () => {
        const { extractZip, state } = slowDiskArchive();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        let settled = false;
        const result = extractZip({ input: Readable.from([zip]), destinationDir: path.join(root, 'result') });
        result.then(() => { settled = true; }, () => { settled = true; });
        await waitFor(() => state.finishedParsing && state.finalizers.length === 1);
        await vi.advanceTimersByTimeAsync(90_000);
        expect(settled).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
        state.finalizers[0]();
        await result;
        expect(state.closedWrites).toBe(1);
    });

    it('rejects invalid timeout values before creating an extraction directory', async () => {
        const { extractZip } = slowDiskArchive();
        const destinationDir = path.join(root, 'result');
        for (const flushTimeoutMs of [0, -1, 0.5, NaN, Infinity, '3000']) {
            await expect(extractZip({ input: Readable.from([zip]), destinationDir, flushTimeoutMs }))
                .rejects.toThrow('flushTimeoutMs');
        }
        expect(fs.existsSync(destinationDir)).toBe(false);
    });
});
