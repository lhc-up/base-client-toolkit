# 本地目录与数据生命周期

本文列出 toolkit 的默认路径、用途及清理时机。宿主业务新增的子目录应在业务文档中补充；它们不会因安装 toolkit 自动创建。当前目录约定以 toolkit 0.1.3 为基线。

## 1. 数据根目录

宿主在入口最前面调用 `setUserDataDirByName(package.json.name)`，将 Electron `userData` 设为 `<appData>/<宿主 name>`。子应用沿用实际承载它的宿主目录，不根据子应用自己的 name 再建一套根目录。

| 系统 | 默认宿主 userData |
|---|---|
| Windows | `%APPDATA%/<宿主 name>` |
| Linux | `$XDG_CONFIG_HOME/<宿主 name>`；未设置时为 `~/.config/<宿主 name>` |
| macOS | `~/Library/Application Support/<宿主 name>` |

系统根路径依据 [Electron 22.3.1 的 app.getPath 定义](https://github.com/electron/electron/blob/v22.3.1/docs/api/app.md#appgetpathname)。实际路径以运行时返回值为准，不写死用户目录或临时目录位置。

文中 `<temp>` 指 `getFilePathConfig().temp`，默认是 Electron `app.getPath('temp')`；`os.tmpdir()` 是 Node 的系统临时目录，两者不要与项目构建输出目录混用。

## 2. toolkit 管理的业务目录

默认全部位于 `<userData>/UserData/` 下。目录可能在模块首次加载或相应功能首次使用时创建，不代表安装后立即具备所有文件。

| 路径 | 用途／写入方 | 生命周期与清理 |
|---|---|---|
| `Logs/` | `libs/logger` 的运行日志，包含日期日志及滚动 `.gz` | 按日志配置滚动；普通启动、导出日志不会清空原始日志 |
| `Store/__store__.json` | `libs/store.set/get/remove` 的小型值存储，支持点路径 | 跨启动保留，业务删除指定 key；不能当临时解压目录清理 |
| `Store/files/<key>` | `libs/store` 的独立文件存储，key 就是文件名，不自动加后缀 | 跨启动保留，由业务调用 `removeFile` 清理；答案、过程文件的具体策略由业务定义 |
| `Resource/` | `paths.storageResource`；通用下载、解压 capability 按 scope 在其中组织文件 | toolkit 不在启动时清空；具体子目录由调用方管理 |
| `Packages/*.asar` | `libs/pkg` 下载并校验后的应用包，新下载按包描述的 name/env/version 编码命名，供首页包／子应用加载；旧命名仍可读取 | 跨启动复用；调用方在加载前调用 `removeOtherVersions`，只清同名、同 env、非选中版本，保留其他包和其他环境 |
| `Packages/.downloading/` | `libs/pkg.download` 的未完成下载文件 | 本次运行第一次下载前清理上次残留；完成后晋升到 `Packages/*.asar`；仅启动而未下载时不会触发清理 |
| `Packages/.install-result.json` | Linux 静默安装结果，由安装脚本写入 | 宿主下次启动调用 `consumeInstallResult` 读取并尝试删除，不是待加载应用包 |

`getFilePathConfig()` 返回 `store`、`storageResource`、`updatePackage`、`log`、`temp`、`appResource`。`setPathConfig` 可覆盖这些字段，但必须在任何读取路径的 capability、logger 或 store 被 require 之前调用。`appResource` 是安装资源根，不是可写用户缓存。

## 3. 业务在现有目录下扩展的工作区

以下是问卷业务的目录约定，不是 toolkit 自动创建的目录。独立问卷和整合客户端承载问卷时，都相对于当前宿主的 `storageResource` 取路径。

| `Resource/` 下的路径 | 内容 | 能否在问卷包初始化时清理 |
|---|---|---|
| `<paperId>/` | 试卷 JSON、原始题包、图片／音视频等下载缓存 | 不能整体清理，需跨启动复用；按问卷业务更新或提交后清理 |
| `_packages/` | 考前预下载的资源包文件，以资源 id 存放，命中后可复用 | 不能初始化清空；按有效性复用，显式清空全部资源时才一并删除 |
| `_interactive/<题包 UUID>/` | 每次打开交互题生成的解压文件，供 iframe 持续读取 | 可以在该宿主的问卷包激活、页面开放前清理工作区残留，必须等待清理完成；使用中由业务资源清理入口删除 |
| `_interactive/<UUID>.dec.zip` | 交互题的解密过程 ZIP | 解压完成或失败后删除，不作为下载缓存复用 |

问卷的 `iframe-resource` 允许根仅设为 `_interactive`，不能扩大到整个 `Resource`。初始化清理也只针对 `_interactive`。其他子应用应明确自己的子目录及清理规则，不能直接复用名字后清空未知内容。

## 4. 用户数据根之外的文件

| 路径 | 用途／触发条件 | 生命周期与清理 |
|---|---|---|
| `os.tmpdir()/base-client/<userData 目录名>/pkg-copies/` | 需要加载 `.asax` 时，复制出 Electron 可加载的 `.asar` 副本 | 本次运行首次复制前尝试清理旧副本；同一文件本次只复制一次。直接加载 `.asar` 不触发此目录清理；占用导致删除失败时记日志并跳过 |
| `<temp>/log-export/` | `logger.getLog` 生成的日志 zip／错误文本 | 每次导出前清空旧导出；消费者读完或读取失败后调用 `releaseLog`。原始 `Logs` 保留。此目录名没有额外按宿主隔离 |
| `<temp>/base-client-toolkit-installers/<UUID>/` | 可选 `stageLocalInstaller` API 复制的安装包 | 通过 `discardStagedInstaller` 或显式调用 `cleanupStagedInstallers` 清理；后者默认按 24 小时清理。不是自动定时任务，当前问卷／整合的下载更新流程不调用该暂存 API |
| `<temp>/installer-<UUID>.<ext>` | 问卷宿主下载的大版本安装程序 | 交给安装器后保留，由系统／用户清理；不是每次启动自动删除 |
| `<temp>/frame-installer-<UUID>.<ext>` | 整合宿主下载的大版本安装程序 | 同上 |
| `os.tmpdir()/bc-deb-installer-*/` | Linux 安装兜底使用的脚本、参数、安装包链接和 `install.log` | 仅终端／静默安装路径产生；安装可能在客户端退出后继续，客户端不在退出时删除这些目录，由系统／用户清理 |

下载与归档库还会在**目标文件／目录旁**生成 `.staging-<UUID>`、解压暂存目录和替换备份等过程文件。成功或捕获失败时清理／晋升；强杀、断电留下的残留不等于持久业务缓存，也不代表所有残留都有启动扫描任务。包下载的专用残留清理只限上一节说明的 `.downloading` 等已实现范围。

旧版问卷使用过系统临时目录 `questionaire-interactive/`。新版不再写入或主动清理该共享旧目录，避免影响仍运行的旧客户端。

## 5. 浏览器存储、安装资源与构建输出

- Chromium 自己管理的 cookie、localStorage、HTTP 缓存等属于 Electron Session，实际落点看 `app.getPath('sessionData')`，默认指向 userData；不属于业务 `UserData/Store`。其内部文件名随 Electron 版本变化，不由 toolkit 逐项约定。两宿主在每次进程启动首窗前调用 `clearSession`，清浏览器存储与 HTTP 缓存，不删除上述业务目录；同次运行切换页面／子应用不重新清理。
- 浏览器 Web 端使用当前 origin 的 localStorage／sessionStorage；不会生成这份 Electron 业务目录树。问卷 Web Blob 存储在内存中，刷新即丢失。
- 项目 `resources/` 在调试态是安装资源根，打包后对应 `process.resourcesPath`；其中 `packages/` 为内置包。它们随版本分发，不是用户数据，不能用于写答案或解压工作文件。
- frame 的 `app/`、`dist/`、`dist/resources/` 是项目构建产物。`pack`／`build` 会按命令约定清构建输出，不能作为持久运行数据目录；具体布局见 frame README。
- 当前业务不迁移旧数据目录。普通升级与普通卸载的清理不同；Windows NSIS 普通卸载按 builder 配置清 name／productName 对应目录，升级通常保留，Linux／macOS 不据此承诺自动删除用户数据。卸载规则以 frame 和业务 builder 配置为准。

## 6. 维护约定

新增落盘位置时同时更新此索引及业务目录表，写清：路径相对哪个根、谁创建、内容、是否跨启动复用、何时清理、谁能清理。优先使用 `Logs`、`Packages`、`Resource`、`Store` 下用途合适的子目录；新增顶层目录须先讨论。

对 `Resource` 的业务清理不能等同于 Session 清理，对工作区清理不能等同于持久缓存清理。问卷的完整业务表见其 `docs/base-client/技术约定.md` §6；整合客户端见 `docs/本地存储目录.md`。包格式、临时副本及选包细节见 [pkg-source.md](pkg-source.md)，Session 清理见 [session-cleanup.md](session-cleanup.md)。
