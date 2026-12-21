import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const source = fs.readFileSync(require.resolve('../src/main/libs/clearSession'), 'utf8');

function setup() {
    const logger = { warn: vi.fn() };
    const module = { exports: {} };
    new Function('require', 'module', 'exports', source)(id => {
        if (id !== './logger') throw new Error(`Unexpected require: ${id}`);
        return logger;
    }, module, module.exports);
    return { clearSession: module.exports, logger };
}

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
}

describe('libs/clearSession', () => {
    it('等待两项清理都完成，不只等待浏览器存储', async () => {
        const { clearSession, logger } = setup();
        const storage = deferred();
        const cache = deferred();
        const session = { clearStorageData: vi.fn(() => storage.promise), clearCache: vi.fn(() => cache.promise) };
        const done = vi.fn();
        const pending = clearSession(session).then(done);
        expect(session.clearStorageData).toHaveBeenCalledWith();
        expect(session.clearCache).toHaveBeenCalledWith();
        storage.resolve();
        await Promise.resolve();
        expect(done).not.toHaveBeenCalled();
        cache.resolve();
        await pending;
        expect(done).toHaveBeenCalledTimes(1);
        expect(logger.warn).not.toHaveBeenCalled();
    });

    it.each(['clearStorageData', 'clearCache'])('%s 失败不阻断另一项，仍等待它完成', async failed => {
        const { clearSession, logger } = setup();
        const other = deferred();
        const error = new Error('cleanup failed');
        const session = { clearStorageData: vi.fn(() => other.promise), clearCache: vi.fn(() => other.promise) };
        session[failed] = vi.fn(() => Promise.reject(error));
        const done = vi.fn();
        const pending = clearSession(session).then(done);
        await Promise.resolve();
        expect(done).not.toHaveBeenCalled();
        other.resolve();
        await pending;
        expect(logger.warn).toHaveBeenCalledTimes(1);
        expect(logger.warn.mock.calls[0][1]).toBe(error);
        expect(session.clearStorageData).toHaveBeenCalledTimes(1);
        expect(session.clearCache).toHaveBeenCalledTimes(1);
    });

    it('同步抛错和异步拒绝都只记警告', async () => {
        const { clearSession, logger } = setup();
        await expect(clearSession({
            clearStorageData() { throw new Error('sync failure'); },
            clearCache() { return Promise.reject(new Error('async failure')); },
        })).resolves.toBeUndefined();
        expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('只使用传入的 Session，保留方法的 this', async () => {
        const { clearSession } = setup();
        const session = {
            clearStorageData() { expect(this).toBe(session); },
            clearCache() { expect(this).toBe(session); },
        };
        await clearSession(session);
    });

    it.each([null, {}, { clearStorageData() {} }])('错误的 Session 参数不被当作清理故障吞掉', async session => {
        const { clearSession, logger } = setup();
        await expect(clearSession(session)).rejects.toThrow(/requires an Electron Session/);
        expect(logger.warn).not.toHaveBeenCalled();
    });
});
