# Session 请求策略

`main/libs/requestPolicy` 是宿主显式启用的旧版兼容能力。只有作用地址由业务配置；cookie 与请求头行为固定对齐 develop。模块不自动选择 Session、不在导入时注册监听，也不改变 Electron Session 的生命周期。

```js
const { session } = require('electron');
const requestPolicy = require('@base-client/toolkit/main/libs/requestPolicy');

// ready 后、首个窗口加载前。urls 是 HTTP(S) 服务根地址，不带通配符、路径或查询串。
const requests = requestPolicy.install(session.defaultSession, {
    urls: ['https://api.example.test', 'http://127.0.0.1:8081'],
});

// 启动页检查完成，在主窗口第一次请求前切换。
requests.enterMain();

// 宿主不再使用策略时可解除监听、清空内存罐；不清浏览器存储，也不销毁 Session。
requests.dispose();
```

## 两个固定阶段

| 阶段 | 请求头 | 响应处理 |
|---|---|---|
| 安装后的启动阶段 | 所有请求补 `Referer = 完整请求 URL`；Origin/Cookie 保持原样 | 不维护手工 cookie 罐 |
| enterMain 后 | 仅配置 origin 内注入该 hostname 的 Cookie，并设置 `Origin` / `Referer = 完整请求 URL` | 仅配置 origin 内合并 Set-Cookie 到内存罐 |

主阶段匹配完整 origin（协议、hostname、有效端口），cookie 罐按 hostname 分组。配置范围外的头保持不变。原有 Authorization 等业务头保留。

cookie 使用 develop 的 `cookie@0.3.1` 解析与合并方式，包括属性混入、多个 Set-Cookie 拼接、过期/删除处理等旧行为。这里承接迁移兼容，不作为符合浏览器 cookie 规范的新实现；本版不顺带修改这些既有行为。

## 同一个 Session 复用

进程内用 WeakMap 按 Session 对象保存管理器。相同 Session、相同归一化地址集重复安装返回同一对象，阶段和 cookie 不重置；地址顺序、重复项、根地址末尾斜杠不影响复用。同一个 Session 改传不同范围会报错，避免悄悄改写正在使用的规则。

两个 webRequest 监听各安装一次，`enterMain` 只改变内部阶段；管理器生命周期独立于窗口。启动窗口销毁不清空罐、不移除监听，主窗口继续使用。独立 Session/客户端进程之间不共享状态。

**宿主必须独占这两个监听。** Electron 对每类 webRequest 只使用最后注册的 listener；启用本模块后，窗口/包不得另行注册 onBeforeSendHeaders/onHeadersReceived，或依赖之前注册的 listener 与它同时生效。dispose 同样以独占约定为前提。

问卷的包由整合宿主挂载时，不安装第二份策略。整合现有启动页行为另按其业务清单确认，不能因复用公共实现提前改变。
