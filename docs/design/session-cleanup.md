# 启动会话清理

R2 迁移对齐决定（2026-12-20）：问卷与整合客户端沿用 `defaultSession`，每次进程启动在首个窗口加载前清理浏览器数据，恢复 develop 每次使用新分区、不复用上次浏览器状态的表现。

```js
const { app, session } = require('electron');
const clearSession = require('@base-client/toolkit/main/libs/clearSession');

app.whenReady().then(async () => {
    // 实际宿主先确认已取得单实例锁；未取得时不能执行清理。
    await clearSession(session.defaultSession);
    // 再安装请求策略、创建启动窗口。
});
```

宿主选择 Session；函数不创建、替换或销毁 Session，不新增业务配置。宿主只在启动入口调用一次，窗口创建、包挂载、子应用切换均不自动清理。同次运行的窗口继续共享原 Session。

清理并等待以下两项结束：

- `session.clearStorageData()`：Chromium 管理的浏览器存储，包括 cookie、localStorage、IndexedDB、CacheStorage 等。
- `session.clearCache()`：HTTP 缓存。

两项并行执行，任一项同步抛错或异步拒绝均记 warn，仍等待另一项后返回，不新增启动阻断。参数不是有效 Session 时抛 TypeError，属于接线错误。函数不读写文件目录，因此不删除主进程 Store、答案文件、Resource、Packages 或 Logs，也不清理旧版遗留的分区目录。

不将清理隐式放入 requestPolicy.install、BaseWindow.create 或 host.mount，避免运行中丢失数据。浏览器清理不是业务数据迁移，也不改变选包及下载策略。

验证入口：`npm test` 覆盖完成等待、单项故障、同步/异步失败、Session 绑定和错误参数；`npm run test:electron:clear-session` 使用独立 profile 与本地 HTTP，跨两个实际 Electron 进程验证浏览器存储/HTTP 缓存清空、实际 toolkit Store/文件和资源/更新包保留，以及同次运行的新窗口继续共享数据。测试不会操作实际用户数据。

本接口目前在未发布源码中，待 toolkit 集中发布及业务依赖接入后正式使用。
