/**
 * 按 Session 复用的旧版请求策略。宿主在 ready 后、首个窗口前显式安装。
 *
 * 启动阶段：为全部请求补 Referer；主窗口阶段：只对 urls 内的服务地址
 * 收发内存 cookie，并将 Origin / Referer 设为完整请求 URL。
 * cookie 的合并/序列化有意沿用 develop，不改变 Path / SameSite 等旧行为。
 * 本模块独占该 Session 的两个 webRequest 监听；窗口、包不能再单独注册它们。
 */
const libCookie = require('cookie');

const managers = new WeakMap();

function normalizeUrls(urls) {
    if (!Array.isArray(urls)) throw new TypeError('requestPolicy urls must be an array of HTTP(S) service origins');
    return [...new Set(urls.map(value => {
        if (typeof value !== 'string') throw new TypeError('requestPolicy urls must contain strings');
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol)
            || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
            throw new TypeError('requestPolicy urls must be HTTP(S) service origins without credentials, path, query or hash');
        }
        return url.origin;
    }))].sort();
}

/**
 * @param {import('electron').Session} session 宿主选择的 Session，不改变其生命周期
 * @param {{ urls: string[] }} options HTTP(S) 服务根地址（不带通配符或业务路径）
 * @returns {{ enterMain: Function, dispose: Function }} 同一 Session / 地址集返回同一实例
 */
function install(session, { urls } = {}) {
    if (!session || typeof session.webRequest?.onBeforeSendHeaders !== 'function'
        || typeof session.webRequest?.onHeadersReceived !== 'function') {
        throw new TypeError('requestPolicy requires an Electron Session');
    }
    const origins = normalizeUrls(urls);
    const key = JSON.stringify(origins);
    const existing = managers.get(session);
    if (existing) {
        if (existing.key !== key) throw new Error('requestPolicy is already installed for this Session with different urls');
        return existing.api;
    }

    const allowed = new Set(origins);
    const cookieJar = new Map();
    let main = false;
    let disposed = false;

    function matches(url) {
        return allowed.has(new URL(url).origin);
    }

    function onBeforeSendHeaders(details, callback) {
        if (details.requestHeaders) {
            if (!main) {
                details.requestHeaders.Referer = details.url;
            } else if (matches(details.url)) {
                details.requestHeaders.Cookie = cookieJar.get(new URL(details.url).hostname) || '';
                details.requestHeaders.Origin = details.url;
                details.requestHeaders.Referer = details.url;
            }
        }
        callback({ requestHeaders: details.requestHeaders });
    }

    function onHeadersReceived(details, callback) {
        if (main && matches(details.url)) {
            const hostname = new URL(details.url).hostname;
            let setCookies = [];
            for (const name in details.responseHeaders) {
                if (name.toLowerCase() === 'set-cookie') setCookies = details.responseHeaders[name];
            }
            const merged = Object.assign({},
                libCookie.parse(cookieJar.get(hostname) || ''),
                libCookie.parse(setCookies.join('')));
            let value = '';
            for (const name in merged) value += libCookie.serialize(name, merged[name]) + ';';
            cookieJar.set(hostname, value);
        }
        // 不改写服务端响应；旧回调的 response 字段不属于 Electron API，实际也未替换响应头。
        callback({});
    }

    const api = Object.freeze({
        enterMain() {
            if (disposed) throw new Error('requestPolicy has been disposed');
            main = true;
        },
        dispose() {
            if (disposed) return;
            session.webRequest.onBeforeSendHeaders(null);
            session.webRequest.onHeadersReceived(null);
            cookieJar.clear();
            managers.delete(session);
            disposed = true;
        },
    });

    session.webRequest.onBeforeSendHeaders(onBeforeSendHeaders);
    session.webRequest.onHeadersReceived(onHeadersReceived);
    managers.set(session, { key, api });
    return api;
}

module.exports = { install };
