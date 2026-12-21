/**
 * 包的通用操作（主进程）：`get` / `download` / `removeOtherVersions` / `parseDevSources`。
 * 行为见 createPkgLib.js，设计见 docs/design/pkg-source.md。
 */
const path = require('path');
const os = require('os');
const { createHash, randomUUID } = require('crypto');
const { pathToFileURL } = require('url');
const fse = require('fs-extra');
const semver = require('semver');
const { app, net, session } = require('electron');

const logger = require('../logger');
const { createDownload } = require('../download');
const { getFilePathConfig } = require('../../paths');
const { resolveResource } = require('../resourceRoot');
const { HOST_RUNTIME_KEY } = require('../../../shared/hostKeys');
const { createPkgLib } = require('./createPkgLib');
const { readPkgDescriptor } = require('./readPkgDescriptor');
const { BUILTIN_PKG_DIR } = require('../../frameContract');

const FETCH_TIMEOUT_MS = 5000;

/**
 * GET 一个 JSON（本地调试时读 dev server 上的描述文件）。
 *
 * @param {string} url
 * @returns {Promise<Object>}
 */
function fetchJson(url) {
    return new Promise((resolve, reject) => {
        const req = net.request({ url, method: 'GET', session: session.defaultSession, redirect: 'manual' });
        let timer;
        let settled = false;
        const finish = (error, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (error) reject(error);
            else resolve(value);
        };
        const armTimeout = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                finish(new Error(`超时（${FETCH_TIMEOUT_MS}ms）`));
                req.abort();
            }, FETCH_TIMEOUT_MS);
        };
        req.on('response', res => {
            res.on('error', err => finish(err));
            if (res.statusCode !== 200) {
                finish(new Error(`HTTP ${res.statusCode}`));
                res.resume();
                return;
            }
            if (settled) { res.resume(); return; }
            armTimeout();
            const chunks = [];
            res.on('data', chunk => {
                if (settled) return;
                chunks.push(chunk);
                armTimeout();
            });
            res.on('end', () => {
                try {
                    finish(null, JSON.parse(Buffer.concat(chunks).toString('utf8')));
                } catch (err) {
                    finish(err);
                }
            });
        });
        // 保留原 Node 请求不跟随重定向、非 200 即失败的约定。
        req.on('redirect', status => {
            finish(new Error(`HTTP ${status}`));
            req.abort();
        });
        req.on('error', err => finish(err));
        armTimeout();
        try {
            req.end();
        } catch (err) {
            finish(err);
        }
    });
}

module.exports = createPkgLib({
    path,
    fse,
    semver,
    logger,
    readPkgDescriptor,
    fetchJson,
    startDownload: createDownload().start,
    randomUUID,
    createHash,
    toFileUrl: filePath => pathToFileURL(filePath).href,
    // 未建立宿主运行时（存量项目）时视为打包运行
    getHostRuntime: () => globalThis[Symbol.for(HOST_RUNTIME_KEY)] || {},
    // 内置目录：<资源根目录>/packages。调用时计算：资源根目录取决于宿主运行方式
    getBuiltinDir: () => resolveResource(BUILTIN_PKG_DIR),
    getUpdateDir: () => getFilePathConfig().updatePackage,
    // 按用户数据目录名区分（宿主用 setUserDataDirByName 设为 package.json 的 name）：productName 相同的客户端
    // 可同时运行，按 productName 区分会互相清掉对方正在使用的副本
    getCopyDir: () => path.join(os.tmpdir(), 'base-client', path.basename(app.getPath('userData')), 'pkg-copies'),
});
