const Logger = require('./logger');

/**
 * 清理浏览器存储与 HTTP 缓存，不涉及主进程 Store、资源文件或更新包。
 * 宿主在 ready 后、首个窗口前 await，一次进程启动调用一次；不挂到窗口或包的生命周期。
 * 单项清理失败记 warn，仍等待另一项完成并允许启动。
 * @param {import('electron').Session} session 宿主选择的 Session
 * @returns {Promise<void>}
 */
async function clearSession(session) {
    if (!session || typeof session.clearStorageData !== 'function' || typeof session.clearCache !== 'function') {
        throw new TypeError('clearSession requires an Electron Session');
    }

    async function clear(name, action) {
        try {
            await action();
        } catch (err) {
            Logger.warn(`[启动] 清理${name}失败，继续启动`, err);
        }
    }

    await Promise.all([
        clear('浏览器存储', () => session.clearStorageData()),
        clear('HTTP 缓存', () => session.clearCache()),
    ]);
}

module.exports = clearSession;
