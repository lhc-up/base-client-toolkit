import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
const require = createRequire(import.meta.url);
const fse = require('fs-extra');
const archive = require('../../src/main/libs/archive');
const source = fs.readFileSync(new URL('../../src/main/capability/logger/index.js', import.meta.url), 'utf8');
let root;
let logDir;
let tempDir;

beforeEach(async () => {
    root = await fse.mkdtemp(path.join(os.tmpdir(), 'bc-logger-test-'));
    logDir = path.join(root, 'logs');
    tempDir = path.join(root, 'temp');
    await fse.ensureDir(logDir);
});

afterEach(async () => {
    expect(path.dirname(path.resolve(root))).toBe(path.resolve(os.tmpdir()));
    expect(path.basename(root).startsWith('bc-logger-test-')).toBe(true);
    await fse.remove(root);
});

function loadLogger({ fileSystem = fse, zip = archive.createZip } = {}) {
    const mod = { exports: {} };
    vm.runInNewContext(source, {
        module: mod,
        require(name) {
            if (name === 'fs-extra') return fileSystem;
            if (name === '../../libs/archive') return { createZip: zip };
            if (name === '../../paths') return { getFilePathConfig: () => ({ log: logDir, temp: tempDir }) };
            if (name === '../../libs/logger') return { error() {} };
            if (name === '../../libs/protocol') return {
                buildResourceUrl: file => pathToFileURL(file).href.replace(/^file:/, 'resource:'),
            };
            return require(name);
        },
    });
    return mod.exports;
}

const exportedPath = resourceUrl => fileURLToPath(resourceUrl.replace(/^resource:/, 'file:'));

describe('capability/logger', () => {
    it('exposes six levels, getLog and releaseLog in the service schema', () => {
        const logger = loadLogger();
        expect(logger.serviceSchema.namespace).toBe('logger');
        expect(Object.keys(logger.serviceSchema.handlers).sort())
            .toEqual(['debug', 'error', 'fatal', 'getLog', 'info', 'releaseLog', 'trace', 'warn']);
        expect(logger.logExportDir).toBe(path.join(tempDir, 'log-export'));
    });

    it('returns null without producing an export when logs are empty', async () => {
        const logger = loadLogger();
        expect(await logger.getLog()).toBe(null);
        expect(await fse.readdir(logger.logExportDir)).toEqual([]);
    });

    it('keeps raw logs and rolling gzip files in the zip, then releases only the export', async () => {
        const plain = path.join(logDir, 'latest.log');
        const rolling = path.join(logDir, 'previous.log.gz');
        const gzip = gzipSync('older log');
        await fse.writeFile(plain, 'latest log');
        await fse.writeFile(rolling, gzip);
        const logger = loadLogger();
        const url = await logger.getLog();
        const file = exportedPath(url);
        const uploadBytes = await fse.readFile(file);
        const unpacked = path.join(root, 'unpacked');
        await archive.extractZip({ input: fs.createReadStream(file), destinationDir: unpacked });
        expect((await fse.readdir(unpacked)).sort()).toEqual(['latest.log', 'previous.log.gz']);
        expect(await fse.readFile(path.join(unpacked, 'latest.log'), 'utf8')).toBe('latest log');
        expect(await fse.readFile(path.join(unpacked, 'previous.log.gz'))).toEqual(gzip);
        expect(await logger.releaseLog(url)).toBe(true);
        expect(await fse.pathExists(file)).toBe(false);
        expect(uploadBytes.subarray(0, 2).toString()).toBe('PK');
        expect(await fse.readFile(plain, 'utf8')).toBe('latest log');
        expect(await fse.readFile(rolling)).toEqual(gzip);
        expect(await logger.releaseLog(url)).toBe(false);
    });

    it('does not delete arbitrary paths or files that were not exported', async () => {
        const logger = loadLogger();
        const outside = path.join(root, 'keep.txt');
        const unowned = path.join(logger.logExportDir, 'keep.zip');
        await fse.outputFile(outside, 'outside');
        await fse.outputFile(unowned, 'unowned');
        for (const value of [outside, pathToFileURL(outside).href.replace(/^file:/, 'resource:'),
            pathToFileURL(unowned).href.replace(/^file:/, 'resource:'), undefined, null, {}]) {
            expect(await logger.releaseLog(value)).toBe(false);
        }
        expect(await fse.readFile(outside, 'utf8')).toBe('outside');
        expect(await fse.readFile(unowned, 'utf8')).toBe('unowned');
    });

    it('can release an export already removed by another cleanup', async () => {
        await fse.writeFile(path.join(logDir, 'latest.log'), 'log');
        const logger = loadLogger();
        const url = await logger.getLog();
        await fse.unlink(exportedPath(url));
        expect(await logger.releaseLog(url)).toBe(true);
    });

    it('exports an error text after packing fails and also releases that file', async () => {
        await fse.writeFile(path.join(logDir, 'latest.log'), 'log');
        const logger = loadLogger({ zip: async () => { throw new Error('packing failed'); } });
        const url = await logger.getLog();
        const file = exportedPath(url);
        expect(file.endsWith('.txt')).toBe(true);
        expect(await fse.readFile(file, 'utf8')).toContain('packing failed');
        expect(await logger.releaseLog(url)).toBe(true);
        expect(await fse.pathExists(file)).toBe(false);
    });

    it('reports deletion failure to the caller and permits a later retry', async () => {
        await fse.writeFile(path.join(logDir, 'latest.log'), 'log');
        let blocked = true;
        const logger = loadLogger({ fileSystem: { ...fse, async unlink(file) {
            if (blocked) throw Object.assign(new Error('file busy'), { code: 'EPERM' });
            return fse.unlink(file);
        } } });
        const url = await logger.getLog();
        await expect(logger.releaseLog(url)).rejects.toThrow('file busy');
        expect(await fse.pathExists(exportedPath(url))).toBe(true);
        blocked = false;
        expect(await logger.releaseLog(url)).toBe(true);
    });

    it('a delayed release of an old export cannot delete the next export', async () => {
        await fse.writeFile(path.join(logDir, 'latest.log'), 'log');
        const logger = loadLogger();
        const first = await logger.getLog();
        const second = await logger.getLog();
        expect(first).not.toBe(second);
        expect(await fse.pathExists(exportedPath(first))).toBe(false);
        expect(await logger.releaseLog(first)).toBe(false);
        expect(await fse.pathExists(exportedPath(second))).toBe(true);
        expect(await logger.releaseLog(second)).toBe(true);
    });
});
