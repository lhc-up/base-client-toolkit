import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { install } = require('../src/main/libs/requestPolicy');

function createSession() {
    const handlers = {};
    const webRequest = Object.fromEntries(['onBeforeSendHeaders', 'onHeadersReceived'].map(name => [name,
        vi.fn(listener => { handlers[name] = listener; }),
    ]));
    return { session: { webRequest }, handlers };
}

function send(fixture, url, headers = {}) {
    let response;
    fixture.handlers.onBeforeSendHeaders({ url, requestHeaders: headers }, value => { response = value; });
    return response.requestHeaders;
}

function receive(fixture, url, responseHeaders) {
    const callback = vi.fn();
    fixture.handlers.onHeadersReceived({ url, responseHeaders, statusLine: 'HTTP/1.1 200 OK' }, callback);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith({});
}

const api = 'https://api.example.test';
const other = 'https://other.example.test';

describe('requestPolicy：每个 Session 复用一份管理器', () => {
    it('地址归一化后重复安装不重置阶段、cookie 或监听', () => {
        const fixture = createSession();
        const policy = install(fixture.session, { urls: [api + '/', other, api] });
        policy.enterMain();
        receive(fixture, api + '/login', { 'Set-Cookie': ['sid=first'] });
        expect(install(fixture.session, { urls: [other + '/', api] })).toBe(policy);
        expect(send(fixture, api + '/echo').Cookie).toBe('sid=first;');
        expect(fixture.session.webRequest.onBeforeSendHeaders).toHaveBeenCalledTimes(1);
        expect(fixture.session.webRequest.onHeadersReceived).toHaveBeenCalledTimes(1);
    });

    it('同一 Session 不允许悄悄替换地址范围', () => {
        const fixture = createSession();
        install(fixture.session, { urls: [api] });
        expect(() => install(fixture.session, { urls: [other] })).toThrow(/different urls/);
        expect(fixture.session.webRequest.onBeforeSendHeaders).toHaveBeenCalledTimes(1);
    });

    it('不同 Session 的阶段和 cookie 相互独立', () => {
        const a = createSession(), b = createSession();
        install(a.session, { urls: [api] }).enterMain();
        install(b.session, { urls: [api] });
        receive(a, api + '/login', { 'Set-Cookie': ['sid=a'] });
        expect(send(a, api + '/echo').Cookie).toBe('sid=a;');
        expect(send(b, api + '/echo')).toEqual({ Referer: api + '/echo' });
        install(b.session, { urls: [api] }).enterMain();
        expect(send(b, api + '/echo').Cookie).toBe('');
    });

    it('dispose 只解除自己的约定监听，重新安装回到启动阶段且没有旧 cookie', () => {
        const fixture = createSession();
        const policy = install(fixture.session, { urls: [api] });
        policy.enterMain();
        receive(fixture, api, { 'Set-Cookie': ['sid=old'] });
        policy.dispose();
        policy.dispose();
        expect(fixture.handlers.onBeforeSendHeaders).toBe(null);
        expect(fixture.handlers.onHeadersReceived).toBe(null);
        expect(fixture.session.webRequest.onBeforeSendHeaders).toHaveBeenCalledTimes(2);
        expect(() => policy.enterMain()).toThrow(/disposed/);
        const replacement = install(fixture.session, { urls: [other] });
        expect(replacement).not.toBe(policy);
        expect(send(fixture, other)).toEqual({ Referer: other });
        replacement.enterMain();
        expect(send(fixture, other).Cookie).toBe('');
    });

    it.each([undefined, ['file:///C:/tmp'], ['https://api.example.test/path'], ['https://user:pass@api.example.test'], ['https://api.example.test?x=1'], ['*://*.example.test/*']])(
        '拒绝不符合服务根地址约定的配置 %j，且不占用监听', urls => {
            const fixture = createSession();
            expect(() => install(fixture.session, { urls })).toThrow();
            expect(fixture.session.webRequest.onBeforeSendHeaders).not.toHaveBeenCalled();
        },
    );

    it('拒绝缺少 webRequest 的 Session', () => {
        expect(() => install({}, { urls: [api] })).toThrow(/Session/);
    });
});

describe('requestPolicy：develop 两阶段的请求行为', () => {
    it('启动阶段给范围外请求也补 Referer，不管理 cookie、不覆盖 Origin 或 token', () => {
        const fixture = createSession();
        install(fixture.session, { urls: [api] });
        receive(fixture, api + '/config', { 'Set-Cookie': ['sid=startup'] });
        expect(send(fixture, other + '/image', { Cookie: 'native=1', Origin: 'existing', Authorization: 'token' })).toEqual({
            Cookie: 'native=1', Origin: 'existing', Authorization: 'token', Referer: other + '/image',
        });
        install(fixture.session, { urls: [api] }).enterMain();
        expect(send(fixture, api + '/echo').Cookie).toBe('');
    });

    it('主窗口对完整 origin 匹配，保留完整 URL 的 Origin/Referer 和旧版空 Cookie 覆盖', () => {
        const fixture = createSession();
        const policy = install(fixture.session, { urls: [api, 'http://localhost:8081'] });
        policy.enterMain();
        policy.enterMain();
        const url = api + '/echo?q=1';
        expect(send(fixture, url, { Cookie: 'native=ignored', Authorization: 'token' })).toEqual({
            Cookie: '', Origin: url, Referer: url, Authorization: 'token',
        });
        expect(send(fixture, 'http://localhost:8081/echo').Origin).toBe('http://localhost:8081/echo');
        for (const outside of [other, 'http://api.example.test', 'https://api.example.test:444', 'https://api.example.test.evil', 'http://localhost:8082']) {
            expect(send(fixture, outside, { Cookie: 'native=1', Origin: 'native', Referer: 'native' })).toEqual({
                Cookie: 'native=1', Origin: 'native', Referer: 'native',
            });
        }
    });

    it('从响应积累 cookie、按 hostname 隔离，范围外响应不能污染 cookie 罐', () => {
        const fixture = createSession();
        install(fixture.session, { urls: [api, other] }).enterMain();
        receive(fixture, api + '/login', { 'sEt-CoOkIe': ['sid=a'] });
        receive(fixture, api + '/refresh', { 'Set-Cookie': ['extra=b'] });
        receive(fixture, other + '/login', { 'Set-Cookie': ['sid=other'] });
        receive(fixture, 'https://excluded.example.test', { 'Set-Cookie': ['sid=bad'] });
        receive(fixture, api + '/no-cookie', { 'Content-Type': ['application/json'] });
        expect(send(fixture, api + '/echo').Cookie).toBe('sid=a;extra=b;');
        expect(send(fixture, other + '/echo').Cookie).toBe('sid=other;');
    });

    it('同 hostname 的已配置端口共享罐，未配置端口不注入', () => {
        const fixture = createSession();
        install(fixture.session, { urls: [api, api + ':444'] }).enterMain();
        receive(fixture, api + '/login', { 'Set-Cookie': ['sid=a'] });
        expect(send(fixture, api + ':444/echo').Cookie).toBe('sid=a;');
        expect(send(fixture, api + ':445/echo')).toEqual({});
    });

    it('沿用旧解析器对属性、多 Set-Cookie、过期字段的既有处理，不偷偷修业务', () => {
        const fixture = createSession();
        install(fixture.session, { urls: [api] }).enterMain();
        receive(fixture, api, { 'Set-Cookie': ['sid=a; Path=/; HttpOnly; SameSite=Lax'] });
        expect(send(fixture, api).Cookie).toBe('sid=a;Path=%2F;SameSite=Lax;');
        receive(fixture, api, { 'Set-Cookie': ['sid=; Max-Age=0'] });
        expect(send(fixture, api).Cookie).toBe('sid=;Path=%2F;SameSite=Lax;Max-Age=0;');
        receive(fixture, api, { 'Set-Cookie': ['a=1', 'b=2'] });
        expect(send(fixture, api).Cookie).toContain('a=1b%3D2;');
    });
});
