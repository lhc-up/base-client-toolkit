const { ipcMain, BrowserWindow } = require('electron');
const { serializeForIpc } = require('../shared/serializer');
const { okEnvelope, errorEnvelope } = require('../shared/envelope');
const { isValidIdentifier } = require('../shared/naming');
const {
    EVENT_CHANNEL,
    META_GET_SCHEMA_CHANNEL,
} = require('./protocol');

const registeredSchemas = new Map();
let initialized = false;
const diagnosticTimes = new Map();
const DIAGNOSTIC_INTERVAL_MS = 60000;
const MAX_DIAGNOSTICS = 128;

// 顶层保留字：preload 端 appNotice 顶层挂 subscribe/unsubscribe/once 语法糖，
// namespace 名与之冲突会覆盖顶层方法。此处对齐禁用，让用户 init 就早报错。
const RESERVED_TOP_LEVEL_KEYS = new Set(['subscribe', 'unsubscribe', 'once']);

/**
 * 校验 Notice schema 的形态与命名合规。
 * 抛错则 schema 不合规；无返回值。
 *
 * @param {Object} schema
 * @param {string} schema.namespace 合法 JS 标识符，且不为顶层保留字（subscribe / unsubscribe / once）
 * @param {string[]} schema.events 事件名数组，每项须为合法 JS 标识符
 * @throws {Error} 任何不合规抛错
 */
function validateNoticeSchema(schema) {
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
        throw new Error('Notice schema must be an object');
    }
    const { namespace, events } = schema;
    if (!isValidIdentifier(namespace)) {
        throw new Error(
            `Notice schema namespace "${namespace}" invalid ` +
            `(must match /^[A-Za-z_][A-Za-z0-9_]*$/)`,
        );
    }
    if (RESERVED_TOP_LEVEL_KEYS.has(namespace)) {
        throw new Error(
            `Notice schema namespace "${namespace}" collides with top-level API ` +
            `(reserved: subscribe / unsubscribe / once)`,
        );
    }
    if (!Array.isArray(events)) {
        throw new Error(`Notice schema "${namespace}" requires events array`);
    }
    for (const ev of events) {
        if (!isValidIdentifier(ev)) {
            throw new Error(
                `Notice schema "${namespace}": invalid event name "${ev}" ` +
                `(must match /^[A-Za-z_][A-Za-z0-9_]*$/)`,
            );
        }
    }
}

function registerSchema(schema) {
    validateNoticeSchema(schema);
    const { namespace, events } = schema;
    if (registeredSchemas.has(namespace)) {
        throw new Error(`Notice namespace "${namespace}" conflict`);
    }
    registeredSchemas.set(namespace, [...events]);
}

/**
 * 初始化 Notice，注册 schema 列表并挂载元通道 listener。
 *
 * @param {{ userSchemas: Object[] }} opts
 * @throws {Error} opts 缺失、userSchemas 非数组、schema 校验不通过或 namespace 冲突时抛错
 */
function init(opts) {
    if (!opts || !Array.isArray(opts.userSchemas)) {
        throw new Error('Notice.init requires { userSchemas: Array }');
    }
    for (const schema of opts.userSchemas) {
        registerSchema(schema);
    }
    ipcMain.on(META_GET_SCHEMA_CHANNEL, handleGetSchema);
    initialized = true;
}

/**
 * 在 init 之后追加注册一个 schema（用于运行期挂载的包）。
 *
 * @param {Object} schema 同 init 中 userSchemas 的单项
 * @throws {Error} 未 init、schema 校验不通过或 namespace 冲突时抛错
 */
function register(schema) {
    if (!initialized) {
        throw new Error('Notice.register requires Notice.init first');
    }
    registerSchema(schema);
}

/**
 * 注销一个 namespace。之后推送该 namespace 的事件会丢弃并限频告警。
 * namespace 不存在时静默返回。
 *
 * @param {string} namespace
 * @returns {boolean} 是否确有注销
 */
function unregister(namespace) {
    return registeredSchemas.delete(namespace);
}

function handleGetSchema(event) {
    try {
        const list = [...registeredSchemas.entries()].map(([namespace, events]) => ({
            namespace,
            events,
        }));
        event.returnValue = okEnvelope(serializeForIpc(list));
    } catch (err) {
        event.returnValue = errorEnvelope(serializeForIpc(err));
    }
}

function parseFullEventName(fullEventName) {
    if (typeof fullEventName !== 'string') {
        throw new Error('Notice event name must be a string');
    }
    const idx = fullEventName.indexOf('.');
    if (idx <= 0 || idx === fullEventName.length - 1) {
        throw new Error(`Notice event "${fullEventName}" malformed (expected "ns.event")`);
    }
    return {
        namespace: fullEventName.slice(0, idx),
        eventName: fullEventName.slice(idx + 1),
    };
}

function assertRegistered(fullEventName) {
    const { namespace, eventName } = parseFullEventName(fullEventName);
    const events = registeredSchemas.get(namespace);
    if (!events || !events.includes(eventName)) {
        throw new Error(`Notice event "${fullEventName}" not registered`);
    }
}

/** 日志失败也不能影响通知调用方；缓存有上限，不随错误事件名无限增长。 */
function report(level, message, error) {
    const key = `${level}:${message}`;
    const now = Date.now();
    const previous = diagnosticTimes.get(key);
    if (previous !== undefined && now >= previous && now - previous < DIAGNOSTIC_INTERVAL_MS) return;
    if (!diagnosticTimes.has(key) && diagnosticTimes.size >= MAX_DIAGNOSTICS) {
        diagnosticTimes.delete(diagnosticTimes.keys().next().value);
    }
    diagnosticTimes.set(key, now);
    try {
        // 仅诊断失败时加载日志，正常发送和 schema 装配不新增文件系统副作用。
        require('../main/libs/logger')[level](message, error);
    } catch {
        try { console[level](message, error); } catch { /* 诊断本身失败时丢弃 */ }
    }
}

function eventLabel(fullEventName) {
    return typeof fullEventName === 'string' ? fullEventName.slice(0, 200) : `<${typeof fullEventName}>`;
}

function canPublish(fullEventName) {
    try {
        assertRegistered(fullEventName);
        return true;
    } catch (error) {
        report('warn', `[Notice] 已丢弃无效或未注册的通知 "${eventLabel(fullEventName)}"`, error);
        return false;
    }
}

function isClosed(win) {
    return !win || win.isDestroyed?.() || !win.webContents || win.webContents.isDestroyed?.();
}

/** 每个窗口单独隔离：一个窗口发送失败不能阻止向其余窗口发送。 */
function sendToWindow(win, fullEventName, safeArgs) {
    try {
        if (isClosed(win)) return;
        win.webContents.send(EVENT_CHANNEL, fullEventName, safeArgs);
    } catch (error) {
        // 检查后到 send 前关闭也是正常竞态；其余错误仍记录诊断。
        try { if (isClosed(win)) return; } catch { /* 窗口状态读取失败，按发送失败记录 */ }
        report('error', `[Notice] 通知 "${eventLabel(fullEventName)}" 发送失败`, error);
    }
}

/**
 * 推送事件到所有窗口。运行期发送不抛异常：无效或未注册事件丢弃并限频告警，
 * 已关闭窗口跳过，单个窗口发送失败记日志后继续。没有窗口或没有订阅者是正常情况。
 *
 * @param {string} fullEventName 形如 "namespace.event"
 * @param {...*} args 推送 payload 参数（任意个，含零个）；整体经 serializeForIpc 编码为数组后发送
 * @returns {void} 不提供接收或处理成功的确认
 */
function broadcast(fullEventName, ...args) {
    if (!canPublish(fullEventName)) return;
    try {
        const safeArgs = serializeForIpc(args);
        for (const win of BrowserWindow.getAllWindows()) {
            sendToWindow(win, fullEventName, safeArgs);
        }
    } catch (error) {
        report('error', `[Notice] 通知 "${eventLabel(fullEventName)}" 广播失败`, error);
    }
}

/**
 * 推送事件到指定窗口。窗口不存在或已关闭则静默忽略；
 * 无效或未注册事件丢弃并限频告警，发送失败记日志，不向调用方抛异常。
 *
 * @param {string} fullEventName 形如 "namespace.event"
 * @param {number} windowId BrowserWindow.id
 * @param {...*} args 推送 payload 参数（任意个，含零个）；整体经 serializeForIpc 编码为数组后发送
 * @returns {void} 不提供接收或处理成功的确认
 */
function direct(fullEventName, windowId, ...args) {
    if (!canPublish(fullEventName)) return;
    try {
        const win = BrowserWindow.fromId(windowId);
        if (isClosed(win)) return;
        sendToWindow(win, fullEventName, serializeForIpc(args));
    } catch (error) {
        report('error', `[Notice] 通知 "${eventLabel(fullEventName)}" 定向发送失败`, error);
    }
}

/**
 * 清理元通道 listener 和 namespace 注册表。
 * 约定在 app 'will-quit' 中调用；正常运行不需要主动调用。
 */
function cleanup() {
    ipcMain.removeAllListeners(META_GET_SCHEMA_CHANNEL);
    registeredSchemas.clear();
    diagnosticTimes.clear();
    initialized = false;
}

module.exports = {
    init,
    register,
    unregister,
    broadcast,
    direct,
    cleanup,
    validateNoticeSchema,
};
