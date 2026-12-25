# 基线待办清单

基线版本 = **满足全平台全架构**的 toolkit / frame 版本。本文是跨仓库的唯一待办跟踪表；
实现细节与实测依据仍保留在各仓库原有的限制文档里（见 §6），本文只跟踪状态、优先级与决策。

2026-12-25 本轮迁移已告一段落，最新业务处理状态与后续维护入口见 [阶段交接](migration-handoff-2026-12-25.md)。原仓库外的业务差异清单已纳入 [历史存档](history/develop-diff-2026-12-01.md)，下文旧进度与临时验证路径按历史记录保留，不再依赖原桌面工作目录。

- 平台顺序：Windows 先，Linux / 龙芯在后，但**全部条目都属于基线**，不是可选项。
- 状态：`待确认` → `待做` → `进行中` → `已完成`。用户确认后把「待确认」改为「待做」。
- 编号一经分配不再复用；已完成的条目保留编号并标注完成日期。
- 发布约定（2026-12-18 用户定）：后续修复先积累，等用户明确要求再集中发布 npm。未发布版本不写入业务项目的正式依赖与锁文件；本地联调用源码或临时 tgz 验证，集中发布前重新打包。

## 1. 执行顺序（配对组）

同一组内的条目互相影响或需要连带改业务侧，必须一起做、一起验证。

| 组 | 条目 | 为什么放一起 |
|---|---|---|
| G1 日志 | K1、K2 | 同一个 `libs/logger.js`，一次改动、一次测试 |
| G2 下载与安装 | K4、K5、K6、K10、K11 | 都动 `capability/update` / `libs/download`；K11 会重构 K4、K10 的落点，顺序 K4/K5/K6 → K10 → K11 |
| G3 存储 | K3、P1 | 上游开放 sync 别名后，业务侧的追加绕行必须同步删除 |
| G4 序列化 | K8、两个项目核对 IPC 消费面 | 改变 IPC 实际类型，两个项目需确认不依赖旧行为 |
| G5 构建信息 | F1、F2、P2 | 同一处 build-info；业务侧的 `?? env` 兜底与 frame 兜底重复 |
| G6 版本声明 | F3、P4 | 对齐 Node 版本后，业务侧 `parallel: false` 的绕行是否保留一起定 |
| G7 preload 路径 | K12、F5、P5 | 跨 frame / toolkit / 项目，必须一起改 |
| G8 Linux | K13、K14、F8、F11 | 同一批 Linux / 龙芯验证，一起改一起测 |
| G9 独立项 | K7、K9、K17、K18、F4、F6、F7、P3、P6、P9、P10、P11 | 无跨仓库耦合，可单独排（K15 已并入 §5） |
| G10 包操作统一 | K16、F9、P8 | 复查发现整合客户端进不了首页（`issue()` 引用未定义变量、下载后的包没有入口）；根因是包的查找、转换散落在 toolkit 与三处业务代码，一起重构 |

## 2. toolkit 条目

| # | 优先级 | 状态 | 问题 | 方案 | 验证 |
|---|---|---|---|---|---|
| K1 | P0 | 已完成（2026-11-19） | logger 只用 `instanceof Error` 识别错误，跨上下文（iframe / vm / 另一 realm）的 Error 被记成 `{}`，message 与 stack 全丢 | 判定改为 `arg instanceof Error \|\| Object.prototype.toString.call(arg) === '[object Error]'`；其余分支不变 | 补 `vm.runInNewContext` 单测；问卷 `tests/main/logger-cross-context-error.test.js` 由已知失败转为通过 |
| K2 | P0 | 已完成（2026-11-19） | 日志轮转写死 100K × 20（约 2 MB，实测考场密度下留存约 4 小时），业务无法覆盖 | 默认改 500K × 10；新增 `main/libs/loggerConfig` 的 `setLoggerConfig`（须在 require logger 之前调用，时序同 `setPathConfig`） | 默认值与覆盖的单测；README 更新 |
| K3 | P0 | 已完成（2026-11-19） | `capability/store` 只给 `get` / `getFile` 开 sync；`setFile` / `removeFile` 无同步别名，写后立即读大概率读到旧值；文件头"其余五个"的理由对异步实现不成立 | `sync` 增加 `setFile`、`removeFile`；文件头按「同步实现 / 异步实现」分开写清代价 | schema 单测；G3 业务侧绕行删除后回归 |
| K4 | P0 | 已完成（2026-11-19） | `downloadPkg` 走 Chromium HTTP 缓存且不传 headers，同一地址覆盖发布的包可能取到旧内容 | 默认带 `Cache-Control: no-cache`；新增 `headers` 选项供覆盖，透传给 `startDownload` | 单测断言默认头与覆盖 |
| K5 | P0 | 已完成（2026-11-19） | `installApp` 退出用 `logger.shutdown()` + 盲等 500ms + `app.exit`，丢掉 shutdown 的 Promise，升级路径日志最易丢，且跳过 `will-quit` | `quitApp` 改为 `await logger.shutdown()` 再 `app.exit(1)`；调用点补 `await` | 单测：shutdown 未完成时不退出 |
| K6 | P0 | 已完成（2026-11-19） | `log4js` / `electron-store` 声明 optional 但顶层 require，实际必装；`semver` 同理，只用 `installApp` 的消费者也被迫安装 | `log4js`、`electron-store`、`semver` 三个库都去掉 `optional`（顶层 require 即必装），只保留 `@vscode/sudo-prompt` 为 optional | 未安装 semver 时仅调用 `installApp` 可用；`npm ls` 无 invalid |
| K7 | P0 | 已完成（2026-11-21） | preload 取 schema 时主端漏 init：实测 `sendSync` 不抛异常，阻塞到主进程 GC（约 2–8 秒）后返回 `{ error: 'reply was never sent' }`；toolkit 随后抛出无信息的错误，渲染层拿到 `undefined`，且 appNotice 一起装不上 | `shared/metaChannel` 把「抛异常 / 非信封应答」判为未 init：对应 bridge 降级（Service 空对象、Notice 只留顶层 API 且调用即报原因）+ `console.warn`；`init()` 两个 bridge 各自装配；保留 opt-out（阻塞无法在 preload 侧避免）；改正 `architecture.md` §2.5 | 单测（未 init 两种形态、互不连累）；Electron 22.3.1 实测两侧都未 init、只 init Notice 两种场景 |
| K8 | P0 | 已完成（2026-11-19） | `serializeForIpc` 把 Date / RegExp / Map / Set / BigInt / NaN / ±Infinity 降级成字符串或普通对象，且无解码路径（`NaN` 最隐蔽：普通运算结果过 IPC 即变字符串） | 不加选项：IPC 路径按 structured clone 语义透传原生类型，Map / Set 保留类型并逐项处理（复查补全 `280922b`）；`safeStringify`（日志）保持现状；Error 的成对编解码不动 | 单测改为 structured-clone 语义；G4 两个项目确认消费面 |
| K9 | P0 | 已完成（2026-11-21） | `os` / `singleInstance` 缺用法文档（`logger` / `store` / `shortcut` 已有）；`setPathConfig` 的时序约束不在 README | README 补 `os`、`singleInstance` 两节（含 `lsb_release` 同步执行、提前返回等注意点），`/main/paths` 一行补时序约束；不给 `/main` 加 libs 入口（保持包边界） | 文档 |
| K10 | P1 | 已完成（2026-11-19） | `libs/download` 的 `timeoutMs` 只覆盖等响应头阶段，body 传输阶段无任何超时或 stall 检测，服务端卡住时 promise 永不 settle | 增加 `idleTimeoutMs`（默认 60s）：两次数据间隔超时即 abort；`timeoutMs` 保持原语义。复查补全（`b73f341`）：停顿与取消统一中止网络请求 | 单测模拟卡住的流，断言 abort 与 `DOWNLOAD_TIMEOUT` |
| K11 | P1 | 已完成（2026-11-19） | `capability/download` 把编排、存储根、renderer 契约焊死，业务主进程无法复用；无「已存在且完整性匹配则跳过」语义 | 编排下沉 `libs/download` 批量入口（`files`、`skipIfValid`、并发、文件级回调）；`capability/download` 退为薄适配层。复查补全（`4ee6db9`）：`startBatch` 取消覆盖全部进行中任务，未开始的记为 cancelled，校验复用 `libs/integrity` | 单测 + 业务侧复用后删掉重写的编排 |
| K12 | P1 | 已完成（2026-11-19） | `BaseWindow` 不提供 preload 路径默认值，每个项目重写同一段绝对路径 | 与 F5 配对：由 frame 导出产物路径常量，toolkit 不内置默认（保持不依赖 frame 的边界） | 两个项目改用后编译与运行通过 |
| K13 | P2 | 历史实现已完成；2026-12-18 恢复 develop 包名、单处配置源码已对齐，待 frame 集中发布接入 | 原以问卷与整合需要共存为前提，按客户端 name 拆分 deb 包名；该前提已由用户撤回。正式业务使用整合，独立客户端只做可控测试/演示且不与整合同时安装；同一业务项目共用包名符合 develop。以下安装目录和数据目录改动仍保留既有决定。 | 2026-12-18 最新决定：本迁移分支两项目 deb.packageName 都恢复为 guojiajiance，不使用 Replaces/Conflicts；包名只配 deb.packageName，由 frame 在完整宿主编译前注入 __BC_BUILD__.debPackageName，业务经 appInfo 交给安装校验；Linux installer 检查复用宿主记录，包名变化或记录缺失须重新构建。源码已实现，当前正式 frame 0.1.1 不支持，待集中发布接入。重启命令仍按各自可执行文件名。包名按业务项目区分（国家监测 guojiajiance、区域监测 quyujiance），不是按独立/整合两种客户端形态区分。撤回此前“deb 包名默认等于 name、用 Replaces 过渡”的决定。其余既有决定：数据目录 `app.setPath('userData', <appData>/<name>)`，不迁移旧数据（Windows 卸载仍会删除，`uninstaller.nsh:219-225`）；不默认 `--force-overwrite`。Linux 安装目录方向（2026-11-26）：fork `builder-util`（`arch.js` 加 `Arch.loong64`，默认转 deb 架构名 `loong64`）与 `app-builder-lib`（新增 `linux.installDir`、`deb.architecture` 配置项并写入 `scheme.json`，默认行为同官方），frame 直接依赖二者、预设 `/opt/<appId>`，项目去掉 electron-builder 依赖；龙芯版 electron-builder 实际只改了 `builder-util/out/arch.js` 与 `electron-builder/out/builder.js`（逐文件对比），app-builder-lib 与官方相同。待写详细方案 | 2026-12-18：frame 全量 403、问卷 70 / 整合 20 用例、4 个实际业务 appInfo 编译探针与三项目 lint 通过；pack dry-run 包含新模块。正式依赖接入、真实 Linux 覆盖升级待复验。以下为历史实现/测试记录，其中 deb 改名与 Replaces 已撤回：与 K20 一起出方案，架构级改动，全平台全流程测试（含从旧版本升级、多客户端共存）；2026-11-27 已实现、待测试机全功能验证：fork 仓库 base-client-electron-builder（`@base-client/builder-util@24.13.1-bc.1`、`@base-client/app-builder-lib@24.13.3-bc.1`，脚本从 npm 官方包生成并逐条打改动）；frame 直接依赖 app-builder-lib、预设 `linux.installDir=/opt/<appId>`、`deb.fpm` 可追加参数、安装后脚本清理指向旧目录的同名 update-alternatives 候选、桌面快捷方式 755 + 归属用户（frame `8541fda`、`d9fb1ea`、`9c3bb2d`）；toolkit `libs/userDataDir`、`.asax` 副本目录按用户数据目录区分（`f92b71a`）；两个项目去掉 `deb.packageName`、`--replaces=guojiajiance`、宿主入口 `setUserDataDirByName(appInfo.name)`、去掉 electron-builder 依赖（问卷 `b5aa479d`、整合 `3b3d9cb`）。本机：Windows 安装包打包正常、问卷数据目录为 `%APPDATA%\questionaire`；deb 需在 Mac / Linux 上打 |
| K14 | P2 | 已完成（2026-11-23，toolkit `38894bd`：已对齐业务项目 develop，该实现已在线上验证；优化方向记入 K20） | Linux 安装两处偏差：`installByOpenShell` 丢了「安装完成」提示与 `sleep 3`（xterm 一闪而过）；`!err && !stderr` 把成功时的 stderr 警告判为失败。复查（对比两个项目 develop 的 `main/libs/js/ipcMainCommand.js`，两边相同）：第 1 点是迁移丢失；第 2 点 develop 即如此；另有一处迁移改动：非龙芯安装成功后 develop 不退出客户端，toolkit 退出。用户决定先对齐 develop：恢复标题、提示与 `sleep 3`（路径作为 `sh -c` 的 `$1`），非龙芯成功后不退出；stderr 判断保持 develop 原样（推演的误判场景未在真机出现过，用户决定以线上验证为准，不改） | 补提示与 `sleep`，经 `sh -c` 执行，安装包路径作为参数（`$1`）传入，不拼进命令字符串；失败判定统一只看退出码，stderr 交给 logger | Linux / 龙芯验证 |
| K15 | P2 | 已并入 §5（2026-11-21） | Linux / 龙芯安装与 dpkg 流程缺少自动化与真机验证记录 | 不单独做，由 §5 验证矩阵的 Linux 行覆盖（含 dpkg 安装步骤与记录模板） | 见 §5 |
| K17 | P1 | 已完成（2026-11-21） | `os` 的 `linuxArch` / `linuxCore` / `lsbRelease` 注释写返回 string，实际返回带末尾换行的 Buffer，`env.getSystemDesc()` 拼出的描述每段夹着换行；注释示例 `Ubuntu 20.04` 也不对（`lsb_release -i -s` 只有发行版名） | 统一经 `execSync(cmd, { encoding: 'utf8' }).trim()`，失败记日志返回空串；改正 `env` 注释 | 单测（K9 中发现） |
| K18 | P1 | 已完成（2026-11-21） | `singleInstance` 抢锁失败只调用异步的 `app.quit()`、无返回值，调用方后面的代码在退出前继续执行（问卷：第二实例抢走截屏热键、启动服务发现） | 返回是否拿到锁（boolean），README 写明用法；业务侧改用见 P11 | 单测（K9 中发现） |
| K16 | P0 | 已完成（2026-11-20） | 包操作分散在 `pkgSource` 与 update 能力：返回结构不统一、入口要调用方自己拼、下载后只返回路径，调用方只能再找一遍 | 新增 `main/libs/pkg`（`get` / `download` / `removeOtherVersions` / `parseDevSources`），包信息统一为 `{ name, version, env, source, main, renderer, update? }`；devServer 只配 `url`、读 dev server 上的描述文件；`shared` 导出 `PKG_SOURCE`；删除 `pkgSource`，update 能力只保留安装包（含删除 `getUpdatePkgList` / `getNewestPkg` / `stageLocalPkg` 与下载的整体超时 race）。设计见 `pkg-source.md` | 单测；两个项目打包运行与本地调试实测 |
| K19 | P1 | 不改（2026-11-21 用户决定） | 主进程漏调 `Service.init` / `Notice.init` 时 preload 仍会阻塞 2–8 秒（K7 遗留） | 按框架接入时 `createHost` 一定会 init 两者，不会出现阻塞；只在文档写明何时需要 opt-out（`architecture.md` §2.5），不改代码 | — |
| K20 | P3 | 已完成（2026-12-01 四个 Linux 组合（openKylin x64、统信 UOS arm64、麒麟 V10 arm64、Loongnix loongarch64）全功能验证通过，见 §8.0；含 deb-installer 0.1.1 修复静默安装后不重新启动） | Linux 大版本安装：龙芯开 xterm 执行 `sudo dpkg -i`，其他发行版 `xdg-open` 交给 deb 的默认打开方式（不一定是安装器，成功只表示已打开），失败再 sudo-prompt 静默 `dpkg -i` | 已定方向：按系统定向（麒麟、统信、龙芯）——该系统的安装器存在就直接调用它，否则用该系统默认终端执行 `sudo dpkg -i`（失败再 `apt-get install -f -y`），客户端启动后自己退出、安装前脚本的 pkill 保留、脚本忽略关闭窗口的信号。各系统安装器与终端的程序名及参数见后文验证结果；打开安装器（或终端）后客户端正常退出（2026-11-27 用户决定方案 b：develop 的 xdg-open 路径不退出无注释、更像未处理，龙芯路径注释要求终端关闭后退出防止客户端挂起；大版本强制，不退出只会留下停在「下载完成」的启动页、用户也用不了旧版本）。实现要求：安装器与终端以 `spawn` + `detached: true`、不接输出、`unref()` 与客户端脱离，全流程测试须验证客户端退出后安装器 / 终端照常可用 | 与 K13 一起出方案；2026-11-26 验证（`baseline-linux-kit/linux/verify-installer.sh`，按生产流程：已知安装器名单+默认打开方式+读 .desktop 的 Exec；终端按 x-terminal-emulator 实际指向的程序选参数、带标题失败去标题重试、一律 `bash <脚本> <参数>`；成败按 dpkg-query 核对版本）：麒麟 V10 SP1 安装器 `/usr/bin/kylin-installer`、终端 `x-terminal-emulator -T 标题 -e`（→ mate-terminal.wrapper）均通过；统信 UOS 20 Pro 安装器 `/usr/bin/deepin-deb-installer`、终端 `x-terminal-emulator -e`（→ deepin default-terminal，不支持 -T，无标题、窗口不居中；2026-11-27 用户决定终端一律不最大化，保持现状；终端安装失败时最后一句提示定为「安装失败，请根据以上信息分析原因。」，安装输出仍同时写入日志文件供客户端读取，提示中不再写日志路径）。2026-11-27 用户决定：安装逻辑封装为独立仓库的 npm 包（暂定 `@base-client/deb-installer`，Node 16 可用，toolkit 依赖它），不做全局配置与工厂函数，只传函数参数。5 个函数（均异步、不抛异常）：独立 `openInstaller`（系统安装器）、`installInTerminal`（终端 + 一次 pkexec，无则终端 sudo）、`installSilently`（只弹系统密码框、后台安装，脱离客户端的后台脚本 + 结果文件 + 可选重启）；流程 `installDeb`（安装器 → 终端 → 静默）、`installDebFromTerminal`（终端 → 静默），参数平铺透传，仅在未能交出（no-installer / no-terminal / no-pkexec / launch-failed）时进入下一层，交出后不回头。共用参数 `debPath`（必填）、`packageName` / `version`（可选期望值，不一致返回 package-mismatch；实际值由 `dpkg-deb -f` 读出，读不出返回 invalid-deb）、`timeout`（默认 5000 ms）、`logger`；各层参数 `installers`、`terminals`、`title`、`allowSudo`、`logFile`、`messages`（start / success / failed / unauthorized / pressEnter）、`resultFile`、`relaunch`。返回 `{ started, method, program, packageName, version, logFile?, resultFile?, attempts? }` 或 `{ started: false, reason, detail, attempts? }`；退出客户端由调用方负责。静默安装需先写验证脚本在四台机器上验证后再接入流程均通过。麒麟安全中心：终端安装会提示「发现未认证应用执行」（bash 读脚本也会），安装器与终端都会提示「发现未知来源应用安装」——用户决定接受（安装器优先，终端兜底时多一次「允许」），「未知来源」属包认证 / 签名问题以后再说；统信测试机开着开发者模式，未签名包是否被拦未测。龙芯 Loongnix 20：终端 `x-terminal-emulator -T 标题 -e`（→ mate-terminal.wrapper）、mate-terminal、xterm 均通过，无安全中心提示；安装器 `/opt/apps/appinstaller/apps/AppInstall`（`app-installer.desktop`）能装上，但一打开就以 pkexec 执行 `apt autoremove --purge -y <deb>`（日志「入参」），可能连带卸载系统中无依赖的自动安装包，无公开资料；龙芯安装器（2026-11-27 用户决定）：暂不使用，但代码里保留它的探索结果、只是跳过——已知安装器名单中保留 `app-installer.desktop` 一项并标为停用，写明程序路径 `/opt/apps/appinstaller/apps/AppInstall`、`Exec=… %U` 与停用原因；龙芯因此走「终端 + pkexec」。停用原因（据查）：官方源 Loongnix 20 `DaoXiangHu-stable` 仅有 `appinstaller 1.0.0-1.lnd.1`（2021-09，维护者 wangxin01@loongson.cn，桌面组件包 Recommends），包内程序只含 `pkexec apt install`、菜单入口为 `软件包安装器.desktop`；测试机却是 `app-installer.desktop` 且日志执行 `pkexec apt autoremove --purge -y <deb>`，来源不明；打包粗糙（带 .o / Makefile、主页为模板占位）、多年未更新；网上无公开资料。openKylin 1.0.1（x64）：安装器 `/usr/bin/kylin-installer`（授权框「麒麟安装器安装软件包需要认证」，无安全中心提示）、终端 `x-terminal-emulator -T 标题 -e`（→ mate-terminal.wrapper）、mate-terminal 均通过。四台验证完成。2026-11-27 兜底改「终端窗口 + pkexec（需 root 的部分合成一次 `pkexec /bin/bash -c 'dpkg -i "$1" || apt-get install -f -y'`），无 pkexec 退回终端 sudo」验证（`verify-pkexec.sh`）：四台均为系统图形密码框、只弹一次，终端可见安装输出，成功 3 秒关闭、失败等回车；取消与关闭密码框返回码相同——麒麟 V10、openKylin 127，统信、龙芯 126，生产上 126/127 合成一句「未获得授权，未安装（已取消或密码错误）」不重试；损坏包时补依赖成功使 pkexec 返回 0，按 dpkg-query 正确判为失败；麒麟「未认证应用执行」只在首次弹（同内容脚本允许后不再问，推断），「未知来源应用安装」每次都有；2026-11-27 已实现、待测试机全功能验证：仓库 base-client-deb-installer（`@base-client/deb-installer@0.0.1`，5 个函数，40 个单测含真实执行安装脚本，`bb34af1`）；toolkit `installApp` 的 Linux 分支改调 `installDeb` 并交出后退出、新增 `consumeInstallResult`、去掉 `@vscode/sudo-prompt`（`f92b71a`）；两个宿主传期望包名与 `relaunch: /usr/bin/<name>`、启动时报告上一次静默安装结果。静默安装未在真机验证（测试包第 18、19 步） |
| K21 | P2 | 已完成（2026-11-23，toolkit 本次提交） | `pkg.download` 先写 `UserData/Packages/<uuid>.tmp-<uuid>`，下载中途进程退出（用户退出、崩溃、断电）时临时文件残留；启动时只清理 `.asax` 临时副本，不清理下载残留，会一直累积（每个最大一个完整包） | 用户决定（只改包下载，不动 `libs/download` 与资源下载）：临时文件放在下载目录的 `.downloading/` 下（同一磁盘，完成后直接改名），每次运行第一次下载前整个清空，并删除旧版本直接放在下载目录下的 `<uuid>` / `<uuid>.tmp-<uuid>`；选包不认该目录 | 单测；整合打包实测：下载途中强制结束后残留只在 `.downloading/`（13 MB），再次启动第一次下载前被清除 |
| K22 | P2 | 已完成（2026-11-25） | toolkit 有 5 条单测只能在 Windows 上通过：`tests/capability/update/update.test.js` 暂存安装程序 3 条、`tests/main-libs-pkg.test.js` dev server 来源 2 条。原因是单测模拟的平台与运行单测的系统不一致：功能代码校验路径按模拟平台（`path.win32` / `path.posix`），拼接与解析暂存目录、判断入口是否绝对路径用当前系统的 `path`，写死的 `C:\...`、`D:/...` 在 macOS 上不是绝对路径（Mac Node 22.15.1 实测 651/656）。真实运行时平台与系统一致，功能代码无问题 | 只改单测（用户决定两个文件统一全改）：写死的 Windows 盘符路径全部改为按当前系统生成的绝对路径（`path.resolve('/Temp')` 等；`/Temp` 对 `path.win32` 也是绝对路径，模拟 win32 的分支照样覆盖） | 本机全量 657 条通过；把注入的 `path` 换成 `path.posix` 模拟 macOS：改前正好复现这 5 条失败，改后全部通过 |
| K23 | P0 | 已完成并发布（toolkit 0.1.2，2026-12-21；两项目已正式接入） | Notice.broadcast / direct 对未注册事件直接抛错，通知异常可能打断下载进度回调或把已成功的操作变为失败；窗口已关闭或单个窗口发送失败也可能中断调用方 | 运行期发送不向调用方抛异常，未声明/格式错误事件丢弃并限频 WARN；无窗口/无订阅者/目标已关闭正常忽略；单个窗口发送失败记 ERROR 并继续其他窗口，日志失败也隔离。注册阶段 schema 校验和命名冲突仍抛错，preload 订阅校验不变。诊断每类 60 秒一次、缓存最多 128 项 | toolkit 714、frame 410、问卷 120、整合默认 22 用例与四仓 lint 通过；正式 toolkit 的 Electron 22 真实下载/重试/注销 namespace 后通知容错通过，两个正式打包的编译宿主与启动页/主窗口交接通过。两项目 toolkit/frame 均 ^0.1.2，lock 与安装版本 0.1.2，无源码回退；官方 registry 和 npmmirror latest 均为 0.1.2 |

## 3. frame 条目

| # | 优先级 | 状态 | 问题 | 方案 | 验证 |
|---|---|---|---|---|---|
| F1 | P0 | 已完成（2026-11-19） | `BC_ENV_NAME` 无兜底、缺失时完全静默，`__BC_BUILD__.envName` 键直接不存在 | 缺失时回退为 `env` 的值，并输出一条构建警告（无法凭空推断展示名，回退值即为提示） | frame 单测；G5 业务侧 `?? env` 删除后回归 |
| F2 | P0 | 已完成（2026-11-19） | 整体引用 `__BC_BUILD__` 会带入 `buildTime`，破坏产物 hash 稳定性与可复现性 | `buildTime` 不进 `__BC_BUILD__`，单独注入为 `__BC_BUILD_TIME__`；包描述文件仍写 `buildTime` | 单测：整体对象不含 `buildTime`；两个项目 `appInfo` 改读 `__BC_BUILD_TIME__`（P7） |
| F3 | P0 | 已完成（2026-11-19） | `engines` 声明 Node ≥ 18.12，但实际 Node 16 可跑；同时 `css-minimizer-webpack-plugin` 8 官方要求 Node ≥ 20.9，两个项目靠 `parallel: false` 规避 | 核实真实下限并对齐 `engines`；README 明确区分「构建 Node 版本」与「Electron 内置 Node 版本」 | Node 20 / 22 下全量测试 |
| F4 | P0 | 已完成（2026-12-01 重开部分已修，frame 0.1.1 已发布；2026-11-30 重开；原 2026-11-21：typeof 问题不成立） | 怀疑通用替换未覆盖 `typeof process.env.BC_xxx`。**2026-11-30 重开**：引用了未声明的 BC_ 变量时，项目编译失败（`TypeError: Cannot use 'in' operator to search for 'start' in undefined`，`user-env-plugin.js:58` 的 `dep.loc = node.loc` 中 `node.loc` 为 undefined），而非按设计替换为 undefined 并警告；自 frame `a642a74`（2026-11-18）起存在。frame 单测通过，因其用 webpack 5.107.2 且不经 babel-loader，项目为 5.111.1 + babel-loader。当前正式环境文件与测试包 `.env.mock` 都已声明所引用的变量，不受影响 | typeof：实测已覆盖：webpack 的 typeof 钩子未处理时会把参数当成员链交给插件，未声明的变为 `typeof undefined` 并警告；补回归单测，README 写明（frame `a3455e7`）。重开部分（用户 2026-11-30 定：本轮测试机验证完再修）：**2026-12-01 已修并发布（frame `13889e1`，0.1.1 已发布到 npm、npmmirror 已同步；两个项目 lock 已更新：问卷 `69ca1db2`、整合 `7f5be58`，Windows x64 安装包打包成功）**——原因是 webpack 5.111 起解析时不再在节点上记 `loc`（改由 `parser.getLocation` 按偏移计算），与 babel-loader 无关（5.111.1 不经 babel 也失败，5.107.2 正常）；改为有 `parser.getLocation` 用它、否则读 `node.loc`、都没有则不设置；frame 开发依赖 webpack 升到 5.111.1，编译单测在新版本下复现失败后通过，补 `locationOf` 单测 3 项（`npm test` 共 393 项通过）；用问卷的 webpack 5.111.1（含 / 不含 babel-loader）实测替换为 undefined 并警告带行号。原计划：先确认是 webpack 版本还是 babel-loader 使 `node.loc` 为 undefined，只在有位置时设置 `dep.loc`（警告位置取不到时写 `?`），补与项目一致的编译单测（经 babel-loader）；frame 发 0.1.1，两个项目更新 lock | frame 单测（含经 babel-loader 的编译）；项目漏声明变量时构建成功并警告变量名与位置 |
| F5 | P1 | 已完成（2026-11-19） | 生产项目需要自行拼 preload / 产物路径 | frame 导出路径常量（如 `@base-client/frame/paths`），与 K12 配对 | 两个项目改用后编译与运行通过 |
| F6 | P1 | 已完成（2026-11-21，frame `ae241e3`，问卷 `2005fe91`，整合 `fd31340`） | frame 预设太薄，两个项目各写一大段相同的 webpack 配置且已走样（文件名 hash、css 目录与 publicPath、图片类型不一致）；main 漏配 `toolkitExternals` 不报错，包里会打进独立的 toolkit | main 预设自动接入 `toolkitExternals`；renderer / web 合并后补图片字体规则、CSS 抽离到 `css/`、CSS 压缩、生产环境 contenthash 文件名，项目写了就以项目为准；导出 `styleLoader(ctx)`；问卷 web 端保留自己的规则（产物放在上下文目录下） | 单测；改前改后产物对比：问卷 web 端除构建时间外一致，main / preload 除构建时间外一致，renderer 文件一一对应、css 与 html 的引用全部可解析；两个项目启动页实际显示正常（测试后台不通，未进入登录页 / 首页） |
| F7 | P1 | 盘点完成（2026-11-21），问题见 §3.1 子清单；子清单除 F7-S2 外均已完成（2026-12-01） | 与历史 base-client.bake 的功能差异未系统盘点 | 功能层面对照（不比较实现），结果见 `bake-feature-inventory.md`；发现的问题记入 §3.1（F7-R / B / S / T），逐条确认 | 文档 |
| F8 | P2 | 已完成（2026-11-21，frame `5a92f52`，问卷 `c10e0c6e`，整合 `ce930ab`） | 龙芯 Electron 镜像配置在两个项目各抄一份；官方 electron-builder 打 loong64 时不报错、悄悄打出标成 amd64 的包；打包步骤只写在 `.npmrc` 注释里且已过时 | frame 在 `--arch loong64` 时把龙芯镜像合并进打包预设（项目可覆盖）；`pack` / `installer` 打包前检查 builder-util 是否支持 loong64，不支持就停止并在控制台输出完整处理步骤；规则写在 frame `docs/build-target-resolution-contract.md`；删除两个项目的龙芯配置与 `.npmrc` | 单测；本机验证：官方版 builder 2.6 秒内停止且不清 dist，龙芯版 builder 识别为支持；合并后的配置与原项目配置一致。龙芯真机打包待 §5 |
| F9 | P0 | 已完成（2026-11-20） | 布局收敛不彻底（打包、过滤、复制、加密、项目代码中仍有写死的目录名）；启动页由业务各自配置；描述文件的 `renderer` 是目录、页面名靠调用方写死；devServer 来源靠手配 `main` + `url` | `paths.js` 单一布局表，构建期 `createLayout`、运行期 `resolveLayout` 同源（替代 `resolvePreload`）；启动页规范（`src/renderer/update/`，frame 自动加入）；描述文件写 `main` / `renderer` / `update` 三个入口文件；`dev:app` 在 dev server 根地址提供同格式描述文件。复查补全：与 toolkit 约定的目录名、描述文件名集中定义，README 列出，两边单测断言（frame `8ff35c4`、toolkit `df19dc2`） | 单测；两个项目打包与本地调试实测 |
| F10 | P0 | 已完成（2026-11-20） | 构建 Node 版本无运行时检查（`engines` 只是声明）；主进程代码在 Electron 22 内置 Node 16.17 上的兼容性无保障 | 命令入口按 `engines` 检查构建 Node 版本；两个项目加 `.nvmrc`；整合客户端主进程与 frame `paths.js` 按 Node 16.17 做 lint | frame `e2dcdb2`，整合 `c7bd6c6`，问卷 `3ed5d7f5` |
| F11 | P2 | 已完成（2026-11-21，frame `b252bbb`） | frame 无 `.gitattributes`，Windows（`core.autocrlf=true`）检出后 `bin/base-client.js` 首行为 `node\r`，从这份工作区发布或 yalc 推包后 Linux / mac 报 `/usr/bin/env: 'node\r'` 无法执行（本机全新克隆 + `npm pack` 实测复现）。shell 模板生成时已转 LF，不受影响；toolkit 无可执行脚本 | 新增 `.gitattributes`（`bin/**`、`*.sh` 固定 LF）；单测断言 bin 首行不含回车；frame 补 `prepublishOnly: npm test`（原来没有） | 修复后全新克隆与 `npm pack` 产物首行均为 LF；CRLF 时单测失败 |
| F12 | P1 | 不改（2026-11-21 用户决定） | Linux x64 安装包文件名的架构段是 `amd64`（如 `专项数据采集系统_linux_amd64_release_v2.7.2.deb`），与 `--arch x64` 及 Windows / mac 的 `x64` 不一致，很多人不认识 amd64。原因：electron-builder 的 `getArtifactArchName` 对 deb 把 x64 映射为 Debian 架构名；包内 `Architecture` 字段由另一个函数 `toLinuxArchString` 决定，与文件名无关 | frame 合并配置后，Linux 且 x64 时把 artifactName 中的 `${arch}` 换成 `x64` 写入 `deb.artifactName`（优先级高于顶层），项目配置不动；包内 Architecture 仍为 amd64。已排查：toolkit 安装只校验扩展名 `.deb`，两个项目下载安装包后用随机名落盘，仓库内无按原文件名查找 / 上传的代码；问卷 `技术约定.md` 需同步。待确认：是否顺带把龙芯 `loongarch64` 统一为 `loong64`；仓库外上传 / 归档流程是否依赖原文件名 | frame 单测（linux x64 → x64，arm64 / loong64 / win / mac 不变）；打 deb 后 `dpkg-deb -f` 确认 Architecture 为 amd64。结论：保持 electron-builder 默认命名，x64 为 `amd64`、龙芯为 `loongarch64`，与 deb 包内 Architecture 字段一致 |
| F13 | P1 | 已完成（2026-12-01 Loongnix 20 loongarch64 打包与全功能验证通过，见 §8.0；原 2026-11-23 用户决定由暂缓转为正式项） | 龙芯打包依赖龙芯的外部服务：electron-builder / builder-util 要从龙芯 npm 源（`https://registry.loongnix.cn:4873`）安装，Electron 从龙芯镜像（`http://ftp.loongnix.cn/electron/LoongArch/`）下载。源一挂就无法打包（2026-11-21 龙芯 npm 源已无法访问），版本也不受我们控制；且每次打包都要手动换官方 / 龙芯版 electron-builder 并改动 `package.json` 与锁文件（原 F14） | 方向（待定）：固定版本的龙芯 Electron 放到自有仓库 / 制品库，frame 预设指向自有镜像；龙芯版 electron-builder 或 builder-util 自己打包发布到自有 npm 仓库或 GitHub，frame 的检查与报错步骤改为从自有源安装 | 断开龙芯源后能完成 loong64 打包；2026-11-26 补充新世界（ABI2.0）：现用龙芯镜像 Electron 22.3.27 与 deb 架构名 `loongarch64` 只适用旧世界；新世界需新世界 Electron（官方无；龙芯镜像是否有待用户在浏览器确认；社区 darkyzhou/electron-loong64 为新世界、仅 37 以上版本）与 deb 架构名 `loong64`（electron-builder 改动小）。主要工作在镜像与版本跨度（22→37+，取决于是否仍需支持 Win7/8）。待用户确认：是否需支持 Win7/8、要支持的新世界系统与测试机；2026-11-26 用户决定打包目标：一个命令打一个包，目标名用 dpkg 架构名——`--arch loongarch64` 为旧世界（龙芯镜像 Electron 22.3.27、deb `loongarch64`），`--arch loong64` 为新世界（兼容前报错「新世界尚未支持」）；各目标的 Electron 与 deb 架构名固定在 frame 里，产物文件名按 deb 架构名区分；现有 `--arch loong64`（旧世界）的打包脚本改为 `loongarch64`；2026-11-27 已实现：`--arch loongarch64` / `loong64` 两个目标（frame `src/electron/loong.js`），不再需要龙芯源 electron-builder；修复 `.npmrc` 的 electron_mirror 使龙芯镜像失效（打包期间配置的 electronDownload.mirror 优先，frame `d9fb1ea`）；本机 `pack --platform linux --arch loongarch64 --dir` 产出 LoongArch ELF（e_flags 0x03，旧世界）。龙芯 Electron 与 builder 的外部依赖中，仍依赖龙芯 Electron 镜像 |
| F14 | P1 | 已并入 F13（2026-11-21） | 龙芯打包仍要手动把官方 electron-builder 换成龙芯版、打完再换回 | 根本解法与 F13 相同（自有发布龙芯版 builder-util + npm overrides），一并处理 | 见 F13 |
| F15 | P1 | 已完成（2026-11-23：① 多余 9 项已删除；② `mac.identity` 改为 `null`；③ `linux.maintainer` 收进 frame 预设；④ `requestedExecutionLevel`、nsis 6 项、`dmg.title`、`linux.category` 收进 frame 预设，`artifactName` 去掉环境名映射；⑤ 留在项目） | frame 对 electron-builder 的预设很薄（产物布局、`productName` / `copyright` / `artifactName`、图标 / `nsis.include` / `deb.fpm` 回填、龙芯镜像），两个项目各写近乎全量的配置且约九成相同 | 核对依据：frame 回填逻辑与 electron-builder 24.13.3 源码。① 写了但不需要（删除后产物不变）：`asar: true`（默认开启）、`linux.vendor`（默认取 maintainer）、`linux.executableName`（默认 name 转小写，两项目 name 已是小写）、`deb.priority: optional`（默认值）、`nsis.allowElevation: true`（默认开启）、`nsis.shortcutName: ${productName}`（默认 sanitizedProductName，结果相同）、`win.publisherName`（只用于 electron-updater 发布信息，未使用）；问卷另有 `deb.fpm`、`nsis.include`（frame 会回填）。② 疑似错误：两项目 `mac.identity: APP_ID`（identity 是 macOS 签名证书名，不是 appId；macOS 本期不验证）。③ 适合收进 frame 预设：`linux.maintainer = author`（deb 必填，author 为字符串无 email 时不写即报 authorEmailIsMissed）、`linux.executableName = name`（与安装脚本模板的 `APP_NAME` 保持一致，防止 name 含大写时被转小写而对不上，关联 F7-S8）。④ 两边相同但属业务取舍、逐项由用户定：`win.requestedExecutionLevel`、nsis 的 `oneClick` / `allowToChangeInstallationDirectory` / `perMachine` / `deleteAppDataOnUninstall` / `language` / `uninstallDisplayName`、`dmg.title`、`linux.category`、`artifactName` 的环境标识映射（prod → release）。⑤ 留在业务：`appId`、`nsis.guid`、`deb.packageName`（发布后不能改）、`copyright`、`win.legalTrademarks`、`nsis.runAfterFinish`、签名配置（《证书文件契约》规定由业务配置）、`linux.executableArgs`（F7-S5 决定留在项目中） | 改前改后合并配置与产物对比（Windows 本机）；Linux deb 的 maintainer / 可执行文件名由 `dpkg-deb -f` / 安装后检查 |
| F16 | P2 | 已完成（2026-11-23，frame 本次提交） | 安装包 `resources/` 由 frame 生成多条 electron-builder 规则拼出（整体复制排除 `packages/`、每个内置包一条改名规则、自身包一条），结果要把规则拼起来才知道，另有过滤与冲突登记两段专门逻辑 | 用户决定：`pack` 先由 `stageResources()` 把安装包 `resources/` 整理到 `dist/resources/`（项目 `resources/` 整体复制、跳过 `.gitkeep` / `.gitignore` / `.DS_Store` / `Thumbs.db` / `desktop.ini`；`packages/` 中 `.asax` 改名为 `.asar`；放入自身包；目标已存在即报落盘名冲突），再交给 electron-builder 一条 `{ from: 'dist/resources', to: '.' }`。本地调试读项目 `resources/`，不受影响 | 单测 + e2e；整合 Windows `pack --dir` 实测：`win-unpacked/resources/` 与 `dist/resources/` 一致，运行时内置目录命中自身包、首页挂载。注意：electron-builder 不复制空目录，只含占位文件的 `addons/` 不再进安装包（原来带着 `.gitkeep` 进包）；用户决定保留这一默认行为（2026-11-23） |

### 3.1 F7 子清单：bake 功能对照发现的问题

来源：`bake-feature-inventory.md`（2026-11-21）。只列基线范围内（frame、toolkit 及其接入）的项；业务与部署相关的见该文档 §4，不在此处理。
编号 `F7-` 前缀，状态规则同上，逐条确认后再改。

| # | 归属 | 状态 | 问题 | 备注 |
|---|---|---|---|---|
| F7-R1 | 接入层（两个宿主） | 已完成（2026-11-21，问卷 `d515b706`，整合 `9d4b56b`） | 主进程未捕获的异常与 Promise 拒绝不写日志 | 用户决定不放 toolkit（全局监听会改变进程行为，属宿主决策）；两个宿主入口各自监听并记日志，不测默认行为 |
| F7-R2 | 接入层（整合） | 已完成（2026-11-23，整合本次提交：退出行为对齐 develop，只补等日志写完；下方原「app.quit() 设计」讨论未采用） | 整合客户端退出时多数路径直接 `app.exit`、不等日志写完，最后一段日志可能丢失（6 处退出只有启动失败 1 处先 `Logger.shutdown()`）；问卷与 toolkit `installApp` 不受影响 | 讨论结论（恢复时从这里开始）：倾向改用 `app.quit()` 设计——`before-quit` 标记正在退出、主窗口关闭拦截在退出时放行、`will-prevent-unload` 忽略页面拦截、`will-quit` 等日志写完；退出码统一 0；删除退出热键 `Command+Control+Alt+Space`；删除 `window-all-closed`（Electron 22 实测不监听时关闭最后一个窗口会自动 `app.quit`，不会挂起）；启动页不拦截关闭；需补「重复退出只收尾一次」「relaunch 只生效一次」；Windows 关机时主窗口拦截关闭是否阻止关机未实测（可监听 `session-end`）；toolkit `installApp` 保留 `app.exit`，退出码改 0；需确认子应用是否依赖 `beforeunload` 做异步保存 |
| F7-R3 | toolkit / 接入层（两个宿主） | 已完成（2026-11-22，toolkit / 问卷 / 整合见 §8.0） | 「打开系统时间设置」只支持 Windows；复查发现打不开时两个页面都可能不提示（问卷非 Windows 点击无反应，整合 Windows 打开失败无提示）；两个宿主各写一份 | 用户决定：收进 toolkit `libs/os` 的 `openDateTimeSettings()`，**仅支持 Windows**，其他平台返回 `{ opened: false, reason: 'unsupported-platform' }`，启动失败返回 `reason: 'open-failed'`，不抛异常；Windows 改为进程启动即返回（实测 rundll32 在对话框关闭前不退出，原写法调用一直挂着）。两个宿主删除自己的实现；页面 `opened` 为 false 时弹窗（`$Modal.warning`）提示手动修改。Windows 两个项目打包实测通过；Linux / macOS 打开面板不做 |
| F7-B1 | frame | 已完成（2026-11-22，frame `4949223`） | `dev:app` 启动 Electron 不带 `--inspect` 等调试参数，无法给主进程挂调试器 | 用户决定：新增可选参数 `--inspect [port]`，不传时行为不变；默认端口 9229（与 Node 一致，VS Code 附加、`chrome://inspect` 无需配置），同时加 `--trace-warnings`；不加 bake 的 `--unhandled-rejections=strict`（开发与打包行为会不一致，F7-R1 已记日志）；端口非 1–65535 整数报错退出；`--pkg-only` 时提示不起作用。调试端口与 dev server 端口 8023 提为常量。问卷实测：9229 可连接并在主进程执行语句，不传参数不占端口，关闭 Electron 后 `dev:app` 正常退出 |
| F7-B2 | frame | 不改（2026-11-22 用户决定） | `dev:app` 关闭 Electron 后直接退出，不能直接重启 | 用户不要关闭后询问重启的交互；保持关闭 Electron 即停止 dev server 并退出 |
| F7-B3 | frame | 不改（2026-11-22 用户决定） | 生产构建不删除 console 输出（bake 有 `drop_console`） | 保持 terser 默认。依据：两个项目 main / preload 无 console 调用，toolkit 不打进 bundle；renderer 的 console 体积可忽略；客户端日志经主进程 logger 落盘，不依赖 console；问卷 web 端 logger 的 warn / error 就是 console，全删会看不到 web 端错误 |
| F7-B4 | frame | 已完成（2026-11-22，frame `583ee2b`） | 没有循环依赖检测（bake 有 CircularDependencyPlugin） | 用户决定：frame 自带检测（不引入 `circular-dependency-plugin`），main / preload / renderer / web 都加；只查项目代码（排除 `node_modules`），`import`、`require` 及混用都算，`import()` 不算，CommonJS 指向自身的连接不算；强连通分量一次找出，每组报一条最短路径（注明组内文件数）；默认警告并打印路径，`bc.config` `circularDependency: 'error'` 构建失败、`false` 关闭。实测：两个项目当前 0 个循环（改前用临时脚本、改后用插件各测一次）；问卷临时加 a ↔ b 循环，警告与报错两种模式输出符合预期 |
| F7-S1 | frame / toolkit | 已完成（2026-11-22，frame `2af0b11`） | 产物加密只有构建期，没有运行时解密（frame 文档写明由业务实现，toolkit 与两个项目都没有）；复查还发现 `app/preload/` 也会被加密（Electron 直接读，拦截协议也解不了），且默认就开启（不写 `encrypt` 时 `pack` 要求 key） | 用户决定：暂不支持加密。不写 `encrypt` 或写 `false` 为不加密，写了其他值打包前直接报错（不清 dist）；加密实现保留（`parseEncryptConfig` / `encryptRenderer` 与单测），文档写明暂不支持；两个项目的 `encrypt: false` 保留不动。问卷实测：写 encrypt 报错且 dist 保留、不写 encrypt 正常打包（描述文件 `encrypted: false`）、原配置正常 |
| F7-S2 | frame | 待确认（2026-11-23 用户决定由搁置转为正式项；与 F7-S1 加密暂不支持相关） | 加密范围变窄：bake 加密 renderer / update 下全部文件，frame 只加密 `.js` | 加密暂不支持，范围等恢复加密时与运行时解密、排除 preload 一起设计 |
| F7-S3 | toolkit / 接入层 | 不改（2026-11-22 用户决定） | 键盘锁定（bake 的 `block-keyboard` 原生插件）现在没有；整合 `resources/addons/` 为空，问卷没有 `resources/` | 不补。依据：bake 页面与两个项目的代码、文档都没有调用方；问卷作答监管用置顶、内容保护、截屏热键检测，不依赖锁键盘；插件只有 win32-x64 / win32-ia32 / linux-arm64 三个编译产物、没有源码，覆盖不了 Linux x64 与龙芯。业务以后需要时作为新需求单独设计 |
| F7-S4 | toolkit | 已完成（2026-11-22，toolkit `64d401e`） | 页面加载失败（`did-fail-load`）不通知渲染层；复查发现真正的问题是加载失败时日志里什么都没有：`BaseWindow` 不接 `loadURL` 的 reject、没人监听 `did-fail-load`，Electron 22 实测窗口照样 ready-to-show 但白屏，失败只打到 stderr、不触发 unhandledRejection（F7-R1 也接不到）；渲染进程崩溃同样无记录 | 用户决定：不通知页面（失败的正是该页面，bake 页面也没有监听方）；toolkit `BaseWindow.create()` 监听主页面 `did-fail-load`（忽略子 frame 与 -3 ERR_ABORTED）与 `render-process-gone` 写 ERROR 日志，`loadURL` 加 catch；两个项目不用改。实测：Electron 22 加载缺失文件与强制崩溃渲染进程，日志文件各记一条；问卷 `dev:app` 正常启动无误报 |
| F7-S5 | 接入层 | 不改（2026-11-22 用户决定），文档已补（frame `655ddc5`、问卷 `ee674197`、整合 `0d4909f`） | `no-sandbox`：bake 在主进程 `appendSwitch`，两个项目只在 builder 配置写 `linux.executableArgs`（问卷迁移时删掉了原有的 `appendSwitch`） | 查明：`executableArgs` 只写进 `.desktop` 的 `Exec=`（electron-builder 24.13.3 `LinuxTargetHelper.js`），桌面图标 / 应用菜单启动带参数，终端 `/usr/bin/<name>` 不带；root 检查早于主进程 JS，`appendSwitch` 很可能来不及生效（按 Chromium 启动顺序判断，未实测）。用户决定不支持终端以 root 启动：frame README 新增「Linux 启动与沙箱」，两个项目 `executableArgs` 注释写明原因与生效范围；不收进 frame（留在项目配置中直观可见）。真机验证见 §5 Linux 补充项 |
| F7-S6 | toolkit / 接入层 | 已完成（2026-11-22：①② 完成，toolkit `a1f6bb3`、问卷 `dc2dac84`、整合 `c50bbc4`；2026-11-23：③ 完成；④ 完成；2026-12-01：③ 在四个 Linux 组合实测任务栏 / Alt+Tab 为产品图标，麒麟偶发齿轮为任务栏长时间测试后的异常状态、重启任务栏即恢复，属测试机环境，见 §8.0） | 两个宿主接入不一致：DevTools 热键、F11 拦截、Linux 窗口图标、用浏览器打开链接，整合有、问卷没有（问卷迁移 `12f8ca8c` 时删掉了原有的 DevTools 热键、F11 拦截、窗口图标、浏览器打开链接） | ① 新发现：两个宿主都没去掉 Electron 默认菜单，无边框窗口里 `Ctrl+R` 刷新、`Ctrl+Shift+I` 开 DevTools、`F11` 全屏照样生效（Electron 22 对照实测：去掉菜单后同样的按键送达但不再生效）。② DevTools 热键不一致，toolkit `libs/shortcut` 已有实现但无人使用且加载即挂 will-quit。用户决定：toolkit 提供 `removeDefaultMenu()`（Windows / Linux 设 null，macOS 保留应用与编辑菜单）与 `registerDevToolsShortcut()`（默认 `Command+Control+Alt+F5`，停靠底部，只注销自己的热键，加载无副作用）；两个宿主在创建窗口前调用；整合删除自己的 DevTools 热键与 F11 拦截，退出热键保留（属 F7-R2）。实测：`Command` 在 Windows 上是 Win 键（按 Ctrl+Alt+F5 不触发，Win+Ctrl+Alt+F5 触发）；去掉菜单后输入框复制粘贴正常、Ctrl+R 不再刷新；两个项目 `dev:app` 经主进程调试端口确认菜单为 null、热键已注册。③ Linux 窗口图标：整合读 `resources/icons/512x512.png`（`8b5db00` 起已在项目 `resources/icons/` 中，随 `resources/` 进安装包），是起作用的（2026-11-23 更正，原记「不存在、不起作用」有误）；问卷没有。用户决定（2026-11-23）：图标只保留 `build/icon.png` 一份，frame 打包时原样复制为安装包 `resources/app-icon.png`（两包约定 `APP_ICON_FILE`；项目 `resources/` 里也有该文件时构建报错）；toolkit `BaseWindow` 在 Linux 且文件存在时默认设 `icon`（项目写了以项目为准）；整合删除 `resources/icons/`（15 个文件）与 `libs/icon.js`，问卷不用改。Windows 两个项目 `pack --dir` 确认 `app-icon.png` 与 `build/icon.png` 一致、整合打包运行正常；Linux 显示效果未实测（见 §5 测试清单）。④ 用浏览器打开链接：整合有自己的 `window.openExternal` 能力且启动页在用；问卷没有，页面里两处 `target="_blank"`（手机版 ICP 链接、浏览器下载弹窗）在客户端中走不到。复查新发现：两个宿主与 `BaseWindow` 都没有 `setWindowOpenHandler`，页面的 `target="_blank"` / `window.open` 会在客户端里新开不受管理的 Electron 窗口（Electron 22 实测：点两个链接后窗口数 3）。用户决定（2026-11-23）：toolkit `BaseWindow` 统一处理新窗口（http(s) 交给 `shell.openExternal`，其他忽略并记警告，一律 deny；先于 `onCreated` 设置，子类可覆盖）；两个宿主各自的 `window` 能力（含整合的 `openExternal`）保留、不提取到 toolkit（方法少、两宿主各有差异）。Electron 22 实测：点链接、`window.open` 均交给系统浏览器，`file://` 被忽略，窗口数保持 1 |
| F7-S7 | frame | 已完成（2026-11-23，frame 本次提交） | 第三方库不单独拆 vendor 文件（bake 有）。复查：主页面与启动页是同一次构建的两个入口，frame 未配 `splitChunks`，两边共用的库在 `index.js`、`update.js` 各打一份（整合两文件 899 / 891 KB），更新包多约 1.2 MB，每次热更新都要多下载；原记「客户端影响很小」只考虑了页面加载 | 用户决定：renderer 预设生产环境默认 `optimization.splitChunks: { chunks: 'all' }`（项目写了以项目为准，web 不变）；不照搬 bake 的单一 `vendor`（会让启动页加载主页面独有的库）。拆出的文件与两个页面同在一个包的 `renderer/` 下、相对路径加载，不会与其他版本的包混用。实测：更新包整合 5.21 → 4.00 MB、问卷 15.26 → 14.10 MB；两项目 Windows 打包运行，经 CDP 确认启动页与主页面（整合首页、问卷登录页）正常渲染并加载公共文件 |
| F7-S8 | frame | 已完成（2026-11-23，frame 本次提交） | `package.json` 的 name 支持什么格式没有验证结论，frame 不校验（name 用于 Linux 可执行文件名、更新包文件名、包来源键名） | 调研结论：npm 不检查项目自身的 name（npm 10.9.2 实测大写、`@scope/`、空格、中文均可 install / run），约束全部来自下游：Linux 可执行文件名（`sanitizeFileName`，未配 `executableName` 时还转小写）须与安装脚本未加引号的 `APP_NAME` 一致；Windows 安装目录名（productName 非 ASCII 时用 name）；更新包文件名；项目 appId `com.eachina.<name>`（AppUserModelID ≤128 字符、无空格）；name 还是与后台约定的标识，发布后不能改。用户决定：`dev:app` / `pack` / `installer` 启动时检查——小写字母、数字、`. _ -`，字母或数字开头，不以 `.` 结尾，非 Windows 保留名，≤116 字符，不支持作用域；规则与依据写在 frame README「package.json 的 name」与 `src/core/app-name.js`。满足规则时 electron-builder 默认可执行文件名与 name 相同，F15 的「`linux.executableName = name` 收进预设」可不做 |
| F7-T2 | frame / 接入层 | 已完成（2026-11-23） | electron 镜像源（npmmirror）没有配置（bake 待办，未完成）；龙芯镜像已由 F8 内置。复查：`npm install` 的 electron 安装脚本与打包时 electron-builder 都默认从 GitHub 下载；本机 GitHub 20 s 无响应，空缓存 `pack --dir --arch ia32` 卡在下载 4 分钟被终止；本机能打 ia32 只因缓存里有手动放的 zip | 用户决定：frame 打包预设默认 `electronDownload.mirror = https://npmmirror.com/mirrors/electron/`（龙芯除外；环境变量 `ELECTRON_MIRROR` / `npm_config_electron_mirror` 已指定时不设置；项目配置优先）；两个项目加 `.npmrc` 的 `electron_mirror`（`npm run` / `npx` 会把它传成 `npm_config_electron_mirror`，实测）。空缓存实测：frame 默认、`.npmrc` 两条路径均从 npmmirror 下载，`pack --dir --arch ia32` 74 s 完成；`.npmrc` 下 `npm install electron@22.3.1` 48 s |
| F7-T3 | frame | 已完成（2026-11-23） | 本地 dev server 端口被占用时不会自动换端口（bake 待办，未完成），现在可用 `--port` 指定。复查：被占用时 webpack-dev-server 在 server error 事件里直接 throw，打出 Node 堆栈退出，不走 frame 报错 | 用户决定：任何情况（`--port`、`bc.config`、默认值、`--pkg-only`）被占用都自动往后找（最多 20 个），在创建编译器前确定，宿主的 devUrl 与实际端口一致；警告写明占用进程与 PID（Windows：netstat 取 PID + PowerShell UTF-8 取进程名，中文名实测正常；Linux / macOS：lsof，无则 ss，未实测），查不到就不提；`--pkg-only` 换端口时提示改宿主 `BC_DEV_PKG_SOURCES`。同时日志颜色：警告正文黄色、去掉图标，错误正文红色。实测：问卷 `--pkg-only` 占 8023 → 8024，描述文件可访问；整合 `dev:app` 占 8066 → 8067，宿主从 8067 加载自身包。已知：检查端口与真正监听之间若被抢占，仍是 webpack-dev-server 的原始报错（极少见，未处理） |

## 4. 业务侧连带清理（底座修完后执行）

| # | 状态 | 内容 | 对应上游 |
|---|---|---|---|
| P1 | 已完成（2026-11-19，问卷 `02fff48f`） | 两个宿主在注册 `store` 时追加 `setFile` / `removeFile` 同步别名的绕行代码删除 | K3 |
| P2 | 已完成（2026-11-19） | 两个项目 `appInfo` 中 `envName: __BC_BUILD__.envName ?? __BC_BUILD__.env` 的兜底删除 | F1 |
| P3 | 已完成（2026-11-21，问卷 `9db663c3`） | 问卷 `installDownloaded` 中前置的日志 flush 删除（`installApp` 会自己等），toolkit 安装过程的日志不再丢失；打包实测通过（日志出现 toolkit「执行大版本安装文件」后应用退出）；升级页过时注释 `0395802e` | K5 |
| P4 | 已完成（2026-11-19） | 两个项目 `bc.config.js` 的 `parallel: false` 绕行是否保留，随 F3 的结论定 | F3 |
| P5 | 已完成（2026-11-19） | 两个项目改用 frame 导出的路径常量 | K12 / F5 |
| P6 | 已完成（2026-11-20） | 问卷 `docs/base-client/已知问题.md` 的 B 类三条（跨上下文 Error、下载缓存、日志轮转）随上游修复删除 | K1 / K2 / K4 |
| P7 | 已完成（2026-11-19） | 问卷 `appInfo.publishTime` 改读单独注入的 `__BC_BUILD_TIME__`（不属于 `__BC_BUILD__`） | F2 |
| P8 | 已完成（2026-11-20） | 两个项目改用 `libs/pkg` 与新包信息：启动页始终用随客户端下发的包（宿主版本）打开（显示的版本号 2026-11-25 改为本地最新包，见 P14）；删除「上次启动版本」记录与据此重启的逻辑；整合客户端 `update` 改为 `getPkg` / `downloadPkg` / `launch`（修复进不了首页），进入失败与下载的包不符时显示 `loadingError`；问卷保留「本地最新的包、失败回落内置包」规则 | K16 / F9 |
| P9 | 已完成（2026-11-21，问卷 `5ccc0fe7`） | 问卷 `capability/resource` 两处「单地址超时 × 地址数」的 `Promise.race` 整体超时删除：传输停顿 60 秒由 toolkit 中止并换下一个地址，慢速但持续有数据的大文件不再被打断；打包实测：停顿 60.5 秒后中止并断开连接（经登录页资源包路径验证，作答页需真实后台登录，由单测覆盖） | K10 |
| P10 | 已完成（2026-11-21，问卷 `6496ca87`） | 登录页资源包预下载 `downloadPackages` 改用 `startBatch`（无 hash 的资源包仍「存在即跳过」，事件不变）；修复停止时把取消记为失败的 ERROR 日志、全局停止标志被下一批重置导致旧批次继续下载。作答页 `storageFile` 不改（需先查资源包目录、无 hash 存在即用，`startBatch` 表达不了）；打包实测通过：跳过 / 下载 / 校验失败 / 停顿失败 / 无 hash 存在即跳过的事件与界面同原来一致，中途停止不记失败、不再请求后续文件 | K11 |
| P11 | 已完成（2026-11-21，问卷 `b389afef`、整合 `da98f91`） | 两个项目改为 `const gotTheLock = checkSingleInstance()`，`whenReady` 开头 `if (!gotTheLock) return;`：第二实例不再建 host、注册热键、启动服务发现；删除问卷关于失效窗口的注释；打包实测通过：两个项目的第二实例约 1 秒退出，无日志、无请求，第一实例不受影响 | K18 |
| P12 | 已完成（2026-11-21，问卷 `4a904346`） | 问卷 `npm test` 的 `node --test tests/renderer/` 在 Node ≥ 21 下把目录当模块加载而整体失败，改为 `node --test "tests/renderer/*.test.js"`；Node 22 下 jest 29 个 + 渲染层 34 个全部通过 | — |
| P14 | 已完成（2026-11-25，问卷 `79153ce5`、整合 `5344861`） | 用户决定：两个项目热更新都不重启、启动页都显示本地最新包的版本。问卷下载热更新包后直接用新包 `launch`（原为重启，与 develop 一致；develop 需重启是因为进程启动时就按版本选了主进程代码，现在包在交接主窗口时才挂载，不再需要）；整合启动页显示 `getPkg()`（不传版本）的版本，取不到时显示宿主版本。启动页的页面与逻辑仍只随大版本更新（`pkg-source.md` §5.4）。另补日志：两个项目启动时记 `客户端启动 {version, env, pid}`，整合 `exitApp` 写盘前记 `[退出] 日志 flush 中，本文件到此为止 {code}`（龙芯测试中同一天多次启动混在一个文件里，看不出分界） | Windows x64 `pack --dir --env mock` 实测：问卷热更新同一 pid 内下载 2.7.3 并进入，再次启动启动页（来自内置 2.7.2 包）显示 V2.7.3；整合首次启动显示 V1.5.0、下载 1.5.1 后同一 pid 进入首页，再次启动显示 V1.5.1；启动 / 退出日志均出现 |
| P13 | 不改（2026-11-25 用户决定） | 两个宿主的大版本更新把安装程序下载到系统临时目录（问卷 `installer-<uuid><ext>`、整合 `frame-installer-<uuid><ext>`），之后不删除，每次大版本更新约多留 70 MB。develop 同样下载到 `app.getPath('temp')` 且不删：问卷按环境与版本命名（同版本重下覆盖），整合名称带 `Date.now()`（每次多一个） | 不改：大版本更新频率低、体量小，交给系统清理临时目录（Linux 一般重启或定期清理；Windows 需存储感知或磁盘清理）。讨论过的方案（启动时按时长清理、改放用户数据目录、固定文件名覆盖）均未采用 | — |

## 5. 全平台全架构验证矩阵

基线完成前，下列每个组合各跑一遍：打包 → 安装 → 启动 → 更新 → 子应用进入 / 退出。
Linux / 龙芯行同时覆盖 K15：dpkg 安装与 openShell 安装两条路径各跑一遍，按统一模板记录（发行版、架构、Electron 版本、结果、日志位置）。
范围（2026-11-21 确定）：基线**支持**全部 8 个组合；**本期验证**只覆盖业务在用的 5 个。

| 平台 | 架构 | 基线支持 | 本期验证 | 验证环境 | 状态 |
|---|---|---|---|---|---|
| Windows | x64 | ✓ | ✓ | 本机 | 已验证（2026-11-24，见 §8.0） |
| Windows | ia32 | ✓ | ✓ | 本机（64 位 Windows 运行 32 位包） | 已验证（2026-11-24，见 §8.0） |
| Windows | arm64 | ✓ | — | 无 | 不验证（业务未使用） |
| Linux | x64 | ✓ | ✓ | 用户在测试机上手动测试（按测试清单） | 已验证（2026-11-24，openKylin 1.0.1 / X11，见 §8.0） |
| Linux | arm64 | ✓ | ✓ | 用户在测试机上手动测试（按测试清单） | 已验证（2026-11-25，麒麟 V10 SP1 / X11，见 §8.0） |
| Linux | loong64 | ✓ | ✓ | 用户在测试机上手动测试（按测试清单） | 已验证（2026-11-25，Loongnix 20 / loongarch64，见 §8.0） |
| macOS | x64 | ✓ | — | 无 | 不验证（业务未使用） |
| macOS | arm64 | ✓ | — | 无 | 不验证（业务未使用） |

「不验证」的组合仍属基线支持范围：代码不得写死平台 / 架构，但本期不做实测。

Linux 测试清单补充项（未实测，各 Linux 行都跑）：

| 来源 | 操作 | 预期 |
|---|---|---|
| F7-S5 | 普通用户点桌面图标启动 | 正常打开 |
| F7-S5 | root 点桌面图标启动 | 正常打开 |
| F7-S5 | root 在终端执行 `<name>`；再执行 `<name> --no-sandbox` | 前者启动失败并报 `Running as root without --no-sandbox is not supported`；后者正常打开 |
| F15 ① | 两个项目的 deb 分别执行 `dpkg-deb -f <deb> Vendor Priority`，安装后看 `/opt/<产品名>/` 下的可执行文件名 | Vendor 为作者（与 Maintainer 相同），Priority 为 optional，可执行文件名为 package.json 的 name（`questionaire` / `eachinacoreframe`） |
| F7-S6 ③ | 两个项目分别安装后启动，看任务栏、Alt+Tab 里的图标；X11 与 Wayland 桌面各看一次（如有） | 显示产品图标（`build/icon.png`），不是默认齿轮图标；窗口不因图标 1024×1024 出现异常 |

## 6. 来源文档与维护规则

| 文档 | 角色 |
|---|---|
| 本文件 | **唯一的状态与排期跟踪表**；新增基线问题先在此分配编号 |
| `base-client-toolkit/docs/design/known-limitations.md` | toolkit 条目的详细依据与实测数据；条目状态以本文件为准 |
| `base-client-frame/docs/design/known-limitations.md` | frame 条目的详细依据；条目状态以本文件为准 |
| `questionnaire-answer-v3.0/docs/base-client/已知问题.md` | 业务侧问题；属于底座的条目按编号引用本文件 |

维护规则：

- 条目完成后：本文件标 `已完成（日期）`；对应详细文档删除该条或标注已修，避免两处长期重复。
- 新发现的问题：若属基线范围，先在本文件分配编号，再补详细文档。
- 本文件不写实现细节，避免与详细文档漂移。

## 7. 待决策

1. ~~平台 / 架构矩阵的具体范围（§5）~~：已确定（2026-11-21），全部支持，本期验证 Windows x64 / ia32、Linux x64 / arm64 / loong64；本机只能验证 Windows。
2. ~~F8 龙芯镜像源：仅写文档，还是 frame 内置镜像配置~~：frame 内置并加检查（2026-11-21）。
3. ~~问卷 `docs/base-client/已知问题.md` 的既有更新提交（`39fcdf98`）保留还是撤销~~：已关闭，保留（2026-11-21）。

## 8. 进度记录（最近一次：2026-12-23）

### 8.0 2026-12-23

2026-12-23 R9 正式发布及接入完成（用户要求“发布”）：

- @base-client/toolkit@0.1.4 已公开发布，官方 latest 为 0.1.4，npmmirror 同版本及 integrity 已核对。发布的是验证过的同一 tgz，shasum 5115381721453d8bd7d543182a79482e3ebf2154，integrity sha512-cNuCypY40bTdy8GryqfbvjgyzkZbN1uB71VOIGWTq6kTIEhfCgSvH4Db1Et+7bgT07bKoyzdtTsxfyFuKig8aA==。用户完成 npm 登录及网页发布授权；npm 受理后短暂 E404，等待可查询后才更新业务依赖，未重复发布。
- 两业务 package.json 正式依赖 ^0.1.4，lock/实际安装均为 0.1.4，resolved 为官方 registry。两个安装目录的 61 个发布文件逐字节对照候选包一致，integrity 一致。frame 仍 ^0.1.2 / 0.1.2，不重发 frame。整合真实下载测试中两处旧 URL 文件名断言同步改为 eachinacoreframe-test-v1.5.1.asar，无业务源码扩展。
- 验证：toolkit 全量 81 文件/735 项测试及全仓 lint 通过；问卷 Jest 83 项、renderer/script 61 项（含真实 headless Chromium）、整合 Node 28 项及两业务 lint 通过。整合真实 Electron 下载/取消/立即重试/Notice 未注册/版本分流、安装包取消和重试检查均通过；安装器执行为替身，未安装客户端。
- 两个项目各使用正式安装的公共 pkgLib 在 Electron 22.3.1 中通过本地 HTTP 下载 5 个真实 asar（URL basename 均为 release.asax），实际 require 入口并由隐藏窗口 loadURL 加载页面，作用域/大小写文件名互不覆盖，后续下载后先前包仍可选。首次探针写报告时误用未导出的 package.json 子路径，改为直接读取已安装元数据后，在新建隔离目录重新验证通过；未为探针错误修改库代码。
- 本轮仅发布 npm 包并更新正式依赖，未发布客户端生产安装包、未做真实后台或全平台安装验收。材料 C:/Users/haoluo2/AppData/Local/Temp/base-client-release-r9-mgWEgf（发布 tgz/manifest、official-install-verification.json、两个 official-*/results.json）；此前源码验证材料仍保留。提交与远程 SHA 见外部清单发布收尾记录。
- R9 已完成，整体 27/42：严重 3/4、高 8/10、中高 2/2、中 7/11、中低 3/8、低 3/6；27 项修复接入、14 项确认不改关闭，唯一未完成项 Z1 继续暂缓，F1–F10 仍按一组计。

以下为此前源码阶段记录（当时的待发布状态已由上述正式发布结果取代）：

- R9 用户明确“按建议”后源码修复完成，待公共包发布/业务正式接入，不提前计入完成：执行前成功 fetch 整合最新 develop，完整 SHA 7ebf12e9fde82bf635d7e9a5c66cb7624f212492。旧下载按 child 标识/环境/版本命名；当前正式 toolkit 0.1.3 仍用 URL basename，源码现改为描述必需字段及 name/env/version 预期校验通过后，按 `<编码 name>-<编码 env>-v<编码实际 version>.asar` 命名；特殊字符/连字符/大写编码避免目录分隔、拼接及 Windows 大小写碰撞。URL 扩展检查、下载临时目录、取消/完整性/选包/清理规则保留，旧缓存可读、不迁移，无业务 env 配置隔离改动。
- R9 验证：新增 12 项真实私有临时文件回归，覆盖同 URL 的不同应用/环境/版本、作用域和连字符/大小写、同身份换源替换、错描述保留好包、旧 URL 命名兼容；其中 8 项覆盖/命名用例修改前失败、修改后通过。包操作/网络/归档读取三套件合计 57 项、改动代码与测试 lint、diff 检查通过。另用真实 Electron 22.3.1 和 5 个实际 asar，验证同一 release.asax 地址下载后实际 require、隐藏窗口 loadURL、作用域/大小写文件名及先前包可选；文件复制代替网络，无真实后台/完整业务客户端验收。材料 C:/Users/haoluo2/AppData/Local/Temp/r9-verify-Ci97ch。版本/业务依赖仍 toolkit 0.1.3、frame 0.1.2；未提交/推送/发布本轮修改，不执行新 npm 发布。整体仍 26/42：26 项完成接入、14 项确认不改关闭、Z1 暂缓、R9 待发布接入，各 1 项未完成。

- 用户要求“推送，然后盘点清单”：已将 F7 业务代码/回归提交为问卷 52fee91057602b4741996963c31930d272fa2547，问卷及整合 feature-base-client 已推送（整合 078a08c261ddfd2dd75c27fc5769e5836e1eddb0）；本轮 F7 后无代码修改，沿用两套件 11 项、lint/diff 通过的验证。F8 保留、F9 沿用 Z5、F10 沿用 K13，清单决策及下表随本次文档提交推送。不执行 npm/客户端生产发布；GitHub SSH 22 连接被重置，使用经主机密钥校验的 SSH 443 或 HTTPS 传输，不修改远程地址、不强推。frame 既有未跟踪 docs/plans 不纳入。各仓最终远程提交以外部清单推送收尾记录为准。

2026-12-23 全清单盘点（覆盖总表 42 项，状态以此及最新逐条决定为准）：

- 27 项修复并完成接入、14 项确认不改关闭、1 项暂缓待决定（Z1），合计 42；F1–F10 是额外一组，组内不另加分母。严重 3/4、高 8/10、中高 2/2、中 7/11、中低 3/8、低 3/6，与逐行状态核算一致。
- 唯一未完成的业务问题为 Z1：整合 Linux 更新请求的 identification 尚未恢复平台/架构后缀，后续与后台方案一起决定；若发布 Linux，须先明确处理。R9 已发布 toolkit 0.1.4，两业务正式依赖接入且真实 Electron/HTTP/归档/页面验证通过，计入完成。
- 现用正式依赖为 toolkit ^0.1.4 / 0.1.4、frame ^0.1.2 / 0.1.2；此前等待公共包的事项已在正式发布接入中关闭，不再重复列为待发布。本轮 npm 发布已完成，未发布客户端生产安装包。
- 验证范围单列、不增问题数：R14 的 137 项测试和 28 次 CLI 检查没有真实签名/全平台安装包；R15 未做完整客户端首页人工验收；F4 是受控浏览器/方法验证，F6 未做真实题包和全平台验收，F7 两套件 11 项通过但未做真实局域网验收。Q6 的 macOS 表现、P3 的真实 Linux 安装升级等仍按对应记录保留平台验收边界。

| 序 | 编号 | 事项 | 当前状态 |
|---|---|---|---|
| 1 | Z1 | 整合 Linux 请求更新配置的标识不再带 `-linux-<arch>` | 暂缓，待前后端方案 |
| 2 | Q12 | 问卷 web 只产出 index.html、不产出 update.json | 已修复 |
| 3 | Q1 | 问卷客户端打不开交互式测评 iframe | 已修复 |
| 4 | Q8 | web 端 Base64 匿名、模拟测评链接解码变晚 | 已修复 |
| 5 | Q2 | 问卷客户端图片兜底地址变成相对路径 | 已修复 |
| 6 | P2 | 新旧更新包格式不兼容，版本号仍为 2.7.2 | 确认不改，已关闭 |
| 7 | Q5 | 低分辨率提示点「确定」被 beforeunload 挡住 | 已修复 |
| 8 | Q4 | 问卷主窗口不再拦截关闭 | 已修复 |
| 9 | Z2 | 整合启动页取消下载后卡在「加载中」 | 已修复 |
| 10 | Z4 | 整合启动页选包出错卡在「启动中」 | 已修复 |
| 11 | Z3 | 整合大版本下载重试时两个下载并发 | 已修复 |
| 12 | Z5 | 子应用页面加载失败的恢复 | 确认不改，已关闭 |
| 13 | Q3 | 交互测评 iframe 收到的 mac 恒为空 | 已修复 |
| 14 | Q6 | 问卷去掉 disable-gpu、证书开关、webSecurity:false（整合保留） | 已修复 |
| 15 | Q7 | 问卷的 cookie、Origin、Referer 处理变了 | 已修复 |
| 16 | Q9 | 第一个页面不再等用户信息 | 已修复 |
| 17 | P1 | 问卷 NSIS 少了删除 HKCU 卸载项 | 确认不改，已关闭 |
| 18 | P3 | Linux 卸载旧包 guojiajiance 会删新快捷方式 | 已修复 |
| 19 | P4 | 环境名写错只警告 | 确认不改，已关闭 |
| 20 | Q10 | 问卷旧热更包不清理 | 已修复 |
| 21 | Q11 | update.json 缺 update 字段不再提示 | 已修复 |
| 22 | P5 | 整合内置子应用不支持 zip、不复制到输出目录 | 已修复 |
| 23 | R2 | 会话数据跨启动保留 | 已修复 |
| 24 | R4 | 工具箱 MAC、IP、连通检测、黑名单 | 已修复 |
| 25 | R3 | 本地存储格式与取值 | 确认不改，已关闭 |
| 26 | Z6 | 只有一个子应用时退出子应用 | 确认不改，已关闭 |
| 27 | R9 | 整合子应用包存储、清理、childClient 隔离 | 已修复（toolkit 0.1.4 正式接入并验证） |
| 28 | R1 | 问卷退出码 1 变成 0 | 已修复 |
| 29 | P6 | 整合签名时间戳服务器换了 | 确认不改，已关闭 |
| 30 | P8 | 问卷 Windows 卸载删除的数据目录 | 确认不改，已关闭 |
| 31 | R10 | 整合启动页也注入 cookie | 确认不改，已关闭 |
| 32 | R5 | 异常上报日志包 | 已修复 |
| 33 | R6 | 监管绑定窗口、截屏热键 | 确认不改，已关闭 |
| 34 | R7 | 资源缓存停止、交互题解压超时 | 已修复 |
| 35 | R13 | 整合子应用文件协议（MIME、Range） | 确认不改，已关闭 |
| 36 | P7 | Windows 图标改为自动生成 | 确认不改，已关闭 |
| 37 | R11 | 进入子应用 loading 时机 | 确认不改，已关闭 |
| 38 | R12 | 整合页面标题 | 确认不改，已关闭 |
| 39 | R8 | Vue 警告、iviewui 样式重复 | 已修复 |
| 40 | R14 | 打包快捷命令 | 已修复 |
| 41 | R15 | 整合页面上下文、遗留配置及 README | 已修复 |
| 42 | F1–F10 | 修复与增强逐项取舍 | 整组已处理，按 1 项计入修复 |


- F10 已复核并按 K13 既有决定关闭，无业务修改：再次成功 fetch 两仓 origin/develop，问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492。两宿主入口均先 setUserDataDirByName(appInfo.name) 再调用 checkSingleInstance；正式 toolkit 0.1.3 的 helper 设置 appData/name，单实例 API 仍为无参数 requestSingleInstanceLock()，不是把 name 传给锁。旧两仓未设置 userData，构建 productName 相同，沿用默认目录；旧 Linux 修改 name 的请求标识问题仍属 Z1，不在本项处理。当前独立问卷为 questionaire、整合为 eachinacoreframe，作为整合子应用时使用整合宿主目录；不迁移旧业务数据，不新增环境隔离或安装并存承诺。此次为实际源码/调用顺序核对，未做真实双客户端并发或安装验收。F1–F10 全部处理完成，按整组计 1 项，整体由 25/42 为 26/42；分级修复数不变（F 组为额外组），14 项确认不改关闭、剩 2 项 Z1（此前暂缓）/R9（待决策）。F7 代码/测试及进度记录仍未提交，未推送/发布。

- 用户明确“保留。下一条”，F8 当前行为已确认保留并关闭：包暂存/身份校验、平台安装扩展边界及问卷明确失败提示不回退，无新增业务修改。随后 F9 按此前 Z5 的用户决定复核并关闭，不重复请求决策：再次成功 fetch 整合 develop，SHA 7ebf12e9fde82bf635d7e9a5c66cb7624f212492；旧 runApp 后同步返回成功、首页关闭，未统一等待子应用页面加载；当前 childHost 先 mount/记录 current 再 await loadURL，拒绝时无 unmount/恢复首页。首页 enterChild.catch 只能在首页上下文仍存在时显示弹框，不能称导航失败自动回滚。源码与此前 Z5 的真实 Electron 受控失败证据一致，本次未重跑 GUI/现场验收。页面入口缺失/损坏为异常触发条件，不等于页面内接口失败。F9 不增加恢复功能，沿用已确认单窗口架构。F8/F9 无新业务提交，F7 待提交状态不变；整体仍 25/42、剩 3 项，F 组仅余 F10（沿用 K13 待核对），未推送/发布。

- F8 已探查、待用户决定，无业务修改：重新成功 fetch 两仓最新 develop（问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492）。正常入口为启动页版本分流后的大小版本下载。旧两仓也在完整接收后写 .asax 再改名，当前正式 toolkit 使用 .downloading 临时文件并先校验包 name/env/version。Windows 当前只允许 .exe/.msi，非文件内容/签名认证。问卷缺地址的实际 getUpdateConfig→startClient→下载方法链中，配置回调耗时 100ms 时旧定时回调抛 Invalid URL，保留 downloading/loadingData；2500ms 时被外层 catch 捕获显示通用启动失败。当前两种时序均明确对应大小版本失败文案；整合新旧缺地址状态一致。16 组新旧方法链、3 种包身份不匹配保留好包、未完成包不可选、.txt 安装前拒绝验证通过；配置/网络/Service/时钟为替身、描述为合成 JSON，无真实归档/后台/GUI/安装器验收。材料 C:/Users/haoluo2/AppData/Local/Temp/f8-review-3JYwjM。建议保留当前包合同、平台扩展边界和问卷明确失败处理，不扩展其他项；整体仍 25/42、剩 3 项，F8 待决策，F7 待提交状态不变，未推送/发布。

- F7 用户选方案 1 后实施完成：执行前再次成功 fetch 问卷 origin/develop，完整 SHA 为 4f0894b491a5e6ea0f649ed7dac18120108623e5。仅问卷 resource capability 的 storageFile/downloadPackages 在批次开始、异步目录准备前读取一次代理地址，后续资源共用该值（包括 null）；单资源仍调用时读取，主进程读取、代理优先及 OSS 回退保留。新旧都只接受首次发现的主机，之前 A→B 是人工探针，不代表正常换主机；正常异步差异在批中连接/断开。新增 5 项回归测试，4 项批内变化用例修改前失败、修改后通过；两套件共 11 项、三文件 lint 和 diff 检查通过。资源包用真实 toolkit 下载/文件逻辑及替身网络验证代理失败回退，单卷下载任务为可控替身，无真实局域网/完整客户端验收。清单记录更新不涉及公共包实现；本项未提交/推送/发布。F7 完成、F 组未结束，整体仍 25/42、剩 3 项，下一 F8；其他项未获修改授权。

- 用户要求“提交，然后下一条”，本轮已确认改动已提交：问卷 feature-base-client `ad06e0393a0b933ad88522fe0d9a9f91478a6721`（R14 打包入口、F4 恢复旧行为、F6 交互题流程/工作区及目录文档）；整合 feature-base-client `078a08c261ddfd2dd75c27fc5769e5836e1eddb0`（R14 入口、R15 页面上下文及目录文档）；frame main `e63ba2f43cc4f3ba7d8046fe628d8b47b8f2fc39`（目录职责文档）。toolkit 的本目录索引/README/pkg-source/本记录随本次文档提交保存；未改公共包实现/版本/依赖，未推送或发布。frame 原有未跟踪 docs/plans 未纳入提交。下一项 F7 按既定流程先 fetch 最新 develop 再说明，其他项不自动获修改授权；整体仍 25/42、剩 3 项，F 组未结束。

- F6③ 用户明确同意后实施完成，F6 三处全部处理：①缓存校验保留，②先前已恢复统一既有解密后解压，③问卷 interactive.js 根改为宿主 Resource/_interactive，pkg.activate 异步等待初始化清理完成；无新 UserData 顶层，原始缓存/_packages/其他宿主/旧共享临时目录不删除，iframe-resource 仅允许工作区。修改前两仓 develop 成功 fetch，问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492 未变。新增两项真实私有临时目录/实际生命周期测试，结合原交互题超时、资源下载/预下载及升级交接，共 5 套件 15 项通过；改动主进程文件 lint、四仓 diff 及 11 份文档的 16 个本地链接检查通过。解密/解压为替身，无真实题包/完整客户端/全部系统验收。
- 用户追加要求形成明确目录说明，已完成：新增 [本地目录与数据生命周期](local-storage.md) 作为通用索引及 README 入口，补齐根、用途、跨启动保留与清理时机，覆盖临时/Session/安装资源/构建输出；问卷技术约定 §6 完整业务表，整合 docs/本地存储目录.md 及 README/基座设计入口，frame README 职责入口。旧问卷详细设计标明迁移前范围并链接现行表，pkg-source 修正副本只在本次首次需要复制时清理的描述。跨平台根以 Electron 22.3.1 官方 app.getPath 定义核对。仅公共包文档变化，无须发布公共实现；未动 frame 原有未跟踪 docs/plans。F6 子项完成、F 组未结束，整体仍 25/42、剩 3 项，下一 F7；未提交/推送/发布。

- F6③ 目录现状/生命周期澄清：用户追问 _interactive 的现用途及能否初始化清理。重新 fetch 两仓最新 develop 均未变；当前/最新两仓及正式依赖源码没有 _interactive 定义或读写，本机两宿主默认该目录也不存在。它是本轮拟在既有 Resource 下新增的专用工作子目录，非已存在目录，前文图示未标清拟新增需纠正。原始题包/现有 _packages 是可跨启动复用的持久缓存，不能启动清；.dec.zip 是立即清的过程件，解压文件需留给 iframe 使用，当前由资源清理入口或下次初始化清。新子目录若采用只装这些可重建工作产物，并在单实例/宿主隔离且页面开放前 await 清理的条件下初始化清本子目录，不清整个 Resource 或未知同名已有数据。第三项仍只说明未获实施批准，未改业务代码；①保留/②已改状态不变。

- F6③ 用户要求优先沿用 UserData 现有顶层目录，不合适才商议其他位置；已记录为目录约束。仅说明的新方案改为现有 Resource/_interactive，每题 UUID，取代此前新增 UserData/Interactive 顶层及运行 UUID 根建议。初始化只清该子目录、保留试卷/_packages，宿主隔离/同宿主单实例及 await 初始化方案沿用。R13 允许根仍只注册 _interactive；正式 protocol.js handler 配合注册替身的四组调用确认本目录放行、其他试卷/_packages/相似前缀拒绝，材料 C:/Users/haoluo2/AppData/Local/Temp/f6-directory-plan-9OQbD1/results.json，非完整客户端验收。问卷 develop 再次成功 fetch 仍 4f0894b491a5e6ea0f649ed7dac18120108623e5。③尚未获实施批准、未改业务代码，①保留/②已改状态不变，整体仍 25/42、剩 3 项，未提交/推送/发布。

- F6③ 用户追问具体改法后仅说明，未获实施批准。再次成功 fetch 两仓，问卷 develop 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492 未变；当前两宿主均先按 name 设 userData、单实例锁失败不进入加载，paths.storageResource 默认宿主 userData/UserData/Resource 且无覆盖。最新建议取代早期每次运行 UUID 根：改用 storageResource 同级的宿主固定 Interactive 根，每题仍 UUID，启动仅清本宿主该根、复用根并清残留；异宿主 userData 隔离，同宿主已有单实例锁。pkg.activate 改 async 并 await initInteractive（正式 host.mount 已 await activate），避免初始化未完成即进入页面；协议允许根只指 Interactive，不扩大资源可读范围。仅拟改问卷 interactive.js/pkg.js，无需公共包改动；旧系统临时共享根不主动删除。该方案尚未实施/测试；①保留、②已改的状态不变，整体仍 25/42、剩 3 项，未提交/推送/发布。

- F6② 用户明确“2可以”后单独实施完成：执行前再次成功 fetch 问卷最新 develop 仍 4f0894b491a5e6ea0f649ed7dac18120108623e5；仅改问卷 interactive.js，移除普通 ZIP 识别/分流与失效日志，恢复统一调用既有 decryptFile 后解压，失败诊断读头保留，现有超时/清理与解密实现均未改变。既有 interactive-timeout.test.js 三项调整为该题包合同后 3/3 通过，主进程源文件 lint 与 diff 检查通过；解密/解压为替身，未真实题包/后台/客户端验收。①缓存校验保持已确认保留，③目录未获批准、未修改；已回答拟议运行 UUID 每次启动建新根，多次启动多个根、现有只清题子目录会留运行根，不能只说崩溃才有残留。②的批准不扩展③；未提交/推送/发布，F6/F 组未结束，整体仍 25/42、剩 3 项。

- F6 分项决定更新：用户明确“1、保留缓存校验”，①已确认保留并关闭，无新增业务修改；②如何识别普通 ZIP、③是否固定解压目录仍是说明问题，未授权恢复格式约定或修改目录。当前识别读取前 4 字节 PK\x03\x04；当前固定根为系统 temp/questionaire-interactive，每次打开仍有随机 UUID 子目录，初始化会删除整个固定根。②③待决定，授权不扩展；F6/F 组均未结束，整体仍 25/42、剩 3 项，未新增业务代码修改/提交/推送/发布。
- F6 进一步方案说明：用户担心普通 ZIP 误识别并询问目录具体改法。已再次 fetch 问卷确认 develop SHA 未变；当前直接解压失败无自动转原解密重试，会清自身文件并返回空入口，交互题界面提示资源加载超时。②建议恢复原客户端统一使用既有解密函数后解压；③拟将根改为系统 temp/questionaire-interactive-<本次运行 UUID>，每题保留 UUID 子目录，init 只建自己的根，沿用现有清理入口处理自己记录的目录，协议允许根绑定本次运行目录；不再启动时全局清残留，异常退出可能留残留与旧版一致。仅说明方案，②③未获实施批准，未新增业务修改或算法分析。

- 当前 F6 待用户决定：先成功 fetch 两仓最新 develop（问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492）。原 F6 内三处分别说明，不增分母：实际缓存/AnswerUtil.getPaper 方法证明人工坏内层旧直接返回、当前拒写或删除后回落远端，正常缓存一致，外层坏 JSON 两版都未删除；普通 ZIP 分支是当前新增，未验证线上实际题包格式；两份实际交互模块共用私有合成 temp，第二份 init 删除第一份模拟活动文件，旧每题 temp/uuid 无启动全局清根。整合自身无交互模块，通过装载问卷包使用。当前建议保留缓存校验、恢复原客户端题包输入约定、临时目录按运行实例隔离且只清自己创建的目录，协议边界沿用 R13；各处需单独或明确整体批准，不因目录修复自动批准其余项。坏数据/多实例均为人工触发条件，无真实并发客户端/后台或默认必现证据；未运行解密实现、未新增业务修改/测试/提交/推送/发布。材料 C:/Users/haoluo2/AppData/Local/Temp/f6-review-KE0o0k。整体仍 25/42、剩 3 项，F 组未结束。

- F 组 F5 用户明确回复“保留正确排序”，已正常关闭：保留正式 toolkit 0.1.3 的 semver.rcompare 降序和同版本内置优先，不恢复旧拼接数字排序，无新增公共包或宿主实现修改，Q10/已有升级降版本规则不重开。最近复核成功 fetch 最新问卷 develop 4f0894b491a5e6ea0f649ed7dac18120108623e5；三组实际函数/人工合成临时文件验证，单版本及 2.7.9/2.7.10 一致，2.7.10/2.8.0 旧错选前者、当前选后者。具体多版本组合是人为测试条件，不是用户真实缓存已发现的问题；无真实 asar/完整客户端/后台下载验收。材料 C:/Users/haoluo2/AppData/Local/Temp/f5-review-RCss2L/results.json。整体仍 25/42、剩 3 项，F 组未结束，下一待确认 F6；未新增业务修改/提交/推送/发布，授权不延伸其他项。

- F4 最终已获用户批准并实施完全恢复旧行为（取代早期保留宽度兜底的建议）：已说明初始宽度 0 是手动边界测试、非默认客户端启动实测；用户在询问完整恢复方案后明确要求修改。仅改问卷 App.vue：根字体 mounted 一次计算，不保留 0 防护/字体 resize；删除额外 onReady 校时与无实测支持的注释，原路由/可见性校时、安卓高度监听、失败捕获保留。执行前重新成功 fetch，最新 develop 仍 4f0894b491a5e6ea0f649ed7dac18120108623e5。4 次真实宽度方法调用和 6 组 Chrome + 实际 Vue/VueRouter/根组件方法的受控用例与 develop 完全一致；脚本解析/实际 script lint、模板编译及 diff 检查通过。接口/用户信息为替身，无完整客户端/真实后台验收；材料 C:/Users/haoluo2/AppData/Local/Temp/f4-restore-Kfkxn8。未提交/推送/发布、未改公共包实现；F4 子项完成，F 组未结束，整体仍 25/42、剩 3 项，下一待确认 F5。

- 用户回复“下一条”后，F3 按 Web/localStorage 范围核对正常关闭，保留当前封装、不改业务代码、不计修复。当前 F4（原有 rem/首次校时两处变化，不新增清单项）待决定：成功 fetch 最新问卷 develop 仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5，实际旧/新方法确认持续 resize 改变 rem；真实 Chrome + Vue/VueRouter 配合实际根组件 mounted/watch/refreshSysDate 的六组受控用例中，匿名懒加载与普通首次拦截后恢复入口均旧 1 次校时、当前 2 次，普通入口新增一次在 route.name 为空时；登录放行对照均 0 次。建议保留初始 0 宽度防护与首次有效宽度恢复，恢复后移除该监听，不持续缩放；移除额外 onReady 校时，保留原路由/可见性校时及已有失败捕获。未实施，接口及用户信息为替身、无真实后台验收；材料 C:/Users/haoluo2/AppData/Local/Temp/f4-review-xLg2C0，详细结论见外部清单 F4。整体仍 25/42、剩 3 项，F 组未结束；未提交/推送/发布。

- F3 范围纠正：用户补充匿名作答实际使用 Web/localStorage，因此不能把客户端文件存储分支计作本项业务差异。再次 fetch 后问卷最新 develop 仍 4f0894b4；读取最新旧源码及当前源码，执行实际 Web 方法/适配层新旧各 6 场景共 12 次，入口成功/失败、匿名项目不可用、提交完成及普通清理控制组的删除和路由结果均相同；实际 appInfo 的 target=web 得到 isElectron=false。重新进入匿名入口清草稿是新旧共同表现，撤回“需要接受当前清理语义改变”的判断。建议保留当前封装、正常关闭 F3，待用户确认；不改业务代码、不计修复，整体仍 25/42。材料 C:/Users/haoluo2/AppData/Local/Temp/f3-review-1798006277290/web-scope-results.json；此前客户端合成缓存探针仅为历史参考。

- 用户重申所有清单项核对必须基于 develop 最新代码：每条先 git fetch origin develop，记录更新后的提交 SHA，再用实际源码对比；两项目分别拉取核对，禁止以迁移起点/旧快照/未更新的本地 develop 或历史探针替代。拉取失败须说明最新基线未确认，不能声称完成最新对比。固定流程已写入 history/develop-diff-2026-12-01.md，不改变各项需单独确认的授权边界。
- F2 用户单独明确选择保留当前修正，关闭该子项：保留模拟测评入口异常参数分支正确的 this.$router.replace，当前已有正确代码、无需新增业务修改；12 组实际 mounted 方法探针通过，材料 C:/Users/haoluo2/AppData/Local/Temp/f2-review-ZpB9fS。随后再次成功 fetch 两仓，问卷最新 develop 仍 4f0894b4、整合仍 7ebf12e，实际旧 $rtoer/当前 $router 与探针基线一致。未提交/推送/发布；F 组整体未结束，整体仍 25/42、剩 3 项，下一待确认 F3，其他项不自动获批。

- F 组子项 F1：用户明确批准保留当前 choosePaper → choose.vue 的重新登录事件监听，认定原版漏接属于明显低级错误、本次允许修复；同时明确本次批准不能延伸到其他清单问题，不构成“所有低级错误可直接修”的通用授权。当前代码已有监听，确认保留并关闭 F1，无新增业务代码变更；最新 develop 对照及真实 Vue 事件/实际父 reLogin 方法 4 组受控验证通过，材料 C:/Users/haoluo2/AppData/Local/Temp/f1-review-KBwhtj/results.json。未提交/推送/发布；F 组未结束，整体仍 25/42、剩 3 项，其他子项继续逐条确认。

- R15 用户明确要求整合客户端接入页面上下文：保留 .env 的 BC_PAGE_CONTEXT=/portal 与 bizConfig.pageContext，首页路由直接读取该字段，路径由 /page/index.html 改为 /portal/index.html，路由名仍为 index；删除 interface/context.js 原写死的 /page/name 导出，补使用说明。没有按此前建议删除页面上下文，没有改问卷、hostMap/R10、frame/toolkit，也未顺带清理 BC_DEV_PKGS 或 README 的 yalc 段。
- 验证：正式 frame loadEnv/UserEnvPlugin + webpack 编译实际配置与路由，prod/test/临时 env 覆盖 /custom/portal 三组无错误/警告；真实 VueRouter 执行实际 App.vue mounted，首次进入/带参数恢复共 6 次导航通过。整合 28 项回归（已记录的非隔离 runner + 显式文件列表）、lint、语法与 diff 检查通过。未运行完整 Electron/真实首页或安装包；未提交/推送/发布。材料 C:/Users/haoluo2/AppData/Local/Temp/r15-page-context-1797996485943。
- 随后用户回复“继续”，R15 余下两处已完成：删除整合 .env 的 BC_DEV_PKGS 空声明，README 依赖段改为正式 npm 包、package.json/lock 版本职责、npm ci 安装和 npm ls 版本检查。正式 frame loadEnv 核对四环境仅少废弃变量，npm ls/lock 均为 registry frame 0.1.2/toolkit 0.1.3，diff 检查通过；未改依赖版本、未执行重新安装，也未为纯配置/文档清理重复此前通过的回归。报告 cleanup-results.json 位于同一材料目录。
- R15 整项本地完成，未提交/推送/发布，无需公共包发布；整体 25/42、低 3/6，其余优先级不变，14 项确认不改关闭、剩 3 项（Z1/R9/F 组），下一条第 42 条 F1–F10 组。此前“删除未用 pageContext”的建议已由用户明确接入要求取代，当前它已有消费者，后续不得作为死配置删除。

### 8.0 2026-12-22

- 第 40 条 R14 已按用户最终确认方案修改：两业务恢复固定目标快捷命令，删除独立 npm pack；仅 pack:win:sign 固定 Windows ia32 签名，其他 Windows 可手动追加 --sign。龙芯快捷名改为旧世界 loongarch64；问卷 pack:child/pack:pkg 同时保留，并用少量业务脚本保存 Linux arm64/x64 两次构建产物，失败停止且保留已完成结果。环境默认 prod，追加统一 -- --env，不增加旧裸参数转换或框架修改，也未固定个人调试环境。
- 验证：问卷 76+61 项测试、两项目 lint/语法/diff 检查通过；28 次隔离环境实际 npm + 正式 frame CLI 检查通过（构建 action 使用合成产物、文件管理器已拦截），覆盖默认/临时环境、目标/模式、签名配置、post 钩子和批量失败退出。旧 npm test 的 renderer 通配符在 Node 22 下未展开，本次显式展开同一文件列表验证；未真实打安装包或执行签名。材料 C:/Users/haoluo2/AppData/Local/Temp/r14-verification-1797907485288。未提交/推送/发布，无需发布 frame/toolkit。整体 24/42、低 2/6，其余优先级不变；14 项确认不改关闭、4 项待决定（Z1/R9/R15/F 组），下一条第 41 条 R15。完整决定见 history/develop-diff-2026-12-01.md。

### 8.0 2026-12-21

- 第 39 条 R8 已按用户方案 1 对齐，仅修改问卷统一 renderer 入口：恢复 Vue.config.silent=true，删除入口重复的 iviewui.less 导入，保留 public.less 内原导入。全仓 lint、diff 检查、实际入口/Vue 警告探针与 Less 编译通过；问卷代码已提交 39577cae，未推送或发布，未改 frame/toolkit 实现。本项计入低优先级修复：整体 23/42、低 1/6，其余优先级不变；14 项确认不改关闭、5 项待决定，下一条第 40 条 R14。材料及状态见 history/develop-diff-2026-12-01.md 的 R8 实施记录。

- 剩余 6 项已按用户要求集中复核并列决策表，未改实现：正式 toolkit 0.1.3 复现 R9 同名 URL 包覆盖，以及 F6 两实例共用固定交互题临时根、后启动初始化删除前实例文件。源码/方法探针纠正 R8 生产警告、F1 父级事件遗漏、F3 清理分支、F8 缺地址、F9 无回滚、R15 hostMap 在用等旧描述；R14 真实 CLI run:false 确认旧位置参数被忽略。F9/F10 沿用 Z5/K13，不重新决定。当前 22 项修复、14 项确认不改关闭、6 项待决定；F6 新问题归组内、不增分母。完整证据与建议见 history/develop-diff-2026-12-01.md 的“剩余 6 项集中复核”，隔离材料 C:/Users/haoluo2/AppData/Local/Temp/remaining-review-1797844820323；未外发更新请求或运行安装器。

- 第 38 条 R12 已按用户明确决定保留当前行为、正常关闭，未修改实现、不计修复。实际编译宿主/首页包/preload/IPC 的 Electron 验证确认启动页为产品名、首页最终路由标题为“首页”，旧版实际路由同样覆盖为“首页”；网页 favicon 与 EXE 图标分开，问卷网页版仍保留 favicon。整体仍 22/42；用户要求剩余 Z1/R9/R8/R14/R15/F1–F10 统一探查后集中决策，本轮不改实现。细节见 history/develop-diff-2026-12-01.md。

- 第 37 条 R11 已按用户选择方案 1 标记正常并关闭：保留当前进入子应用期间显示 loading、收到下载进度事件后显示进度条的时机，未修改实现、不计修复。已更正“develop 只有下载时才显示”的旧描述，两版请求配置时均显示 loading；新旧实际页面方法与当前 childApp 服务处理器共 16 个受控场景通过，未做 DOM 绘制或真实页面导航验收。整体仍 22/42，下一条第 38 条 R12；细节与验证材料见 history/develop-diff-2026-12-01.md 的 R11 记录。

- 第 36 条 P7 已按用户选择方案 1 标记正常并关闭：保留 frame 0.1.2 的 Windows 图标自动生成方式，未修改实现、不计修复。两项目当前源图与各自最新 develop 的 1024 PNG 逐字节一致，生成的九层 ICO 与实际打包产物及两项目 EXE 内嵌图标负载核对一致；Windows 白底/深底多尺寸渲染已对照，接受字形边缘和底部小字的差异。未运行安装器或验证桌面快捷方式缓存、实际任务栏及 macOS/Linux 图标效果。整体仍 22/42，下一条第 37 条 R11；细节与验证材料见 history/develop-diff-2026-12-01.md 的 P7 记录。

- 第 35 条 R13 已按用户选择方案 1 标记正常并关闭：保留原生 file 协议与自定义协议的允许目录约束，未修改实现、不计修复。整合最新 develop 7ebf12e 与正式 toolkit 0.1.3 的 Windows Electron 22 合成文件对比已完成，覆盖范围字节、MP4 加载与跳进度、相对 URL、安全上下文及目录限制；未做全格式、大文件或 Linux 媒体验收。整体仍 22/42，下一条第 36 条 P7。细节与验证材料见 history/develop-diff-2026-12-01.md 的 R13 记录。

- 本轮集中发布完成：toolkit 0.1.3 已发布至官方 npm，npmmirror 同步，shasum c6a296f1c2efa7df1da91548825fe107644bbc14；两业务正式依赖 ^0.1.3、实际安装 0.1.3、官方 lock integrity 及 61 个发布文件核对一致，frame 保持 0.1.2。R1/R5/R7 正式模块的退出码、日志释放与资源停止/解压超时验证通过；toolkit 全量 723、问卷 76+58、整合 28 用例及三仓 lint 通过，两业务 Windows x64 pack --dir 和编译宿主/preload/页面/IPC/启动交接通过。8 个真实退出进程使用安装器/日志替身；资源慢输入/写入为测试注入，启动探针阻断外部 HTTP，未做线上后台或真实安装验收。整体由 19/42 更新到 22/42，中低由 0/8 到 3/8，其他优先级不变；下一条第 35 条 R13。下方较早的待发布记录保留为历史。本轮材料 C:\Users\haoluo2\AppData\Local\Temp\base-client-release-0.1.3-1797840733205，隔离编译产物 E:/Temp/base-client-0.1.3-verify-1797841744708；细节以 history/develop-diff-2026-12-01.md 为准。


- R5 日志导出清理：用户确认保留直接 zip 压缩，不恢复额外 gzip；新增 logger.releaseLog(url)，只 unlink 本进程登记的导出文件，未知 URL/重复释放无操作，文件已不存在正常处理，其他 I/O 错误保留失败信号。问卷在完整读取 Blob 后的 finally 释放本次 zip/错误文本，读取失败也清理；释放或诊断失败不影响 Blob 或异常反馈流程。导出文件名加唯一标识，防止迟到清理误删同毫秒的新文件，既有下次导出前清空行为保留。toolkit 全量 80 文件/719、问卷 73 Jest + 58 node:test（含新增 11 项）、双方 lint 通过；真实 Electron 22 + Service/preload/resource 协议验证读取后磁盘无副本、Blob 仍可重读、404/fetch/body 失败清理、清理失败在调用点消费及拒绝任意路径释放，无未捕获异常或未处理拒绝。首次针对性用例因测试调用 extractZip 参数写错失败、改用 input/destinationDir 后通过；首次 Electron 探针因 executeJavaScript 返回函数不可克隆失败，修正测试为 void 赋值后通过，均非产品故障。未发布、未提交、未改正式依赖或 node_modules；当前正式 toolkit 0.1.2 无 releaseLog，待两个实际宿主集中接入后再计完成。整体仍 19/42，下一条第 33 条 R6。

- 发布后继续逐条讨论：R3 接受缺失返回 undefined、点路径语义，Z6 确认关闭整个客户端与 exitPkg 返回首页的职责，均不改、不计修复。R9 确认真实场景为同一客户端只用一个环境，保留按客户端名称隔离；按 name/env/version 生成下载文件稳定 hash 的方案已讨论但未实施，保留待办。
- R1 用户明确要求正常退出统一 0、失败保留 1：整合普通关闭与全部窗口关闭改为 0，保持日志 flush 与延时确认；问卷普通退出原本为 0，不改运行代码。toolkit update.quitApp 默认 0，Windows/macOS 成功打开安装器与 Linux 成功交出安装后为 0，打开安装器失败/无法交出安装显式 1；启动包缺失和启动页失败仍为 1。toolkit 全量 80 文件/714、整合默认 npm test 28（新增 6 项）、问卷关闭回归 6 项及 toolkit/整合 lint 通过。首次 Vitest 仅设 maxWorkers 与默认最小值冲突，未执行测试；加 minWorkers=1/maxWorkers=2 后首次全量仅暂存安装成功的旧退出码断言失败，修正为 0 后全 714 通过，不改默认测试命令。
- R1 真实 Electron 22：问卷/整合普通退出及全部窗口关闭、toolkit 源码 Windows/Linux 成功与失败出口共 8 个隔离进程通过，均确认退出前异步日志写入完成；第 9 个正式依赖对照确认已安装 toolkit 0.1.2 的成功交接仍退出 1。日志、安装器调用为替身，未运行真实安装器或完整业务界面。材料 `C:/Users/haoluo2/AppData/Local/Temp/bc-r1-verify-wq20bl`；源码尚未发布，两个业务依赖/锁文件/node_modules 未改，R1 待集中发布并正式接入后才计全部完成，整体仍 19/42；下一条第 29 条 P6。本轮未提交、未推送，frame 未修改。
- 用户要求集中发布验证：toolkit/frame 均已公开发布 0.1.2，官方及 npmmirror 的 latest 均为 0.1.2；发布前检查完整测试、lint 与打包文件清单，发布同一 tgz 并核对官方 shasum。两业务正式依赖/锁文件/实际安装均已更新为 toolkit/frame ^0.1.2 / 0.1.2，resolved 为官方 registry。用户随后要求提交，四仓本轮仅本地归档、未推送，提交汇总见 `history/develop-diff-2026-12-01.md`。
- 全量验证：toolkit 80 文件/714、frame 59 套件/410、问卷默认 npm test 73+47=120、整合默认 npm test 22 通过，四仓 lint 通过。Windows 默认并发初次 spawn UNKNOWN，降低并发后完整执行，未改默认命令。问卷关闭窗口单测原本重复初始化真实日志，临时目录删除后异步写入导致退出 1；本次该关闭状态测试改用 Logger 替身，日志自身行为测试保留，默认 npm test 已退出 0。整合旧默认隔离 runner 错误本次未复现，默认命令 22 项通过。
- 正式 toolkit 的 Q7 实际宿主 Session/HTTP、R2 跨两个 Electron 进程的浏览器数据清理与主进程文件保留、Q10 实际 asar 与 Windows 占用、取消/重试/进度隔离/未注册 Notice、四路默认 TLS 验证/超时/具体页面错误感知与继续响应均通过。source override 未用于业务验收；R2 脚本仅显式定位已安装的正式模块。
- 两业务 test 环境 Windows x64 pack --dir 通过。以真实编译 app.asar、内置包、preload、页面、IPC 验证选包/挂载/主窗口渲染/启动页关闭；使用独立 profile、隐藏显示和外部 HTTP 阻断，并用真实 update Service 驱动交接，未测线上更新配置/后台或实际安装升级。原项目 app/dist 未动。正式 frame 读取两个真实宿主的 deb 包名记录并检查复用/改名，实际问卷更新包经嵌套 zip 与整合包一同整理、源 zip 保留、安装资源归一及分发字节一致均通过；真实 Linux deb 安装升级未测。
- Q7/P3/Q10/P5/R2 发布与正式接入门槛已完成，总差异清单从 14/42 到 19/42（严重 3/4、高 8/10、中高 2/2、中 6/11、中低 0/8、低 0/6），下一条第 25 条 R3。K23 为额外底座项，不增加业务表计数。历史章节的待发布状态以本条为准；详细发布哈希与验证材料路径见 history/develop-diff-2026-12-01.md。

> 只记录「做到哪了、下一步做什么」，条目状态以上面各表为准。下次开始时先读本节。

### 8.0 2026-12-18

- 新增 K23：用户在调试中发现 Notice 未注册事件会导致主进程报错，确认按运行期容错方案修复。代码与本机验证完成后，用户决定「这个先不发布，攒一攒」：已中断等待授权的 npm 发布命令，registry latest 仍为 0.1.1；两项目的正式依赖和 node_modules 已恢复到问卷 0.1.0、整合 0.1.1。toolkit 源码保留本地待发布修复（版本暂为 0.1.2）；整合测试用 BC_TEST_TOOLKIT_ROOT 可验证未发布源码，默认旧依赖下明确跳过新 Notice 用例。临时 tgz 只是本轮测试快照，后续集中发布前须重新打包；未经用户明确要求不再自行发布。
- 问卷/整合 develop 差异清单 Z2 完成：toolkit `pkg.download` 增加可选 AbortSignal，取消本次下载后等请求关闭并清理临时文件；其他并行下载不受影响。整合启动页补通取消接口，断网显示失败，重试隔离旧任务。已通过包模块取消测试、整合回归测试、真实 Electron IPC/网络/归档验证和 Windows x64 打包。
- 用户授权后已发布 `@base-client/toolkit@0.1.1` 到 npm，latest=0.1.1，正式 tarball 的 integrity 与验证包和整合锁文件一致。逐条处理的业务进度继续以 `history/develop-diff-2026-12-01.md` 为准；Z4 已在整合接入层完成（先分流大版本、立即启动异常接回原有失败界面），共 11 个回归用例、lint、正式 toolkit 与本地待发布源码两种 Electron 验证通过。业务清单整体 9/42，下一条第 11 条 Z3；本次未新增发布或调整正式依赖。
- Z3 后续已完成：整合接入层接通 toolkit 既有安装包下载取消，等待旧任务清理后重试，隔离旧进度、完成回调与待安装路径。新增 8 个回归用例，总计 19 个通过，lint 与 Z3 真实 Electron/HTTP/文件取消验证、Z2/Z4 Electron 回归通过；安装器仅记录调用，未执行真实安装。业务清单更新为整体 10/42，下一条第 12 条 Z5。未改 toolkit 实现、未新增发布或调整正式依赖；K23 继续按用户决定攒后再发布。
- Z5 已核实并由用户标记正常（2026-12-18）：复用主窗口是已确认的新架构行为，页面入口加载失败在 develop 也没有恢复处理，本次迁移不优化，后续另议。本条关闭、未改代码、不计入已修复；业务清单整体仍为 10/42，下一条第 13 条 Q3。
- Q3 已完成（2026-12-18 用户选 1）：问卷交互测评 iframe 的 MAC 读取从旧 window 全局字段改为现有 Vuex 状态，原消息协议和业务保持不变；实际 Vuex 映射与发送方法验证通过，npm test 退出码 0（35 个主进程用例、34 个渲染用例通过，日志收尾警告已记录到业务差异清单，未扩展修复）。整体 11/42，下一条第 14 条 Q6；未改 toolkit 实现、未发布。
- Q6 已完成（2026-12-18 用户同意方案 1）：问卷宿主恢复禁用 GPU、两窗口的旧网络/混合内容/原生弹窗策略及 macOS 窗口选项；保留新架构页面隔离，证书和 Linux 沙箱启动沿用既有决定。35 个主进程用例、34 个渲染用例、lint、已有 Electron 测试及真实窗口配置探针通过；macOS 表现待实测。嵌套 iframe 无 CORS fetch 的限制已由 develop 的两窗口配置与真实协议模块复现，未扩展修复；详见业务差异清单。整体 12/42，下一条第 15 条 Q7；未改 toolkit/frame 实现或正式依赖，未发布。
- Q7 已实现并本地验证，待集中发布接入（2026-12-18 用户确认）：toolkit main/libs/requestPolicy 接收宿主 Session 和 urls，按 Session 复用监听与内存 cookie，固定 startup/main 两阶段，未开放其他策略配置；cookie@0.3.1 维持旧解析。问卷源代码接入并在实际主窗口创建前切换。toolkit 78 文件、694 用例，两项目 lint、问卷 35+34 用例、真实 Electron 宿主入口/窗口配置/Session/HTTP 交接回归和已有协议测试通过；pack dry-run 包含新模块。源码仍为未发布 0.1.2，问卷正式安装 0.1.0 不含新接口，须集中发布后更新依赖并验收普通启动；不通过回退旧实现或修改正式依赖伪装完成。暂不计完成，整体仍 12/42，下一条第 17 条 P1（Q9 已合并完成）。未发布、未提交，整合 R10 仍另议。
- 业务差异第 17 条 P1 关闭、不改（2026-12-18 用户决定）：安装初始化清理 HKCU 卸载项属于历史补丁，尚无它解决当年问题的因果证据，用户判断现在不再需要，保留当前默认流程；撤回新增可选配置的建议。未来若需恢复，直接在 frame 模板使用现成卸载键变量生成，不新增开关/JS 透传；当前项目 appId 与 guid 相同，公共实现仍以实际卸载键为准。本次未修改 frame/业务实现，不计入已修复，整体仍 12/42；Q7 继续待集中发布，下一条第 18 条 P3。
- 业务差异第 18 条 P3 已对齐（2026-12-18 用户修订 K13）：正式业务使用整合客户端，独立问卷主要负责测试/演示且不同时安装；国家监测共用 guojiajiance、区域监测共用 quyujiance，包名按业务项目区分。本迁移分支两项目恢复 develop 的 deb.packageName=guojiajiance、移除 Replaces，安装交接的包名校验同步恢复，重启命令仍按各自可执行文件名。两项目 8 个 frame 合并配置、问卷 35+34 / 整合 19 用例及两边 lint 通过，真实 Linux 覆盖升级待复验。整体 13/42，严重 3/4、高 8/10、中高 1/2、中 1/11、中低 0/8、低 0/6；Q7 仍待集中发布接入，下一条第 19 条 P4。本条未修改 frame/toolkit 实现、无需发公共包；未发布、未提交。
- P3 同日追加（覆盖上一条的完成计数及“无需发公共包”结论）：用户同意包名只配置一次，由 frame 从最终 deb 配置注入构建信息，并校验 Linux installer 复用宿主的记录。frame 源码及两项目 appInfo/安装入口已接通，业务缺少构建字段时在 Linux 拒绝安装，防止静默跳过包名校验。frame 59 文件 / 403 用例、问卷 36+34、整合 20 用例、两项目 4 个实际 appInfo 编译探针与三项目 lint 通过；npm pack dry-run 包含新模块，外部安装包构建器在 frame 编排测试中为 mock，未执行真实 Linux dpkg 安装。当前正式 frame 0.1.1 不含该字段，用它构建的业务无法通过 Linux 安装入口检查；须集中发布 frame、提高两项目依赖下限并更新锁文件，再重新构建验收。本次不改正式依赖、不发布；P3 按 Q7 同一口径暂不计完成，整体回到 12/42（严重 3/4、高 8/10、中高 1/2、中 0/11、中低 0/8、低 0/6），P3/Q7 均待集中发布接入；下一条第 19 条 P4。未改 toolkit 实现或扩展其他 builder 元数据。
- 业务差异第 19 条 P4 已关闭（2026-12-19 用户接受建议）：环境名输错时与 develop 回落正式环境的差异，按构建使用约定标记正常；本轮不新增回落、release 别名或构建拦截，保留当前行为。已核对两项目旧选择逻辑并验证 12 个场景、6 个真实业务配置编译；正确 dev/test/net/prod 不受本条影响。仅更新记录，未改实现，不计修复；整体仍 12/42，各优先级进度不变，P3/Q7 仍待集中发布接入；下一条第 20 条 Q10。
- 业务差异第 20 条 Q10 源码已对齐（2026-12-19 用户选择 1），待集中发布接入：问卷在主包加载前调用 removeOtherVersions，目录清理异常只记 warn、继续启动；toolkit 限定同名同 env、版本不同，缺 env 或非 semver 来源不处理，保留选中版本/其他环境/其他包/内置目录。用户另已明确保留问卷与整合现有选包及降版本处理差异。本地验证：toolkit 78 文件 / 696 用例、问卷 40+34、整合 20 用例及问卷/toolkit lint 通过；真实 Electron 22 / asar 的清理顺序、范围、Windows 归档占用失败继续启动、file/devServer 不清理均通过（窗口工厂/日志替身，非完整安装包验收）。当前问卷正式 toolkit 0.1.0、整合 0.1.1 不包含 env 限制，不能用旧依赖误清其他环境的结果验收；须发布 toolkit、更新正式依赖和锁文件后复验。按用户要求先攒不发，未发布、未改正式依赖、未提交；本条同 Q7/P3 暂不计完成，整体仍 12/42，各优先级计数不变，下一条第 21 条 Q11。
- 业务差异第 21 条 Q11 已完成（2026-12-19 用户选择 1）：问卷 getUpdateConfig 在缺字段/null/[]/[null] 时恢复旧启动失败提示，不下发 frameArgs、不进入；未扩展版本/地址校验，net 仍绕过更新请求。真实组件与响应解析的 7 个回归覆盖异常项、正常配置/四段版本裁剪/原启动参数、最短展示、不扩展校验及 net 分支；问卷 npm test（40 主进程 + 41 渲染）退出 0，lint 通过，既有 log4js 测试收尾告警未扩展修复。只改业务实现/测试，不依赖新的公共接口，无需为本条发布；整体 13/42（严重 3/4、高 8/10、中高 1/2、中 1/11、中低 0/8、低 0/6），Q7/P3/Q10 仍待集中发布接入，下一条第 22 条 P5。未发布、未提交。
- 业务差异第 22 条 P5 源码已对齐（2026-12-20 用户选择 1），待 frame 集中发布接入：frame 恢复递归收集 resources/packages/ 中的 .asax/.asar、提取 zip 中的包，安装资源展开到第一层 .asar，另输出 dist/*.asax 供分发；保留源目录/原 zip，安装资源不带 zip，重名报错，不新增业务配置。frame 59 文件 / 410 用例、lint 通过，另扩展并复跑 2 个实际编译 pack 场景；PowerShell zip 与真实 asar 交叉读取通过，npm pack dry-run 包含新模块。安装器构建器为替身，未执行真实安装。当前正式 frame 0.1.1 不支持，业务正式依赖/锁文件未变，待集中发布后接入复验；同 Q7/P3/Q10 暂不计完成，整体仍 13/42，各优先级计数不变；下一条第 23 条 R2。未发布、未提交；toolkit 本条仅同步记录。
- 业务差异第 23 条 R2 源码已对齐（2026-12-20 用户确认后要求改），待 toolkit 集中发布接入：新增 main/libs/clearSession，业务传 Session；并行清理浏览器存储和 HTTP 缓存、等待两项结束，单项失败只记 warn，主进程 Store/资源/更新包不清。两项目 ready 回调取得单实例锁后、首窗前 await 一次；问卷原只清 cookie 的函数移除，同次运行窗口/包切换不清。toolkit 79 文件 / 704 用例、问卷 40+41、三项目 lint 通过；跨两个真实 Electron 进程验证浏览器存储/cache 清空、实际 Store/文件和资源/包保留，同次窗口继续共享数据；问卷真实 Session/HTTP 宿主入口回归通过。整合新增 2 个入口等待/锁测试，全部 22 用例在 --experimental-test-isolation=none 下通过；默认 npm test/单独默认隔离下载测试遇到 Node runner 数据反序列化错误，未修改业务或默认测试命令，不能称默认命令全绿。当前正式 toolkit 0.1.0/0.1.1 不包含接口，依赖及锁文件未变，待集中发布接入；整体仍 13/42，各优先级计数不变，下一条第 24 条 R4。未发布、未提交。
- 业务差异第 24 条 R4 已完成（2026-12-20 最终决定）：工具箱用 Node 原生接口复现旧 MAC/IP 默认取值，不新增 getmac/ip 依赖，通用 env 不变；底层保留异常，经 Service 使具体页面调用 reject，页面 catch 记录并兜底，无 IPv4 的正常读取仍返回 127.0.0.1。黑名单仅放宽 +/括号，保留旧平台匹配。用户最终同意统一 Chromium 网络栈并保留默认的证书验证，私有 CA 不在本次范围；问卷/整合宿主删除证书错误放行逻辑，工具箱改用 net/defaultSession，固定目标/输入校验/延迟/超时/响应头即连通/3xx 不跟随的行为保留。toolkit 内部 devServer 描述文件改用 net/defaultSession，保留非 200、JSON、超时失败规则；下载明确使用 defaultSession，进度/取消/隔离不变，页面 Axios/fetch 不改。新增 9 个业务请求及 10 个 toolkit 传输用例；业务 73+47=120、toolkit 80 文件/714 用例、整合无隔离模式 22 用例及三仓 lint 通过。真实 Electron 验证共享 Session、重定向行为、四路拒绝测试自签名 HTTPS、失败后继续响应；Q7 宿主和工具箱 IPC 回归通过。一次初始并行全量测试 1 用例失败未留详细原因，随后全量和额外 Jest 通过；与既有 log4js 收尾警告分别记录，不能混淆归因。整体 14/42，中 2/11，其他优先级完成数不变，下一条第 25 条 R3。R4 业务代码不依赖新公共接口；额外 toolkit 内部改动待集中发布，正式依赖/node_modules 未改，Q7/P3/Q10/P5/R2 继续待发布接入、不计完成。未发布、未提交。
- 本地 Git 归档（2026-12-18 用户要求）：问卷 Q3 提交为 `96def822`，整合 Z2/Z3/Z4 与回归验证提交为 `312e37a`；toolkit 本轮归档下载 AbortSignal 支持、Notice 运行期容错及相关测试、设计与进度记录。Git 提交不代表 npm 发布：本地源码版本 0.1.2 继续待集中发布，正式依赖仍为问卷 0.1.0、整合 0.1.1；本轮不推送远端。总差异清单在仓库外，提交汇总继续记录于 `history/develop-diff-2026-12-01.md`。

- R4 最终收尾（2026-12-20 用户明确要求继续完成）：复核问卷、整合、toolkit 的自有主进程请求入口，无残留 Node HTTP/HTTPS 客户端调用。补充真实 Electron 验证描述文件响应体停顿 5 秒后中止、工具箱证书失败经当前正式 Service/preload 在具体页面调用处 reject，之后正常网络请求及 IPC 成功；无主进程未捕获异常/未处理拒绝，测试与业务 lint 通过。源码与回归已完成，公共包及正式业务依赖仍按此前约定等待集中发布接入。

### 8.0 2026-11-30

- §8.4 整理（用户确认）：「收尾」删去已完成的「toolkit / frame 正式发布」；K13 / K20 / F13 已实现、只差测试机验证，移到「三、等条件满足的验证与收尾」。
- 测试包 `baseline-linux-kit` 重新生成（用户确认）：`src/` 只放两个项目快照（问卷 `5f115a95`、整合 `3945f9e`），九个底座包按 lock 从 npm 安装；`mac/build-all.sh` 去掉 yalc，第 1 步改为两个项目 `npm ci`，静默安装测试用的 deb-installer 改从问卷 `node_modules/@base-client/deb-installer/src` 复制（0.1.0）；README 版本表与 Node 要求（20.19+ / 22.13+）更新；测试机步骤（第 0～20 步）不变。`baseline-linux-kit.tar.gz` 已重新打包。
- 本机试跑（临时目录，Node 22.15.1）：两个快照 `npm ci` 通过；问卷热更新包 + Linux x64 `--dir`、整合热更新包 + `loongarch64 --dir` 打包成功；deb 只能在 Mac 上打，未在本机验证。
- 试跑中发现（待用户确认归属）：`.env.mock` 未声明而代码引用了 `BC_CDN_CONFIG_URL` 时，frame `user-env-plugin.js` 的「替换为 undefined 并警告」路径令编译失败（`dep.loc = node.loc` 时 `node.loc` 为 undefined，webpack 5.111.1 `Dependency.js` 的 loc setter 抛 `Cannot use 'in' operator to search for 'start' in undefined`）。测试包脚本的 `.env.mock` 已声明该变量，不受影响。

- 测试包第 17 步（旧客户端按旧方式自动更新到新包）本期不测（用户决定）：本期是大版本，靠重新安装客户端升级，上一版测试包未下发过、旧 deb 已不在；测试包 `linux/README.md` 与 `results.md` 已标注，Mac 上已打好的包不用重打。

- 测试机结果（2026-11-30，统信 UOS 20 Pro arm64 全部步骤、麒麟 V10 SP1 arm64 日志）：第 1～16 步通过（大版本：统信 `deepin-deb-installer`、麒麟 `kylin-installer`，交出后约 5 秒客户端退出，为启动判断的 timeout，按设计）；第 19 步自动启动显示 2.7.3 属正常（第 6 步热更包在 `~/.config/questionaire/UserData/Packages`，卸载不删；测试说明已改）。**第 18 步发现问题（并入 K20，用户确认方案 A）**：静默安装成功、但结果文件没写、客户端没有重新启动——deb 安装前脚本 `pkill -f <包名>` 结束了命令行里带包名与 `~/.config/<名字>/…` 结果文件路径的后台脚本（dpkg 本身不受影响，安装完成）；取消时不运行安装前脚本，故正常。终端安装（龙芯）的脚本同样带包名，窗口可能被关掉。修复：deb-installer 0.1.1（`d08d824`，已推送、已发布，npmmirror 已同步）——终端与静默的参数写入工作目录参数文件，命令行只有 `bash <脚本> <参数文件>`，dpkg 用工作目录里的 `package.deb` 链接，终端日志用 `tee -a /dev/fd/3`；单测 47 项。两个项目 lock 更新到 0.1.1（问卷 `39a86481`、整合 `391bc26`）。测试包重新生成（快照为上述提交，第 18 步补判定：日志有 `"status":"success"`），本机试跑 `npm ci` + 问卷 Linux x64 `--dir` 通过，`app.asar` 含新代码。
- 测试脚本：`1-check-debs.sh` 消除 `dpkg-deb -c | grep -q` 的断开管道提示；`2-install.sh` / `5-uninstall.sh` / `7-old-install.sh` 执行 dpkg 前等待 dpkg 锁（最多 5 分钟，需 fuser）。测试中一次「系统时间相差较大」自行恢复，原因未确认（测试机环境）。

- 重测（统信 18:38、麒麟 19:09）：第 18 步两台都通过（日志 `"status":"success"`、客户端自动启动）。**麒麟 V10 整合任务栏图标为齿轮（F7-S6 ③，用户确认方案 A）**：启动页正常、进入首页即齿轮，每次复现；问卷每次正常；重启 ukui-panel 后恢复。`icon-check.sh` 采集：两客户端窗口属性一致（WM_CLASS 均为「专项数据采集系统」、`_NET_WM_ICON` 均有）、菜单入口与 hicolor 图标齐全；Electron 22 先设图标后显示。ukui-panel 按钮图标只在创建时取一次（类名主题图标 → 窗口图标 → `application-x-desktop`）。差异只在启动页 → 主窗口交接：整合主窗口创建即显示、随即销毁启动页；问卷 ready-to-show 后显示、再销毁启动页。11-25 同样代码记录为通过，原因未解释。修改（整合 `bd29fd2`）：主窗口 ready-to-show 后显示并淡入，启动页在主窗口 show 事件后销毁（与问卷相同）；本机 Windows 打包 + 模拟后台运行确认交接正常（挂载后约 0.3 秒主窗口显示、启动页销毁）。待麒麟验证。测试包已重新生成（整合快照 `bd29fd2`，第 10 步说明补「进入首页后也不是齿轮」），新增 `linux/icon-check.sh`（监视 60 秒记录客户端窗口属性），`9-collect.sh` 一并打包 `icon-*.txt`。

- **麒麟齿轮图标结论（用户确认撤回）**：重启任务栏后旧版本（未改）每次都显示产品图标；在干净的任务栏上按「装问卷 → 打开 → 卸载 → 装整合 → 打开 → 再装问卷 → 打开整合」复现，均正常。判定为麒麟任务栏长时间测试（反复安装卸载两个同类名客户端、root 运行）后的异常状态，属测试机环境，客户端不改。整合以 `ef7bfd2` revert `bd29fd2`（与 `391bc26` 代码一致，切换方式与 develop 一致）。测试包整合快照改为 `ef7bfd2`，第 10 步改为提示「齿轮时先重启任务栏，重启后正常不算问题」，`icon-check.sh` 保留。同日问卷 `launch` 改为与整合一致：只监听主窗口 `show` 后销毁升级窗口，不再替主窗口调用 `show()`（问卷 `20964644`，单测 29 + 34 通过，本机运行交接正常）；原则（用户定）：各窗口自己管显示，由调度方（`launch`）协调，窗口之间不互相调用。测试包问卷快照改为 `20964644`。

- **龙芯 Loongnix 20（loongarch64）全功能验证通过（2026-12-01，测试包整合 `ef7bfd2`、问卷 `39a86481`）**：第 1～19 步通过（17 本期不测）。大版本（问卷 2.8.0、整合 1.6.0）均走终端 `/usr/bin/x-terminal-emulator`（龙芯安装器停用，日志记录跳过原因），装完显示新版本；第 18 步 `"status":"success"` 且自动启动；第 19 步 `unauthorized`（126）且自动启动；模拟后台无转发失败。同日 openKylin 1.0.1 x64：`results.md` 填到第 7 步，第 8～19 步按日志核对通过（整合 1.5.0 → 热更 1.5.1 → 大版本经 `kylin-installer` 到 1.6.0 并进入子应用；问卷大版本经 `kylin-installer`；第 18 步 `success`、第 19 步 `unauthorized`（127）后自动启动显示 2.7.3）。**至此 K13 / K20（含 deb-installer 0.1.1）/ F13 在四个 Linux 组合（openKylin x64、统信 arm64、麒麟 arm64、Loongnix loongarch64）全功能验证通过。**

**交接（2026-11-30）**

- 下一步：用户在 Mac 上用新测试包重新 `bash mac/build-all.sh` → 龙芯全流程（重点第 7 步终端安装），统信、麒麟简单安装测试 → 交回 `result-*.tar.gz`。
- 未推送：整合 `391bc26`、`bd29fd2`、`ef7bfd2`（revert），问卷 `39a86481`，toolkit 清单提交。
- frame 未声明变量编译失败：用户定并入 F4（重开），本轮测试机验证完再修。

### 8.0 2026-11-28

- 改版扩展到 electron-builder 全系列（用户决定，方案 1）：原方案 frame 绕过 electron-builder 直接调用 app-builder-lib，且官方 `electron-publish`（app-builder-lib 的普通依赖）、`dmg-builder` / `electron-builder-squirrel-windows`（peer，npm 自动安装）仍引用官方 builder-util / app-builder-lib，依赖树里改版与官方混用。现在六个包都由 base-client-electron-builder 生成（`3e49274`）：builder-util、app-builder-lib 打补丁，electron-publish、dmg-builder、electron-builder-squirrel-windows、electron-builder 只把引用改为改版；引用改写只改 `require` / `require.resolve` / `import()` / `from`，同名字符串（配置文件名 `electron-builder`、缓存目录、日志名、检查项目依赖的包名）不动。frame 改为依赖 `@base-client/electron-builder` 并调用其 `build`（`94f728f`）。
- 版本号规则（用户定）：`<官方版本>-bc.<序号>`，同一官方版本每改一次序号加 1，官方版本升级后从 bc.1 重新开始；依赖写死版本，发布用 `--tag latest`。
- 验证：改版仓库单测 9 项、frame 390 项通过；问卷、整合两个项目 yalc 接入六个包后 `node_modules` 中没有官方同系列包；问卷 Windows x64 安装包、龙芯 `loongarch64 --dir`（LoongArch ELF，e_flags 0x03）打包成功。
- 两个项目的 `package.json` / `package-lock.json` 有未提交改动（yalc 临时依赖加了四个包），npm 发布后改为只依赖 toolkit、frame 时一并处理。
- **electron-builder 系列六个包已发布到 npm（2026-11-28，账号 lhc-up，组织 base-client）**：builder-util、electron-publish `24.13.1-bc.1`，app-builder-lib、dmg-builder、electron-builder-squirrel-windows、electron-builder `24.13.3-bc.1`，`latest` 均指向它们；npmmirror 已同步（app-builder-lib、electron-builder 手动触发过同步）。每个包另有一个 npm 自动生成的占位版本 `0.0.0-stage`（description 为 "Temporary package placeholder for staged publishing"，2 个文件），不影响安装。发布前定稿：每个包的 README 由生成脚本写明基于的官方版本、与官方的区别和全部改动明细，生成后与官方包逐文件比较自检；缺 LICENSE 的 app-builder-lib、dmg-builder 补 MIT 原文；repository / homepage / bugs 指向 `github.com/lhc-up/base-client-electron-builder`（已建并推送 main，`e13954a`）；publishConfig 为 `{ access: public, tag: latest, registry: registry.npmjs.org }`；不加 contributors。
- 发布后验证：frame 与两个项目去掉这六个包的 yalc 引用，改从 npmmirror 安装（frame `a4f8ee5` 提交 lock）；依赖树中无官方同系列包；frame 单测 390 项通过；问卷 Windows x64 安装包打包成功。两个项目的 `package.json` / `package-lock.json`（去掉了 app-builder-lib、builder-util 的 yalc 引用）未提交，等 toolkit、frame 发布后一并改为版本号依赖。
- **deb-installer 0.1.0 已发布到 npm（2026-11-28）**：用户定版本 0.1.0（测试机验证完、接口定下后再升 1.0.0）；补 author lhc-up、repository / homepage / bugs（`github.com/lhc-up/base-client-deb-installer`，已推送 main `4e91e51`）、publishConfig（public、registry.npmjs.org）、MIT LICENSE（Copyright (c) 2026 lhc-up）；README 加安装命令与「待测试机验证」。npmmirror 已同步（手动触发过）。toolkit 依赖改为 `^0.1.0`，从 npmmirror 安装，单测 657 项通过。
- npm 新包首次发布会先出现占位版本 `0.0.0-stage`（npm 分阶段发布功能），正式版约 2～4 分钟后出现；npmmirror 可能先同步到占位版本，需手动触发同步。
- **toolkit 0.1.0、frame 0.1.0 已发布到 npm（2026-11-28），九个包全部发布完成**。两者统一：license 改为 MIT 并补 LICENSE（Copyright (c) 2026 lhc-up）、repository / homepage / bugs 指向各自 GitHub 仓库（发布前已推送 main：toolkit `42e4aa4`、frame `247044b`）、publishConfig（public、registry.npmjs.org）、README 开头加「安装」一节（安装命令、peer 依赖表、electron 注明只在 22 上验证过）。toolkit 另补 author、description、keywords；frame 的 peer electron 由 `>=22.0.0` 改为 `>=22 <29`（与 toolkit 一致），bin 路径去掉 `./`。`engines` 两者保持现状。
- 两个项目改为依赖 npm 上的 `@base-client/toolkit`、`@base-client/frame` `^0.1.0`，去掉 yalc（`.yalc`、`yalc.lock`、lock 中的 link 记录）与 deb-installer 的直接依赖（问卷 `5f115a95`、整合 `3945f9e`）；九个包全部从 npmmirror 安装，无官方 electron-builder 系列包。验证：问卷单测 29 + 34 通过；两个项目 Windows x64 安装包打包成功。
- 后续顺序：重新生成 Mac 测试包 `baseline-linux-kit`（项目已不需要 yalc，打包脚本改为直接 npm install）→ 四台测试机全功能验证（K13 / K20 / F13）→ 推送两个项目 → 收尾。测试包 `baseline-linux-kit` 的源码快照与 `mac/build-all.sh`（只 yalc 发布两个改版包）尚未更新，npm 发布后重新生成。

**交接（2026-11-28 收工）**

- 已完成：九个 @base-client 包全部发布到 npm（electron-builder 系列 `-bc.1`、deb-installer / toolkit / frame `0.1.0`）；两个项目改为依赖 toolkit / frame `^0.1.0` 并去掉 yalc。提高 Electron 上限用户决定先不记。
- 待用户回复：§8.4 两处过时要不要改 —— ①「收尾」中的「toolkit / frame 正式发布」已完成应删去；② K13 / K20 / F13 已实现只差测试机验证，挪到「三、等条件满足的验证与收尾」。
- 下一步（待用户确认）：重新生成测试包 `baseline-linux-kit`（源码快照换成当前提交，打包脚本改为直接 npm install）→ 四台测试机全功能验证。
- 未推送：问卷 `feature-base-client`（`5f115a95`）、整合（`3b3d9cb`、`3945f9e`）；toolkit 本次收工的清单提交。toolkit / frame / deb-installer / 改版仓库的 main 已推到 GitHub（发布前）。

### 8.0.0 2026-11-27

- K13 + K20 + F13 讨论定稿并实现（详见各条目）：安装标识按客户端区分（deb 包名 = name、`/opt/<appId>`、数据目录 `<appData>/<name>`、`--replaces=guojiajiance`）；Linux 大版本安装封装为 `@base-client/deb-installer`（系统安装器 → 终端 + 一次 pkexec → 静默），交出后客户端退出；electron-builder 改用「官方包 + 补丁」生成的 `@base-client/builder-util` / `@base-client/app-builder-lib`；龙芯 `--arch loongarch64`（旧世界）/ `loong64`（新世界，留位置报错）。
- 实现中发现并修复：`.npmrc` 的 electron_mirror 使龙芯镜像失效（打包期间配置的镜像优先）；从旧目录升级时 `/usr/bin/<name>` 可能仍指向旧目录（安装后脚本清理同名 update-alternatives 候选）。
- 本机验证：各仓库单测（deb-installer 40、改版 6、frame 390、toolkit 657、问卷 29+34）全通过；两个项目 Windows 安装包、问卷数据目录 `%APPDATA%\questionaire`、Linux x64 `--dir`、龙芯 `loongarch64 --dir`（LoongArch ELF，e_flags 0x03）。
- 测试包 `D:\Desktop
pmaseline-linux-kit`（与 `.tar.gz`）已更新为全功能验证版：第 0～20 步，新增两客户端共存、从旧版本升级（需上一版的 `install/q-2.7.2.deb` → `old/q-old.deb`）、静默安装成功 / 取消；打包脚本改为 yalc 发布五个包、不再切换龙芯源 electron-builder。尚未在 Mac 上打包、未上测试机。

**交接（2026-11-27 收工）**

- 用户决定：基础包全部发布到 npm 公共仓库，**逐个讨论后发布**。2026-11-28 改为九个包，顺序 builder-util → electron-publish → app-builder-lib → dmg-builder → electron-builder-squirrel-windows → electron-builder → deb-installer → toolkit → frame（仓库地址、description、contributors、publishConfig 对六个改版包统一处理）。发布后两个项目只保留 toolkit、frame 的版本号依赖，删掉三个间接依赖（现在是 yalc 的 `file:.yalc/…`）。npm 上五个包名均未被占用（`npm view` 404）；`@base-client` 组织是否可用、用谁的账号，待用户确认。
- **进行中：`@base-client/builder-util` 发布前确认**（已给出、未回复）：① 版本号——**已定（2026-11-28）**：`<官方版本>-bc.N`，同一官方版本下 bc.1、bc.2… 递增，官方版本升级后（如 24.15.1）从 bc.1 重新开始；依赖方写死版本，发布用 `--tag latest`；② `repository`/`homepage`/`bugs` 改指 `github.com/lhc-up/base-client-electron-builder`（`directory: packages/builder-util`）；③ `description` 与 README 改为说明改版内容、上游版本、仅供 app-builder-lib 使用；④ `LICENSE`（MIT 原文）保留、`author` 保留原作者并加 `contributors`（名字 / 邮箱待用户给）；⑤ 加 `publishConfig.access: public`。这些都要写进 `scripts/patches.js` 的 `packageJson()` 与生成流程（README 由脚本复制），不手改生成结果。
- 用户问过补丁方案的原理，已说明（生成时按原文精确替换、原文须恰好出现 1 次；引用用正则改写；JSON 按结构改），仓库名是否改为 `base-client-builder-patches` 等未定。
- 两个新仓库只在本地：`D:\Desktop
pmase-client-deb-installer`（`bb34af1`）、`D:\Desktop
pmase-client-electron-builder`（`1c34eff`），未建远程。
- 未推送：toolkit 领先 origin 14 个提交（`c844cc2`）、frame 3 个（`9c3bb2d`）、整合 1 个（`3b3d9cb`）。问卷 `feature-base-client` 远程已到 `b5aa479d`（11-26 21:28、11-27 17:15 有 push，非本会话执行）。
- 后续顺序：npm 发布（逐个）→ 项目改为版本号依赖 → Mac 打测试包 → 四台测试机全功能验证 → 推送 → 收尾。

### 8.0.0 2026-11-25

- Linux arm64 平台验证完成（§5）：麒麟 V10 SP1（KYLIN_RELEASE_ID 2303）、aarch64、X11（UKUI），Node 16 运行模拟后台。两个项目安装、启动与图标、root 终端、热更新、大版本更新、整合进入子应用、卸载均通过；xdg-open 打开系统安装器时不弹密码、点安装时才弹（K20 关注的误判未出现），安装器装完只有「确定」按钮。第一轮问卷装完 2.8.0 后的启动没有日志与请求记录，复测补齐：普通用户启动选用内置 2.8.0，启动页与登录页均显示 V2.8.0。本期验证的 5 个平台组合全部完成。
- Linux loong64 平台验证完成（§5）：Loongnix 20（DaoXiangHu）、loongarch64（dpkg 架构名为 `loongarch64`，不是新世界的 `loong64`），Node 14 运行模拟后台。两个项目安装、启动、root 终端、热更新、大版本更新（龙芯终端安装）、整合进入子应用、卸载均通过。安装后出现了桌面图标（系统自动生成）。
- 用户反馈：整合热更新后启动页仍显示 1.5.0、没有重启，与问卷不同。核对：日志显示首页包每次都挂载 1.5.1，只是启动页显示宿主版本（P8）；重启与否两个项目都和各自的 develop 一致。用户决定都不重启、都显示本地最新包版本，完成 P14。
- 日志「挂载越来越多」核对：按启动分段统计，每次启动各包只挂载一次、截屏热键注册 10 条，不随次数增长；是同一天的日志文件累积，加上整合没有启动标记，已在 P14 补上。
- 整合大版本安装时出现 `[ERROR] [窗口] 渲染进程退出 {"reason":"clean-exit"}`：安装前脚本结束客户端时渲染进程先以退出码 0 退出（x64 同一场景主进程先被结束，没有这条）。用户决定 `clean-exit` 改记 info，其他原因仍记 ERROR（toolkit `BaseWindow`，单测覆盖）。
- P13 不改（用户决定）：安装程序留在系统临时目录，频率低、体量小，交给系统清理；更正了清单里关于 develop 的描述（整合每次下载名称不同，并非覆盖）。
- K22 完成：单测中写死的 Windows 盘符路径改为按当前系统生成（只改单测），模拟 macOS 的 `path` 验证改前复现、改后通过。
- 用户决定测试口径：本次修改不再到 Linux 补测；以后只有涉及架构的大改动才做全平台全流程测试，其余只做简单安装测试。

### 8.0.0 2026-11-23

- F7-S6 ③ 讨论：更正「整合图标文件不存在」（实际存在且起作用）；frame 的 `build/icon.png` → `dist/icons/` 多尺寸只用于打包配置（win / mac / linux 的 `icon`），不进安装包。用户决定由 frame 把 `build/icon.png` 原样复制为 `resources/app-icon.png`、toolkit `BaseWindow` 默认读取，已完成（详见 §3.1 F7-S6）。
- F7-S6 ④ 完成：`BaseWindow` 统一处理新窗口（外部链接用系统浏览器打开），`window` 能力不提取。F7-S6 全部完成。
- F7-S7 完成：renderer 生产构建默认拆分公共代码，更新包减少约 1.2 MB。
- F7-S8 完成：客户端命令启动时检查 package.json 的 name（规则与依据见 frame README）。
- F7-T1（可视化打包）按用户要求从清单删除。
- F7-T2 完成：frame 打包默认 npmmirror 镜像，两个项目加 `.npmrc`。
- F7-T3 完成：dev server 端口被占用时自动换并提示占用进程；日志警告黄色、错误红色。
- Linux x64 平台验证完成（§5）：openKylin 1.0.1、x86_64、X11（UKUI）。包在 Mac 上打（mock 环境），测试机本机运行模拟后台。两个项目：deb 包信息、安装（文件、SUID、resources 内容、/usr/bin 链接、桌面快捷方式）、普通用户启动与图标、退出、热更新、大版本更新（xdg-open 打开系统安装器时未同时弹密码窗口，K20 关注的误判未出现）、整合进入子应用（日志确认先挂载新首页包再进子应用）、卸载均通过；root 终端方式通过，root 直接登录桌面跳过。测试中发现的只与测试方法有关：`sudo` 以 root 在普通用户桌面运行需 `xhost +SI:localuser:root`，否则无 X 授权白屏；`sudo -E` 会让 root 写入普通用户的用户数据目录；deb 文件名含包名时安装前脚本 `pkill -f <name>` 会结束 dpkg（与 develop 一致）。待验证：arm64、loong64。
- Windows x64 / ia32 平台验证完成（§5）：本地 Node 模拟后台（覆盖两个宿主的更新配置接口，其他请求转发测试后台，需带 `Referer`），`mock` 环境打包。问卷两个架构：静默安装 2.7.2 → 登录页 V2.7.2 → 热更新 V2.7.3（重启后从用户数据目录选包）→ 大版本 2.8.0（下载安装程序、拉起向导、客户端退出；静默装 2.8.0 为升级、卸载记录仍一条）→ 登录页 V2.8.0 → 卸载（目录、注册表、`%APPDATA%\专项数据采集系统` 均删除）。整合两个架构：安装 1.5.0 → 首页 → 下载并进入问卷子应用 → `reChoose` 退出子应用回首页并自动再次进入 → 热更新 1.5.1（首页包 1.5.1 挂载）→ 大版本 1.6.0（同上）→ 卸载。ia32 安装到 `Program Files (x86)`、卸载记录在 `WOW6432Node`。新增优化项 P13（安装程序留在临时目录）。卸载后安装目录留空文件夹（测试中新建的已删除）。
- K21 完成：包下载的临时文件改放 `Packages/.downloading/`，每次运行第一次下载前清空（含旧格式残留）；只改 `libs/pkg`，资源下载不受影响；打包实测强制中断后残留被下次启动清除。
- F7-R2 完成：对比整合 develop，退出路径（退出码、时机）一致，develop 主进程无日志，丢日志是新增日志功能未补全；用户决定小改——新增 `libs/exitApp.js`（`await Logger.shutdown()` 后 `app.exit(code)`），页面退出 / 重启、退出热键、所有窗口关闭、打开启动页失败、内置包缺失统一调用。打包实测：页面退出码 1 且最后一条日志落盘；关闭主窗口退出码 1、无残留进程；退出热键未实测（同一函数）。
- 用户决定：暂缓项 F7-R2、F13、F7-S2 转为正式项，并入 §8.4「二、待处理」。
- K14 完成：Linux 安装对齐业务项目 develop（龙芯终端恢复标题、提示与 sleep 3；非龙芯交给系统安装器后不退出），以线上验证为准；新增优化项 K20（探究更好的 Linux 安装方式）。
- P9 验证完成：问卷 Windows `pack --dir --env test`，用户用测试账号登录并进入两份带资源的试卷（两轮）。作答页资源缓存走通：图片、mp4（1 MB）、mp3（6.1 MB）均「缓存完成」，再次进入「命中缓存」；离开试卷时进行中的下载「缓存已取消」（`stop()` 正常路径）。Electron 22 另行复现取消：toolkit 删除临时文件成功、无残留（中途看到的 `.mp3.tmp-*` 是第二轮下载进行中的临时文件）。停顿 60 秒中止的路径仍由单测与 11-21 登录页资源包实测覆盖。
- F6 验证完成：两个项目 Windows `pack --dir` 打包运行，经调试端口开启网络监听后刷新页面——整合首页 3 个样式表、6 张图片，问卷登录页 3 个样式表、3 张图片、1 个字体，全部加载成功、无失败请求，截图显示正常。整合首页随后提示「数据加载失败」，原因是测试后台的问卷子应用包缺 `env`（记入收尾·后台改造），与 F6 无关。
- F7-T4 按用户要求从清单删除（不是问题）。F7 子清单全部处理完，下一步 F15。
- F15 ① 完成：两个项目删除与默认值相同的 9 项（`asar`、`linux.vendor`、`linux.executableName`、`deb.priority`、`win.publisherName`、`nsis.allowElevation`、`nsis.shortcutName`，问卷另删 `deb.fpm`、`nsis.include`）；合并后配置对比只有这 7 项变为未设置（electron-builder 默认值与原值相同，见 F15 依据），frame 填入的安装脚本不变；两个项目 Windows 完整打包成功。Linux 部分见 §5 测试项。
- F15 ② 完成：两个项目 `mac.identity: APP_ID` 改为 `null`（原值是 appId 不是证书名，macOS 上找不到证书即跳过签名；改为 null 后行为不变、写法正确；macOS 未验证）。
- F15 ③ 完成：frame 预设在 `author` 为字符串时默认 `linux.maintainer = author`（对象写法不设置：electron-builder 会把 maintainer 原样作为 fpm 参数，带 email 的对象它能自行处理），两个项目删除该行，合并后配置不变；`linux.executableName` 因 F7-S8 不再需要。README 新增「electron-builder 预设」。下一组 F15 ④（业务取舍逐项定）。
- F15 ④-1 完成：`win.requestedExecutionLevel: highestAvailable` 收进 frame 预设（用户决定），两个项目删除；合并后配置不变，打包后 exe 清单为 highestAvailable。
- F15 ④-2 完成：nsis 的 `oneClick`、`allowToChangeInstallationDirectory`、`perMachine`、`deleteAppDataOnUninstall`、`language`、`uninstallDisplayName` 收进 frame 预设（用户决定，`deleteAppDataOnUninstall` 保持 true），两个项目删除；合并后配置不变，问卷 Windows 完整打包成功。已告知用户：`deleteAppDataOnUninstall` 卸载时（升级除外）会删除 `%APPDATA%\专项数据采集系统`，两个客户端 productName 相同、共用该目录，卸载其一会删除另一个的数据（按 `uninstaller.nsh:218-225` 推断，未实测）；README 已写明。
- F15 ④-3（部分）完成：按用户决定去掉安装包文件名的环境名映射（prod→release），两个项目删除 `artifactName` 与映射代码，直接用 frame 预设的 `${env.BC_ENV}`；整合 `pack --env prod` 实测安装包为 `专项数据采集系统_win_x64_prod_v1.5.0.exe`，与更新包 `eachinacoreframe-prod-v1.5.0.asax` 的环境名一致。
- F15 ④-3 完成：`dmg.title`、`linux.category` 收进 frame 预设，两个项目删除，合并后配置不变。F15 完成，项目配置只剩 ⑤ 业务项（appId、copyright、legalTrademarks、签名、executableArgs、deb.packageName、nsis.runAfterFinish、nsis.guid）。
- F15 追加（用户决定）：`nsis.runAfterFinish: true`、`mac.identity: null`、`linux.executableArgs: ['--no-sandbox']` 收进 frame 预设（`executableArgs` 推翻 F7-S5「留在项目」的决定，README「Linux 启动与沙箱」已改）；问卷保留 `runAfterFinish: false` 覆盖；`appId` 不收；`nsis.guid` 留在项目（必须一直等于 appId 字符串：不写时 electron-builder 用 UUID.v5(appId) 生成，与已发布版本的 `com.eachina.<name>` 不同，已装机器升级时找不到旧版本的注册表键，见 `NsisTarget.js:147`、`installUtil.nsh:155-169`）。合并后配置两个项目均不变。
- 讨论中由 `resources/packages/` 的复制规则引出 F16（安装包 `resources/` 先整理到 `dist/resources/` 再整体复制），用户确认后完成，详见 §3 F16。

### 8.0.1 2026-11-22

- 测试后台仍不通，F6、P9 继续待验证。
- 确定 Linux / 龙芯的验证方式：代码在本机写，各平台分支用单测覆盖，关键步骤写日志；
  真机由用户在测试机上按测试清单手动测试，日志交回分析。未实测的部分在清单中标「未实测」。
- F7-R3 复查新发现：打不开时间设置时两个页面都可能不提示（问卷非 Windows 无反应；整合 Windows 打开失败无提示）。
- 修正清单格式：F11 行内的换行、F14 后的残行。
- F7-R3 完成：toolkit `openDateTimeSettings()`（仅 Windows），两个宿主改用，页面不支持 / 打开失败时弹窗提示；两个项目 Windows 打包实测（模拟后台返回偏差 3 天的服务器时间）通过。
- F7-B1 完成：`dev:app --inspect [port]`（默认 9229），问卷本地调试实测通过。
- F7-B2、F7-B3 不改（用户决定）。
- F7-B4 完成：frame 自带循环依赖检测，默认警告。
- §8.4 改为剩余问题总表。F7-S1 完成（加密暂不支持，配置即报错），F7-S2 随之搁置。F7-S3 不改。F7-S4 完成（BaseWindow 记加载失败与渲染进程退出）。F7-S5 不改、补文档。新编 F15（electron-builder 预设）。F7-S6 ①②完成（去掉默认菜单、DevTools 热键统一）。下一条 F7-S6 ③。

**交接（2026-11-22 收工）**

- 四个仓库均已提交、未推送（toolkit `0f39c26`、frame `655ddc5`、问卷 `dc2dac84`、整合 `c50bbc4`）；frame 的未跟踪目录 `docs/plans/` 早于本次工作，未动。
- 用户定的顺序：先逐条确认、修复 F7 子清单 → 再做 F15 → 其余见 §8.4。
- **待用户回复的提案：F7-S6 ③ Linux 窗口图标**（已发，未选；2026-11-23 已被新的讨论取代，见上方 §8.0）。要点：electron-builder 的 `.desktop` 用 `StartupWMClass: productName` 关联窗口，源码注释写明不支持 unicode，中文 productName 时桌面环境多半对不上图标；整合 `libs/icon.js` 找的 `resources/icons/512x512.png` 不存在、实际不起作用，问卷迁移时删掉了。方案：frame `pack` 把生成的 512 PNG 复制为安装包 `resources/window-icon.png`（文件名作为两包约定集中定义并单测断言）；toolkit `BaseWindow` 在 Linux 且文件存在时默认设 `icon`（项目写了以项目为准）；整合删 `libs/icon.js` 与两处 `icon: getIconPath()`。选项：1 按方案 / 2 只修整合 / 3 不改等真机确认 / 4 其他。
- 之后依次：F7-S6 ④（用浏览器打开链接：整合有 `window.openExternal` 且启动页在用，问卷页面无调用方）→ F7-S7 → F7-S8 → F7-T1–T4 → F15。
- 本日实测手法（Windows 本机）：模拟按键用 PowerShell `Add-Type` 调 `user32 keybd_event`（SendKeys 常丢焦点）；由主进程等按键脚本写出标记文件后再检查，不用固定计时；`dev:app --inspect <port>` 后经 CDP `Runtime.evaluate` + `process.mainModule.require('electron')` 检查主进程状态。

### 8.1 2026-11-21 完成

- 后半段：F6、F8、F11 完成；F12、K19 决定不改；F14 并入 F13；F7 盘点完成，发现的问题记入 §3.1 子清单（F7-R1 完成，F7-R2 暂缓）。四个仓库均只在本地提交、未推送，toolkit / frame 在 `master` 且未配置远程。
- 业务侧清理完成：P3、P9、P10、P11、P12，Windows 打包实测通过（问卷、整合客户端，本地 Node 模拟后台）。
- G9 的 P0 完成：K7（toolkit `a01a10c`）、F4（问题不成立，frame `a3455e7` 补回归单测）、K9 及其中发现的 K17、K18（toolkit 本次提交）。
- 复查问题 7（清单修正）已确认并改入各表：P1、F10 已完成，K15 并入 §5，§7 第 3 项关闭；新增 F11、P9、P10（待确认）；
  K6、K8、F2 方案按实际落地改写，K10、K11、F9 补记复查补全，K14 补充 `sh -c` + `$1` 传参。
- `known-limitations.md` 删除已修的 12 条，保留 K7、K9、K13、K14。

### 8.2 2026-11-20 完成

对 2026-11-19 的清单与修复做了复查，发现的问题逐个确认后修复（各仓库均已提交、未推送）：

| 复查问题 | 结果 | 提交 |
|---|---|---|
| 1. 整合客户端进不了首页（`issue()` 引用未定义变量、下载后的包没有入口） | 重构为 G10（K16 `libs/pkg`、F9 布局表与启动页规范、P8 业务侧），两个项目打包运行与本地调试实测通过 | toolkit `e0588ca` 等，frame `ee8b544`，整合 `42bd878`，问卷 `ebcfcd54` |
| 2. K8 回归：Map / Set 内含不可克隆值时发送失败 | IPC 路径逐项处理（调研过 `@ungap/structured-clone` 等库，行为不一致，未引入） | toolkit `280922b` |
| 3. K10 不完整：停顿只销毁读取流、传输中途取消无效 | 停顿与取消统一中止网络请求，Electron 22 实测 | toolkit `b73f341` |
| 4. K11：`startBatch` 并发取消失效、校验重复实现 | 记录全部进行中任务；未开始的记为 cancelled；复用 `libs/integrity` | toolkit `4ee6db9` |
| 5. 构建 Node 版本无运行时检查；主进程代码 Node 16.17 兼容性无保障 | 命令入口检查 `engines`；两个项目加 `.nvmrc`；整合客户端与 frame `paths.js` 按 Node 16.17 做 lint | frame `e2dcdb2`，整合 `c7bd6c6`，问卷 `3ed5d7f5` |
| 6. 布局收敛剩余：`resources` / `packages` / `package.json` 两边各写一份 | 作为两个包之间的约定集中定义，README 列出，两边单测断言 | frame `8ff35c4`，toolkit `df19dc2` |

### 8.3 新发现、尚未编号

（原记录的问卷 `npm test` 失败已编号 P12 并修复。）

- **问卷启动页偶发缺文字**（2026-12-01，已完成：龙芯验证通过）：龙芯上问卷启动页的文字偶尔整段不显示（截图：左上角产品名、版本标签文字、中间产品名与「启动中···」都没有，图片与 FontAwesome 的「×」正常），或快关闭时才一下全部出现；实测问卷 30 次 6 次、整合 30 次 0 次。原因：问卷全局字体列表 `--system-font-family` 含 `FontAwesome`、`Ionicons` 两个网页图标字体，Linux 上前三种字体都没有，文字要等它们加载完才显示（最长 3 秒），龙芯上 Ionicons 偶尔约 2 秒以上才加载完，启动页只停留约 2.2 秒；整合字体列表无 Ionicons（develop 问卷字体列表同样有 Ionicons）。为什么龙芯上 Ionicons 加载慢未查明（龙芯不比麒麟慢，字体文件为安装包内本地路径）。之前「中间部分未重绘」「显示时机」「龙芯慢」「淡入掩盖」的推测均不成立（Linux 上 Electron 不支持窗口透明度）。修改：问卷启动页 `.upDateBox` 单独设字体列表、去掉两个图标字体（问卷 `20533b38`），全局与主窗口不动。同日用户定：问卷启动页也恢复淡入（`opacity: 0`，ready-to-show 显示后淡入，与旧版、整合一致；问卷 `8a22188e`），本机 Windows + 模拟后台运行正常。测试包已用问卷 `8a22188e`、整合 `a23c21f` 重新生成。龙芯验证（问卷 `20964644`、整合 `370a194`）：问卷启动 30 次文字全部正常；整合 30 次全部正常；两个客户端启动页、主窗口均几乎看不到白底。
- **问卷启动页大图偶发只画一半**（2026-12-01，用户定：不处理）：龙芯上问卷启动页的 logo 与背景图偶尔从上到下只画到一半就停住（共 50 次 2 次），不影响使用。logo 为 1024×1024、246KB 的 `logo.png`，启动页同时用作左上角背景与中间 `<img>`（`b98b3fd5` 曾因同一现象给左上角单独成层，本次左上角也只画一半，单独成层无效）；整合启动页只在左上角用一次该图、中间为 6KB 小图，30 次正常。用户判断不是代码问题，属项目素材体积约束，不深入研究。
- **整合启动页白底时间长**（2026-12-01，已改）：整合启动页窗口创建即显示（与 develop 一致），页面加载期间露出白色背景（龙芯 / 麒麟约 0.4 秒、统信更长）；淡入在 Linux 上不起作用。两个客户端页面加载速度相当。用户定：只改为 ready-to-show 后显示，保留淡入（Windows 上有效），不做「页面就绪后再显示」（整合 `a23c21f`）；本机 Windows + 模拟后台运行，启动页正常显示并切到首页。同日用户定：主窗口也改为第一帧就绪后显示、**不淡入**，启动页不变；问卷主窗口本来就是这样（不改），整合主窗口去掉 `show: true` / `opacity: 0` / 淡入，`launch` 改为主窗口 `show` 后再销毁启动页（整合 `370a194`，交接写法同已撤回的 `bd29fd2`，这次理由为去掉全屏白底）；本机 Windows + 模拟后台运行，首页包挂载后约 0.3 秒主窗口显示、启动页销毁。测试包整合快照改为 `370a194`。

### 8.3.1 已改但未完全验证（稍后验证）


### 8.4 剩余问题总表（2026-11-22 整理）

> 只列还没做完的项，详细内容与状态以上面各表为准；做完一项就从这里删掉。处理顺序待用户确定。

**一、F7 子清单未确认（§3.1，逐条确认后再改；用户 2026-11-22 定：先逐条确认、修复子清单）**

（无，F7 子清单已全部处理。）

**二、待处理（逐条确认后再改）**：Linux 相关的本机写代码和单测，交付时附测试清单，由用户在测试机上手动测试

| # | 问题（简） |
|---|---|
| K23 | 已完成（2026-12-21）：toolkit 0.1.2 已发布，两业务正式接入及真实下载/通知容错回归通过 |
| F7-S2 | 加密范围（bake 全部文件 / frame 只加密 `.js`），与 F7-S1 加密暂不支持相关 |

**二之一、新发现待确认（§2 / §3）**

（无。）

**三、等条件满足的验证与收尾**

| 项 | 内容 | 卡在 |
|---|---|---|
| 收尾 | 以本分支重置 develop；之后后台改造（2026-11-23 实测：测试后台下发的问卷子应用包 2.7.2 描述文件没有 `env`，整合首页下载后校验不通过、提示「数据加载失败」，需后台换成新格式的包） | 等用户明确要求，不提前做 |
