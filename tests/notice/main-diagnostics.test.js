import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const electron = {
    ipcMain: { on: vi.fn(), removeAllListeners: vi.fn() },
    BrowserWindow: { getAllWindows: vi.fn(() => []), fromId: vi.fn(() => null) },
};
const logger = { warn: vi.fn(), error: vi.fn() };
for (const [name, exports] of [
    ['electron', electron],
    ['../../src/main/libs/logger', logger],
]) {
    const file = require.resolve(name);
    require.cache[file] = { id: file, filename: file, loaded: true, exports, children: [], paths: [] };
}
const Notice = require('../../src/notice/main');
const { EVENT_CHANNEL } = require('../../src/notice/protocol');
const { BrowserWindow } = electron;
const windowOf = () => ({
    isDestroyed: vi.fn(() => false),
    webContents: { isDestroyed: vi.fn(() => false), send: vi.fn() },
});

beforeEach(() => {
    vi.resetAllMocks();
    BrowserWindow.getAllWindows.mockReturnValue([]);
    BrowserWindow.fromId.mockReturnValue(null);
    Notice.cleanup();
    Notice.init({ userSchemas: [{ namespace: 'foo', events: ['changed'] }] });
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe('Notice runtime diagnostics', () => {
    it('drops undeclared events, logs a warning, and business code after the call still runs', () => {
        const win = windowOf();
        BrowserWindow.getAllWindows.mockReturnValue([win]);
        let completed = false;
        expect(() => {
            Notice.broadcast('foo.unknown', { progress: 1 });
            completed = true;
        }).not.toThrow();
        expect(completed).toBe(true);
        expect(win.webContents.send).not.toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('foo.unknown'), expect.any(Error));
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('shares warning throttling between broadcast and direct, and reports again after one minute', () => {
        vi.useFakeTimers();
        vi.setSystemTime(0);
        Notice.broadcast('foo.unknown');
        Notice.direct('foo.unknown', 1);
        vi.advanceTimersByTime(59999);
        Notice.broadcast('foo.unknown');
        expect(logger.warn).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1);
        Notice.direct('foo.unknown', 1);
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('reports different missing events separately', () => {
        Notice.broadcast('foo.one');
        Notice.broadcast('foo.two');
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('a backward system-clock adjustment does not suppress diagnostics indefinitely', () => {
        vi.useFakeTimers();
        vi.setSystemTime(100000);
        Notice.broadcast('foo.unknown');
        vi.setSystemTime(0);
        Notice.broadcast('foo.unknown');
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('cleanup clears diagnostics so a new host lifecycle can report the same event', () => {
        Notice.broadcast('foo.unknown');
        Notice.cleanup();
        Notice.init({ userSchemas: [] });
        Notice.broadcast('foo.unknown');
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('invalid argument types and malformed names cannot throw into the caller', () => {
        const hostile = { [Symbol.toPrimitive]() { throw new Error('cannot stringify'); } };
        for (const name of [undefined, null, 123, Symbol('event'), hostile, 'no-dot', '.changed', 'foo.']) {
            expect(() => Notice.broadcast(name)).not.toThrow();
            expect(() => Notice.direct(name, 1)).not.toThrow();
        }
        expect(BrowserWindow.getAllWindows).not.toHaveBeenCalled();
        expect(BrowserWindow.fromId).not.toHaveBeenCalled();
    });

    it('a logger failure falls back to console without breaking business execution', () => {
        logger.warn.mockImplementation(() => { throw new Error('logger unavailable'); });
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(() => Notice.broadcast('foo.unknown')).not.toThrow();
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('foo.unknown'), expect.any(Error));
    });

    it('even a broken fallback logger does not escape', () => {
        logger.warn.mockImplementation(() => { throw new Error('logger unavailable'); });
        vi.spyOn(console, 'warn').mockImplementation(() => { throw new Error('console unavailable'); });
        expect(() => Notice.broadcast('foo.unknown')).not.toThrow();
    });

    it('a registered event with zero windows is a silent no-op', () => {
        Notice.broadcast('foo.changed');
        expect(logger.warn).not.toHaveBeenCalled();
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('skips destroyed windows and webContents without logging errors', () => {
        const destroyedWindow = windowOf();
        destroyedWindow.isDestroyed.mockReturnValue(true);
        const destroyedContents = windowOf();
        destroyedContents.webContents.isDestroyed.mockReturnValue(true);
        BrowserWindow.getAllWindows.mockReturnValue([destroyedWindow, destroyedContents]);
        expect(() => Notice.broadcast('foo.changed')).not.toThrow();
        expect(destroyedWindow.webContents.send).not.toHaveBeenCalled();
        expect(destroyedContents.webContents.send).not.toHaveBeenCalled();
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('one failed window does not stop delivery to remaining windows', () => {
        const broken = windowOf();
        const healthy = windowOf();
        const failure = new Error('IPC send failed');
        broken.webContents.send.mockImplementation(() => { throw failure; });
        BrowserWindow.getAllWindows.mockReturnValue([broken, healthy]);
        expect(() => Notice.broadcast('foo.changed', { progress: 10 })).not.toThrow();
        expect(healthy.webContents.send).toHaveBeenCalledWith(EVENT_CHANNEL, 'foo.changed', [{ progress: 10 }]);
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('foo.changed'), failure);
    });

    it('a window closing between the state check and send is ignored silently', () => {
        const closing = windowOf();
        const healthy = windowOf();
        closing.webContents.send.mockImplementation(() => {
            closing.isDestroyed.mockReturnValue(true);
            throw new Error('Object has been destroyed');
        });
        BrowserWindow.getAllWindows.mockReturnValue([closing, healthy]);
        expect(() => Notice.broadcast('foo.changed')).not.toThrow();
        expect(healthy.webContents.send).toHaveBeenCalled();
        expect(logger.error).not.toHaveBeenCalled();
    });

    it('direct ignores destroyed targets and isolates an unexpected send failure', () => {
        const win = windowOf();
        BrowserWindow.fromId.mockReturnValue(win);
        win.webContents.isDestroyed.mockReturnValue(true);
        expect(() => Notice.direct('foo.changed', 1)).not.toThrow();
        expect(win.webContents.send).not.toHaveBeenCalled();
        expect(logger.error).not.toHaveBeenCalled();
        win.webContents.isDestroyed.mockReturnValue(false);
        win.webContents.send.mockImplementation(() => { throw new Error('IPC failure'); });
        expect(() => Notice.direct('foo.changed', 1)).not.toThrow();
        expect(logger.error).toHaveBeenCalledTimes(1);
    });

    it('failures looking up windows are logged without escaping', () => {
        BrowserWindow.getAllWindows.mockImplementation(() => { throw new Error('lookup failed'); });
        BrowserWindow.fromId.mockImplementation(() => { throw new Error('bad window id'); });
        expect(() => Notice.broadcast('foo.changed')).not.toThrow();
        expect(() => Notice.direct('foo.changed', 'invalid')).not.toThrow();
        expect(logger.error).toHaveBeenCalledTimes(2);
    });

    it('registration mistakes remain explicit errors', () => {
        expect(() => Notice.register({ namespace: 'foo', events: ['other'] })).toThrow(/conflict/);
        expect(() => Notice.register({ namespace: 'bad.name', events: ['changed'] })).toThrow(/invalid/);
        Notice.cleanup();
        expect(() => Notice.init({ userSchemas: null })).toThrow(/userSchemas/);
    });
});
