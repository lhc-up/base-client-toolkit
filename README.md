# @base-client/toolkit

**Electron 增强工具包**，提供 Service、Notice、BaseWindow、窗口/系统工具库，以及 renderer 可直接使用的运行时 capability。

维护入口：[迁移阶段交接与重新 clone](docs/design/migration-handoff-2026-12-25.md)。原始设计与最终迁移决定已保存在 [历史索引](docs/design/history/README.md)，维护不依赖旧工作目录。

包边界为显式子路径导出，**没有根聚合入口**（`require('@base-client/toolkit')` 不可解析）。

## 安装

```bash
npm i @base-client/toolkit
```

需要项目自行安装的 peer 依赖：

| 包 | 版本范围 |
|---|---|
| `electron` | `>=22 <29`（实际只在 Electron 22 上验证过） |
| `electron-store` | `>=8 <9` |
| `log4js` | `>=6 <7` |
| `semver` | `>=7 <8` |

按子路径引入，例如：

```js
const { BaseWindow } = require('@base-client/toolkit/main');
```

子路径的完整列表见 `package.json` 的 `exports`。

Session 请求策略可通过 `@base-client/toolkit/main/libs/requestPolicy` 显式安装；宿主传入 Session 与服务地址，启动/主窗口阶段固定沿用旧版请求行为。同一 Session 复用监听与内存 cookie 罐，详见 [请求策略](docs/design/request-policy.md)。

## 环境要求 —— 两个不同的 Node 版本，别混

| | 数字 | 由谁决定 | 载体 |
|---|---|---|---|
| **运行时** | **Node 16.17**（下界） | 宿主 Electron 的内置 Node。`peerDependencies.electron` 当前为 `>=22 <29`，Electron 22 内置 16.17（已实测 `process.versions.node`） | `peerDependencies.electron` |
| **开发 / 测试** | **Node 20.19+**（见 `engines`） | 本仓工具链。当前由 eslint 10 的 `^20.19.0 \|\| ^22.13.0 \|\| >=24` 顶上去，高于 vitest 2 的 `^18 \|\| >=20` | `engines.node` + `.nvmrc` |

**本包代码本身从不运行在独立 Node 上** —— 它运行在 Electron 主进程里，所以运行时版本是
Electron 版本的导出结果，不由 `engines` 表达。`engines` 只管「要在本仓干活、跑 lint 和
测试，你的 Node 得是多少」。

```bash
nvm use            # 读 .nvmrc（22.15.1，实测通过 lint + 测试的版本）
npm install
npm run lint       # 版本兼容检查，详见下
npm test
```

> ⚠️ 在低于 `engines` 的 Node（如 16.x）上，`npm test` 与 `npm run lint` **都起不来**，
> 且报的是 `crypto$2.getRandomValues is not a function` 这类与版本八竿子打不着的错。
> 看到它先查 `node -v`。

### 运行时版本约束怎么被强制

`npm run lint` 用 `eslint-plugin-n` 的四条规则，把**运行时下界**施加于 `src/`：
语法（`es-syntax`）、语言层全局（`es-builtins`）、Node 内置模块与方法（`node-builtins`），
外加 `no-deprecated-api` 管上界。

下界**不手填**，由 `eslint.config.js` 从 `peerDependencies.electron` 算出 ——
改 peer 范围，约束自动跟着走。放宽到映射表外的 Electron 版本时配置会直接抛错，
提示必须补表并实测。

**两类仍未覆盖**：依赖内部的用法（eslint 不查 `node_modules`）、
非语法非 API 的环境差异（OpenSSL provider、原生模块 ABI）。
详见 `docs/design/architecture.md` §8.3。

## 包边界

| 子路径 | 进程 | 说明 |
|---|---|---|
| `/main` | main | 主进程聚合入口（capability 懒加载、BaseWindow、paths） |
| `/main/capability` | main | capability 聚合入口（懒加载） |
| `/main/capability/*` | main | 单个 capability（`example`/`update`/`download`/`archive`/`store`/`env`/`logger`） |
| `/main/enhance/*` | main | 窗口增强（如 `BaseWindow`） |
| `/main/libs/*` | main | 主进程通用库（见下表） |
| `/main/paths` | main | 受控路径配置（`getFilePathConfig`/`setPathConfig`）。**`setPathConfig` 须在任何 capability 以及 `libs/logger`、`libs/store` 被 require 之前调用**：它们加载时即读取路径并建目录，晚调用不生效且不报错 |
| `/service`、`/service/preload` | main / preload | Service 主端与 preload 桥 |
| `/notice`、`/notice/preload` | main / preload | Notice 主端与 preload 桥 |
| `/preload` | preload | preload 聚合入口（装配 `appService`/`appNotice`） |
| `/shared` | 通用 | 共享工具（envelope、serializer 等，不含 Node/Electron 依赖） |
| `/host` | main（宿主） | `exposeHostRuntime`、`createHost`：建立宿主运行时、挂载包。包不得引用 |
| `/runtime` | main（包） | `getHostRuntime`、`definePkg`：零依赖，打进包的 bundle |
| `/build` | 构建期 | `toolkitExternals`：bc.config `main.externals` 中使用 |

宿主、包与宿主运行时的完整设计见 `docs/design/host.md`。

### Notice 的运行期发送

`Notice.broadcast('namespace.event', ...args)` 与 `Notice.direct('namespace.event', windowId, ...args)` 不向业务调用方抛异常。未声明或格式错误的事件丢弃并记录 WARN；同类诊断每 60 秒最多记录一次，诊断缓存最多保留 128 项。窗口不存在、已关闭或没有订阅者时正常忽略；单个窗口发送失败记 ERROR 并继续其他窗口。日志失败也不会打断调用方。

`init` / `register` 的 schema 校验和命名冲突仍然抛错。preload 显式订阅时的参数校验保持不变。发送方法返回 `undefined`，不代表接收确认；需要确认对方处理结果的操作使用 Service。

```js
const { capability, paths } = require('@base-client/toolkit/main');
const { download } = require('@base-client/toolkit/main/capability');
const sm4 = require('@base-client/toolkit/main/libs/sm4');
```

## 主进程 libs（`/main/libs/*`）

| 库 | 形态 | 说明 |
|---|---|---|
| `download` | 目录 | Electron `net.request` 流式下载：多 URL fallback、进度回调、取消、临时文件原子晋升。`timeoutMs`（默认 180s）只管等响应头；body 传输阶段由 `idleTimeoutMs`（默认 60s，`<=0` 关闭）做停顿检测——连续无数据即 abort 并以 `DOWNLOAD_TIMEOUT` 失败 |
| `archive` | 目录 | ZIP 双向。`extractZip` 流式解压：可选解密 Transform 直连、独占目录替换、路径边界校验、staging 清理；可选 `flushTimeoutMs` 只限制 ZIP 解析结束后的文件写入等待，默认不设时限，不限制输入、解密或解析总时长，超时报 `ARCHIVE_FLUSH_TIMEOUT`。`createZip({ sources, output, level, signal })` 打包：`sources` 收绝对路径数组、文件或目录皆可，缺源即报 `ARCHIVE_SOURCE_MISSING`（不静默产出残缺 zip），先写 staging 再 rename 原子晋升 |
| `integrity` | 目录 | 异步流式完整性校验（sha256/md5） |
| `sm4` | 目录 | SM4-CBC 标准实现，Node crypto 风格 API（流式/非流式） |
| `scope` | 目录 | 受控 scope 规则：`/` 字符串或段数组规范化、逃逸拒绝、纯 fileName 校验 |
| `logger` | 文件 | log4js 封装，六级方法 + `print` + `shutdown`。顶层即 `configure`、无 init；轮转默认 500K × 10，要改参数须在 require 它之前调 `main/libs/loggerConfig` 的 `setLoggerConfig`。**契约：六级方法与 `shutdown` 永不抛**，失败走 `console.error` 次级通道自报并丢弃该条 —— 写日志不得影响主流程，调用方（尤其经 Service 跨进程的渲染层）可放心 fire-and-forget。要覆盖日志目录须在 require 本模块**之前**调 `setPathConfig({ log })` |
| `store` | 文件 | **持久存储，两类分开用**（详见下方小节） |
| `clearSession` | 文件 | `await clearSession(session)`：清理传入 Session 的浏览器存储及 HTTP 缓存；宿主在 ready 后、首个窗口前显式调用一次。单项失败记 warn、等待其他项后继续，不删除主进程持久文件。见 [会话清理](docs/design/session-cleanup.md) |
| `os` | 文件 | 平台判断与 Linux 系统信息（见下方「系统信息（os）」） |
| `shortcut` | 文件 | 全局热键（见下方「热键配置（shortcut）」） |
| `singleInstance` | 文件 | 单实例锁，返回是否拿到锁（见下方「单实例（singleInstance）」） |
| `userDataDir` | 文件 | `setUserDataDirByName(name)`：把用户数据目录设为 `<appData>/<name>`（Electron 默认按 productName，同名客户端会共用数据目录、单实例锁互斥）。**须在任何读取用户数据目录的代码之前调用**（单实例检查、`paths`、`logger`、`store` 等），宿主入口最前面调用；不迁移旧数据 |
| `protocol` | 文件 | 自定义协议：宿主 `declareSchemes`（ready 前一次），包 `serveResource` / `serveIframeResource`（返回撤销函数） |
| `resourceRoot` | 文件 | 资源根目录：宿主本地调试为 `<项目根目录>/resources`，打包运行为 `process.resourcesPath`；依据宿主运行时 `isHostDev` |
| `pkg` | 目录 | 应用包的通用操作：`get`（按来源取包）、`download`、`removeOtherVersions`、`parseDevSources`；包信息格式、来源规则、`BC_DEV_PKG_SOURCES` 见 `docs/design/pkg-source.md`；来源常量 `PKG_SOURCE` 由 `shared` 导出 |

### store：两类存储，别混用

```js
const store = require('@base-client/toolkit/main/libs/store');
```

| | API | 落点 | 适用 |
|---|---|---|---|
| **值存储** | `set(key, value)` / `get(key)` / `remove(key)` | `{store}/__store__.json` | 小而结构化、整体读写（窗口位置、用户偏好）。支持点路径嵌套 `a.b.c` |
| **文件存储** | `await setFile(key, value)` / `await getFile(key)` / `await removeFile(key)` | `{store}/files/` | 大块、互不相关、独立读写（答案草稿、过程性文件）。**只有它支持二进制** |

**值存储的 `get` 是同步的** —— 这是它的核心价值之一，可以服务那些必须同步返回的旧契约。
代价是每次 `get` 都读 + 解析整份 JSON（实测约 196 µs，随文件增大变慢），
**所以不要往里放大块数据或做高频读取**。`set` 每次同步写盘（实测约 5.58 ms）。

**文件存储的三条约定**：

- `setFile` 的 `value`：`Buffer` / `TypedArray` / `ArrayBuffer` **原样写**；字符串按 utf8 写；
  其余 `JSON.stringify` 后写。`null` / `undefined` 直接抛。
- `getFile` **返回 `Buffer`，不替调用方解码**（不存在时为 `null`）。只有调用方知道自己存的是
  JSON、文本还是二进制；统一 `.toString()` 会把二进制静默损坏。要文本就 `buf.toString()`，
  要 Blob 就 `new Blob([buf])`。
- `key` 必须是**纯文件名**（经 `scope.normalizeFileName` 校验，拒绝 `..`、路径分隔符、`\0`）。
  落点刻意放 `files/` 子目录而非 `{store}` 根 —— `key` 常来自外部（下载来的插件、题包、
  服务端下发的文件名），同级存放意味着一次普通写入就能覆盖掉 `__store__.json`。
  需要把这个目录交给协议白名单一类场景，用导出的 `fileDir`。

> ⚠️ **文件存储的三个方法曾是同步的、且存不了二进制**（`JSON.stringify` + `.toString()`，
> 落点在 `{store}` 根）。现已改为异步 + 二进制直写 + 子目录，**对应调用方需要 `await`、
> 返回类型由 `string` 变 `Buffer`，旧位置的遗留文件不会被读到**。

## 本地目录

完整路径、用途、保留周期与清理入口见 [本地目录与数据生命周期](docs/design/local-storage.md)。包含：跨系统宿主数据根、`UserData` 下的 `Logs`／`Packages`／`Resource`／`Store`、包下载残留、日志导出、安装临时文件、浏览器 Session，以及业务解压工作区的归属。

`main/paths` 定义可写运行数据的位置，frame 的 `paths` 定义源码／编译产物位置；两者职责不同。业务增加落盘目录时须同步该索引与业务文档，不仅修改路径代码。

## Capability（`/main/capability/*`）

capability 是 renderer 可直接使用的一件完整事情，通过 `serviceSchema`/`noticeSchema` 挂载：

```js
// 主进程
const Service = require('@base-client/toolkit/service');
const Notice = require('@base-client/toolkit/notice');
const { download, archive } = require('@base-client/toolkit/main/capability');

Service.init({ userSchemas: [download.serviceSchema, archive.serviceSchema] });
Notice.init({ userSchemas: [download.noticeSchema, archive.noticeSchema] });

// preload
require('@base-client/toolkit/preload').init();
```

### download capability

Service：`download.start(options) → { taskId }`，`download.cancel(taskId) → { accepted }`。

```js
appService.download.start({
    scope: 'paper/1',                 // '/' 分隔字符串或段数组，解析在受控存储根目录下
    urls: ['https://a/f.bin', 'https://b/f.bin'],  // 多 URL 按序 fallback
    fileName: 'f.bin',                // 可选；缺省取 URL basename，再缺省生成 UUID
    integrity: { expected: '<sha256 hex>' },       // 可选；不匹配则删文件并 failed
});
// 批量：{ scope, files: [{ urls, fileName?, integrity? }, ...] }，同一 taskId 顺序执行
```

Notice：`download.changed`，载荷 `{ taskId, scope, fileName, state, transferred?, total?, percent?, size?, error? }`，`state` 为 `started/progress/completed/failed/cancelled`。**不提供 getState/getProgress**，进度与终态只通过 Notice 推送；载荷不含绝对路径；`taskId` 仅用于取消和事件关联，持久文件以 `scope + fileName` 引用。

**业务主进程可直接复用编排**：`libs/download` 的 `startBatch({ files, onFileChange, concurrency })` 接收完整 `destinationPath`，
不碰 scope、不发 Notice；`files` 每项支持 `{ urls, destinationPath, integrity?, skipIfValid?, timeoutMs?, idleTimeoutMs?, headers? }`，
`skipIfValid` + `integrity` 命中「已存在且摘要一致」时直接跳过（state: `skipped`）。`capability/download` 只是
「scope 解析 + startBatch + Notice 映射」的薄适配层。

### archive capability

Service：`archive.extract(options) → { taskId }`，`archive.cancel(taskId) → { accepted }`。

```js
appService.archive.extract({
    source: { scope: 'incoming', fileName: 'pack.zip' },
    target: { scope: 'papers' },      // 解压到 papers/pack/（按包名独占目录，替换不影响邻居）
    decrypt: { name: 'biz-sm4' },     // 可选；引用主进程注册的命名解密器
});
```

Notice：`archive.changed`，载荷 `{ taskId, source, targetScope, state, directory?, error? }`，`state` 为 `started/completed/failed/cancelled`。

解密材料不出主进程：业务在主进程启动时注册命名解密器，renderer 只传名字：

```js
const sm4 = require('@base-client/toolkit/main/libs/sm4');
archive.registerDecryptor('biz-sm4', () => sm4.createDecipheriv('SM4-CBC', key, iv));
```

归档语义：首版只支持 ZIP；不恢复 symlink/hardlink 元数据（流式 parser 暴露为普通文件的按普通文件写入）；只校验 entry 最终解析路径不越出解压根目录；不设人为大小阈值，磁盘错误由文件系统返回；失败清理 staging 并保留旧目标目录。
### pkg：应用包

```js
const pkg = require('@base-client/toolkit/main/libs/pkg');
const { PKG_SOURCE } = require('@base-client/toolkit/shared');

let p = await pkg.get(name, { env, version });        // 按来源取包；semver 找不到返回 null
if (!p) {
    p = await pkg.download({ url, name, env, version, onProgress });
}
pkg.removeOtherVersions(p);                             // 加载前删除下载目录中同名、同环境的其他版本
require(p.main);                                        // 主进程入口
win.loadURL(p.renderer);                                // 主页面；启动页为 p.update
```

包信息为 `{ name, version, env, source, main, renderer, update? }`，三个入口已是可直接使用的值。
`download` 下载到下载目录（默认 `Cache-Control: no-cache`，可传 `headers`、`integrity`），名称、环境、版本与预期不符时删除文件并抛错；
卡住的下载由 `libs/download` 的空闲超时结束。`onProgress` 只在主进程内调用、不跨 IPC，节流由调用方决定。
可传 `signal: controller.signal`（`AbortController`）取消这一次下载；取消会中止网络请求并清理临时文件，Promise 以 `code: 'DOWNLOAD_CANCELLED'` 拒绝，其他下载不受影响。已经取消的 signal 不会发起请求。

#### 与 frame 的约定

frame 打包时按下面的名字放置文件，toolkit 运行时按同样的名字读取。两个包互不依赖、无法共享代码，
名字定义在 `src/main/frameContract.js`（frame 侧为 `src/paths.js`），两边的单测都断言这些值；**改动时两边必须同时改**。

| 常量 | 值 | 含义 |
|---|---|---|
| `DESCRIPTOR_FILE` | `package.json` | 包描述文件（包根目录下、dev server 根地址下） |
| `RESOURCES_DIR` | `resources` | 资源目录：本地调试为项目根目录下的 `resources/`，打包后为安装包的 `resources/` |
| `BUILTIN_PKG_DIR` | `packages` | 资源目录下放内置包的子目录 |

### update capability

只负责安装包（大版本）：暂存、校验、安装与退出。应用包（小版本）的查找、下载、清理见 `main/libs/pkg`。

`installApp(filePath, options?)` 只接受绝对路径和当前平台安装器扩展名（Windows `.exe/.msi`、macOS `.dmg/.pkg`、Linux `.deb`）。Windows/macOS 通过 Electron `shell.openPath` 启动；Linux 交给 `@base-client/deb-installer` 的 `installDeb`（系统安装器 → 终端窗口 + pkexec → 静默安装），交出后退出客户端。`options`（仅 Linux）：`packageName` / `version` 为期望值（与 deb 中不一致则不安装），`relaunch` 为静默安装结束后重新启动的命令（如 `{ command: '/usr/bin/<name>' }`）。静默安装的结果由 `consumeInstallResult()` 在下次启动时读取（读后删除）。未知平台明确返回 `unsupported-platform`。

业务主进程已经取得安装器但需要等待用户确认时，使用 `stageLocalInstaller({ sourcePath, integrity })` 把文件复制到 `<temp>/base-client-toolkit-installers/<uuid>/` 并校验，再把返回的 staged descriptor 仅保存在主进程。确认安装时调用 `installStagedInstaller(staged)`；该方法会验证路径仍位于受控命名空间，并在启动前再次计算 SHA-256。取消时调用 `discardStagedInstaller(staged)`，后续启动可调用 `cleanupStagedInstallers()` best-effort 清理默认超过 24 小时的陈旧目录。Windows 安装器启动后可能锁定文件，旧客户端又会立即退出，因此成功启动不承诺当场删除 staged 文件。

toolkit 只提供下载/本地交接、校验和平台启动 adapter，不决定业务可信源。允许域名、manifest 签名、action 授权和 package/installer provenance 必须由调用方主进程持有，不能把 renderer 传入的 URL/本地路径或伪造的 staged descriptor 直接交给这些 API。

## 接入前置依赖

`archiver`、`fs-extra`、`lodash.merge`、`unzipper` 为 toolkit 直接依赖，随包安装。其余 peer 依赖：

| capability | 依赖包 | 是否可选 |
|---|---|---|
| logger | `log4js` | 必装（`libs/logger` 顶层 require，Service 也依赖它） |
| store | `electron-store` | 必装（`libs/store` 顶层 require） |
| update | `semver` | 必装（`capability/update` 顶层 require） |
| update（Linux 安装） | `@base-client/deb-installer` | 依赖（非 peer），Node 16.17 可用 |

`log4js` / `electron-store` / `semver` 的缺失会在**安装期**暴露（`peerDependencies` 未标 optional），
不会等到运行期加载某个模块才抛。

## 应用菜单与热键（shortcut）

宿主在 `app.whenReady()` 中、创建第一个窗口之前调用：

```js
const { removeDefaultMenu, registerDevToolsShortcut } = require('@base-client/toolkit/main/libs/shortcut');

// 去掉 Electron 默认菜单：不去掉时 Ctrl+R 刷新、Ctrl+Shift+I 打开 DevTools、F11 全屏等快捷键
// 在无边框窗口里照样生效。macOS 保留只含「应用」「编辑」的最小菜单（输入框复制粘贴依赖它）
removeDefaultMenu();

// 打开所有窗口 DevTools 的全局热键（停靠底部），默认 Command+Control+Alt+F5；
// Command 在 Windows 上是 Win 键（实测），Linux 上是 Super 键，即实际按 Win / Super + Ctrl + Alt + F5。
// 返回是否注册成功，will-quit 时只注销这一个热键
registerDevToolsShortcut();
```

## 系统信息（os）

```js
const os = require('@base-client/toolkit/main/libs/os');

os.isWindows();   // boolean
os.isLinux();     // boolean
os.isMacOS();     // boolean
os.isLoongnix();  // boolean：Linux 且发行版名含 Loongnix

// 以下只在 Linux 下有值，其余平台返回 ''；命令执行失败记 error 日志并返回 ''
os.linuxArch();   // 'x86_64'（uname -m）
os.linuxCore();   // '5.10.0-8-amd64'（uname -r）
os.lsbRelease();  // 'Ubuntu'（lsb_release -i -s，只有发行版名，不含版本号）
```

- `isLoongnix()`、`lsbRelease()` 每次调用都会**同步执行** `lsb_release`；需要反复判断时自行缓存结果。
- 没有安装 `lsb_release` 的发行版上，这两个函数每次都会记一条 error 日志，并分别返回 `false` / `''`。

打开系统的「日期和时间」设置（异步，不会抛异常）：

```js
const result = await os.openDateTimeSettings();
// { opened: true }
// { opened: false, reason: 'unsupported-platform' }  当前平台不支持（目前只支持 Windows）
// { opened: false, reason: 'open-failed' }           启动设置程序失败，原因见 error 日志
```

- 设置程序启动成功即返回，不等用户关闭设置窗口。
- `opened` 为 `false` 时由页面提示用户手动修改系统时间。

## 单实例（singleInstance）

```js
const checkSingleInstance = require('@base-client/toolkit/main/libs/singleInstance');

// 在 app ready 之前、注册全局热键和启动服务之前调用
if (!checkSingleInstance()) return;
```

- 抢锁失败时调用 `app.quit()` 并返回 `false`。`app.quit()` 是异步的，不提前返回的话，后面的代码在进程退出前仍会执行
  （例如第二个实例抢走第一个实例的全局热键）。
- 拿到锁时返回 `true`；之后再启动的实例会让当前实例还原并聚焦所有窗口。
