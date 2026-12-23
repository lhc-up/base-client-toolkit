import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const fse = require('fs-extra');
const semver = require('semver');
const { createPkgLib } = require('../src/main/libs/pkg/createPkgLib');
const { PKG_SOURCE } = require('../src/shared/pkgSource');

// 按当前系统生成的绝对路径（Windows 上是 <当前盘>:\proj\…，macOS / Linux 上是 /proj/…）：
// 入口「已是绝对路径的原样使用」按当前系统判断，写死的 Windows 盘符路径在 macOS / Linux 上不是绝对路径
const DEV_MAIN = path.resolve('/proj/app/main/pkg.js');

/**
 * 真实临时目录 + 注入的描述文件读取：包文件内容即描述文件 JSON（不必构造真实归档）。
 */
function createHarness({ runtime = {}, fetchJson, startDownload, randomUUID = () => 'temp-id' } = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-pkg-'));
    const dirs = {
        builtin: path.join(root, 'resources/packages'),
        update: path.join(root, 'Packages'),
        copies: path.join(root, 'copies'),
    };
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const downloads = [];
    const lib = createPkgLib({
        path,
        fse,
        semver,
        logger,
        readPkgDescriptor: file => {
            const text = fs.readFileSync(file, 'utf8');
            return text ? JSON.parse(text) : null;
        },
        fetchJson: fetchJson || (async () => { throw new Error('ECONNREFUSED'); }),
        startDownload: startDownload || (({ urls, destinationPath, onProgress, headers }) => {
            downloads.push({ urls, destinationPath, onProgress, headers });
            return { promise: Promise.resolve(), cancel: () => true };
        }),
        randomUUID,
        createHash,
        toFileUrl: file => pathToFileURL(file).href,
        getHostRuntime: () => runtime,
        getBuiltinDir: () => dirs.builtin,
        getUpdateDir: () => dirs.update,
        getCopyDir: () => dirs.copies,
    });
    const write = (dir, file, descriptor) => {
        const filePath = path.join(dir, file);
        fse.outputFileSync(filePath, JSON.stringify(descriptor));
        return filePath;
    };
    return { root, dirs, lib, logger, downloads, write };
}

const descriptorOf = (name, version, extra = {}) => ({
    name, version, env: 'prod', main: 'main/pkg.js', renderer: 'renderer/index.html', ...extra,
});

let harness;
afterEach(() => {
    if (harness) fse.removeSync(harness.root);
    harness = null;
});

describe('libs/pkg parseDevSources', () => {
    beforeEach(() => { harness = createHarness(); });

    it('合法项保留；devServer 需要 url，file 需要 path；格式错误的项忽略', () => {
        const result = harness.lib.parseDevSources(JSON.stringify({
            a: { type: 'devServer', url: 'http://localhost:8023/' },
            b: { type: 'file', path: path.resolve('/x.asax') },
            c: { type: 'semver' },
            d: { type: 'devServer', main: path.resolve('/app/main/pkg.js') },
            e: { type: 'unknown' },
        }));
        expect(Object.keys(result)).toEqual(['a', 'b', 'c']);
        expect(harness.logger.error).toHaveBeenCalledTimes(2);
    });

    it('空值视为未配置；非法 JSON 整体忽略', () => {
        expect(harness.lib.parseDevSources(undefined)).toEqual({});
        expect(harness.lib.parseDevSources('  ')).toEqual({});
        expect(harness.lib.parseDevSources('{')).toEqual({});
    });
});

describe('libs/pkg get：semver', () => {
    beforeEach(() => { harness = createHarness(); });

    it('给版本找该版本，同版本内置优先；入口按包根目录拼成完整值', async () => {
        const { dirs, lib, write } = harness;
        const builtin = write(dirs.builtin, 'demo-prod-v1.0.0.asar', descriptorOf('demo', '1.0.0', { update: 'renderer/update.html' }));
        write(dirs.update, 'demo-prod-v1.0.0.asar', descriptorOf('demo', '1.0.0'));

        const pkg = await lib.get('demo', { env: 'prod', version: '1.0.0' });
        expect(pkg).toEqual({
            name: 'demo',
            version: '1.0.0',
            env: 'prod',
            source: PKG_SOURCE.SEMVER,
            main: path.join(builtin, 'main/pkg.js'),
            renderer: pathToFileURL(path.join(builtin, 'renderer/index.html')).href,
            update: pathToFileURL(path.join(builtin, 'renderer/update.html')).href,
        });
    });

    it('不给版本取最新；没有启动页时不带 update', async () => {
        const { dirs, lib, write } = harness;
        write(dirs.builtin, 'demo-prod-v1.0.0.asar', descriptorOf('demo', '1.0.0'));
        const newer = write(dirs.update, 'demo-prod-v1.1.0.asar', descriptorOf('demo', '1.1.0'));

        const pkg = await lib.get('demo', { env: 'prod' });
        expect(pkg.version).toBe('1.1.0');
        expect(pkg.main).toBe(path.join(newer, 'main/pkg.js'));
        expect('update' in pkg).toBe(false);
    });

    it('名称、环境、版本不符或目录为空时返回 null', async () => {
        const { dirs, lib, write } = harness;
        write(dirs.builtin, 'other-prod-v1.0.0.asar', descriptorOf('other', '1.0.0'));
        write(dirs.update, 'demo-test-v1.0.0.asar', { ...descriptorOf('demo', '1.0.0'), env: 'test' });
        expect(await lib.get('demo', { env: 'prod' })).toBeNull();
        expect(await lib.get('demo', { env: 'prod', version: '9.9.9' })).toBeNull();
    });

    it('内置目录中的 .asax 复制为 .asar 副本后加载；下载目录不认 .asax', async () => {
        const { dirs, lib, write } = harness;
        write(dirs.builtin, 'demo-prod-v1.0.0.asax', descriptorOf('demo', '1.0.0'));
        write(dirs.update, 'demo-prod-v2.0.0.asax', descriptorOf('demo', '2.0.0'));

        const pkg = await lib.get('demo', { env: 'prod' });
        expect(pkg.version).toBe('1.0.0');
        expect(path.dirname(path.dirname(pkg.main))).toMatch(/demo-prod-v1\.0\.0-\d+-\d+\.asar$/);
        expect(path.dirname(path.dirname(pkg.main)).startsWith(dirs.copies)).toBe(true);
    });

    it('描述文件缺少入口时报错', async () => {
        const { dirs, lib, write } = harness;
        write(dirs.builtin, 'demo-prod-v1.0.0.asar', { name: 'demo', version: '1.0.0', env: 'prod', main: 'main/pkg.js' });
        await expect(lib.get('demo', { env: 'prod' })).rejects.toThrow(/描述文件缺少 renderer/);
    });

    it('打包运行忽略 devPkgSources', async () => {
        harness = createHarness({ runtime: { isHostDev: false, devPkgSources: { demo: { type: 'devServer', url: 'http://x/' } } } });
        harness.write(harness.dirs.builtin, 'demo-prod-v1.0.0.asar', descriptorOf('demo', '1.0.0'));
        const pkg = await harness.lib.get('demo', { env: 'prod' });
        expect(pkg.source).toBe(PKG_SOURCE.SEMVER);
    });
});

describe('libs/pkg get：devServer / file', () => {
    it('devServer：读 dev server 根地址下的描述文件，入口原样使用，忽略版本', async () => {
        const fetchJson = vi.fn(async () => ({
            name: 'demo', version: '1.0.0', env: 'prod',
            main: DEV_MAIN,
            renderer: 'http://localhost:8023/index.html',
            update: 'http://localhost:8023/update.html',
        }));
        harness = createHarness({
            runtime: { isHostDev: true, devPkgSources: { demo: { type: 'devServer', url: 'http://localhost:8023/' } } },
            fetchJson,
        });
        const pkg = await harness.lib.get('demo', { env: 'prod', version: '9.9.9' });
        expect(fetchJson).toHaveBeenCalledWith('http://localhost:8023/package.json');
        expect(pkg).toEqual({
            name: 'demo', version: '1.0.0', env: 'prod',
            source: PKG_SOURCE.DEV_SERVER,
            main: DEV_MAIN,
            renderer: 'http://localhost:8023/index.html',
            update: 'http://localhost:8023/update.html',
        });
    });

    it('调用方指定来源时不按来源规则', async () => {
        const fetchJson = vi.fn(async () => descriptorOf('demo', '1.0.0', {
            main: DEV_MAIN, renderer: 'http://localhost:8066/index.html',
        }));
        harness = createHarness({ runtime: { isHostDev: true, devPkgSources: {} }, fetchJson });
        const pkg = await harness.lib.get('demo', {
            env: 'prod', source: { type: PKG_SOURCE.DEV_SERVER, url: 'http://localhost:8066/' },
        });
        expect(fetchJson).toHaveBeenCalledWith('http://localhost:8066/package.json');
        expect(pkg.source).toBe(PKG_SOURCE.DEV_SERVER);
    });

    it('devServer：dev server 未启动时明确报错', async () => {
        harness = createHarness({
            runtime: { isHostDev: true, devPkgSources: { demo: { type: 'devServer', url: 'http://localhost:8023/' } } },
        });
        await expect(harness.lib.get('demo', { env: 'prod' })).rejects.toThrow(/dev server 未启动或不可访问：http:\/\/localhost:8023\/package\.json/);
    });

    it('file：读指定的包（.asax 复制为副本），与预期不符时照常加载并警告；文件不存在时报错', async () => {
        const runtime = { isHostDev: true, devPkgSources: {} };
        harness = createHarness({ runtime });
        const file = harness.write(harness.root, 'x/demo-test-v3.0.0.asax', { ...descriptorOf('demo', '3.0.0'), env: 'test' });
        runtime.devPkgSources.demo = { type: 'file', path: file };

        const pkg = await harness.lib.get('demo', { env: 'prod', version: '1.0.0' });
        expect(pkg.source).toBe(PKG_SOURCE.FILE);
        expect(pkg.version).toBe('3.0.0');
        expect(path.dirname(path.dirname(pkg.main)).startsWith(harness.dirs.copies)).toBe(true);
        expect(harness.logger.warn).toHaveBeenCalledWith(expect.stringContaining('env=test（预期 prod）'));

        fs.rmSync(file);
        await expect(harness.lib.get('demo', { env: 'prod' })).rejects.toThrow(/file 指定的包不存在/);
    });
});

/** 下载目录中的正式文件（不含下载中的临时目录 .downloading） */
const listUpdate = dir => fs.readdirSync(dir).filter(name => name !== '.downloading');

describe('libs/pkg download', () => {
    /** 下载底座把描述文件写到临时文件 */
    function downloader(descriptor, calls = []) {
        return ({ urls, destinationPath, onProgress, headers }) => {
            calls.push({ urls, destinationPath, onProgress, headers });
            fse.outputFileSync(destinationPath, JSON.stringify(descriptor));
            return { promise: Promise.resolve(), cancel: () => true };
        };
    }

    it('下载到下载目录并改名为 .asar，返回包信息；默认 no-cache，透传 onProgress', async () => {
        const calls = [];
        harness = createHarness({ startDownload: downloader(descriptorOf('demo', '1.2.0'), calls) });
        const onProgress = () => {};
        const pkg = await harness.lib.download({
            url: 'https://x/demo-prod-v1.2.0.asax?sig=1', name: 'demo', env: 'prod', version: '1.2.0', onProgress,
        });
        const finalPath = path.join(harness.dirs.update, 'demo-prod-v1.2.0.asar');
        expect(pkg).toMatchObject({ name: 'demo', version: '1.2.0', source: PKG_SOURCE.SEMVER, main: path.join(finalPath, 'main/pkg.js') });
        expect(listUpdate(harness.dirs.update)).toEqual(['demo-prod-v1.2.0.asar']);
        expect(calls[0]).toMatchObject({
            urls: ['https://x/demo-prod-v1.2.0.asax?sig=1'],
            destinationPath: path.join(harness.dirs.update, '.downloading', 'temp-id'),
            onProgress,
            headers: { 'Cache-Control': 'no-cache' },
        });
    });

    it('下载的包与预期不符时删除文件并抛错', async () => {
        harness = createHarness({ startDownload: downloader(descriptorOf('demo', '1.1.0')) });
        await expect(harness.lib.download({ url: 'https://x/demo-prod-v1.2.0.asax', name: 'demo', env: 'prod', version: '1.2.0' }))
            .rejects.toThrow(/version=1\.1\.0（预期 1\.2\.0）/);
        expect(listUpdate(harness.dirs.update)).toEqual([]);
    });

    it.each([
        ['不同应用', descriptorOf('alpha', '1.2.0'), descriptorOf('beta', '1.2.0'),
            ['alpha-prod-v1.2.0.asar', 'beta-prod-v1.2.0.asar']],
        ['不同环境', descriptorOf('demo', '1.2.0'), descriptorOf('demo', '1.2.0', { env: 'test' }),
            ['demo-prod-v1.2.0.asar', 'demo-test-v1.2.0.asar']],
        ['不同版本', descriptorOf('demo', '1.2.0'), descriptorOf('demo', '1.2.1'),
            ['demo-prod-v1.2.0.asar', 'demo-prod-v1.2.1.asar']],
        ['作用域包名', descriptorOf('@eachina/demo', '1.2.0'), descriptorOf('demo', '1.2.0'),
            ['%40eachina%2Fdemo-prod-v1.2.0.asar', 'demo-prod-v1.2.0.asar']],
        ['字段中的连字符', descriptorOf('alpha-beta', '1.2.0'), descriptorOf('alpha', '1.2.0', { env: 'beta-prod' }),
            ['alpha%2Dbeta-prod-v1.2.0.asar', 'alpha-beta%2Dprod-v1.2.0.asar']],
        ['大小写不同的包名', descriptorOf('Demo', '1.2.0'), descriptorOf('demo', '1.2.0'),
            ['%44emo-prod-v1.2.0.asar', 'demo-prod-v1.2.0.asar']],
    ])('%s：下载地址同名时仍分别缓存，两个包都可选到', async (_label, first, second, files) => {
        let incoming;
        harness = createHarness({ startDownload: option => downloader(incoming)(option) });
        for (const descriptor of [first, second]) {
            incoming = descriptor;
            // version 是可选参数；文件名必须使用实际校验后的描述版本，不能拼出 undefined。
            await harness.lib.download({ url: 'https://x/release.asax', name: descriptor.name, env: descriptor.env });
        }
        expect(listUpdate(harness.dirs.update).sort()).toEqual([...files].sort());
        for (const [index, descriptor] of [first, second].entries()) {
            const pkg = await harness.lib.get(descriptor.name, { env: descriptor.env, version: descriptor.version });
            expect(pkg).toMatchObject({ name: descriptor.name, env: descriptor.env, version: descriptor.version });
            expect(pkg.main).toBe(path.join(harness.dirs.update, files[index], 'main/pkg.js'));
            expect(JSON.parse(fs.readFileSync(path.join(harness.dirs.update, files[index]), 'utf8'))).toEqual(descriptor);
        }
    });

    it('同一包身份换下载地址后仍替换同一个缓存文件', async () => {
        let incoming = descriptorOf('demo', '1.2.0', { marker: 'first' });
        harness = createHarness({ startDownload: option => downloader(incoming)(option) });
        const identity = { name: 'demo', env: 'prod', version: '1.2.0' };
        await harness.lib.download({ ...identity, url: 'https://x/first.asax' });
        incoming = { ...incoming, marker: 'second' };
        await harness.lib.download({ ...identity, url: 'https://y/second.asar' });
        expect(listUpdate(harness.dirs.update)).toEqual(['demo-prod-v1.2.0.asar']);
        const saved = path.join(harness.dirs.update, 'demo-prod-v1.2.0.asar');
        expect(JSON.parse(fs.readFileSync(saved, 'utf8')).marker).toBe('second');
    });

    it.each(['name', 'env', 'version', 'main'])('描述 %s 不符时保留之前的好包', async field => {
        const good = descriptorOf('demo', '1.2.0');
        const wrong = { ...good, [field]: field === 'version' ? '9.0.0' : 'wrong' };
        if (field === 'main') delete wrong.main;
        harness = createHarness({ startDownload: downloader(wrong) });
        const saved = harness.write(harness.dirs.update, 'demo-prod-v1.2.0.asar', good);
        await expect(harness.lib.download({ url: 'https://x/release.asax', name: 'demo', env: 'prod', version: '1.2.0' }))
            .rejects.toThrow(field === 'main' ? '缺少 main' : `${field}=`);
        expect(JSON.parse(fs.readFileSync(saved, 'utf8'))).toEqual(good);
        await expect(harness.lib.get('demo', { env: 'prod', version: '1.2.0' })).resolves.toMatchObject({
            name: good.name, env: good.env, version: good.version, main: path.join(saved, good.main),
        });
        expect(fs.readdirSync(path.join(harness.dirs.update, '.downloading'))).toEqual([]);
    });

    it('旧版按 URL 文件名存储的缓存仍可选到，新应用下载不覆盖它', async () => {
        harness = createHarness({ startDownload: downloader(descriptorOf('beta', '1.2.0')) });
        const legacy = harness.write(harness.dirs.update, 'release.asar', descriptorOf('alpha', '1.0.0'));
        await harness.lib.download({ url: 'https://x/release.asax', name: 'beta', env: 'prod', version: '1.2.0' });
        await expect(harness.lib.get('alpha', { env: 'prod' })).resolves.toMatchObject({
            name: 'alpha', version: '1.0.0', main: path.join(legacy, 'main/pkg.js'),
        });
        await expect(harness.lib.get('beta', { env: 'prod' })).resolves.toMatchObject({ name: 'beta', version: '1.2.0' });
    });

    it('下载失败时删除临时文件并透传异常', async () => {
        const failure = new Error('network down');
        harness = createHarness({
            startDownload: ({ destinationPath }) => {
                fse.outputFileSync(destinationPath, 'partial');
                return { promise: Promise.reject(failure), cancel: () => true };
            },
        });
        await expect(harness.lib.download({ url: 'https://x/a.asax', name: 'demo', env: 'prod' })).rejects.toBe(failure);
        expect(listUpdate(harness.dirs.update)).toEqual([]);
        expect(fs.readdirSync(path.join(harness.dirs.update, '.downloading'))).toEqual([]);
    });

    it('已经取消的 signal 不发请求、不创建下载目录', async () => {
        const startDownload = vi.fn();
        harness = createHarness({ startDownload });
        const controller = new AbortController();
        controller.abort();
        await expect(harness.lib.download({
            url: 'https://x/a.asax', name: 'demo', env: 'prod', signal: controller.signal,
        })).rejects.toMatchObject({ code: 'DOWNLOAD_CANCELLED' });
        expect(startDownload).not.toHaveBeenCalled();
        expect(fs.existsSync(harness.dirs.update)).toBe(false);
    });

    it('传输中取消会中止任务，等任务结束后删除临时文件，不记失败日志', async () => {
        let rejectDownload;
        const cancel = vi.fn();
        harness = createHarness({
            startDownload: ({ destinationPath }) => {
                fse.outputFileSync(destinationPath, 'partial');
                return {
                    promise: new Promise((resolve, reject) => { rejectDownload = reject; }),
                    cancel,
                };
            },
        });
        const controller = new AbortController();
        const pending = harness.lib.download({
            url: 'https://x/a.asax', name: 'demo', env: 'prod', signal: controller.signal,
        });
        const rejected = expect(pending).rejects.toMatchObject({ code: 'DOWNLOAD_CANCELLED' });
        controller.abort();
        expect(cancel).toHaveBeenCalledTimes(1);
        // 模拟底层等待请求和文件流关闭，pkg.download 不应提前结束。
        expect(fs.readdirSync(path.join(harness.dirs.update, '.downloading'))).toEqual(['temp-id']);
        rejectDownload(Object.assign(new Error('cancelled'), { code: 'DOWNLOAD_CANCELLED' }));
        await rejected;
        expect(fs.readdirSync(path.join(harness.dirs.update, '.downloading'))).toEqual([]);
        expect(listUpdate(harness.dirs.update)).toEqual([]);
        expect(harness.logger.error).not.toHaveBeenCalled();
    });

    it('传输已结束但尚未晋升为正式包时取消，仍清理临时文件', async () => {
        harness = createHarness({ startDownload: downloader(descriptorOf('demo', '1.2.0')) });
        const controller = new AbortController();
        const pending = harness.lib.download({
            url: 'https://x/a.asax', name: 'demo', env: 'prod', signal: controller.signal,
        });
        controller.abort();
        await expect(pending).rejects.toMatchObject({ code: 'DOWNLOAD_CANCELLED' });
        expect(listUpdate(harness.dirs.update)).toEqual([]);
        expect(fs.readdirSync(path.join(harness.dirs.update, '.downloading'))).toEqual([]);
    });

    it('取消只影响使用该 signal 的下载，另一个并行下载可以正常完成', async () => {
        const tasks = [];
        harness = createHarness({
            randomUUID: () => `task-${tasks.length}`,
            startDownload: ({ destinationPath }) => {
                fse.outputFileSync(destinationPath, JSON.stringify(descriptorOf('demo', '1.2.0')));
                let resolveDownload;
                let rejectDownload;
                const promise = new Promise((resolve, reject) => { resolveDownload = resolve; rejectDownload = reject; });
                const cancel = vi.fn(() => rejectDownload(Object.assign(new Error('cancelled'), { code: 'DOWNLOAD_CANCELLED' })));
                tasks.push({ resolve: resolveDownload, cancel });
                return { promise, cancel };
            },
        });
        const controller = new AbortController();
        const first = harness.lib.download({ url: 'https://x/a.asax', name: 'demo', env: 'prod', signal: controller.signal });
        const second = harness.lib.download({ url: 'https://x/b.asax', name: 'demo', env: 'prod' });
        const rejected = expect(first).rejects.toMatchObject({ code: 'DOWNLOAD_CANCELLED' });
        controller.abort();
        tasks[1].resolve();
        await rejected;
        await expect(second).resolves.toMatchObject({ name: 'demo', version: '1.2.0' });
        expect(tasks[0].cancel).toHaveBeenCalledTimes(1);
        expect(tasks[1].cancel).not.toHaveBeenCalled();
        expect(listUpdate(harness.dirs.update)).toEqual(['demo-prod-v1.2.0.asar']);
    });

    it.each(['success', 'failure'])('任务 %s 后移除取消监听，后续 abort 不再取消旧任务', async result => {
        const cancel = vi.fn();
        harness = createHarness({
            startDownload: option => ({
                ...downloader(descriptorOf('demo', '1.2.0'))(option),
                promise: result === 'success' ? Promise.resolve() : Promise.reject(new Error('failed')),
                cancel,
            }),
        });
        const controller = new AbortController();
        const pending = harness.lib.download({
            url: 'https://x/a.asax', name: 'demo', env: 'prod', signal: controller.signal,
        });
        if (result === 'success') await pending;
        else await expect(pending).rejects.toThrow('failed');
        controller.abort();
        expect(cancel).not.toHaveBeenCalled();
    });

    it('给了 integrity 时校验，不符时不落盘', async () => {
        const descriptor = descriptorOf('demo', '1.2.0');
        harness = createHarness({ startDownload: downloader(descriptor) });
        const digest = createHash('sha256').update(JSON.stringify(descriptor)).digest('hex');
        await expect(harness.lib.download({ url: 'https://x/a.asax', name: 'demo', env: 'prod', integrity: `sha256-${digest}` }))
            .resolves.toMatchObject({ version: '1.2.0' });
        await expect(harness.lib.download({ url: 'https://x/b.asax', name: 'demo', env: 'prod', integrity: '0'.repeat(64) }))
            .rejects.toThrow(/完整性校验失败/);
        expect(listUpdate(harness.dirs.update)).toEqual(['demo-prod-v1.2.0.asar']);
    });

    it('第一次下载前清空 .downloading/ 并删除旧版本留下的临时文件，正式的包保留', async () => {
        harness = createHarness({ startDownload: downloader(descriptorOf('demo', '1.2.0')) });
        const { update } = harness.dirs;
        const uuid = '1c9fd8e3-09d1-4fae-9084-08d0f4831f27';
        fse.outputFileSync(path.join(update, '.downloading', 'stale'), 'partial');
        fse.outputFileSync(path.join(update, `${uuid}.tmp-879d1432-4cac-46f3-9a6e-4904d0bc4318`), 'partial');
        fse.outputFileSync(path.join(update, uuid), 'partial');
        harness.write(update, 'old-prod-v1.0.0.asar', descriptorOf('old', '1.0.0'));
        fse.outputFileSync(path.join(update, 'notes.txt'), 'keep');

        await harness.lib.download({ url: 'https://x/demo-prod-v1.2.0.asax', name: 'demo', env: 'prod' });

        expect(listUpdate(update).sort()).toEqual(['demo-prod-v1.2.0.asar', 'notes.txt', 'old-prod-v1.0.0.asar']);
        expect(fs.readdirSync(path.join(update, '.downloading'))).toEqual([]);
    });

    it('同一次运行只在第一次下载前清理，之后的下载不再清（可能有下载正在写入）', async () => {
        harness = createHarness({ startDownload: downloader(descriptorOf('demo', '1.2.0')) });
        const staging = path.join(harness.dirs.update, '.downloading');
        await harness.lib.download({ url: 'https://x/a.asax', name: 'demo', env: 'prod' });
        fse.outputFileSync(path.join(staging, 'in-progress'), 'writing');
        await harness.lib.download({ url: 'https://x/b.asax', name: 'demo', env: 'prod' });
        expect(fs.readdirSync(staging)).toEqual(['in-progress']);
    });

    it('选包时不认下载中的临时目录', async () => {
        harness = createHarness();
        fse.outputFileSync(path.join(harness.dirs.update, '.downloading', 'x.asar'), JSON.stringify(descriptorOf('demo', '9.9.9')));
        await expect(harness.lib.get('demo', { env: 'prod' })).resolves.toBeNull();
    });

    it('只接受 .asax / .asar 地址', async () => {
        harness = createHarness();
        await expect(harness.lib.download({ url: 'https://x/a.zip', name: 'demo', env: 'prod' })).rejects.toThrow(/只接受/);
    });
});

describe('libs/pkg removeOtherVersions', () => {
    beforeEach(() => { harness = createHarness(); });

    it('删除下载目录中同名同环境的其他版本，保留该版本、其他环境、其他包与内置目录', async () => {
        const { dirs, lib, write } = harness;
        write(dirs.builtin, 'demo-prod-v1.0.0.asar', descriptorOf('demo', '1.0.0'));
        write(dirs.update, 'demo-prod-v1.1.0.asar', descriptorOf('demo', '1.1.0'));
        write(dirs.update, 'demo-prod-v1.2.0.asar', descriptorOf('demo', '1.2.0'));
        write(dirs.update, 'other-prod-v1.0.0.asar', descriptorOf('other', '1.0.0'));
        write(dirs.update, 'demo-test-v1.1.0.asar', descriptorOf('demo', '1.1.0', { env: 'test' }));

        const pkg = await lib.get('demo', { env: 'prod', version: '1.2.0' });
        expect(lib.removeOtherVersions(pkg)).toEqual({ removed: 1 });
        expect(fs.readdirSync(dirs.update).sort()).toEqual(['demo-prod-v1.2.0.asar', 'demo-test-v1.1.0.asar', 'other-prod-v1.0.0.asar']);
        expect(fs.readdirSync(dirs.builtin)).toEqual(['demo-prod-v1.0.0.asar']);
    });

    it.each([PKG_SOURCE.DEV_SERVER, PKG_SOURCE.FILE])('非 semver 来源 %s 不处理', source => {
        const { dirs, lib, write } = harness;
        write(dirs.update, 'demo-prod-v1.1.0.asar', descriptorOf('demo', '1.1.0'));
        expect(lib.removeOtherVersions({ name: 'demo', env: 'prod', version: '1.0.0', source })).toEqual({ removed: 0 });
        expect(fs.readdirSync(dirs.update)).toEqual(['demo-prod-v1.1.0.asar']);
    });

    it('缺少环境时不把它当成所有环境，不删除文件', () => {
        const { dirs, lib, write } = harness;
        write(dirs.update, 'demo-prod-v1.1.0.asar', descriptorOf('demo', '1.1.0'));
        expect(lib.removeOtherVersions({ name: 'demo', version: '1.2.0', source: PKG_SOURCE.SEMVER })).toEqual({ removed: 0 });
        expect(fs.readdirSync(dirs.update)).toEqual(['demo-prod-v1.1.0.asar']);
    });
});
