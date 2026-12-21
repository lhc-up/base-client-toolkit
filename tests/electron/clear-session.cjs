const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

async function runElectron() {
    const { app, BrowserWindow, session } = require('electron');
    const config = JSON.parse(process.env.BC_CLEAR_SESSION_TEST);
    app.setPath('userData', path.join(config.folder, 'profile'));
    app.disableHardwareAcceleration();
    app.on('window-all-closed', () => {});
    await app.whenReady();
    const toolkitRoot = process.env.BC_TEST_TOOLKIT_ROOT || path.resolve(__dirname, '../..');
    const clearSession = require(path.join(toolkitRoot, 'src/main/libs/clearSession'));
    const store = require(path.join(toolkitRoot, 'src/main/libs/store'));
    const Logger = require(path.join(toolkitRoot, 'src/main/libs/logger'));
    const paths = require(path.join(toolkitRoot, 'src/main/paths')).getFilePathConfig();
    const resource = path.join(paths.storageResource, 'retained.json');
    const pkg = path.join(paths.updatePackage, 'retained.asax');
    const windows = [];
    const open = async () => {
        const win = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, nodeIntegration: false } });
        windows.push(win);
        await win.loadURL(config.origin + '/page');
        return win;
    };
    try {
        if (config.phase === 'seed') {
            const win = await open();
            await win.webContents.executeJavaScript(`(async () => {
                localStorage.setItem('school-login-name', 'probe-school');
                localStorage.setItem('timestamp-save-paper-probe', '123456');
                sessionStorage.setItem('token', 'probe-token');
                await new Promise((resolve, reject) => {
                    const request = indexedDB.open('r2-db', 1);
                    request.onupgradeneeded = () => request.result.createObjectStore('answers');
                    request.onerror = () => reject(request.error);
                    request.onsuccess = () => {
                        const db = request.result;
                        const tx = db.transaction('answers', 'readwrite');
                        tx.objectStore('answers').put('browser-answer', 'key');
                        tx.oncomplete = () => { db.close(); resolve(); };
                        tx.onerror = () => reject(tx.error);
                    };
                });
                await (await caches.open('r2-cache')).put('/cached', new Response('browser cache'));
                return fetch('/http-cache').then(r => r.text());
            })()`);
            await session.defaultSession.cookies.set({
                url: config.origin, name: 'r2Sid', value: 'seed', expirationDate: Date.now() / 1000 + 3600,
            });
            store.set('retained-answer', { answer: 42 });
            await store.setFile('retained-answer.json', Buffer.from('file answer'));
            fs.writeFileSync(resource, 'resource');
            fs.writeFileSync(pkg, 'package');
            session.defaultSession.flushStorageData();
            await session.defaultSession.cookies.flushStore();
            console.log('CLEAR_SESSION_SEEDED');
        } else {
            assert.ok((await session.defaultSession.cookies.get({ url: config.origin })).some(c => c.name === 'r2Sid'));
            await clearSession(session.defaultSession);
            const win = await open();
            const browser = await win.webContents.executeJavaScript(`(async () => ({
                local: localStorage.getItem('school-login-name'),
                lastSave: localStorage.getItem('timestamp-save-paper-probe'),
                token: sessionStorage.getItem('token'),
                dbNames: (await indexedDB.databases()).map(db => db.name),
                cacheNames: await caches.keys(),
                http: await fetch('/http-cache').then(r => r.text()),
            }))()`);
            assert.deepStrictEqual(browser, { local: null, lastSave: null, token: null, dbNames: [], cacheNames: [], http: '2' });
            assert.deepStrictEqual(await session.defaultSession.cookies.get({ url: config.origin }), []);
            assert.deepStrictEqual(store.get('retained-answer'), { answer: 42 });
            assert.strictEqual((await store.getFile('retained-answer.json')).toString(), 'file answer');
            assert.strictEqual(fs.readFileSync(resource, 'utf8'), 'resource');
            assert.strictEqual(fs.readFileSync(pkg, 'utf8'), 'package');

            // 同次进程运行后续创建窗口时不自动再次清理。
            await win.webContents.executeJavaScript('localStorage.setItem("current-run", "retained")');
            const next = await open();
            assert.strictEqual(await next.webContents.executeJavaScript('localStorage.getItem("current-run")'), 'retained');
            assert.strictEqual(next.webContents.session, session.defaultSession);
            console.log('CLEAR_SESSION_PASSED: browser storage and HTTP cache reset; Store/files/resources/packages retained; same-run windows share Session');
        }
    } finally {
        for (const win of windows) if (!win.isDestroyed()) win.destroy();
        await Logger.shutdown();
    }
}

async function runParent() {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-clear-session-'));
    let cacheRequests = 0;
    const server = http.createServer((req, res) => {
        if (req.url === '/http-cache') {
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.end(String(++cacheRequests));
        } else {
            res.setHeader('Content-Type', 'text/html');
            res.setHeader('Cache-Control', 'no-store');
            res.end('<!doctype html><title>Session cleanup</title>');
        }
    });
    try {
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        for (const phase of ['seed', 'verify']) {
            const env = { ...process.env, BC_CLEAR_SESSION_TEST: JSON.stringify({
                folder, phase, origin: `http://127.0.0.1:${server.address().port}`,
            }) };
            delete env.ELECTRON_RUN_AS_NODE;
            await new Promise((resolve, reject) => {
                const child = spawn(require('electron'), [__filename], { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
                let output = '';
                let timedOut = false;
                const timer = setTimeout(() => { timedOut = true; child.kill(); }, 45000);
                child.stdout.on('data', chunk => { output += chunk; });
                child.stderr.on('data', chunk => { output += chunk; });
                child.on('error', error => { clearTimeout(timer); reject(error); });
                child.on('close', code => {
                    clearTimeout(timer);
                    process.stdout.write(output);
                    if (timedOut || code !== 0) return reject(new Error(`Electron ${phase} failed (${code})`));
                    const marker = phase === 'seed' ? 'CLEAR_SESSION_SEEDED' : 'CLEAR_SESSION_PASSED';
                    if (!output.includes(marker)) return reject(new Error(`Missing ${marker}`));
                    resolve();
                });
            });
        }
        assert.strictEqual(cacheRequests, 2);
    } finally {
        await new Promise(resolve => server.close(resolve));
        const resolved = path.resolve(folder);
        assert.strictEqual(path.dirname(resolved), path.resolve(os.tmpdir()));
        assert.ok(path.basename(resolved).startsWith('bc-clear-session-'));
        fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
    }
}

if (process.versions.electron) {
    runElectron().then(() => require('electron').app.exit(0)).catch(error => {
        console.error(error);
        require('electron').app.exit(1);
    });
} else {
    runParent().catch(error => { console.error(error); process.exitCode = 1; });
}
