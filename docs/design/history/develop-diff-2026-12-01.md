> 2026-12-25 清理工作目录前冻结的历史记录。当前阶段状态以 [迁移交接](../migration-handoff-2026-12-25.md) 为准。正文中的本地路径是当时的出处或临时验证材料，不是维护、安装或重新 clone 的依赖；临时材料不承诺保留。

# 问卷、整合与各自 develop 的业务表现差异清单（2026-12-01）

- **对比范围**：`origin/develop...feature-base-client`。
  - 问卷：`E:/code/eachina/questionnaire-answer-v3.0`，HEAD `69ca1db2`。
  - 整合：`E:/code/eachina/eachinaclientframe`，HEAD `7f5be58`。
  - 搬进 toolkit 0.1.0 和 frame 0.1.1 的逻辑一并算在内。
- **计入原则**：只列最终用户、运维、后台、子应用能看到的行为差异；代码搬了位置但行为一致的不列。

## 本版首要原则（2026-12-18 用户重申）

本清单是功能与业务表现的差异清单。本版目标是接入 frame 和 toolkit，以新的代码方式对齐 develop 的功能和业务表现；修复原有业务问题不是本版目标。

- 每条先区分迁移引入的差异与 develop 已有的问题，优先只消除迁移差异，不默认顺带修复旧问题或优化交互。
- 只有原业务确实存在重大问题，或原有方式与新框架天然不融合时，才考虑改变原有表现；必须说明证据、必要性与偏离范围，交由用户逐条决定。
- 对齐以用户可见的功能和业务结果为准，不要求照搬旧实现；异常状态、提示文案、重试行为同样属于业务表现，不能因旧行为不合理就自行调整。
- 已经由用户明确决定的改动仍按原决定执行；本原则不是撤销既有决定。

## 标记说明

**性质**：
- **遗漏**：develop 有，现在没覆盖到。
- **退化**：现在的表现比 develop 差，或疑似 bug。
- **改动**：有意改变了行为。
- **更完善**：develop 的行为是现在的子集。
- **修复**：develop 是 bug，现在修好了。
- **新增**：develop 没有这个行为。

**核实**：
- **✔**：已对照两边源码确认。
- **○**：只读过代码、没有逐字复核，或者结论需要实测。

**已定**：基线清单里的编号，或记忆中已记录的决定。

---

## 逐条确认进度

2026-12-24 N1 收尾最新状态：用户授权收尾后，问卷 feature-base-client 已提交并推送 b832243b8f13676531ca45f26cd1aad0b1fc25b8，origin 同分支 SHA 一致。实际改动为 answerUtil.js 五行新增/四行删除及四项回归测试；N2 保留、公共包未改，无需发布 npm。从该提交的 Git archive 在同盘隔离目录成功构建 prod/2.7.2 候选业务包，未覆盖原仓库 app/dist；295 个归档条目、入口和编译后的等待关系检查通过。编译产物两处 N1 方法经导入别名重绑定后，使用真实 Electron IPC/文件系统与旧 develop 各 50 次均 0 次旧题本命中，无真实业务后台。包及材料位于 D:/Desktop/npm/n1-release-20261224-b832243b；SHA-256 a1258ecb309d07d9ba37058cfe3d4e782d60afd2b0f08c7bb49de7fa78a83a45。实际发布环境、版本号、OSS 上传及更新配置入口尚缺，已询问用户，未实际分发、未改线上 update.json、未发布安装包或 npm。旧架构客户端首次迁移需安装包升级。最新状态仍为 27 项完成接入、15 项保留关闭、N1 已提交推送及候选构建验证待分发验收、Z1 暂缓，合计 44；以下 N1 未提交记录属于历史，以本条为准。

2026-12-24 N2 最新决定：用户基于当前资源体积较小、退出流程通常足以让下载完成的实际使用条件，接受快速重新进入时旧下载未完成这一条件性风险，保留当前行为关闭，不实施此前讨论的挂载归属或暂停/恢复/停止改造。源码及受控时序证据仍保留在复核报告，不声称已测量线上概率。最新合并状态为 27 项完成接入、15 项保留关闭（含 N2）、N1 本地修复验证完成待提交发布、Z1 暂缓，合计 44；N1 尚未提交、推送或发布。下方 N1 实施时的 N2 待决策记录为历史状态，以本条为准。

2026-12-24 补充复核与 N1 实施记录：新增复核报告 `D:/Desktop/npm/develop-business-recheck-2026-12-24.md` 确认两处新迁移差异 N1（更新缓存删除与读取竞态）、N2（资源任务跨挂载通知），与原 42 项合计为 44 项；原处理顺序表和旧决定不重开。用户对 N1 回复“按建议”后，仅修改问卷 `src/renderer/libs/js/answerUtil.js` 的删除 Promise 返回及依次等待关系，新增 `tests/renderer/updated-resource-order.test.js` 四项回归。修改前重新成功 fetch 问卷 develop，仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5。

N1 本地验证：Jest 83 项、renderer/script 65 项、全仓 lint、git diff --check 通过；新回归对修复前迁移代码的题本/附件等待检查均失败。实际修复源码的真实 Electron 22.3.1 + toolkit 0.1.4 IPC 对照各 50 次，旧 develop 和修复版均 0 次旧题本命中，无额外磁盘延迟、无真实后台。结果 C:/Users/haoluo2/AppData/Local/Temp/migration-audit-20261223-YR2tzv/cache-order-electron-uUKywf/results.json。N1 已本地修复验证，尚未提交、推送或发布，不提前计入正式发布接入完成；N2 待决策、Z1 继续暂缓。当前合并状态：27 项完成接入、14 项保留关闭、1 项本地修复待提交发布、2 项未决，合计 44。此补充为最新状态，下方 42 项统计保留其原历史口径。

确认方式（用户定）：按下表顺序一条一条来。发出每条之前，先对比两个分支的代码并取证，不靠猜测。每条写清差异、后果和建议方案，等用户回复后再改。

最新基线要求（2026-12-23 用户重申）：每条清单重新核对新旧代码前，必须先对涉及仓库执行 git fetch origin develop，解析并记录更新后的 origin/develop 提交 SHA，以该最新提交的实际源码作为旧版对比依据；涉及两个项目时各自拉取、各自对比。不得用迁移起点、早前快照、未刷新的本地 develop 或历史探针结果代替最新 develop。拉取失败必须明确说明该仓最新基线未确认，不能声称已与最新 develop 核对；基线变更时需重新检查相关结论，既有快照/探针仅作辅助。此要求适用于后续全部清单项，不改变逐条决策与实施授权边界。

操作边界（2026-12-20 用户重申）：询问“具体怎么改”“是不是只删除调用”或要求展示代码，只授权说明方案与只读检查，不能据此直接修改。实施需有明确的动手指令；不得把对其他方案的认可扩大解释为删除函数体或其他业务代码的授权。本次网络统一工作最终由用户明确要求继续完成，后续各条仍遵守先讨论、明确实施的边界。

目录约束（2026-12-23 用户补充）：UserData 现有顶层目录已有设计，新增运行数据优先放入用途合适的现有目录；确实不适合时再商议其他位置，不能先自行新增顶层目录。本约束不改变现有逐项实施授权边界。

进度展示（2026-12-18 用户补充）：每次进入一个新问题时，进度只输出一行，格式为「整体：已完成/总数 严重：已完成/总数 高：已完成/总数 中高：已完成/总数 中：已完成/总数 中低：已完成/总数 低：已完成/总数；当前第 N 条·编号（阶段）」。统计以本文件「处理顺序」表为口径；暂缓、已决定不改不计入已修复，未完成的验证另行说明。F1–F10 在总表中按一组计，进入该组后再列组内进度。

当前进度（2026-12-23，R9 已正式发布、接入、验证并推送）：整体 27/42，严重 3/4、高 8/10、中高 2/2、中 7/11、中低 3/8、低 3/6。27 项完成接入、14 项确认不改关闭、Z1 暂缓待决定，合计 42。正式依赖 toolkit ^0.1.4 / 0.1.4、frame ^0.1.2 / 0.1.2。问卷 c9a692a7835a0a28291ede813b82284eb49a0d5f、整合 d8dcaa34c6075cf8ae874532edc0fd2b6e53a6da（均 feature-base-client）、toolkit main d1f9f2a04532f187c65a9b510f91d18444ac5ba0 已推送且远程 SHA 一致；frame 保持 e63ba2f43cc4f3ba7d8046fe628d8b47b8f2fc39。未发布客户端生产安装包；历史待发布状态由本次记录取代。

2026-12-22 第 40 条 R14 实施完成（用户确认收窄方案，未兼容旧裸参数）：

- 两项目恢复固定平台/架构的 Windows ia32/x64、Linux arm64/x64/loongarch64、macOS x64 快捷入口；龙芯命令名与旧世界目标一致，不保留误指新世界的 pack:linux-loong64。仅增加 pack:win:sign，固定 Windows ia32 + --sign；其他签名需求自行追加 --sign，不增加各架构的签名命令。
- 删除两个项目独立的 npm pack 及问卷 postpack。各快捷命令直接调用现有 base-client CLI，默认 prod，标准追加方式为 npm run pack:win:sign -- --env test；不增加旧位置参数转换、拒绝器或框架改动。未固定个人调试环境，不改变现有 dev:web/dev:app。
- 问卷同时保留 pack:child、pack:pkg（均为 --pkg-only）；整合不增加此前没有的这两个快捷入口。portable:win-ia32 固定 --dir；installer 固定 Windows ia32。
- 问卷 pack:linux 用少量业务脚本顺序运行 arm64、x64：每次成功先暂存到独立临时目录，结束后分别归集到 dist/linux-arm64/、dist/linux-x64/；遇到失败立即停止，已完成产物和失败现场均保留。归集失败时保留临时目录并输出位置。问卷原打开目录钩子接到各 pack:*，识别批量架构目录；portable/installer 不挂钩子。整合保持当前没有该钩子的行为。
- 验证：新增 3 个真实子进程/真实临时文件测试，覆盖同名产物不互相覆盖、标准参数原样转发、首个失败停止、第二个失败仍保留首个产物。问卷 Jest 76 项、renderer/script 61 项（58+3）通过；两项目 lint、语法检查及 diff 检查通过。Node 22 下旧 npm test 的 renderer 通配符入口不能展开（原有问题），本次显式展开同一批文件运行，未扩大到重写原测试入口。
- 另在隔离项目中使用两项目实际 package.json、npm 和正式 frame 0.1.2 CLI 执行 28 次命令检查，验证目标/模式、默认 prod、临时 test/net、Windows 签名配置启用、手动 --sign、child/pkg 一致性、post 钩子及批量非零退出。仅替换实际构建 action 为合成产物、拦截文件管理器，未真实编译或生成安装包，未执行证书签名、Linux/macOS 打包或远程发布。材料 C:/Users/haoluo2/AppData/Local/Temp/r14-verification-1797907485288（verify.cjs、preload.cjs、results.json、各命令日志）。首次探针修正 Windows NODE_OPTIONS 路径转义后通过，未因此改业务代码。

2026-12-21 第 39 条 R8 实施完成（用户选方案 1）：

- 仅修改问卷 src/renderer/index.js：恢复 Vue.config.silent=true（在 Vue.use 前），移除直接 import iviewui.less；public.less 内的既有导入保留。共享入口覆盖 Web 与客户端，不改业务组件、主题、依赖或公共包。
- 本地验证：全仓 ESLint 退出 0、git diff --check 通过；临时探针读取实际入口的赋值并作用于真实 Vue 开发构建，必填 prop 对照警告为 1 条、应用设置后为 0 条；实际 Less 编译 public.less 成功且包含 iviewui.less 的组件样式。没有新增仓库测试或重打安装包。
- 材料：C:/Users/haoluo2/AppData/Local/Temp/r8-verification-1797859071217（verify.cjs、results.json、public.css）。问卷代码已提交 39577cae，未推送、未发布；本项只改业务入口，无需发 frame/toolkit。整体 23/42，低 1/6，其余优先级不变；尚待决定 Z1、R9、R14、R15、F1–F10 组，共 5 项，下一条第 40 条 R14。

当前逐条决策（2026-12-23）：第 42 条 F1–F10 组已结束。F1/F2 保留、F3 正常关闭、F4 已恢复旧行为、F5 正确排序保留。F6 三处已完成：缓存校验保留、统一既有解密后解压、Resource/_interactive 宿主隔离工作区及初始化等待；目录文档已补齐，以上已提交。F7 用户选方案 1 后已恢复批次代理地址快照，下一批重读，单资源现取及 OSS 回退保留；两套件 11 项、改动文件 lint/diff 通过，本项已提交推送 52fee910。F8 用户明确保留当前行为并关闭；F9 沿用 Z5、F10 沿用 K13，复核后关闭，无新业务修改。最近两仓 develop 已重新成功 fetch，问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5，整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492；验证范围和材料见各项记录，不代表真实后台/局域网/完整客户端验收。此前四仓已推送；本轮 toolkit 0.1.4 已发布并正式接入验证，R9 完成。整体 27/42，唯一未完成项 Z1 暂缓待决定。

2026-12-23 R9 发布推送收尾：

- 问卷 feature-base-client：c9a692a7835a0a28291ede813b82284eb49a0d5f，已推送并核对远程 SHA，工作区干净。
- 整合 feature-base-client：d8dcaa34c6075cf8ae874532edc0fd2b6e53a6da，已推送并核对远程 SHA，工作区干净。
- toolkit main：d1f9f2a04532f187c65a9b510f91d18444ac5ba0，已推送并核对远程 SHA，工作区干净。
- toolkit 通过既有本机代理单次 HTTPS 推送及 fetch，同步 origin/main；业务用现有 origin SSH。未强推、未改远程或全局配置。frame 没有改动或重发，既有未跟踪 docs/plans 保留。
- 公共包及正式接入材料、两个真实 HTTP/归档/页面报告均复核通过；独立清单统计为 27 修复 + 14 不改关闭 + 1 暂缓（Z1）= 42，中 7/11。发布记录及完整 SHA 存于本文件和材料目录 release-result.json。

2026-12-23 R9 正式发布及接入完成（用户要求“发布”）：

- @base-client/toolkit@0.1.4 已公开发布，官方 latest 为 0.1.4，npmmirror 同版本及 integrity 已核对。发布的是验证过的同一 tgz，shasum 5115381721453d8bd7d543182a79482e3ebf2154，integrity sha512-cNuCypY40bTdy8GryqfbvjgyzkZbN1uB71VOIGWTq6kTIEhfCgSvH4Db1Et+7bgT07bKoyzdtTsxfyFuKig8aA==。用户完成 npm 登录及网页发布授权；npm 受理后短暂 E404，等待可查询后才更新业务依赖，未重复发布。
- 两业务 package.json 正式依赖 ^0.1.4，lock/实际安装均为 0.1.4，resolved 为官方 registry。两个安装目录的 61 个发布文件逐字节对照候选包一致，integrity 一致。frame 仍 ^0.1.2 / 0.1.2，不重发 frame。整合真实下载测试中两处旧 URL 文件名断言同步改为 eachinacoreframe-test-v1.5.1.asar，无业务源码扩展。
- 验证：toolkit 全量 81 文件/735 项测试及全仓 lint 通过；问卷 Jest 83 项、renderer/script 61 项（含真实 headless Chromium）、整合 Node 28 项及两业务 lint 通过。整合真实 Electron 下载/取消/立即重试/Notice 未注册/版本分流、安装包取消和重试检查均通过；安装器执行为替身，未安装客户端。
- 两个项目各使用正式安装的公共 pkgLib 在 Electron 22.3.1 中通过本地 HTTP 下载 5 个真实 asar（URL basename 均为 release.asax），实际 require 入口并由隐藏窗口 loadURL 加载页面，作用域/大小写文件名互不覆盖，后续下载后先前包仍可选。首次探针写报告时误用未导出的 package.json 子路径，改为直接读取已安装元数据后，在新建隔离目录重新验证通过；未为探针错误修改库代码。
- 本轮仅发布 npm 包并更新正式依赖，未发布客户端生产安装包、未做真实后台或全平台安装验收。材料 C:/Users/haoluo2/AppData/Local/Temp/base-client-release-r9-mgWEgf（发布 tgz/manifest、official-install-verification.json、两个 official-*/results.json）；此前源码验证材料仍保留。提交与远程 SHA 见外部清单发布收尾记录。
- R9 已完成，整体 27/42：严重 3/4、高 8/10、中高 2/2、中 7/11、中低 3/8、低 3/6；27 项修复接入、14 项确认不改关闭，唯一未完成项 Z1 继续暂缓，F1–F10 仍按一组计。

2026-12-23 R9 用户批准后源码修复完成（历史：当时待正式接入）：

- 用户先输入“R9安检仪”，经澄清明确回复“按建议”，仅授权本项修复。执行前成功 fetch 整合最新 develop，完整 SHA 为 7ebf12e9fde82bf635d7e9a5c66cb7624f212492；旧下载文件名按 child 标识/环境/版本生成，迁移后的正式 toolkit 0.1.3 按 URL basename 造成不同应用覆盖。
- 仅修改 toolkit 包下载模块：先校验描述必需字段及 name/env/version，再按 `<编码 name>-<编码 env>-v<编码实际 version>.asar` 生成最终路径。同身份换源替换同一文件；特殊字符、连字符和大写字母编码，避免字段歧义、路径分隔和 Windows 大小写碰撞。下载暂存、URL 扩展检查、取消/完整性、选包/清理、宿主目录及 env 配置规则保留；旧命名缓存继续可选、不迁移。更新 pkg-source 和本地目录说明。
- 新增 12 项私有真实临时文件回归；其中 8 项覆盖/命名用例在源码修改前失败，修复后通过。包操作/网络/归档读取三套件 57 项通过，改动代码/测试 lint、diff 检查通过。实际 Electron 22.3.1 运行 5 个真实 asar，逐个实际 require 和隐藏窗口 loadURL，校验作用域/大小写编码，以及已加载前包在后续下载后仍可选。下载由本地文件复制替代，未访问真实后台、未运行完整业务客户端。材料 C:/Users/haoluo2/AppData/Local/Temp/r9-verify-Ci97ch。
- 本轮源码/测试/文档未提交、推送或发布，toolkit 版本及两个业务的正式依赖未变；需明确发布后更新正式依赖并复验，才计入完成。整体仍 26/42，未完成项为 Z1（暂缓待决定）与 R9（源码完成待发布接入），不再把 R9 标成待决策。

2026-12-23 推送收尾：

- 用户明确“推送，然后盘点清单”，先提交本轮 F7 代码与测试为问卷 52fee910，再推送各当前分支；问卷 feature-base-client、整合 feature-base-client、toolkit main、frame main 均推送成功，完整 SHA 见当前进度。问卷含此前 R8/ad06e039 等既有提交，toolkit 含 d8cdc93/cb36b8d 与本轮 cc3d05b 决策及 42 项盘点，不遗漏已确认改动。
- 未强推、未改远程 URL 或全局 Git 配置。GitHub 直连 SSH 22/443 与 HTTPS 出现重置/超时，使用本机既有 Clash 的 127.0.0.1:7890 代理完成单次 HTTPS Git 推送，保留正常 TLS 校验。frame 原有未跟踪 docs/plans 未提交。
- 本轮仅提交/推送已确认代码与文档，不增加业务修改、不执行 npm 或客户端生产发布；F7 沿用其通过的 11 项针对性测试、lint/diff，之后没有代码变化。清单 42 行及每个优先级已由独立脚本核算，材料 C:/Users/haoluo2/AppData/Local/Temp/checklist-push-8nwYOh/inventory.json。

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

2026-12-23 F10 复核关闭、F 组收尾：

- 执行前再次成功 fetch 两仓最新 develop，完整 SHA 如上。旧两仓使用无参数 requestSingleInstanceLock()，未覆盖 userData，打包 productName 均为“专项数据采集系统”。当前两宿主入口先 setUserDataDirByName(appInfo.name)，再加载日志/路径等消费者，随后 checkSingleInstance；正式 toolkit 0.1.3 的 helper 使用 app.getPath('appData')/name 设置 userData，锁 API 仍无参数。隔离来自设置不同目录，不是把 name 传给锁。
- 当前独立问卷 name 为 questionaire、整合为 eachinacoreframe；同一宿主重复启动仍走单实例逻辑，整合中的问卷子应用使用整合宿主数据根，不另建独立问卷宿主根。不迁移旧目录，不增加按环境隔离，不改变 Linux 安装包是否并存的既定限制；Z1 旧 Linux name/request 标识问题另议。F6 工作目录的宿主隔离修复已独立处理，本项不重开。
- K13/P8/R3 已明确接受按 name 隔离且不迁移，因此本项沿用决定关闭，无新业务修改。此次核对为实际源码、构建名称与调用顺序，未重跑真实多进程客户端并发/安装验收，不把合成路径验证当作现场并发结论。
- F1–F10 按一组计入总表，整组现在完成，整体由 25/42 增至 26/42，分级统计不变；26 项修复 + 14 项确认不改关闭 + 2 项待决定 = 42。剩 Z1（2026-12-02 暂缓）与 R9（待决策）。F7 代码/测试和本轮进度记录待提交，未推送/发布。

2026-12-23 F8 决定与 F9 复核关闭：

- 用户明确“保留。下一条”，F8 按上轮建议保留当前暂存/包身份校验、平台安装扩展名边界、问卷明确下载失败处理，关闭本子项，不新增业务修改或其他更新策略。
- F9 沿用 2026-12-18 用户对 Z5 的明确决定，不重复索取同一决定。重新成功 fetch 整合最新 develop，完整 SHA 为 7ebf12e9fde82bf635d7e9a5c66cb7624f212492；核对旧首页 startClientEvent → frame-load-client-eventjs → PackageManager.runApp，与当前首页 enterChild → childApp.enter → childHost.enterPkg。旧启动子应用后同步返回 true 并关闭首页；当前复用主窗口，mount 后记录 current 再 await loadURL，失败无自动卸载/返回首页。当前 errorModal.catch 在选包/下载等首页上下文仍存在的阶段有效，不能据此宣称导航失败有回滚。
- 实际操作是首页进入某个子系统；异常条件是其页面入口缺失/损坏或地址不可达，不是每次进入默认发生，也不等同于页面已加载后的业务接口失败。此前 Z5 已有真实 Electron 受控缺失页面验证，本次源码复核与之相符，未重跑真实 GUI/后台验收。F9 按已有决定关闭，不增加恢复机制、不改变单窗口架构。
- 整体仍 25/42、剩 3 项；F 组只剩 F10 待核对。F7 待提交、F8/F9 无新增实现，未推送/发布。

2026-12-23 F8 复核完成（待用户决定，未修改实现）：

- 重新成功 fetch 两仓 origin/develop：问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5、整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492。正常路径是启动页校时/取更新配置 → startClient 版本分流 → 小版本包下载或大版本安装包下载/安装；无需进入某个作答页面。缺地址、错包、错误安装扩展名均为配置/分发异常测试条件，不是默认启动必现或现场已发现的故障。
- 小版本落盘：两份旧下载方法都是 axios arraybuffer 下载完成后写 .asax 再 rename 为 .asar，不能说旧版直接选用传输中的半包。当前正式 toolkit 0.1.3 流式下载至 Packages/.downloading 随机临时文件，完成后读取描述校验 name/env/version，再晋升 .asar；不匹配时删除本次临时文件并保留原好包。此处是包身份字段校验，不宣称后端未提供的摘要或签名校验。
- 大版本安装：旧两仓非 Linux 分支把路径交 app.relaunch(execPath)，没有显式安装扩展名过滤；当前 Windows toolkit 只接受绝对路径的 .exe/.msi，错误扩展名在打开前拒绝。这是平台路径/扩展名边界，不等于验证文件内容或签名。
- 问卷缺失 updateInstall/updateZip：执行实际 getUpdateConfig → startClient → downloadRes 全链路方法，配置回调耗时 100ms 时旧走定时器，解析 undefined 抛 Invalid URL，大版本状态保留 downloading、小版本 loadingData；耗时 2500ms 时旧同步调用被 getUpdateConfig 外层 catch 捕获，显示 upDatingError 和“启动失败，请保持网络连接正常！”。因此不能笼统说旧版总卡在启动中或总没有失败提示。当前不论这两个时序，大版本均 downloadError +“下载安装包失败，请检查网络！”，小版本均 upDatingError +“数据加载失败，请检查网络！”；整合新旧缺大/小地址均分别 downloadError/loadingError，一致。
- 新旧两项目、大小版本、两种受控时序共 16 组组件方法链验证通过；正式包工厂另验证 3 种身份不匹配均拒绝且保留好包、未完成传输不可选且完成后可选；实际 Windows installApp 工厂验证 .txt 在 open 前拒绝。材料 C:/Users/haoluo2/AppData/Local/Temp/f8-review-3JYwjM（verify.cjs、最新源快照、results.json）。配置/网络/时钟/Service 为替身，包描述读取为 JSON 合成文件；无真实归档、后台、GUI 挂载或安装器执行，不代表完整客户端验收。
- 建议保留本项当前行为：包暂存和身份校验、安装扩展名边界、问卷明确失败提示；整合缺地址处理沿用旧行为。不扩大到其他更新策略、重试、回滚或清单项。本次仅更新记录，F8 待用户选择，F7 已改但未提交状态不变；整体仍 25/42、剩 3 项，未推送/发布。

2026-12-23 F7 实施完成（用户选方案 1）：

- 实施前重新成功 fetch 问卷 origin/develop，完整 SHA 仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5。仅修改资源 capability：storageFile/downloadPackages 在批次开始、异步目录准备前读取一次代理地址，后续资源传入该固定值，包括无代理时的 null。下一批重新读取；单资源 completeResourceUrl 默认调用时读取。保留主进程直接读取、代理优先和 OSS 回退，不改代理发现逻辑、公共包或其他清单项。
- 扩展两份既有测试，新增 5 项：单卷下载等待期间连接/断开、资源包缓存检查等待期间连接/断开，以及单资源读取当前状态。四项批内变化测试修改前均因后续地址变化而失败，修改后通过；每项批量用例另验证下一批使用新状态、每批只读取一次。两套件合计 11 项通过，三份改动源/测试文件 ESLint 和 diff 检查通过。
- 资源包测试使用真实 toolkit 下载/临时文件/回退逻辑，网络为替身；代理请求 404 后成功回退 OSS。单卷使用可控下载任务。本次无真实局域网、真实资源服务或完整客户端验收。实现/测试及清单记录未提交、未推送/发布。F7 已完成，F 组未结束，整体仍 25/42、剩 3 项，下一 F8。

2026-12-23 F7 核对历史（已由上述用户决定与实施结果更新）：

- 重新成功 fetch 问卷 origin/develop，最新完整 SHA 为 4f0894b491a5e6ea0f649ed7dac18120108623e5。正常入口是客户端获取试卷资源，经 AnswerUtil.storageFile → resourceService.storageFile 逐个下载。旧版在整批开始时统一补全下载地址，当前在每个资源开始处理时读取主进程代理状态；稳定有代理或稳定无代理时，候选地址一致。
- 新旧代理发现逻辑都只保留首次发现的主机；另一个主机广播不会自动触发 A→B。此前 A→B 是人工修改 getter 的探针条件，不能当作默认操作路径。实际可触发的差异是下载等待期间首次代理连接或断开：旧版后续文件继续用批次开始时的候选地址，当前后续文件读取最新状态。连接时当前可新增代理优先候选，断开时当前可去掉代理候选；OSS 原地址回退仍保留。
- 使用实际新旧资源补全/批量存储函数及当前代理模块，受控注入 socket 连接事件，覆盖稳定无代理、稳定有代理、批中连接、批中断开四场景共 8 次执行，断言通过；另验证第二主机广播被忽略。材料 C:/Users/haoluo2/AppData/Local/Temp/f7-review-JW101L/results.json。此验证没有真实 UDP、局域网代理或真实下载，不代表现场发生频率或下载耗时结论。
- downloadPackages 同样逐资源读取，但资源均有 fileHash 时组装循环没有异步等待，不能声称真实 socket 事件会在该同步循环中插入；storageFile 的逐文件 await 才是上述正常异步触发路径。
- 建议只恢复每批读取一次代理地址，继续主进程直接读取和现有候选优先级/回退；不恢复旧 IPC 或其异常引用问题。也可明确选择保留当前逐资源动态行为。等待决策，不增加清单项。

2026-12-23 F6③ 用户批准后实施完成，并补齐本地目录文档：

- 用户在用途/生命周期说明后回复“可以”，同时要求查阅各业务/frame/toolkit 的目录文档并明确描述各目录用途。本次据此实施第三项并整理文档，不延伸到其他 F 子项。修改前重新成功 fetch 两仓，SHA 均未变。
- 问卷 interactive.js 的根改为 getFilePathConfig().storageResource/_interactive，仅该专用工作区 init 清理；每次打开 UUID、过程文件清理、原始题包缓存复用均沿用。pkg.js activate 改 async 并 await initInteractive，正式 host.mount 已等待 activate，因此无需修改公共包实现。iframe-resource 仍只注册导出的工作区根，不扩大到整个 Resource；原系统 temp/questionaire-interactive 不主动清理。
- 调整现有 interactive-timeout 路径夹具，新增 interactive-lifecycle 两项针对性测试：真实私有临时目录验证本宿主工作区复用/残留清理、保留原始题包/_packages/另宿主活动文件/旧共享目录；实际 pkg.activate 用延迟清理替身验证完成前不结束挂载、允许根只指工作区。连同原交互题超时、资源下载/预下载及升级交接共 5 套件 15 项通过；主进程两改动文件 ESLint、四仓 diff --check 通过。解密/解压接线测试使用替身，不宣称真实题包或完整客户端验收。
- 用户要求的目录文档审计结论：原说明分散在问卷技术约定、toolkit README 的 store/API 与 pkg-source 的副本章节；整合没有集中目录表，frame 只有构建/安装资源布局；问卷两份旧详细设计仍写迁移前路径。已新增 toolkit docs/design/local-storage.md 通用索引及 README 入口，覆盖跨系统根、业务持久目录、下载残留、安装结果、系统临时文件、可选 API、Session 与构建资源区别；补问卷技术约定 §6 业务路径/生命周期，新增整合 docs/本地存储目录.md 并接 README/基座设计入口；frame README 增加职责与通用索引位置。问卷旧资源预加载/升级详细设计加历史适用范围和现行目录链接；toolkit pkg-source 同步准确的“首次需要副本时清理”时机。跨平台默认 appData 根以 Electron 22.3.1 官方文档核对，未声称在全部系统运行测试。
- 维护约束已写入通用及业务文档：新增落盘位置同时说明根、用途、保留周期和清理者，优先使用既有顶层目录的合适子目录，新增顶层先讨论。11 份变动文档内 16 个本地链接检查全部存在；frame 原有未跟踪 docs/plans 保留未动。公共包只改文档，不需为本次业务运行路径调整发布 frame/toolkit；未提交/推送/发布。

2026-12-23 F6③ 目录位置按用户要求修订（当前有效方案，仅说明）：

- 用户追问“现在的 _interactive 用途、初始化能否清、生命周期是否一致”后进一步核实：问卷/整合当前源码、两仓最新 develop 与正式 toolkit/frame 源码中没有 _interactive 的定义或读写；本机两宿主默认 userData/Resource/_interactive 也不存在。_interactive 是本次建议新增的 Resource 专用子目录，不是已存在可复用的目录，前文图示未标清“拟新增”需纠正。已存在的是 _packages（持久资源预下载缓存），不能将其与临时解压工作区混同。不能由本机检查断言其他部署机器上不存在同名目录或未知文件。
- 生命周期核对：原始题包通过 storageOne 缓存在试卷目录或命中 _packages，供后续复用，随缓存有效性/显式资源清理管理，不应启动即清；过程 .dec.zip 在解压完成或失败时删除；解压目录在打开交互题时创建，供 iframe 后续读取，当前由 clearStorage → resource.clear → clearCodeFiles 或下次初始化清除，不在解压完成时立刻删。拟新增 _interactive 只容纳后两类可重建工作产物，原始下载缓存不搬入，因此不能笼统说 Resource 中所有内容同生命周期。
- 初始化清理方案的成立条件：这是本功能专用且仅存可重建工作文件的子目录，同宿主单实例/不同宿主路径隔离成立，清理在新交互题开放前执行并 await 完成。不得清整个 Resource、_packages 或其他既有持久缓存；对来源未知的同名现存目录不能仅凭名称认定可删。仍在说明，第三项未获实施批准、未改业务代码。
- 用户要求不要直接新增 UserData 顶层目录，优先在现有目录中找合适位置。核对现有 paths 设计：Resource 为试卷/资源缓存，已有 _packages 子目录；交互题解压资源放 Resource/_interactive 用途合适。最新建议 interactiveDir=path.join(getFilePathConfig().storageResource, '_interactive')，每次打开仍加题包 UUID；无需新增 UserData 顶层或公共路径配置。
- 初始化只清理/重建 _interactive，不删除整个 Resource、其他试卷目录或 _packages；现有 clear 已先 clearCodeFiles，之后按 paperId 删试卷目录或显式清全部资源，将交互题目录纳入 Resource 不改变这条明确清理入口的目的。多次启动复用同一 _interactive 根；异宿主使用各自 userData，同宿主沿用单实例约束；仍拟 async activate 并 await 初始化，避免边清理边加载。
- R13 关键是 iframe-resource 注册的允许根，不要求物理上必须与 Resource 并列。代码目前 serveIframeResource({roots:[resource.interactiveDir]})，最终路径由正式 protocol.js 的允许根校验限制到子目录；不能把允许根改为整个 Resource。交互模块原“放资源缓存根下就能读取其他缓存”的注释过于笼统，若实施需同步修正为独立子目录与严格根配置的约束。
- 已执行正式 protocol.js handler 的四组直接调用（Electron 注册接口替身、无浏览器/真实文件读取）：Resource/_interactive 内题包入口放行；Resource/其他试卷、Resource/_packages、Resource/_interactive-other 都返回 ACCESS_DENIED。材料 C:/Users/haoluo2/AppData/Local/Temp/f6-directory-plan-9OQbD1/results.json。此为拟议路径的允许根验证，不宣称第三项已实现或完整客户端安全验收；原系统临时共享根不主动删除。
- 仍仅拟修改问卷 interactive.js（路径/注释）及 pkg.js（等待初始化），并调整已有测试路径夹具/文档；③未获明确实施指令、尚未改业务代码，①②状态不变。此方案取代下文早期运行 UUID 根和新增 UserData/Interactive 顶层建议。

2026-12-23 F6③ 最新具体方案（仅说明，取代早期运行 UUID 根建议，待批准）：

- 用户再次问“第三项怎么改”，仍只授权说明，未实施。先重新 fetch 两仓最新 develop，SHA 均未变化；核对当前两宿主都在启动时 setUserDataDirByName，单实例锁失败即退出且 whenReady 直接返回，不加载问卷包。toolkit 默认 storageResource 位于当前宿主 userData/UserData/Resource，两仓没有 setPathConfig 覆盖；不能用问卷包自身 appInfo.name 代表整合宿主。
- 建议把 interactiveDir 从系统共享 temp/questionaire-interactive 改为 path.join(path.dirname(getFilePathConfig().storageResource), 'Interactive')，默认即当前宿主 userData/UserData/Interactive，与 Resource 同级。独立问卷与整合运行时自然使用各自宿主 userData；每次打开仍在该固定根下生成题包 UUID，不再引入每次运行 UUID。协议允许根仍只绑定导出的 interactiveDir，不能扩大到整个 UserData/Resource。
- init 继续清理并重建本宿主专属 Interactive 根，正常 clearCodeFiles 沿用自身题目录清单；同宿主单实例约束下重复启动不会另行清理活动目录，异宿主根不同。多次启动复用一个根，上次异常留下的题目录可由下次初始化清理，不会积累每次运行的新根。旧系统临时共享根不主动删除，避免伤及仍运行的旧代码。
- pkg.js 的 activate 改 async 并 await resource.initInteractive，去掉原“不 await”注释，确保本次初始化清理结束后才进入作答页面；已核实正式 toolkit host.mount 内 await pkg.activate，问卷与整合进入子应用均 await mount，因此无需改公共包或新增锁/进程检测。只拟修改问卷 interactive.js 的根及注释、pkg.js 的等待接线，针对性验证拟覆盖宿主隔离、同宿主复用及残留清理、初始化完成顺序；尚未修改/测试该方案。

2026-12-23 F6② 经用户单独批准实施：

- 用户“2可以”批准恢复原客户端题包输入约定；③仅询问每次启动是否新 UUID、多次启动是否多个目录，不扩大为目录改造授权。已先回答：拟议方案每次启动加载问卷模块生成一次运行 UUID，多次启动会建多个根，现有清理只删题子目录、运行根可能积累；③尚未实施。
- 仅改问卷 src/main/capability/resource/interactive.js 的输入流程：移除 ZIP_MAGIC、looksLikePlainZip 和普通 ZIP 分流/日志；统一沿用现有 decryptFile 生成过程 ZIP 后解压，成功/失败仍清自身过程件。readHead 仅保留失败诊断用途，移除已失效的 looksPlainZip 诊断字段和注释。未改现有解密实现、密钥传递、超时、缓存校验、协议边界、临时目录路径/init/记账/清理函数。
- 调整既有 tests/main/capability/interactive-timeout.test.js 的三项用例，使解密替身产出过程文件；此前普通 ZIP 用例改为验证人工 ZIP-like 前缀仍必走解密，同时保留解析超过 30 秒不超时、解密超过 30 秒不超时、落盘超时清除失败缓存及过程文件的覆盖。Node 22 下该文件 3/3 通过，实际主进程源文件 ESLint 与 git diff --check 通过。是接线/时限/清理的替身测试，未调用真实解密、真实后台、真实题包或完整客户端，不做算法/误判概率分析。
- 无新增仓库测试文件，仅调整既有测试合同；未提交/推送/发布。②完成，①保持当前，③仍待用户决定，整体计数不提前增加。

2026-12-23 F6 最新 develop 复核（当前有效分析及建议，待用户决定）：

- 用户分项反馈：①“保留缓存校验”已明确确认，当前已有正确代码、无需新增业务修改；②询问如何识别普通 ZIP、③询问是否固定解压目录，仅授权继续说明，不构成恢复输入约定或修改目录的实施批准。已澄清格式依据是前 4 字节签名，目录结构是固定根/每次打开的随机 UUID 子目录；初始化清理作用于整个固定根。
- 用户再次确认①无问题，②担心误识别导致交互题无法进入，③要求具体目录改法；仍是方案说明而非实施批准。再次成功 fetch 问卷最新 develop 仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5。当前普通 ZIP 分支解压失败后不会自动转回既有解密流程；catch 清下载文件/解压目录并返回 undefined，实际 doInteractive.vue 收到空入口后关闭交互题并提示“资源加载超时，请点击确定按钮重新加载！”。未做误识别概率或密码算法分析。②建议仍为去掉格式猜测，恢复原客户端统一经既有解密函数后解压，待批准。
- ③具体拟议方案：interactiveDir 改为系统 temp/questionaire-interactive-<本次运行 UUID>，每次打开题包仍在其中创建独立 UUID 子目录；init 仅 ensureDir，不删除固定共享根或其他运行目录。沿用 extractedDirs 清单及现有清理入口，只删除本实例创建的题目录；既有失败清理处理自身过程文件。pkg.js 的 iframe-resource 允许根继续绑定导出的 interactiveDir，从而仍限制到本次运行目录。异常退出残留不再由下次启动全局扫描删除，与旧版可能留残留的行为一致，不在本项擅自增加进程探测、定时清理等机制。仅为具体方案，未改业务代码，②③待用户决定。
- 三处均为原 F6 的展开，非三个新增总表问题。缓存校验适用于试卷缓存，不仅交互题；题包与临时目录属于客户端交互题路径。Web 交互题原/新均按 describe 拼接部署 URL，不走本地解压。
- 缓存路径：进入作答取卷 → AnswerUtil.getPaper → getStoragePaper；当前新增 isPaperCacheUsable，检查内层 paper.paperJson 能否被 JSON.parse。合成正常缓存新旧读写均成功；人工内层损坏缓存旧写入成功并读回，带 task 时实际 getPaper 直接返回坏缓存、未调用远端；当前拒写，读取已存在坏内层时删除并返回 null，实际 getPaper 继续 CDN/服务端路径。CDN/接口为替身，调用次数旧 0/0、新 1/1。外层 JSON 文件语法损坏两版都返回 null、仍保留文件，不能声称所有坏缓存均被清理。仅验证该损坏条件的处理差异，未证明默认启动或真实数据有损坏。
- 题包格式路径：打开客户端交互题 → AnswerUtil.getCodeZipEntry → 本地题包处理。最新旧入口固定 option.decrypt.enabled=true；当前交互模块识别普通 ZIP 后直接解压，其他输入沿原解密流程。格式选择分支已用最新实际源码核对；本次未运行解密实现、未做密钥/算法分析，也未验证线上题包是否存在普通 ZIP。不能把代码注释声称“服务端两种格式都有”当作后台事实。Web 路径不受此客户端分支影响。
- 临时目录路径：当前问卷包 activate → resource.initInteractive（未 await）→ 删除系统 temp/questionaire-interactive 整个固定目录再重建；旧 preload 每次打开题包生成 temp/uuid，只记录并清理自身创建的目录，没有启动全局清根。当前每题自身子目录虽有 uuid，两个独立模块的根仍相同。两份实际当前模块注入同一独立合成 temp，第一份 init 后创建模拟活动文件，第二份 init 确实将其删除；删除范围事先校验在探针私有目录内，未碰真实 temp/questionaire-interactive、用户数据或客户端。此风险需要不同宿主/实例共用系统 temp 且前一实例仍在用文件；不是单客户端每次启动都必现，也未完成真实双客户端并发验收。整合仓自身没有这份交互模块，它通过装载问卷包使用该能力，不能将其误写成整合仓另有一份源码。
- 当前决定及建议：① 用户已明确保留新增缓存校验，关闭该小项，避免继续返回已知坏内层；取代初次集中探查中偏向恢复旧失败策略的建议。② 按迁移对齐恢复原客户端题包输入约定、不基于未验证的后台格式扩展输入，仍为建议，待批准。③ 临时解压目录按运行实例隔离，init 只创建本实例目录、常规清理仅处理自己创建的目录，取消启动时清空共享根，仍为建议，待批准；R13 既定协议允许根限制保留。各处分别授权，①的保留决定不批准②③的实施。
- 实际旧/新缓存方法、实际 AnswerUtil.getPaper 和两份实际交互模块探针全部通过；材料 C:/Users/haoluo2/AppData/Local/Temp/f6-review-KE0o0k/verify.cjs、results.json 和源码快照。未新增业务代码修改、仓库测试、提交/推送/发布；等用户决定。

2026-12-23 F5 最新 develop 复核（用户已确认保留正确排序并关闭）：

- 真实路径：旧升级页 mounted → initHighestVersion → getLocalAsarVersion → public/localAsarFile.js 的 getLocalFile/getHigherFile；当前升级页 mounted → appService.update.getPkg → 主进程 getPkg → 正式 toolkit pkg.get → find，不传指定版本，按同名同环境的内置/下载候选选最高版本。结果用于启动页显示，并参与后续升级/启动判断；后续业务大/小版本分流和 Q10 清理策略沿用已确认决定，本项不扩展。
- 旧排序 b.version.join('') - a.version.join('')，把 2.7.10 与 2.8.0 转成 2710、280，错选前者；旧 getHigherFile 还会调用 deleteLowerVersion 尝试删除未选中的文件。当前 semver.rcompare 按版本段比较，选 2.8.0；不为兼容旧错误排序添加宿主特例。
- 正常启动会调用该逻辑，多个候选版本及具体版本号是触发条件。三组为人工合成临时文件、描述读取替身，不是真实用户缓存/真实 asar 归档或完整客户端启动实测；未发起更新下载。实际旧函数（含删除函数）与已安装正式工厂均执行：单 2.7.10 两版一致；2.7.9/2.7.10 两版选 2.7.10；2.7.10/2.8.0 旧选 2.7.10、当前选 2.8.0。材料 C:/Users/haoluo2/AppData/Local/Temp/f5-review-RCss2L/results.json、固定 SHA 旧源码与当前正式工厂副本。首次探针仅在结果写入阶段遇 package.json 未导出，改为读取实际安装文件取得版本后重跑通过，未改业务代码。
- 用户已明确回复“保留正确排序”，按正常关闭 F5，保留 semver.rcompare 降序与同版本内置优先，无新增代码修改。不能由这一点承诺所有重复下载均消失，不调整既有降版本/精确版本/内置优先等框架及宿主合同；授权不延伸其他项。

2026-12-23 F4 按用户最终选择实施（当前有效结论，取代下文早期建议）：

- 用户追问默认路径/手动测试路径后，已明确说明宽度 0 是手动设置的边界条件，不是完整客户端默认启动的实测结果；早期按源码注释建议保留初始宽度恢复的证据不足。用户询问完全恢复旧行为的具体方案并回复“可以，按你建议修改”，本次按最近一次明确说明的完全恢复方案执行，不采用早期“保留 0 防护”的折中方案。
- 仅修改问卷 src/renderer/App.vue 两处：setWebRootFontSize 直接设置 clientWidth / 14.4，删除 0 宽度判断、apply 包装及字体 resize 监听；mounted 移除 router.onReady 两个校时回调和对应注释。原有路由/可见性校时、失败 catch、安卓 initHeight resize 均保留。未涉及整合/frame/toolkit 实现或其他清单问题。
- 验证：从最新 develop 与修改后实际方法执行 4 次宽度探针，两组新旧完全相同（1440→1280 均保持 100px；人工 0→1440 均保持 0px，无字体 resize 监听）。真实 Chrome + Vue/VueRouter 配合实际 mounted/watch/refreshSysDate 六组受控用例逐项相同：匿名懒加载和普通首次导航拦截恢复均首次 1 次、放行到登录页均 0 次，后续可见性/换页也一致，不再出现空路由名的额外请求。用户信息、组件加载延迟、校时接口为替身，无真实后台或完整客户端启动验收。
- 实际组件脚本 Babel 解析、Vue 模板编译、抽取实际 script 后按现有 renderer JS 规则 ESLint、git diff --check 均通过。直接 ESLint .vue 会被现有配置忽略，未把该跳过视为 lint 通过；未改 lint 配置。未新增仓库测试，材料 C:/Users/haoluo2/AppData/Local/Temp/f4-restore-Kfkxn8（verification.json、time-results.json、parts.json、源码和浏览器探针）。未提交/推送/发布；F4 子项处理完成，整组尚未结束，不提前增加整体修复数。

2026-12-23 F4 最新 develop 只读复核（历史取证；最终选择及实施见上）：

- 对比最新 develop 的 src/views/index.vue、src/main.js、路由与当前 src/renderer/App.vue、index.js。进入本项先成功 fetch；探针后再次 fetch 确认 SHA 未变。以下两处均属原 F4，不新增清单项，不改变统计。
- rem：打开页面时取根元素宽度，旧版只设置一次，当前跳过 0 并持续监听 resize。实际方法四次受控调用确认：1440→1280 时旧 100px→100px、当前 100px→88.8889px；0→1440 时旧 0px→0px，当前不写初始 inline 值、在 resize 后变 100px。这影响使用 rem 的控件/布局，并非所有字号；body 原有 16px 与答题默认 zoom=1.1 另有设置。未证明真实客户端各入口初始必为 0，也未证明元素宽度改变必然发出 window.resize，不能将源码注释当作事实保证。
- 校时路径：根组件 refreshSysDate → store.getSysDate → /sys/date → 更新 sysDate 并启动每秒计时，供问卷开放/截止判断使用。旧版已有 $route watcher、visibilitychange（隐藏页与登录页跳过）；当前在 mounted 又注册 router.onReady 成功/失败回调。
- 真实 Chrome 浏览器内运行已安装 Vue/VueRouter、实际旧/新 mounted、$route watcher 和 refreshSysDate，异步路由组件及用户信息获取用受控替身。六组用例：匿名懒加载首导航旧 1 次/当前 2 次；普通入口先拦首次导航、后恢复进入旧 1 次/当前 2 次，当前额外一次的 route.name 为空；放行到登录页的对照两版均 0 次。后续可见性事件与换页继续按旧触发。没有调用真实接口或真实用户登录，不能据此宣称整页/后台验收；但足以否定“初次访问旧 watcher 一定不触发、sysDate 必为 0”的注释概括。
- 建议方案：保留宽度 0 防护；初始已为正宽度时只计算一次，初始为 0 时等 resize 出现首次正宽度后计算并移除本监听；不持续跟随之后窗口变化。移除额外 router.onReady 注册，保留路由/可见性校时和现有失败捕获。本段仅说明方案，未经用户单独批准不实施。
- 材料 C:/Users/haoluo2/AppData/Local/Temp/f4-review-xLg2C0：旧/新源码、parts.json、rem-results.json、browser-probe.cjs、time-results.json。未新增仓库测试、未改业务代码、未提交/推送/发布。

2026-12-23 F3 按用户补充的 Web 使用范围复核（本段为当前有效结论，取代后文首次多端分析的业务判断）：

- 用户说明匿名作答实际使用 Web、存储是 localStorage，本项据此限定业务范围。已重新成功 fetch，最新问卷 develop 仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5，重新读取该 SHA 的实际旧源码及当前源码；不是仅沿用历史快照。
- 实际 Web 构建信息 target=web 时 appInfo.isElectron=false，store.state 直接采用此值；当前 StorageUtil.removeAnswerData(key) 与 remove(key) 都执行 localStorage.removeItem(key)，旧版相应分支直接执行同样删除。清理时机、key 与路由结果一致。
- 重新执行实际方法/适配层的 Web 分支，共 12 次调用（新旧各 6 种情形）：入口校验成功均清答案+媒体，入口校验失败均保留；项目不可用返回、匿名提交成功或不可用返回均清答案且保留媒体；普通账号清理控制组也一致。逐项对比删除结果与路由 query 全部相等。合成存储/路由替身，没有真实浏览器 DOM、真实考生数据或后台请求；另执行实际 appInfo 模块的 Web 构建字段验证 isElectron=false。报告 C:/Users/haoluo2/AppData/Local/Temp/f3-review-1798006277290/web-scope-results.json。
- 修正结论：重新进入匿名入口会清本地草稿是 Web 新旧原有的共同表现，不是本次新增；本项未发现实际业务差异，无需用户额外接受清理语义改变。此前客户端文件差异仅属于实现中其他环境分支，不作为此匿名 Web 功能的清单问题。用户随后回复“下一条”，按建议保留当前封装、正常关闭 F3，不改业务代码、不计修复，也不借此处理其他项。

2026-12-23 F3 首次多端只读复核（历史取证；实际业务范围及结论已由上文 Web 复核修正）：

- 已先成功 fetch 问卷 origin develop，解析最新提交 4f0894b491a5e6ea0f649ed7dac18120108623e5，并以该固定 SHA 的实际源码对比当前。流程为匿名链接 → 项目校验成功 → 指导语 → 匿名作答 → 提交结果页；另核对项目不可用时的返回分支。Web 两版实际答案均在 localStorage，客户端旧版答案在 userAnswerData/<key>.lj、媒体在 CustomLocalStorage/<key>-media.lj；当前答案在 toolkit Store/files/<key>.json、媒体在值存储。
- 匿名入口 validateProject 成功：旧直接删 answer-paper-anonymous 和 -media 两个 localStorage key，未删客户端真正落盘的答案/媒体；当前通过 StorageUtil.removeAnswerData/remove 分别清自身文件和媒体值。项目校验未通过时两版均不触发这次清理。重新打开匿名入口并校验成功会触发；仅刷新正在作答页不会经过此入口。
- 匿名取卷/指导语收到部分项目不可用状态时、匿名提交完成时，旧只删答案 localStorage key，当前改删答案文件。入口外的这些分支没有增加媒体值清理。匿名正常提交也属于上述差异，不能笼统用“旧正常提交已有 clearUserAnswerData”排除：该事件只在普通账号 _submitNormalPaper → removeAnswerRecord 路径，匿名 _submitaAnonymousPaper 不调用 removeAnswerRecord，随后 submitDone 原来只删 localStorage。已区分普通账号与匿名提交，更正此前展开说明容易混淆的范围；这仍是原 F3，非新增清单项。
- 使用实际新旧页面方法、实际 StorageUtil 删除适配方法、旧 clearUserAnswerData/remove-local-storage 监听，对客户端/网页、入口成功/失败、匿名项目不可用、匿名提交成功/不可用、普通账号缓存清理共 24 组验证。存储服务与浏览器存储为受控替身、落盘仅本轮临时合成数据，未使用真实考生答案或后台。客户端旧入口/匿名返回保留真实位置的合成缓存、当前删除；Web 两版结果一致；普通账号两版均清文件及媒体；各哨兵文件和值均保留。另断言新旧普通提交都调用 removeAnswerRecord、匿名提交都不调用。材料 C:/Users/haoluo2/AppData/Local/Temp/f3-review-1798006277290（verify.cjs、固定 SHA 源码快照、results.json、各场景合成缓存）。
- 首次多端分析曾建议用户接受客户端文件清理变化；该业务判断已因用户澄清实际匿名 Web 场景而撤回。保留这些客户端探针作为历史参考，不据此要求用户批准或回退未实际使用的匿名客户端分支；以先前 Web 范围复核结论为准。

2026-12-23 F2 只读复核（组内第 2 条，待用户单独决定，未改实现）：

- fetch 后问卷最新 develop 仍为 4f0894b4。入口为 /wj/mockAnswer.html，完整参数形式为 ?type=mockAnswer&id=<项目id>。一个直接触发本项的例子是保留 type=mockAnswer 但漏传 id：外层 mockAnswer.isEntry 只检查 type，因此可放行到入口组件；mounted 再检查 type/id 时触发异常分支。type 不符的全新访问也可能先被外层用户信息流程处理，不把局部 mounted 探针冒充所有坏链接的全应用表现。
- 新旧 mounted 的判断条件相同：type !== 'mockAnswer' 或 id 为空/缺失。旧写为 this.$rtoer.replace，抛 TypeError、不发项目查询且无法由此跳回登录页；当前 this.$router.replace 跳 /login.html。参数完整时两版均 getMockInfo(id)。不是“项目已结束/不存在”的后台响应分支，也没有新增对 id 的数值格式校验。
- 对两版实际 SFC mounted 方法做 AST 提取执行，各测参数完整、缺 id、空 id、缺 type、错误 type、都缺，共 12 组断言通过。旧 5 个异常参数分支均 TypeError、无跳转/查询；当前 5 个均跳登录、无查询；完整参数两版均查询。项目查询和路由均为受控替身，未访问后台或做整页/真实客户端验收。证据 C:/Users/haoluo2/AppData/Local/Temp/f2-review-ZpB9fS（develop.vue、current.vue、results.json）。
- 最终用户单独确认“保留当前修正”，F2 按此决定关闭子项：保留正确的 this.$router.replace，不恢复拼写错误；现有实现已满足，无新增业务代码修改。随后又成功 fetch 两仓确认最新 SHA 未变，并重读实际新旧 mounted；既有 12 组验证仍适用。此决定仅覆盖 F2，不把 F1/F2 的批准扩展到其他项；用户重申的最新 develop 对比要求已写入本清单固定流程。

2026-12-23 F1 只读复核（组内第 1 条，未作决定、未修改实现）：

- 已 fetch 问卷最新 develop，仍为 4f0894b491a5e6ea0f649ed7dac18120108623e5。比较实际 src/views/examFlow/choose.vue、components/chooseRole.vue、components/choosePaper.vue 与当前 renderer 下对应三文件。触发条件是 alreadyChoosed==='1' 且 projectType==='1' 的正式项目重复选择警告，并非一般请求失败；两版子组件都在“重新登录”确认回调发 on-re-login，仅旧父级漏接 choosePaper。
- 重新编译新旧父模板 AST，执行实际确认回调、真实 Vue 事件及实际父级 reLogin 方法（日志请求与 logout 用受控替身），4 组断言通过：chooseRole 旧/新均各请求日志和调用 logout 一次；choosePaper 旧为 0/0，新为 1/1。未实际访问后台、退出真实账号或做 DOM 页面验收。报告 C:/Users/haoluo2/AppData/Local/Temp/f1-review-KBwhtj/results.json。初次 PowerShell stdin 将中文正则转为问号，改为 ASCII Unicode 转义后复核通过，未因此改业务源码。
- 讨论时备选：1 按本版对齐原则仅删除当前 choose.vue 中 choosePaper 的 @on-re-login="reLogin"；2 明确接受原版漏接事件的小修复，保留当前监听。最终用户明确批准保留本条修复：属于明显低级错误，本次可以改，但不得延伸到其他清单问题。以此最终决定为准，不再回退这个监听；当前实现已满足，无需修改子组件、记录日志或退出登录接口。本次仅记录批准，无新增业务代码变更、提交/推送/发布；F 组未结束，整体修复计数不变。

2026-12-23 R15 剩余清理完成（用户“继续”授权；以下页面接入记录是同日较早阶段）：

- 仅删除整合 .env 的 BC_DEV_PKGS 空声明；README 依赖段改为 npm registry 正式发布包、package.json/lock 的版本职责、frame 构建依赖与 toolkit 运行时依赖，安装使用 .nvmrc 指定的 Node 与 npm ci，版本检查使用 npm ls @base-client/frame @base-client/toolkit --depth=0。未改依赖版本或 lock，未执行重新安装。
- 正式 frame loadEnv 对 dev/test/net/prod 四环境的结果均通过对比：相对原配置仅少 BC_DEV_PKGS，页面 /portal、接口 /portal/api、有效的 BC_DEV_PKG_SOURCES 声明均正确。npm ls 通过，实际安装与 lock 的正式 registry frame 0.1.2/toolkit 0.1.3 一致，README/.env 不再出现 yalc/BC_DEV_PKGS，diff 检查通过。报告追加到既有材料目录 cleanup-results.json；未因这次纯配置/文档清理重复运行此前已通过的 28 项回归及 3 组编译/6 次导航。
- R15 整项本地完成并计入低优先级修复：整体 25/42、低 3/6，其他优先级不变；14 项确认不改关闭、3 项待决定（Z1/R9/F 组），下一条 F1–F10 组。R14/R15 均未提交/推送/发布，无需发布公共包；完整客户端人工验收未做。

2026-12-23 R15 页面上下文已按用户明确指令接入（未提交/推送/发布）：

- 范围仅整合项目：.env 既有 BC_PAGE_CONTEXT=/portal 经 bizConfig.pageContext 提供，router.js 改为直接用该值拼接首页路径；原来 interface/context.js 的 /page 常量与 name 导出删除，该模块继续提供接口地址 api。路由名 index 沿用现有调用方式，App.vue 按名首次导航/恢复路由无需修改；补充 .env、bizConfig 与 README 的使用说明。问卷的 /wj 配置继续独立使用。
- 这次路径从 /page/index.html 改为 /portal/index.html 是用户明确要求让既有 env 值生效的结果；可通过 .env.<环境> 覆盖。没有增加旧路径别名、默认值兼容逻辑或 frame/toolkit 改动。没有顺带删除 BC_DEV_PKGS 或修改 README 的 yalc 段，R15 这两处仍待用户决定。
- 实际验证：使用正式 frame 0.1.2 的 loadEnv 与 UserEnvPlugin、webpack 编译实际 bizConfig/router/interface 模块，prod/test 两份实际配置和临时 .env.test 覆盖 /custom/portal 共 3 组成功且无编译警告。真实 VueRouter 加载编译后的路由，并执行实际 App.vue mounted 的首次按名进入和带参数恢复，共 6 次导航通过；默认 /portal/index.html、自定义 /custom/portal/index.html，路由名 index，查询参数保留，接口地址仍由各环境的 API 配置组成。页面组件用空组件代替，未运行真实首页业务、完整 Electron 客户端或安装包。
- 整合 28 项既有回归测试通过（沿用已记录的 Node 22 非隔离 runner、显式文件列表），lint、两个变更模块语法与 diff 检查通过。材料：C:/Users/haoluo2/AppData/Local/Temp/r15-page-context-1797996485943（verify.cjs、results.json、3 组实际编译产物及临时覆盖配置）。首次探针的 webpack external 路径多带引号，修正探针后通过，未为探针修改业务实现。

2026-12-21 剩余 6 项集中复核（已完成探查，待用户集中决策；未改实现）：

- 范围为 Z1、R9、R8、R14、R15、F1–F10 组，共 6 个总表项目、15 个展开主题；F 组存在多项子决定，不能用“保留全部增强”概括。R12 已按用户明确决定正常关闭。集中探查时为 22 项修复、14 项确认不改关闭、6 项未关闭；后续 R8 完成后当前为 23 项修复、14 项确认不改关闭、5 项未关闭，合计仍 42。本次发现的共享临时目录问题作为 F6 子项记录，不另加分母。
- 本轮已 fetch 两仓 develop：问卷 4f0894b491a5e6ea0f649ed7dac18120108623e5，整合 7ebf12e9fde82bf635d7e9a5c66cb7624f212492；检查正式安装的 toolkit 0.1.3、frame 0.1.2。下述新结论优先于旧表和历史描述，不将框架约定、已关闭事项与未经决定的旧 bug 修复混为一项。
- 证据目录：C:/Users/haoluo2/AppData/Local/Temp/remaining-review-1797844820323。methods.cjs / method-results.json 执行实际新旧页面方法、Vue 开发/生产构建、正式 CLI 只解析；io.cjs / io-results.json 使用正式 pkg 工厂、真实临时文件与受控传输/描述读取，执行实际缓存函数和 childHost；config.cjs / config-results.json 核对实际请求载荷、cookie 注册、目录 helper 与 postpack；shared-temp.cjs / shared-temp-results.json 隔离复现启动清理冲突。没有外发更新请求、下载线上包、运行安装器、删除真实客户端数据或改业务/框架实现；未做全部页面或 Linux 真机验收。初次工厂探针补齐 updatePackage 依赖、请求探针补齐 getApiUrl 替身后通过，各次文件探针均用独立的新目录。

| 编号 | 最新证据与实际影响 | 建议，均待用户决定 |
|---|---|---|
| Z1 | 旧整合构建对 Linux 将 name 改为 eachinacoreframe-linux-x64/arm64/loong64；当前启动页与首页实际请求方法都发送固定 eachinacoreframe。模拟旧构建函数与当前请求载荷均已断言；未确认后台这三个标识当前的配置，不能声称已取得 Windows 安装包 | 沿用此前暂缓决定；若本轮发布 Linux，先单独恢复更新请求的产品/平台标识映射并核对后台，不为此改宿主 name、数据目录或包身份 |
| R9 | 整合 / toolkit | 子应用包存储 | 描述必需字段及预期身份校验后按 name/env/version 编码命名，避免同名 URL 缓存覆盖；旧缓存可选，其他选包/清理/宿主目录和 env 配置规则保留 | 已完成（2026-12-23，toolkit 0.1.4 公开发布，两业务正式接入并验证） | ✔（正式公共模块、真实 Electron/本地 HTTP/归档/入口和页面，非线上后台/全平台安装验收） |
| R8 | 修复前，旧入口 silent=true 而当前未设，开发警告与重复样式导入存在差异；生产警告探针两版均无输出 | 已按用户方案 1 完成：恢复 silent=true，删除入口直接 iviewui.less 导入，保留 public.less 内原导入。lint、实际入口/Vue 警告探针和 Less 编译通过；代码已提交推送 39577cae，已推送，未发布，计入修复后当时整体 23/42 |
| R14 | 旧快捷命令缺失、旧裸参数不被正式 CLI 消费；逐次 pack 清空 dist，简单串行不能保留全部产物 | 已按用户 2026-12-22 最终决定实施：恢复显式目标快捷命令，删除独立 npm pack，仅 pack:win:sign 固定 ia32 签名；龙芯改名 loongarch64，问卷 child/pkg 并存并保留 Linux 双架构产物。统一标准命名参数，不做旧裸参数兼容或框架修改；137 项测试、28 次 npm/CLI 命令检查及 lint 通过，未真实打安装包或执行签名；已提交并推送，未发布，当时整体 24/42 |
| R15 | 用户要求整合接入页面上下文，现 env → bizConfig.pageContext → /portal/index.html 已生效，支持环境覆盖；无用 BC_DEV_PKGS 已删，README 已改为正式 npm 安装说明；hostMap/R10 等在用配置保留 | 整项已实施并本地验证：3 组实际 webpack/frame env 编译、6 次路由导航、28 项回归及 lint；最后清理另验 4 环境仅删除废弃项、npm ls/lock 一致和 diff。已提交并推送，未发布；当时整体 25/42，不声称完整客户端人工验收 |
| F1 | 两版子组件都发 on-re-login，旧父级仅漏接 choosePaper，当前补上；chooseRole 两版均正常。真实 Vue 事件与实际父方法的 4 组受控验证通过 | 已由用户明确批准保留此旧问题修复并关闭子项：保留现有 choosePaper 父级监听，无需新增代码。授权仅 F1，不能推定其他旧错误也获准修复；不改重新登录接口，其他清单仍逐条确认 |
| F2 | 模拟测评入口 mounted 检查 type/id：最新 develop 的 $rtoer.replace 抛 TypeError，当前 $router.replace 回登录；完整参数两版均查询项目。12 组实际方法探针通过 | 用户已单独确认保留当前拼写修正并关闭子项，当前代码已满足、无需新增修改；本次再次 fetch 并核对最新 develop。仅覆盖 F2，不延伸其他项；不是项目不存在/结束的响应处理或新增 id 格式校验 |
| F3 | 用户明确本项匿名作答使用 Web/localStorage；最新 develop 与当前 Web 分支均在相同位置删除相同 localStorage key。新旧 12 次实际方法/适配层调用、6 组场景删除及路由结果完全一致 | 已正常关闭，保留当前封装、不改业务代码、不计修复。重新打开匿名入口清草稿是两版原有共同表现，无需额外批准语义变化；此前扩大到客户端分支的业务差异判断已撤回 |
| F4 | 用户澄清测试证据后批准完全恢复旧行为：根字体挂载时计算一次，移除 0 防护及字体 resize；删除额外 onReady 校时及相关注释。原路由/可见性校时、安卓高度监听、失败 catch 保留 | 已实施并本地验证：4 次实际宽度方法调用及 6 组真实 Vue/VueRouter 浏览器受控用例与最新 develop 相同，实际脚本 lint、模板编译及 diff 检查通过；人工宽度 0 非默认启动实测，接口为替身、无完整客户端/真实后台验收。已提交并推送，未发布；F 组未结束，整体不提前加数 |
| F5 | 实际旧 getHigherFile 对 2.7.10 与 2.8.0 选中 2.7.10，正式 pkg 工厂对同组文件选中 2.8.0。语义版本与精确版本/内置优先选包属于现有框架合同；“绝不会重复下载”不能由排序单点保证 | 用户明确保留正确排序，已正常关闭：保留框架 semver 选包，不复制错误排序；不改变已确认的问卷/整合选包及升级差异，无新增业务代码修改 |
| F6 | ①内层坏缓存校验保留；②用户批准移除普通 ZIP 分流，统一先调用既有解密函数；③用户批准新增 Resource 下 _interactive 专用工作区，按宿主隔离、每题 UUID，激活等待清理完成，只清工作区，保留原始缓存/_packages/其他宿主/旧临时根；④ R13 允许根仅为工作区 | 本子项已处理完成：5 套件 15 项针对性测试、lint/diff 与文档链接检查通过；目录索引已补齐四仓入口，无完整客户端/真实题包/全平台验收。已提交并推送，未发布，F 组现已结束，不提前增加整体修复数；组内已全部处理 |
| F7 | 迁移前整批取一次代理地址，迁移后一度逐资源现取；连接/断开可影响后续资源，A→B 仅为人工探针 | 用户选方案 1，已恢复两条批量入口每批固定一次，保留主进程直接读取、代理优先与 OSS 回退；下一批重读，单资源仍现取。两套件 11 项、lint/diff 通过；已提交并推送，未发布 |
| F8 | 最新两仓 develop 已复核。旧也先写 .asax 再改名；当前独立暂存并校验包 name/env/version。Windows 当前 .exe/.msi 扩展边界。问卷缺地址：旧配置耗时不超过 2 秒走定时回调，异常后保留下载/加载状态；超过 2 秒被外层捕获显示通用启动失败。当前统一明确对应失败提示。整合新旧缺地址处理一致。16 组实际方法链及正式工厂受控验证通过 | 用户明确保留当前行为，已关闭；无新增业务修改，不扩大到其他更新策略/重试/回滚 |
| F9 | 最新整合 develop 7ebf12e9 复核一致：旧运行子应用后同步返回并关闭首页；当前 mount 后 loadURL 拒绝不自动 unmount/回首页。首页 catch 仅在首页上下文仍存在时有效；此前 Z5 已用真实 Electron 复核 | 已按 Z5 既有用户决定关闭，保持当前行为；更正“会回滚”的旧描述，不新增恢复、不重复决策 |
| F10 | 最新两仓 develop 已复核：两版锁 API 均无参数；当前先按宿主 name 设置 userData，再请求锁，整合子应用共享宿主根。旧按默认产品名目录；不迁移策略已由 K13/P8/R3 确认 | 已按 K13 既有决定关闭，保留当前；无新业务修改，不新增环境隔离或安装并存承诺。F 组处理结束 |

2026-12-21 第 38 条 R12 核对（用户确认正常并关闭，未修改实现）：

- 已 fetch 整合最新 develop，仍为 7ebf12e。develop 的 builderClient/webpack.viewRender.config.js 与 webpack.updateRender.config.js 都设置 HTML title 为“加载中...”，只有首页配置 favicon。当前 bc.config.js 的首页 HtmlWebpackPlugin title 为 package.json.productName，正式 frame 0.1.2 的 applyUpdatePage 以 buildInfo.productName（缺失时 name）生成启动页标题；当前两页均未配置网页 favicon。
- 原清单把模板标题当成最终首页标题，结论不完整：旧 src/electron.js 与当前 src/renderer/index.js 的路由 beforeEach 在统一换行后逐字一致，首次访问拦下、App.vue 挂载后再次导航；首页路由 meta.title 都为“首页”，随后 document.title 覆盖模板标题。因此最终首页两版均为“首页”，不是从“加载中...”变成 productName。窗口构造时的“登录”/“检查更新”也会被页面标题更新，不能当作最终值。
- 用最新 develop 的实际 EJS 模板、favicon 和旧 HtmlWebpackPlugin 参数，经当前已安装 webpack/HtmlWebpackPlugin 单独生成元数据页面（不冒充旧版整包构建）；在 Windows Electron 22.3.1 中分别加载旧元数据页面及当前实际编译 HTML，阻断外部 HTTP 与 JS bundle，只执行两版实际路由 guard：共 4 个页面场景通过。旧启动页“加载中...”、旧首页初始“加载中...”再变“首页”、当前启动页“专项数据采集系统”、当前首页初始产品名再变“首页”，document.title 与 BrowserWindow.getTitle 一致。旧首页收到 page-favicon-updated 且有 favicon 链接，旧启动页与当前两页均无网页 favicon。
- 另运行实际已打包整合 app.asar、内置首页包、正式 preload 与 Service/Notice 的宿主探针，使用独立用户数据目录、阻断外部 HTTP 并隐藏窗口，通过真实启动页→首页交接：启动页 document.title/getTitle 均为“专项数据采集系统”，首页路由与正文渲染后 document.title/getTitle 均为“首页”，两页 favicon 链接为空。该探针使用既有 Windows x64 test 编译产物，当前相关源码与产物一致；未访问线上后台或实际进入子应用，不扩大为正式 prod 或完整桌面人工验收。
- 网页 favicon 与程序/窗口图标应分开：develop main/libs/js/icon.js 在 Windows 返回 undefined，当前 BaseWindow 也在非 Linux 不设置默认 icon；两版 Windows 均使用可执行文件图标。P7 已核对当前实际 EXE 的图标负载，因此不能由“未配置网页 favicon”推断任务栏/Alt+Tab 的程序图标丢失。本次未做真实任务栏/Alt+Tab 外观人工验收。
- 用户明确决定按建议保留当前行为：保留启动页/首页初始产品名及无网页 favicon 的方式，正常关闭、未改实现、不计修复。已补查问卷网页版：src/renderer/index.ejs 在 isWeb 时仍注入 shortcut icon，资源文件存在，不受整合客户端的差异影响。整体仍 22/42。脚本、生成页面、路由代码与两组结果 JSON：C:/Users/haoluo2/AppData/Local/Temp/r12-title-review-1797843995690。首次 PowerShell 直接调用 GUI 探针未及时返回日志，终止本轮专属探针后改用 Node 子进程等待完成，退出 0；元数据探针补齐换行规范化与 target:web 后通过，均未修改产品代码。

2026-12-21 第 37 条 R11 核对（用户确认正常并关闭，未修改实现）：

- 已 fetch 整合最新 develop，仍为 7ebf12e。旧 src/views/index/index.vue 与当前 src/renderer/views/index/index.vue 的 onSelectSystem 都在请求配置前设置 loadingData=true、showPercent=false，并在配置请求的 finally 中设置 loadingData=false。因此原表“只有下载时才显示”不完整，应改为区分配置请求与配置后的进入阶段。
- develop 配置返回后，内置包或已下载包命中即调用 startClientEvent，该方法不重新打开 loading；缺包进入 downloadUpdatePkg 才设置 loadingData=true、showPercent=true，进度条在首个进度回调前就显示。旧 startClientEvent 使用同步 IPC 启动子应用并发送关闭首页窗口事件。
- 当前配置返回后统一调用 enterChild，立即设置 loadingData=true、showPercent=false、percent=0，再订阅 childApp.progress 并调用 Service。真实 src/main/pkg/childApp.js 先 await pkgLib.get，必要时下载、清理其他版本，再 await 宿主 enterPkg；宿主 childHost.enterPkg 挂载包后 await 同一窗口 loadURL。因而命中本地包也保持加载提示，进度条只在收到进度事件后出现。这与已确认的单窗口切换架构相容；没有仅凭状态赋值推断页面一定出现闪烁或绘制时长。
- 临时探针编译并执行新旧实际 Vue script，当前另执行实际 childApp 服务处理器。每版各 8 个场景（内置包、已下载包、缺包下载、缺少下载地址、配置请求失败、配置无返回、所选应用不存在、下载失败），合计 16 个断言场景通过；本地包进入阶段旧 loading=false、当前在选包/挂载等待时为 true，下载时进度条开启时机差异得到复现。缺地址与下载失败时当前显示错误、关闭 loading、取消进度订阅。
- 包选择、网络、文件写入、IPC 和挂载均使用受控替身，不实际下载或启动子应用；成功完成后的 finally 断言保留原页面上下文，不能据此声称真实导航后旧页面回调仍会执行。未做 DOM 绘制、完整 Electron/真实页面导航验收，也未扩展已经关闭的 Z5 导航失败恢复事项。脚本、两版页面快照与结果 JSON：C:/Users/haoluo2/AppData/Local/Temp/r11-loading-review-1797843665703。
- 用户选择方案 1：保留当前进入期间持续显示 loading、下载有进度事件才显示进度条的方式，标记正常并关闭；未修改实现、不计修复。整体仍 22/42，下一条第 38 条 R12。

2026-12-21 第 36 条 P7 核对（用户确认正常并关闭，未修改实现）：

- 已 fetch 两项目最新 develop：问卷 4f0894b4、整合 7ebf12e。两版旧 package.json 的 win.icon 都直接指定 builderClient/icons/icon.ico，不能仅凭该配置推断旧 ICO 的具体制作工艺。当前两项目未覆盖 win.icon，由实际安装的 frame 0.1.2 在 pack 阶段从 build/icon.png 生成并注入 dist/icons/icon.ico。
- 两项目当前 build/icon.png 都与各自 develop 的 builderClient/icons/1024x1024.png 逐字节一致（SHA256 a51c28dc1e22a42fa252cf11d545aae875d379c05051162dae59d6c7c8b46bbf）。旧 icon.png 为 512×512，不能把它与当前 1024 源文件说成逐字节相同。
- 解析实际 ICO：旧文件只有 256×256、32 位 DIB 一层；当前包含 256/128/96/72/64/48/32/24/16 九层，较大五层为 PNG，其余为 DIB。重新执行两项目正式安装的 adaptIcon，生成 ICO 与各自此前真实 Windows x64 pack --dir 的产物逐字节一致。
- 使用 Windows LoadLibraryExW（仅加载资源）、EnumResourceNamesW、FindResourceW 提取两个已编译 EXE 的 RT_GROUP_ICON/RT_ICON，图标组 1 的九层尺寸、编码和图像负载均与生成 ICO 一致，确认生成结果已嵌入实际 EXE。
- 使用 Windows PrivateExtractIconsW 与 DrawIconEx，在白底和深底分别渲染新旧 ICO 的 16/24/32/48/64/128/256 尺寸并检查对照图。图标内容一致，缩放后的字形边缘与底部小字存在差异，不属于逐像素复刻。小尺寸文字两版均难清读；没有把增加尺寸层数等同于观感一定更好。本次未运行安装器或验证桌面快捷方式缓存、真实任务栏、macOS/Linux 图标效果。
- 用户选择方案 1：保留当前自动生成方式、标记正常并关闭，未修改实现、不计修复。整体仍 22/42，下一条第 37 条 R11。脚本、JSON、提取图标与 Windows 渲染对照图：C:/Users/haoluo2/AppData/Local/Temp/p7-icon-review-1797843207903（windows-comparison.png）。初次 Python 探针按系统编码读取 UTF-8 JSON 导致中文路径识别失败，显式使用 UTF-8 后提取与断言通过，未改产品代码。

2026-12-21 第 35 条 R13 核对（用户确认正常并关闭，未修改实现）：

- 已 fetch 整合远端 develop，最新为 7ebf12e。旧 main/libs/js/protocol.js 只对 file:// 使用 interceptBufferProtocol、同步读取整文件并按固定表设置 MIME；resource://、iframe-resource:// 原本就是 registerFileProtocol。因此旧表笼统的“媒体 Range 改变”需按实际 URL 区分。
- Windows Electron 22.3.1 运行两版真实处理器，使用明文合成文件，旧 AES 分支没有进入。对 16 字节 data.bin 发 Range: bytes=4-7，旧 file:// 忽略范围返回 16 字节，当前原生处理返回 4567；本机两者状态均为 200，不把分段读取描述成已验证 HTTP 206。
- 同一个 12 秒 MP4：旧 file:// 返回 text/html（旧表没有 mp4）、媒体报格式错误；当前原生 file:// 返回 video/mp4，加载和跳至 6 秒成功。resource:// 与 iframe-resource:// 在两版都返回 video/mp4、加载与跳至 6 秒成功，所以正常问卷缓存资源和交互题包内媒体没有本次观察到的迁移退化。
- 两版允许的 iframe-resource 页面都保留 pkg-* origin、安全上下文、getUserMedia API 与相对资源解析。合成的目录外 HTML 在旧版可加载，当前返回 ERR_ACCESS_DENIED；当前目录范围约束符合已确认的内容隔离架构。
- 原整合删除的两个协议测试对应的 URL/路径/安全上下文能力，目前由 toolkit 的 tests/protocol.test.js 与问卷 tests/electron/iframe-resource-secure-context.test.js 承接；本次另以同一 Electron 运行时比较新旧媒体。尚未做全格式、大文件或 Linux 媒体验收。
- 用户选择方案 1：保留当前原生 file 协议与自定义协议目录约束，标记正常并关闭；未修改实现，不计入修复。整体仍 22/42，下一条第 36 条 P7。验证脚本及两版 JSON：C:\Users\haoluo2\AppData\Local\Temp\r13-protocol-review-1797842485461。首次探针把 Network.enable 放在创建渲染进程之前而超时，改为页面加载后启用调试器，再比较通过，属于测试时序问题。

2026-12-21 toolkit 0.1.3 集中发布与正式依赖验收（用户要求推代码、发布、验证）：

- @base-client/toolkit@0.1.3 已公开发布，官方与 npmmirror latest 均为 0.1.3；发布的是检查过的同一 tgz，shasum 为 c6a296f1c2efa7df1da91548825fe107644bbc14。首次非交互发布返回 EOTP，随后发起 npm 网页授权，用户完成后发布成功；registry 短时 404 后同步，未重复发布。
- 问卷、整合 package.json/lock 均正式依赖 toolkit ^0.1.3，实际安装 0.1.3、resolved 为官方 registry；两个安装目录的 61 个发布文件与验证 tgz 的安装副本逐字节一致，lock integrity 一致。frame 继续为 ^0.1.2 / 0.1.2，本轮没有重发 frame。
- 全量 toolkit 81 文件/723 用例、问卷 Jest 76 + node:test 58、整合默认 npm test 28 及三仓 lint 通过。首轮 toolkit fork 通道 EPIPE 导致不完整运行，单 worker 复跑全部通过；系统 Chrome/独立完整 Chromium 启动超时、Edge 管道失败，改用本机独立 Chromium headless shell 执行同一浏览器断言后全部 58 项通过，不修改产品或测试断言。
- R1：正式 toolkit 的 Windows/Linux 安装交接成功为 0、失败为 1，加上两宿主普通/全部关闭，共 8 个真实 Electron 22 隔离进程退出码及异步日志 flush 通过。安装器与日志调用使用测试替身，未运行真实安装器。
- R5：正式模块默认入口的真实 Electron/Service/preload/resource 协议，验证完整 Blob 后释放、失败读取清理、清理异常不影响返回、Blob 重读、拒绝任意路径，回归通过；未向后台上传。
- R7：远端最新 develop 4f0894b4 对照后，恢复 stop 只阻止后续文件、当前文件完成仍发 progress、不发 finish；移除解密/解压整体 30 秒限制，正式 toolkit 的 flushTimeoutMs=3000 只限制解析结束后的写入等待。真实业务 Service/preload/IPC + 本地 HTTP 验证当前下载不断开、完整落盘且第二个地址不请求；业务 getCodeZipEntry 延迟输入约 3.45 秒仍成功，写入完成延迟时约 3.04 秒返回 undefined，句柄与失败产物均已清理，无未处理异常。写入延迟为测试注入，不等同于真实慢磁盘。
- 两业务使用正式依赖的 Windows x64 test 环境 pack --dir 通过，实际编译宿主 app.asar、内置包、preload、页面、IPC 与启动页交接通过，编译页面已暴露 logger.releaseLog。探针使用独立 profile、隐藏显示、阻断外部 HTTP，不是线上后台、真实安装升级或 Linux 真机验收。
- 源码提交已推送：toolkit 743cfb1、frame 3beeae6、问卷 d9e846a8、整合 1803a26。正式依赖和发布记录随本轮收尾提交推送；frame 原有未跟踪 docs/plans 未纳入。
- 发布与验证材料：C:\Users\haoluo2\AppData\Local\Temp\base-client-release-0.1.3-1797840733205；隔离编译产物：E:/Temp/base-client-0.1.3-verify-1797841744708。原项目 app/dist 未覆盖。


2026-12-21 发布与正式依赖验收（用户明确要求“发布验证一下”）：

- `@base-client/toolkit@0.1.2` 和 `@base-client/frame@0.1.2` 已公开发布，官方及 npmmirror 的 latest 均为 0.1.2。发布包先执行全量测试/lint 和文件清单校验，再发布同一 tgz；官方 shasum 与本地发布包一致：toolkit `9e993efb1ee011309327eb7fd792c92afe102014`，frame `c78db5a9d4cd29174251f28d175c1c60b6540c0b`。两业务 package.json 均改为 toolkit/frame `^0.1.2`，lock 和实际 node_modules 均为 0.1.2，resolved 为官方 registry tgz；无本地源码回退。用户随后要求“提交”，本轮四仓已本地归档：问卷 `27aa7fea`、整合 `05c1d75`、toolkit `426210f`、frame `3beeae6`，均未推送。frame 原有未跟踪计划文件未纳入；本清单位于 Git 仓库外，提交汇总保存在此。
- 测试：toolkit 80 文件/714 用例，frame 59 套件/410 用例，问卷默认 npm test 73+47=120，整合默认 npm test 22，四仓 lint 均通过。Windows 默认并发初次报 spawn UNKNOWN，降低测试并发后完整执行；不改业务代码或测试默认命令。问卷关闭窗口测试原本在每次 isolateModules 时初始化真实文件日志，删除临时目录后仍有异步写入，导致默认 npm test 偶发退出 1；本次只给该关闭状态测试增加 Logger 替身，不隐藏业务断言，完整 npm test 已退出 0，独立日志行为测试保留。整合的旧默认隔离 runner 反序列化错误本次未复现，默认命令全 22 项通过，未改隔离设置。
- 正式 toolkit 的真实 Electron 22.3.1 验证：Q7 实际宿主入口/两阶段请求头/cookie；R2 跨两个进程的浏览器存储和 HTTP cache 清理、主进程 Store/资源/包保留；Q10 实际 asar 清理及 Windows 占用容错；下载取消/重试/进度隔离/未注册 Notice 容错；四路正常证书验证、描述文件停顿超时、具体页面 Service 调用 reject 与失败后继续响应均通过。测试未设置源码覆盖变量；R2 专用脚本显式指向已安装 toolkit 根，仅用于定位正式被测模块。
- 两业务已在同盘隔离目录用正式 frame/toolkit 执行 test 环境 Windows x64 `pack --dir`，更新包和 win-unpacked 均产出。真实编译的宿主 app.asar、内置包、preload、页面和 IPC 完成启动页选内置包 → 挂载业务包 → 主窗口渲染 → 关闭启动页；使用独立 appData/profile、隐藏显示和外部 HTTP 阻断，手动通过真实 update Service 驱动交接，不是线上更新配置/后台/实际安装升级测试。原业务 app/dist 未清理或覆盖。首次跨盘临时目录加 node_modules junction 导致 Less 相对字体路径异常，改到 E 盘隔离目录后正常，不为此改业务构建配置。
- 正式 frame 与两个实际 Windows 宿主 asar 验证配置 deb 包名记录、同名复用通过/异名拒绝及改名传播；另使用实际问卷更新包构造嵌套 zip，与实际整合首页包一同执行正式 stageResources，确认源 zip 保留、安装资源第一层 asar、额外分发 asax 字节保持。未进行真实 Linux deb 安装/升级。Q7/P3/Q10/P5/R2 按本轮对应契约与正式依赖验收关闭，整体 19/42；K23 为额外底座条目，已发布接入但不增加本表计数。
- 隔离产物/日志保留于 `E:/Temp/base-client-verify-9ebd083cca4f44a790bf1aacda04bb4d`，原始发布 tgz 保留于 `C:/Users/haoluo2/AppData/Local/Temp/base-client-release-3fbbcdbfe96549e1abf67ea3388b20ac`；均为验证材料，不是客户端生产发布。

- **第 1 条 Z1**：暂不改，记录待议（2026-12-02 用户定）。客户端管理后台的设计不合理，后续要大改，届时前后端一起讨论，并尽量兼容线上客户端。讨论时要带上的事实：
  - 线上客户端的请求标识：Windows / macOS 用 `eachinacoreframe`，Linux 用 `eachinacoreframe-linux-<arch>`（x64、arm64、loong64），后台按标识分别配置版本与安装包。
  - 现在的整合所有平台都用 `eachinacoreframe`，Linux 会拿到 Windows 的版本和 exe；大改落地前若要发 Linux 版，需要先处理。
  - 测试后台实测：`eachinacoreframe` 返回 1.5.0 + `.exe`；`-linux-x64`、`-linux-arm64`、`-linux-loong64` 分别返回 1.4.0 + 各自的 `.deb`。
  - Linux 测试时没发现，是因为模拟后台整个替换了版本号和地址，没用到 identification。
  - 建议方案：name 不变。整合主进程按 `process.arch` 生成标识（x64、arm64、loong64，`loongarch64` 也映射为 `loong64`），通过 app 能力的 `getIdentificationSync` 提供给页面，启动页和首页的请求改用它。
  - 选项：1 同意；2 改用打包参数 `__BC_BUILD__.arch`；3 暂不改；4 其他。
- **第 2 条 Q12（并入 Q8、Q9 与 vue / vue-router 版本）**：已完成，提交 `ddcbd528`（2026-12-02）。web 端单页面 + default.conf 只回落 .html；`public/update/<env>.json` 只留最新一条，构建输出 `wj/update/update.json`（线上独立客户端用的就是这份，独立包要发版时改这个 json）；恢复第一次导航拦截；vue 2.7.16、vue-router 3.6.5 + `vue$` 别名；单测 userData 改临时目录；删除 `cache/`。web 与客户端 dev:app 均已实测。
- 第 4 条 Q8、第 16 条 Q9：已并入第 2 条完成。
- **第 3 条 Q1**：已完成，对齐 develop（2026-12-02）：客户端改为 `${bizConfig.apiServer}/wjkx/display/index.html`，`console.log` 换成 `Logger.info`。
  - 记录待议（用户定）：交互式测评疑似自 2023-04 起停用——`scienceIframeEvent` 是唯一关闭 iframe 的地方，develop `07865978`（2023-04-06）起其 message 监听被注释、2024-03 `d7297ab8` 删除，iframe 打开后关不掉；线上 naeq.bnu.edu.cn 无 `/wjkx`（404），test 503。是否下线以后再定，本版不动。
- **第 5 条 Q2**：已完成，提交 56c750e8（2026-12-02），历史图片待用户在客户端上测。方案按用户意见修订为「接口定义给完整地址」：新增 `libs/interface/base.js`（file: 下前缀带 apiServer），四个接口定义改用 `apiPrefix` / `pagePrefix`；`ajax.js`、`update/ajax.js` 去掉 baseURL（`ajax.js` 配置恢复为 develop 原样，含无效的 `baseurl: ""`），删除 `utils.js` 的 `getApiBase`；`logUtil.js` 忽略列表改引用接口常量（develop 是用同一个 `context.api` 拼）。排查多余拼接：只有 logUtil 一处。发现 `catchOssImage` 在 develop 和现在都没有调用方（死代码），Q2 实际只影响 `richHtmlUtil.js:68` 的历史图片。
  - 整合客户端加载问卷实测（用户要求）：devServer 方式页面 `http://localhost:8023/index.html`，请求为 `http://localhost:8023/wj/api/...` 经问卷 devServer 转发；file 方式（.asax）页面 `file:///.../pkg-copies/...`，请求为 `https://test.liyunedu.cn/wj/api/...`；两种都进入登录页、验证码正常、日志脱敏正常。整合 `.env` 已还原。
  - 实测：web（nginx）请求为同域相对地址、验证码正常；打包客户端（pack --dir --env test）请求均为 `https://test.liyunedu.cn/wj/api/...`、启动检查完成、日志中验证码返回值为 ignored；dev:app 为相对地址经转发、正常。单测全过。历史图片需用户在客户端打开带历史图片的题本验证。
- **第 6 条 P2**：不改（2026-12-02 用户定）。这次是大版本更新，develop 主进程接触不到新格式更新包，线上客户端在启动页下载新安装包重新安装；版本号在发布时提升第一或第二段。
- **第 7 条 Q5**：已完成，提交 1e344d64（2026-12-02）：低分辨率提示 onOk 先 `window.onbeforeunload = null` 再 quit，不加 on-quit-app（与 develop 一致）。实测：dev:app 中注入 examFlow 同款 beforeunload、主进程 emit display-metrics-changed（1024×600），改前点确定触发 will-prevent-unload 且窗口仍在，改后进程退出、日志有「[退出] 日志 flush」。
- **R14 补充（2026-12-02，用户要求先记上）**：快捷命令缺失与旧式参数静默忽略已并入 R14，拟补命令：`pack:win-ia32`/`pack:win-x64`/`pack:win`/`pack:linux-x64`/`pack:linux-arm64`/`pack:linux-loong64`(→ --arch loongarch64)/`pack:mac`/`portable:win-ia32`(→ --dir)/`pack:child`(→ pack:pkg)，均转调 `npm run pack -- ...` 以触发 postpack；`installer` 带默认目标；`pack:linux` 不补（dist 清空），记 frame 优化项。到 R14 时再定。
- **第 8 条 Q4**：已完成，提交 ae9fa559（2026-12-03，用户选 1）。用户先用改前测试包确认登录页可直接关闭。改法：app capability 加 `quitting` 标记（quit / relaunch 先置位，只置位不复位）+ `isQuitting()`；`win/index.js` 的 close 除 isQuitting 或 `webContents.isCrashed()` 外一律 preventDefault 并记日志。不用 before-quit 置位（Cmd+Q 会绕过确认）。只置位不复位已改为取消时复位，见下。实测（pack --dir --env test，SC_CLOSE 模拟 Alt+F4/任务栏）：登录页拦下；清 beforeunload 后 relaunch、quit 正常退出并 flush；页面 beforeunload 取消 quit 后再次 quit 可退出；渲染进程 Page.crash 后放行关闭。已重新打 test 安装包给用户验证。
  - 系统关机/注销时的关闭拦截：不处理（2026-12-03 用户定）。
  - 退出被 beforeunload 取消后复位标记（监听 will-prevent-unload）：用户同意，已完成（2026-12-03）。实测：quit 被 beforeunload 取消后日志「恢复关闭拦截」，清掉 beforeunload 后 SC_CLOSE 仍被拦下，再 quit 正常退出。
- **第 9 条 Z2**：已完成（2026-12-18，用户选 1：完整修复；toolkit 0.1.1 已发布到 npm）。
  - 取证：两分支的断网分支都把 `loadingData` 误写为 `downloadError`；develop 靠 axios 真正取消后进入 catch 显示失败，迁移后只设 cancelled 且成功/失败回调均直接返回，导致一直加载。抽取原始方法已复现；这里的取消由 offline 事件触发，没有页面取消下载按钮。
  - toolkit：`pkg.download` 新增可选 AbortSignal，取消本次底层下载，等文件流关闭后清理临时文件；已取消的 signal 不发请求；传输结束但尚未晋升时取消也不落正式包；结束后移除监听；正常取消记 INFO，不记 ERROR，其他并行下载不受影响。版本已准备为 0.1.1。
  - 整合：断网立即显示加载失败；新增主进程 `cancelPkgDownload` 并等请求/清理结束；重试等旧任务结束；隔离旧进度、旧成功/失败回调及旧 finally。只改首页包小版本下载，大版本下载并发问题 Z3 仍留到该条处理。
  - 验证：toolkit 全量 76 文件、662 用例通过，新增并行隔离用例后包模块 28 用例通过；整合 3 个回归用例及双方 lint 通过。Electron 22 隐藏测试页使用真实 Service/Notice/preload、net.request、本地 HTTP 和真实 asar，验证 offline 后失败状态、请求真正断开、临时文件清空、无旧启动，重试校验包并仅启动一次；不是完整业务页面的人工断网实测。本地 npm tgz 安装后重复 Electron 验证通过，Windows x64 `pack --dir --env test` 通过。
  - 发布：经用户明确同意，将本地验证过的 toolkit 0.1.1 tgz 发布到官方 npm，latest=0.1.1，registry 中 dist.integrity 与本地 tgz 和整合锁文件完全一致。整合依赖已改为 ^0.1.1，发布后通过官方 registry 执行 npm install，并再次通过 npm test 和 npm run test:electron。首次发布命令返回成功后 npm 异步处理中，短时查询 404，等待后已能查到；不需要重复授权或重复发布。代码后续按用户要求本地提交：整合 312e37a，toolkit f35c8c0（含尚未发布的 Notice 修复），未推送。
- **第 10 条 Z4**：已完成（2026-12-18，用户同意按收敛方案处理整合，作为安全冗余与迁移对齐；已提交 312e37a，本次未发布）。
  - 最终范围：正式运行在 startClient 中先判断大版本，不一致直接进入安装包下载，一致才按线上目标版本选首页包；立即启动分支 return this.startClient()，将 Promise 拒绝接回已有 networkError 与重试界面。整合 update 新增只读 isHostDev 能力，以主进程宿主运行时判断开发模式；devServer/file 仍直接进入，开发 semver 分流及主进程拒绝安装的规则保留。启动窗口入口、显示版本号、小版本下载链路不变；定时分支历史漏接未顺带修复。
  - 验证：新增 8 个 Z4 回归用例，连同 Z2 共 11 个通过；lint 与 git diff --check 通过。Electron 22 真实 Service/Notice/preload 验证新宿主运行方式接口、大版本不调用选包、同大版本加载真实已下载首页包；大版本入口仅记录，不执行真实安装。正式安装的 toolkit 0.1.1 与本地待发布源码两种模式均通过，后者额外通过未注册 Notice 下载回归。问卷无代码变动，整合正式依赖仍为 toolkit ^0.1.1，未发 npm。
  - 完成后进度：整体 9/42，严重 3/4，高 5/10，中高 1/2，中 0/11，中低 0/8，低 0/6。以下保留讨论与取证过程，最终结果以上述范围为准。
  - 2026-12-18 按用户重申的对齐原则复核，尚未修改业务代码、尚未决定方案：develop 的立即启动分支中，同步选包异常会进入配置请求链的 catch，显示既有 networkError；延时分支的同步异常原本就漏接。迁移后 startClient 改为 async，立即分支也未返回 Promise，新增了异常无法进入原 catch 的退化；延时分支继续存在原问题。
  - 已用当前页面实际方法与已安装 toolkit 的选包逻辑，模拟 Packages 目录被同名文件占用，确认立即、延时两分支均拒绝并保持 startingUp。该复现只能证明当前异常路径，不能据此把两分支都归为迁移新增问题。
  - 场景复核：正常安装、包正确、目录可读写时选包预期成功；缺少对应版本返回 null 并下载，不算异常；扫描时单个包描述读取失败会被捕获并跳过。生产选包拒绝主要涉及目录访问/I/O 异常、命中包的描述缺少 main/renderer 等必需字段；调试另有 devServer 不可达、file 指定包不存在等情况。没有证据表明正常用户流程会频繁触发。上述 EEXIST 为人为构造的异常注入，且完整应用的路径初始化也可能更早拒绝同样的目录冲突，不能当作完整客户端正常操作复现。本条原标「高」缺少实际发生条件与频率支撑，待用户判断，暂未调整排序或统计。
  - 撤回上一轮默认新增可重试启动失败提示、统一捕获两个分支的建议：其中包含旧问题修复和交互变更，未证明符合本版例外条件。收窄建议为只在立即启动分支 return this.startClient()，接回已有 Promise 链和 networkError 表现；延时分支旧问题另记。该建议未实施，本轮暂留待议。
  - 重新核对启动顺序：develop 先比较宿主与线上版本的前两段，不一致直接下载大版本安装包，不执行 getLocalPkg；一致才按线上前三段找本地包，没有则下载小版本。当前先 await getPkg(线上前三段)，开发来源 devServer/file 直接进入，其余再判断大版本。因此在正式运行中，选包异常也会挡住原本无需选包就能进入的大版本下载，这是独立于 catch 的迁移顺序差异，尚未决定是否修改。
  - develop 找到目标包后另与 realVersion 比较，不同则记录版本并重启，相同则直接进入；这不是决定是否下载的条件。当前通过 toolkit 直接挂载目标包，无此重启比较；initLocalVersion 不传版本取得的最新包只用于显示，不决定 startClient 的下载与选包。
  - 启动页来源核对：frame 的正常 pack 流水线先生成自身更新包，再由 stageResources 强制复制为 resources/packages/<name>-<env>-v<version>.asar，随安装包分发；现有整合 Windows 产物中已确认含 eachinacoreframe-test-v1.5.0.asar。正常构建安装应以内置自身包必然存在为前提，不把“内置包缺失再从下载目录找”视为正常业务。当前 openUpdateWindow 却调用通用 pkg.get(宿主版本)，连下载目录也扫描；应区分固定内置启动页的定位和配置获取后按目标版本选择首页包。用户正在讨论流程问题，尚未授权修改。
  - 约定溯源（2026-12-18 用户要求）：最早找到 frame 2026-11-17 提交 ae573a2 的 docs/pkg-contract.md:19，原文“宿主自己的页面（如启动/升级页）从内置包中加载，随宿主版本发布”；整合同日 d2ee39e 的 docs/基座设计.md:30、39 和 getBuiltinHomePkg 实现已有同一口径。toolkit 2026-11-20 e0588ca 在 pkg-source.md §5.4 明确写出 pkg.get(自身包名,{env,version:宿主版本})、同版本内置优先，整合 42bd878 同日接入。2026-11-25 c07429c/P14 记录用户决定热更新不重启、显示最新本地包版本，并重申页面逻辑仍只随大版本更新。现有证据是设计、实现与决策摘要，未找到当时原始用户对话，不能据提交作者或设计稿声称用户哪天明确逐字批准了固定来源。
  - 更正上一轮判断：2026-11-20 的历史设计明确使用通用 pkg.get(宿主版本)，所以“用了通用选包”本身不能判为违约或业务退化。严格限制只读内置目录属于进一步收紧实现，需要单独论证与决定；当前已确认的顺序差异仍是 startClient 在大版本判断前读取首页包。不能把严格内置读取直接打包为 Z4 的既定修复。
  - 2026-12-18 用户确认并要求记录启动页使用随客户端安装版本的决策依据：首要原因是启动页本身负责获取线上更新配置，若也要求其代码与线上目标版本一致，就必须先知道线上版本才能确定入口，反而无法先显示启动页开展更新检查。另有启动页与宿主下载/安装接口配套、更新入口与目标业务包分开的考虑；接受启动页逻辑只能随重新安装更新的代价，显示的版本号仍可取本地最新业务包版本。详细依据已补到 toolkit docs/design/pkg-source.md §5.4。此确认不等同于授权修改加载实现、严格限定只读内置目录，或修复 Z4/Z3。
  - 继续 Z4 后的收敛建议（待用户选择，未实施）：① 正式运行的 startClient 先判断大版本，不一致直接下载安装包，一致再按线上目标版本找首页包，有则加载、无则下载小版本；保留开发调试 devServer/file 的指定来源规则，运行方式判断以宿主 isHostDev 为依据，不用被加载包的 isPkgDev 代替。② getUpdateConfig 的立即启动分支 return this.startClient()，让迁移后的 Promise 拒绝接回 develop 已有的 networkError 与重试表现。延时分支的历史漏接暂记，不顺带新增统一错误界面。启动窗口的 openUpdateWindow 及用于显示本地版本的 initLocalVersion 均维持现有约定；这两处取包与用于启动主窗口的目标版本选包分开理解。
- **第 11 条 Z3**：已完成（2026-12-18，用户确认 toolkit 已支持取消、进度隔离由整合接入后要求继续实施；已提交 312e37a，本次未发布）。
  - 最终范围：整合主进程单独跟踪安装包任务，新增 cancelInstallerDownload，调用 toolkit 已有 task.cancel 并等待任务及清理结束；重试自动取消并等旧任务，被替代的排队任务不发请求。只允许当前且未取消的任务推送进度/完成/失败与写入 stagedInstallerPath；取消落在底层完整落盘交接时删除本次被取消文件，不改成功安装包的既有保留策略。正常取消记 INFO。页面真正调用取消接口，并以本次取消函数身份隔离旧 then/catch/finally；原有失败界面、重试、安装和开发调试限制保留。未改 toolkit、未变更正式依赖。
  - 验证：新增 8 个 Z3 回归用例，合计 19 个通过；lint 通过。新增 npm run test:electron:installer，在 Electron 22 下使用真实 Service/Notice/preload、net.request、本地 HTTP 和真实文件验证请求关闭、取消文件清理、立即重试最多一个底层任务、只交付当前完整文件、普通失败后重试及旧待安装路径失效；安装调用替换为记录，不执行真实安装，也未修改系统网络。原 Z2/Z4 Electron 回归再次通过；默认使用已安装 toolkit 0.1.1，未发布 Notice 回归按约定显式跳过。
  - 完成后进度：整体 10/42，严重 3/4，高 6/10，中高 1/2，中 0/11，中低 0/8，低 0/6。以下保留修复前取证与建议，最终状态以上述结果为准。
  - develop 大版本下载把 axios CancelToken 的取消函数交给页面，offline 时真正中止请求；当前页面的 cancel 只设置 cancelled 标记，主进程未调用已有下载任务的 task.cancel()，重试会另起下载。
  - 更正原清单：主进程每次使用带 randomUUID 的独立安装包文件名，不是两个任务写同一个目标文件。旧页面成功回调有 cancelled 检查，不会仅因旧下载成功就自动安装。
  - 验证：执行当前实际页面方法、主进程 capability 及已安装 toolkit 下载逻辑，以 Node HTTP 传输适配器和本地服务器控制响应，注入页面 offline 后重试。结果：显示 downloadError，但 task.cancel 调用数为 0，旧连接仍在、新旧两个请求并存，旧任务仍发出 50% 进度；两个落盘路径不同，旧任务完成不触发页面安装，新任务完成触发一次。对照执行 develop 实际大版本下载方法，调用其取消函数后服务器确认旧连接已关闭，页面显示 downloadError。未修改系统网络，未运行真实安装程序，也不是完整客户端的人工断网实测。
  - 影响条件：offline 后旧请求尚未退出就重试；可能重复传输、保留多份安装包，并把旧进度混入新下载。主进程共用 stagedInstallerPath，旧完成还可改写待安装路径，实际是否误选取决于完成与 IPC 时序，未实测证明。
  - 建议范围：只在整合接入层保留启动页安装包任务，取消时调用底层已有 task.cancel() 并等待结束/清理；重试前收尾旧任务、隔离旧进度和结果。恢复 develop 的真实取消语义，不改 UI、下载选择规则或其他业务；无需修改或发布 toolkit。待用户决定后实施。
- **第 12 条 Z5**：正常，已确认不改（2026-12-18 用户定；不计入已修复）。
  - 用户明确确认复用主窗口是新架构的既定行为。页面入口加载失败确有可能，但 develop 同样没有处理，因此本次迁移不增加恢复机制；如需优化，属于后续事项，不在此次范围内。本条关闭，不作为本次迁移待修复项。
  - 本条未修改代码。以下保留取证与讨论过程，最终决定以上述用户结论为准。
  - 当前链路：首页 enterChild 调 childApp.enter，主进程取包/下载并删除其他版本后进入 childHost.enterPkg；先 host.mount、记录 current，再 await 主窗口 loadURL。选包、下载或挂载阶段失败而首页仍存在时，首页已有 catch 能显示加载失败弹框；真正导航失败时，首页执行上下文可能已被替换，原 catch 无法再显示弹框，且没有卸载子应用/回到首页的逻辑。
  - 真实 Electron 22 取证：使用实际 childHost、真实 toolkit createHost/Service/Notice/preload，加载正常测试首页，再通过 Service 进入 main 入口有效但 renderer 文件缺失的测试包。主进程收到 ERR_FILE_NOT_FOUND，窗口 URL 已变为缺失页面、正文为空，首页标记和 catch 标记均消失，子应用仍在 mounted 中，close 被业务同款处理拦截。仅在临时目录模拟加载失败，未改业务包/系统网络；不是完整问卷人工操作实测。
  - develop 复核：子应用自建窗口，Client.run 的同步 try/catch 不等待页面 loadURL；frame-load-client-eventjs 在 runApp 后返回 true，首页随后 destroy。并无统一的异步页面失败恢复逻辑；以问卷为例，develop 主窗口也 preventDefault 拦截 close。不能声称 develop 页面失败后能够返回首页或显示重新加载提示。
  - 修正原定性：目前确认“现有导航失败时会白屏、未回滚”，但旧版也缺失这一类页面失败恢复；原表直接定为迁移退化依据不足。触发是页面文件/入口损坏或页面地址不可达，不等同于页面内普通业务接口失败，也不包括页面已加载后业务脚本自身报错。
  - 按业务对齐原则的建议（待用户决定）：本轮暂不改，记录为既有异常恢复问题在单窗口架构下的表现；若用户认为需要作为重大问题/架构适配例外处理，再单独决定失败后卸载子应用、恢复首页与提示方案。不能简单只给原 catch 补提示；首页重新加载还有单应用自动进入规则，需避免形成失败后反复自动进入的循环。
- **第 13 条 Q3**：已完成（2026-12-18，用户选 1；已提交 96def822，本次未发布）。
  - 实施范围：问卷 guideCom.vue 的 mapState 增加 networkInterfaces，loadIframe 改读 this.networkInterfaces || ''；沿用 App.vue created 已同步获取并写入 Vuex 的 MAC，不恢复 window 全局字段、不改变原 postMessage 协议，未改交互测评是否停用或 iframe 关闭监听等业务。
  - 验证：执行组件实际 Vuex 映射与 loadIframe 方法，确认多 MAC 列表、获取失败占位字符串 'not get mac address'、web 空值均按原格式传递，旧 window 值不再影响结果，token/问卷/结果/任务标识及目标 origin 不变。npm test 退出码 0，6 个 Jest 套件共 35 用例、渲染侧 34 用例通过；Jest 收尾有日志流销毁/临时目录清理警告，未在本条扩展修复。现有 ESLint 配置不覆盖 .vue（直接检查会明确 ignored），本组件脚本已通过解析和实际方法执行；未声称其通过 Vue ESLint 或线上交互测评端到端验证。
  - 完成后进度：整体 11/42，严重 3/4，高 7/10，中高 1/2，中 0/11，中低 0/8，低 0/6。以下保留修复前取证与建议，最终状态以上述结果为准。
  - develop：preload 的 setNetworkInterfaces 从 os.networkInterfaces 收集非空、非全零 MAC，写 window.networkInterfaces，失败写 'not get mac address'；guideCom.loadIframe 从该 window 字段取值，经 type:'loaded' 的 postMessage 发送 data.networkInterfaces。
  - 当前：preload 只装配 Service/Notice，不再写 window.networkInterfaces；App.vue created 已同步调用 env.getMacSync 并写入 Vuex state.networkInterfaces，登录/作答等页面已从 store 取值，guideCom 却仍读取旧 window 字段，且 mapState 中没有映射 networkInterfaces。
  - 验证：抽取 develop 与当前实际 loadIframe 方法，用相同问卷/结果/任务标识与模拟 MAC 执行。develop 在 window 字段存在时发出模拟 MAC；当前即使 store 中有相同 MAC 也发空字符串，其他标识字段一致。仅验证发送方法，不依赖线上交互测评服务或完整客户端页面。
  - 建议最小对齐：guideCom 的 mapState 增加 networkInterfaces，loadIframe 改读 this.networkInterfaces || ''，复用已有同步取得的 MAC 与失败占位字符串；不恢复旧 window 全局字段、不新增调用 toolkit、不调整 postMessage 字段或业务协议。交互测评是否停用、iframe message 关闭监听缺失仍按 Q1 的既有决定后续另议，本条不扩展处理。
- **第 14 条 Q6**：已完成（2026-12-18 用户同意方案 1；本次未发布）。
  - 实施范围：仅修改问卷宿主三个文件。main/index.js 在 ready 前恢复 disable-gpu；主窗口与启动窗口恢复 webSecurity:false、allowRunningInsecureContent:true、safeDialogs:true 及原中文提示、simpleFullscreen:true、仅 macOS 的 transparent。保留 nodeIntegration:false/contextIsolation:true、当前证书放行策略与此前 Linux 沙箱启动决定；未修改 toolkit/frame 实现或依赖。
  - 验证：npm test 退出码 0，35 个主进程用例、34 个渲染用例通过；npm run lint、npm run test:electron 与 git diff --check 通过。日志测试收尾仍有此前记录的流销毁/目录清理警告，本条未扩展修复。临时 Electron 22.3.1 实验执行实际入口的 ready 前配置片段、两窗口实际 getWindowOptions（共享信息/布局与父类使用测试替身），把结果用于真实隐藏 BrowserWindow（仅关闭全屏/显示并替换为探针 preload）：确认 GPU 合成为 disabled_software、contextIsolation 生效、Node 未暴露；iframe-resource 顶层页面无 CORS fetch/canvas 读取通过，嵌套 iframe 的 secure context 和 getUserMedia API 仍存在。没有实际请求麦克风录音权限，也未模拟原生连续弹窗；macOS 透明/全屏表现待目标平台实测。
  - 补测纠正：之前“iframe-resource 页面 false 时通过”仅指顶层加载，不能推广到真实嵌套 iframe。补测发现嵌套 iframe 即使主窗口 webSecurity:false，仍限制无 CORS fetch/跨域 canvas；有 CORS 授权的响应可读取。进一步从 origin/develop 抽取两窗口配置，执行旧版真实协议模块（仅 AES 依赖替身，临时明文文件不走解密；不加载业务 preload）并使用独立 persist session，主窗口与启动窗口均复现“无 CORS fetch 失败、带授权响应成功”。因此不是本次迁移新增的嵌套跨域问题，不追加全局开关或改交互题协议。
  - 完成后进度：整体 12/42，严重 3/4，高 8/10，中高 1/2，中 0/11，中低 0/8，低 0/6。以下保留实施前取证与建议，最终结果以上述范围为准。
  - GPU：develop 在 app ready 前 appendSwitch('--disable-gpu')，当前问卷无禁用设置，整合仍禁用。真实 Electron 22.3.1 临时进程确认旧写法会规范化为 disable-gpu，GPU 合成/光栅化为软件模式；无开关时本机为 enabled。不是旧写法无效，也不能据此断言当前已发生黑屏或渲染故障。
  - 窗口网络策略（实施前）：develop 的主窗口、启动窗口均设置 webSecurity:false、allowRunningInsecureContent:true；迁移后的问卷均使用默认 true/false，toolkit BaseWindow 没有补齐；整合两窗口仍保留旧策略。临时隐藏窗口保留新架构的 contextIsolation:true、nodeIntegration:false，使用真实 toolkit 协议处理器及本地无 CORS HTTP 服务：iframe-resource 作为顶层页面加载时，在 webSecurity:true 下 fetch 失败、跨域图片 canvas 读取报 SecurityError，false 时均成功（嵌套页面见上方补测纠正）；HTTP 页面的跨域 fetch 同样有差异。file 页面在两种配置下的本次 fetch/canvas 及 resource:// fetch 均成功，故撤回原清单对 file 跨域一概受限的表述。该实验没有复现具体线上题本故障。
  - 其他窗口表现：两窗口均漏了 develop 的 safeDialogs:true 及“是否继续显示弹窗提示？”；主要页面使用 Vue Modal，但 ajaxError 仍有原生 alert 兜底。主窗口的 simpleFullscreen:true 和两窗口 transparent:process.platform==='darwin' 也未保留（develop 启动窗口也设 simpleFullscreen:true，但自身 fullscreen:false）；涉及 macOS 的实际视觉/全屏表现未在 Windows 验证。
  - 不重复处理的部分：证书错误已由当前 defaultSession.setCertificateVerifyProc 失败放行接管，不能因缺少 ignore-certificate-errors 就判为遗漏，本轮不主张叠加旧开关；no-sandbox 依据此前 F7-S5/F15 决定由 frame 的 Linux executableArgs 桌面启动参数提供，不恢复进程 appendSwitch。nodeIntegration:false/contextIsolation:true 属于既定 Service/bridge 架构，不回退。
  - 原建议（用户已同意，已实施）：按业务对齐原则恢复问卷宿主禁用 GPU、两窗口的 webSecurity:false/allowRunningInsecureContent:true、safeDialogs 与原提示，以及旧 macOS 窗口选项；只补业务侧策略，不改 toolkit 默认策略、不增加异常恢复或其他优化。macOS 尚待目标平台验证。
- **第 15 条 Q7**：公共能力与问卷接入源码已实现、本地验证通过，待 toolkit 集中发布后更新正式依赖验收（2026-12-18，用户确认“宿主传入 Session，toolkit 管理”；本次未发布、未提交）。
  - 最终授权范围：公共能力放 toolkit，只开放 HTTP(S) 服务根地址列表 urls。宿主传入 Electron Session，WeakMap 按 Session 复用一份管理器、内存罐和两个监听；重复安装同地址集返回同实例，不重置阶段/cookie。enterMain 在内部切换固定阶段，dispose 解除独占监听并清罐，不清浏览器存储、不销毁 Session。不同 Session 互相隔离，没有其他 cookie/请求头策略配置项。
  - 实施：toolkit 新增 main/libs/requestPolicy.js、cookie@0.3.1（与 develop 一致）、16 个针对性测试、设计/使用文档并重新生成宿主子包表。问卷替换 setupRefererPolicy，ready 后传入 defaultSession 与 bizConfig.requestUrls，在实际主窗口工厂中创建窗口前 enterMain。按用户后续修正，地址只从当前环境的 BC_API_SERVER 读取，移除旧 hostMap 各环境的硬编码根地址，不把 CDN/OSS 地址并入业务 cookie 范围。启动阶段为全请求补 Referer，主阶段仅配置范围内按旧 cookie/Origin/Referer 规则处理。现有 token、页面隔离、启动清 cookie、整合业务代码与 R10 均未修改。
  - 验证：toolkit 全量 78 文件、694 用例通过，两项目 lint 通过，问卷 npm test 退出码 0（35 个主进程用例、34 个渲染用例，已有日志收尾警告仍在）。新增 npm run test:electron:request-policy：用 BC_TEST_TOOLKIT_ROOT 指向待发布源码，真实 Electron 22.3.1 Session、BrowserWindow、本地 HTTP 执行实际宿主入口和两窗口配置，包/IPC/日志/窗口显示等使用测试替身；验证启动页范围外 Referer、主窗口首次请求已切策略、启动阶段不积累手工 cookie、主阶段真实 cookie 收发、同 session 复用、地址外不改写、不同 session 隔离、启动窗口销毁后继续复用、dispose 移除效果、页面隔离与未暴露 Node。已有 iframe-resource Electron 测试通过；npm pack --dry-run 确认新模块及宿主表进入包。这不是完整业务登录/提交端到端验证。
  - 发布依赖条件：toolkit 源码继续积累在未发布的 0.1.2，问卷正式依赖仍为 ^0.1.0、实际安装为 0.1.0。旧版本没有新接口，当前新宿主入口不能搭配它正常运行；待用户要求集中发布后，提升业务依赖下限、更新锁文件/安装依赖并复验正常启动，不能用本地源码测试通过冒充正式依赖已接入。本条暂不计入完成，整体仍为 12/42，严重 3/4、高 8/10、中高 1/2、中 0/11、中低 0/8、低 0/6。以下保留实施前取证与讨论。
  - 用户审阅配置后明确要求仅当前环境、地址从 env 取且不在业务代码写死：已改 requestUrls 为 [process.env.BC_API_SERVER].filter(Boolean)。四份实际 env（dev/test/net/prod）执行真实 bizConfig 均只得到各自 API 地址；Electron 接入回归也改为执行真实 bizConfig 并注入当前测试 env，验证其他服务地址不再注入 cookie/Origin/Referer，通过；lint 和 diff --check 通过。此授权覆盖旧版全环境地址范围，启动阶段与其余处理行为仍按已确认方案。
  - develop 分阶段：启动窗口只注册不带 URL 过滤的 onBeforeSendHeaders，给请求补 Referer=details.url，不主动收发手工 cookie，也不改 Origin；创建主窗口后，同一 session 的该监听被主窗口替换，仅对原 hostMap 的服务地址生效，发送 hostname 对应的 global.wjCookie 并将 Origin/Referer 都设为完整请求 URL，onHeadersReceived 从 Set-Cookie 合并 cookie 罐。原四个环境地址中 net/release 同为 naeq.bnu.edu.cn，并非四个独立域名。主窗口阶段不再为 OSS 请求统一补 Referer。
  - 当前问卷宿主在首个窗口前安装唯一 Referer 监听，只有当前 bizConfig.apiServer 匹配，主窗口交接后不切换规则；未配置手工 cookie 罐与 Origin 改写。启动时 await 清除 defaultSession cookies，继续保留；不恢复随机 partition，跨启动其他 session 数据留给 R2 确认。问卷作为整合的包运行时不执行自身宿主入口，使用整合既有 cookie 模块，包不应另占 session 监听。整合当前把 cookie/Origin 规则也用于启动页，属于 R10，不应把它直接复制为问卷的启动页行为。
  - 真实 Electron 22.3.1 本地 HTTP 取证：从 develop 抽取两窗口实际处理方法（配置、日志等使用替身），从当前入口提取实际 setupRefererPolicy，使用临时 profile、file 页面、与 Q6 一致的 webSecurity:false/contextIsolation:true/nodeIntegration:false，POST fetch(credentials:include) 并由本地服务回显请求头。旧启动阶段给当前 API、另一个旧范围 API 和 OSS 模拟地址都补 Referer；旧主窗口阶段仅前两者有手工 Cookie/Origin/Referer；当前两阶段都只有当前 API 的 Referer。Authorization 测试头均未改变。Origin 未手工改写时本次服务端实际收到的是缺失，不能笼统写成一定为 null。
  - cookie 取证：本地接口依次返回无 SameSite、Lax、Strict、None（不带 Secure）的 HttpOnly cookie，旧主窗口实际处理方法均收集并在下一次请求发出；当前在本次 file→HTTP 场景均未存储/发出。实验还复现旧解析器将 Path/SameSite 等属性混入 Cookie 的原有问题，本条不顺便修复解析器、过期删除或旧 clear-cookie-main 使用 .hostname 的笔误。此实验只能证明兼容能力差异，不代表线上服务依赖这些 cookie。
  - 业务限制：两版 ajax 都使用 sessionStorage 中的 Authorization token；当前登录验证码明确通过响应 data.uuid 与提交 uuid 关联，不能仅由“丢 cookie”推断验证码或登录必坏。只读测试后台 /wj/api/sys/date（有/无手工 Origin）均 200 且 JSON 字节数一致；/wj/api/sys/captcha.jpg 返回 JSON，两接口本次均不含 Set-Cookie。未执行真实登录、匿名提交或所有后台接口，不能据此证明全业务均不需要 cookie/Origin。
  - 建议方案 1：以问卷宿主的独立网络策略模块恢复旧行为，内存 cookie 罐随进程重置；严格区分启动页与主窗口阶段，主窗口按旧服务地址范围处理 Cookie/Origin/Referer，启动阶段按旧方式补 Referer。复用现有 startup→main 交接点切换，维持单个 session listener；不恢复 Node preload/global 共享，不改 toolkit 默认或整合宿主策略，不修旧 cookie 解析问题，不改变 token、登录/验证码 UI、跨启动其他存储。方案 2：保留当前策略，明确接受上述差异；待用户选择后再实施。
  - 2026-12-18 用户追问公共性与统一方案：旧版是在窗口类中注册 session.webRequest 拦截，并非 BrowserWindow 配置字段；Electron 22.3.1 WebRequest 文档明确同一事件仅最后注册的 listener 生效。已核查 toolkit 源码、exports、设计文档及 bake 来源窗口：toolkit 目前没有统一 cookie/请求策略能力，bake 仍是窗口内重复实现，整合也有业务侧独立实现。修订建议为在 toolkit 提供显式启用、按 session 管理的公共请求策略能力（统一监听、规则切换、cookie 兼容能力），由宿主提供地址范围、请求头取值、cookie 模式和阶段；不设所有客户端默认放行/伪造头的隐式策略。BaseWindow 可在 loadURL 前衔接注册，但共享 session 的管理器只安装一份。问卷按本条恢复旧阶段规则，整合若改用同一能力需保持现有表现，R10 不提前修改。该方案仍在讨论，用户尚未批准修改 toolkit 或发布。
- **第 17 条 P1**：不恢复，保留当前默认安装流程（2026-12-18 用户判断该历史补丁现在已不需要；本条关闭、不计入已修复）。
  - 决策依据：只能确认旧命令可执行注册表删除，没有当年诡异 bug 的复现与修复因果证据，不能因旧代码存在就推定现在必须恢复。用户接受本条条件性差异，本轮不补该动作；未修改 frame/业务实现，也未执行注册表或安装操作。整体仍 12/42，各优先级分母与已修复数不变。
  - 撤回此前“项目开关 + frame 条件生成”的方案：用户明确认为即使今后恢复，也直接在 frame NSIS 模板生成通用命令，不增加配置项或 JS 透传。NSIS 已有 APP_ID/APP_GUID/UNINSTALL_REGISTRY_KEY；当前问卷 appId=nsis.guid，但通用卸载键不总等于 appId，直接用现成 UNINSTALL_REGISTRY_KEY 即可准确指向实际卸载项。上述仅为未来实现原则，本次不恢复代码。以下保留取证与原建议。
  - develop 的 builderClient/shell/win-installer.nsh 存在 customInit，执行 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.eachina.questionaire"；旧 package.json 的 nsis.include 确实引用该文件，guid 固定 com.eachina.questionaire、perMachine:true。此处没有占位符，不能套用 bake 的 {{GUID}} 无效理由。动作删除的是安装进程 HKCU 下该卸载注册表项，不是直接卸载文件或删除 HKLM 项。
  - 当前问卷 nsis.guid 仍为同一值，frame 默认仍 perMachine:true，生成的 win-installer.nsh 已无 customInit。进一步核查 frame 历史 dd554f7（2026-11-17）：移除前是有效的 ${APP_GUID} 通用实现，也不是 {{GUID}}；因此 bake-feature-inventory 对来源项目的理由不能直接作为问卷删除该行为的依据。
  - 实际调用链：electron-builder installer.nsi 在 .onInit 先设注册表视图、initMultiUser，再调用 customInit，发生在正式安装 section 前；installSection.nsh 的 all-users 安装先卸载 SHELL_CONTEXT（本项目为 HKLM）的旧版，再尝试 HKEY_CURRENT_USER。旧版已先删 HKCU 卸载项，后者通常查不到；当前会查到并处理它。
  - 条件与后果：没有同名 HKCU 项时，该删除动作本来无事可做；常规的全用户 HKLM 升级流程没有因本条改变。若存在有效 HKCU 卸载记录，当前会尝试调用其旧卸载程序，旧版跳过；若记录中的卸载程序缺失，默认处理只记无法启动并继续，不能说必然安装失败；若实际运行的卸载程序持续返回非零，经过重试后的结果可能使安装退出。没有复现实际用户机器故障，未执行安装/卸载或修改注册表。
  - 按业务对齐原则建议方案 1：恢复问卷旧版 customInit 的 HKCU 清理行为，由 frame 提供窄范围的可选能力，使用当前 nsis.guid 对应的卸载项，不写死问卷 GUID；仅问卷显式启用，frame 默认与整合保持现状，不趁机改清理时机、旧版文件/数据处理或扩大注册表范围。方案 2：保留当前默认卸载流程，明确接受这处条件性行为差异。等待用户选择，尚未修改 frame/业务实现。

- **第 18 条 P3：源码已对齐，待 frame 集中发布接入**（2026-12-18 用户补充业务背景，明确撤回 K13 的 deb 改名方案，并同意包名只配置一次）。
  - 业务背景：最初只有问卷客户端，后来为组合演唱、口语等业务形成整合客户端，正式业务主要使用整合；独立客户端主要用于范围可控的测试、演示，两者不会同时安装。同一业务项目下两种客户端形态共用包名是预期行为，不代表不同业务项目共用包名；国家监测使用 guojiajiance，区域监测使用 quyujiance。
  - 决定：本迁移分支两项目均恢复 develop 的 deb.packageName=guojiajiance，移除 --replaces=guojiajiance。以同一包升级，不再为客户端形态分别使用 questionaire / eachinacoreframe 作为 deb 包名；以后升级也保持该业务项目的包名。
  - 实现：两项目 electron-builder.config.js 恢复显式包名，随后按用户同意的单处配置方案移除升级入口中的重复字面量。frame 在完整宿主编译前将最终 deb 包名同时写入打包配置、__BC_BUILD__.debPackageName 和宿主 package.json 的 baseClient.debPackageName；业务由 appInfo.debPackageName 传给 toolkit.installApp。Linux installer 读取实际复用宿主的 asar/目录记录，改名或缺少记录时要求重新 pack --dir。Linux 业务缺少构建字段时拒绝安装，避免跳过包名校验。重启命令仍是 /usr/bin/questionaire 或 /usr/bin/eachinacoreframe；未改变 appId、安装目录、用户数据目录、快捷方式文件名或卸载脚本。
  - 问题归因修正：原 P3 推断以迁移改名后新旧包并存、再单独卸载旧包为条件，不适用于同包名的普通升级；恢复同包名后撤销该迁移前提。本次修正迁移设计，不额外修补 develop 卸载脚本。
  - 验证：此前两项目 8 个架构的合并配置均为 guojiajiance，无 Replaces/Conflicts。单处配置追加验证：frame 全量 59 文件 / 403 用例通过（新增 10 个专项，覆盖实际 webpack 注入、函数配置只求值一次、默认规则、旧宿主改名拦截、asar/目录及 pkg-only）；两项目真实 appInfo 源文件分别以 guojiajiance / quyujiance 编译，共 4 个探针通过。问卷 npm test（36 主进程 + 34 渲染）与整合 npm test（20）退出码均为 0，三个项目 lint 通过；npm pack dry-run 包含新增模块。问卷仍有既有 log4js 测试收尾告警。外部打包器在 frame 编排回归中使用 mock，未执行真实 Linux dpkg 覆盖安装/卸载。
  - 发布依赖条件：最初直接恢复业务字面量时记为整体 13/42；新增“只配置一次”后依赖 frame 新接口，按与 Q7 一致的统计规则暂不计完成，整体回到 12/42（严重 3/4、高 8/10、中高 1/2、中 0/11、中低 0/8、低 0/6）。当前两项目正式安装的 frame 0.1.1 不注入该字段，用它构建的客户端在 Linux 安装升级时会被业务缺字段检查拒绝；须集中发布 frame、提高两项目依赖下限并更新锁文件，再重新构建/验证正式产物，不能把源码探针当成正式接入。用户要求积攒后发布，本次未发布、未改正式依赖、未提交。Q7 也继续待集中发布接入；下一条第 19 条 P4。

- **第 19 条 P4：正常差异，不改，已关闭**（2026-12-19 用户接受建议）。
  - develop：getBuildEnv 遍历 hostMap 的已知名称并匹配命令参数，找不到时回落 release；正式环境地址可用。两项目均如此，并非校验后报错。
  - 当前：frame loadEnv 合并公共 .env 与 .env.<name>；专属文件不存在时打印 info 后继续保留公共配置，BC_ENV 缺失时取命令参数。业务用到但未声明的 BC_* 字段会被替换为 undefined，并输出编译警告。本项目公共 .env 只有上下文等共用配置，服务地址在 .env.dev/test/net/prod 中；--env release 或 prodd 均缺少专属文件，导致 apiServer 缺失。不是所有环境变量都为空，也不是必然生成最终安装包。
  - 触发与影响：只在构建/调试时传入不存在的环境名；按现有约定使用 dev/test/net/prod 时，本条不影响正常业务。release 改为 prod 属于此前 F15 已接受的命名变化。问卷生产 Web 构建还会读取 public/update/<env>.json，错误环境名对应文件不存在时可另行构建失败，不能笼统说两项目所有打包流程都会成功产出坏包。
  - 验证：从两项目 origin/develop 提取真实 getBuildEnv 与 hostMap，在隔离 VM 中执行 dev/test/net/release/prod/prodd 共 12 个选择场景，未知名称均回落 release。使用实际 frame loadEnv/UserEnvPlugin 编译两项目真实 bizConfig，prod/release/prodd 共 6 个场景；prod 地址可用且无警告，release/prodd 编译可完成但地址为 undefined 且有警告。探针仅写入并清理经路径校验的临时目录，未构建完整安装包、未改实现。
  - 用户决定：接受建议，标记为构建使用约定的正常差异，保留当前行为；本轮不为错误环境名新增回落、别名或校验。防误打包的构建校验若有需要后续另议。本条未改实现、不计入已修复，整体仍 12/42，各优先级计数不变；P3/Q7 继续待集中发布接入，下一条第 20 条 Q10。

- **第 20 条 Q10：源码已对齐，待 toolkit 集中发布接入**（2026-12-19 用户选择方案 1）。
  - 实施结果：问卷 launch 在校验包身份后、调用主窗口工厂加载主包前调用 removeOtherVersions；目录等异常只记 warn，继续加载选中包。toolkit 清理限定同名、同 env、版本不同；缺少 env 或非 semver 来源直接不处理。保留选中版本、其他环境、其他包和内置目录。整合复用同一公共能力，未改其业务代码或两项目的选包规则。
  - 本地验证：toolkit 全量 78 文件 / 696 用例通过；问卷 40 主进程 + 34 渲染用例通过（新增 4 个交接回归覆盖清理顺序、清理失败继续、错误包不清理、原挂载错误保留），整合 20 用例通过，问卷与 toolkit lint 通过。真实 Electron 22 / 实际 asar 探针通过：选中本地最高版本，清理在 require 前执行且保留其他环境/包/内置；Windows 已被 require 持有的旧归档删除失败只记日志、仍加载主包；file/devServer 来源不删下载包。窗口工厂与日志为替身，未把它称为完整安装包验收。问卷既有 log4js 测试收尾告警仍在，退出码为 0。
  - 发布依赖条件：清理的环境限制位于 toolkit 未发布源码（0.1.2），问卷正式安装 0.1.0、整合 0.1.1 均没有该限制。须集中发布 toolkit、更新正式依赖/锁文件并验收宿主接入，不能用旧接口清理其他环境的行为冒充完成。本次未发布、不调整正式依赖、不提交；本条按 Q7/P3 口径暂不计完成，整体仍 12/42，各优先级进度不变。Q7/P3/Q10 均待集中发布接入，下一条第 21 条 Q11。以下保留修复前取证。
  - 讨论边界（2026-12-19 用户明确）：保留问卷与整合现有启动选包差异。两者启动页均按宿主版本取包、内置优先；问卷主窗口先取本地最高版本、线上更高才更新，整合按线上指定版本取包；问卷只在远端大版本更高时重装，整合在大版本不一致时重装。本条不统一这些策略，也不新增问卷降级处理，回到旧热更包清理问题继续讨论。
  - develop：src/update/index.vue 的 getLocalAsarVersion 先通过 public/localAsarFile.js 的 getLocalFile 按 name、versionType 过滤下载包，再由 getHigherFile 选出其认定的最高下载版本，并调用 deleteLowerVersion 尝试删除其余文件；逐文件删除失败捕获后记录，不因这一删除失败中断。不是承诺所有平台上每次都删除成功，也不是无条件清空旧版本目录。
  - 修复前：问卷 src/main/capability/update/index.js 的 launch 校验包后直接进入 mainWindowFactory；后者在 src/main/index.js 通过 requirePkgMain/host.mount 加载包，没有调用 pkgLib.removeOtherVersions。toolkit 的 host.mount 也不自动代宿主清理。整合在自身 launch 挂载前显式调用该接口。问卷持续热更会保留 UserData/Packages 中的旧下载版本；本条针对新架构下载目录，不涉及 K13/R3 已接受的不迁移旧业务数据目录决定。
  - 实际影响：正常选包仍取最新可用版本，主窗口可进入；主要是历次热更包累积占用磁盘。没有证据表明仅因残留就会加载错误版本，不夸大为启动故障。
  - 修复前范围注意：toolkit.removeOtherVersions 按同名、版本不同清理，未限制 env；同名其他环境且版本不同的包也会删除。不能直接补调用就声称完全对齐 develop。同版本的其他环境不会被原接口删除，内置目录和其他包名不在清理范围内。该范围已在未发布源码中收紧，正式旧版本尚未包含。
  - 验证：用问卷当前实际 update 模块和正式安装 toolkit 0.1.0 的包模块，在路径校验过的临时目录准备 prod 的 2.7.3/2.7.4、test 的 2.7.3 与其他包共 4 个文件（描述文件读取注入为 JSON，不是真实归档）。getPkg 选中 2.7.4，launch 成功调用主窗口工厂替身，清理调用为 0、四文件仍在；随后单独运行现有清理接口，prod/test 两份 2.7.3 均删除，当前版本及其他包保留。已清理探针临时目录；未改实现，也未用真实 Electron 加载归档来验证占用场景。
  - 用户决定：选择 1，恢复问卷的旧包清理，在加载主包之前执行；只清理当前包、当前环境不再使用的下载版本，保留选中版本，file/devServer 不处理，清理失败不阻断进入。不新增历史目录迁移或缓存策略。源码及验证结果见上方，仍待集中发布接入。

- **第 21 条 Q11：已完成**（2026-12-19 用户选择方案 1）。
  - 实施结果：问卷 getUpdateConfig 读取首项后显式判断 null/undefined，缺少更新项时进入既有 catch，显示原“启动失败，请保持网络连接正常！”；在该检查前不下发 frameArgs、不进入启动分流。移除无更新项时的空对象解构回退；未扩大版本字段/下载地址校验，保留已有更新项但缺版本字段时的原分支。
  - 验证：新增 tests/renderer/updateConfig.test.js，编译真实 Vue 组件及真实 ajax 响应解析，覆盖缺字段/null/[]/[null]、正常四段版本裁剪和原 frameArgs 下发、2000ms 最短展示、无版本字段不扩展校验、net mounted 绕过更新请求共 7 个回归场景。问卷 npm test 退出码 0（40 主进程 + 41 渲染用例），lint 通过；网络/IPC/时钟为替身，未把它称为真实窗口或完整安装包验收。既有 log4js 测试收尾告警仍在，未扩展修复。
  - 完成后进度：整体 13/42，严重 3/4、高 8/10、中高 1/2、中 1/11、中低 0/8、低 0/6；下一条第 22 条 P5。本条只改问卷业务代码/测试，不依赖新公共接口，无需为 Q11 发布 frame/toolkit。既有 Q7/P3/Q10 继续待集中发布接入；本次未发布、未提交。以下保留修复前取证。
  - develop：src/update/index.vue 直接读取解包后 data.update[0]，再从该项解构 checkEnv/stage；缺字段、update:null、update:[] 或首项 null 均在配置处理时抛错，由既有 catch 显示“启动失败，请保持网络连接正常！”，不下发 frameArgs、不进入 startClient。
  - 修复前：src/renderer/update/index.vue 使用 data.update?.[0] || null，版本回落 []，解构时回落 {}；无更新项也会下发 stage 未定义的 frameArgs，然后调用 startClient。checkVersion 遇到空版本号返回 error，不命中升级分支，随后用既有本地包进入主窗口。不是 HTTP 失败时也放行，HTTP/协议错误仍有原 catch；此条仅讨论成功响应中缺少更新项。
  - 配置事实：实际数据位于 status:success 响应的 data.update。dev/net 在 develop 和当前都为显式空数组；test/prod 有有效首项。net 启动在两版本 mounted 中均跳过更新检查，所以不受本分支影响。dev 若实际收到空数组并走到 getUpdateConfig，develop 报错、当前继续。不能把当前宽容处理当作已约定的“关闭更新”开关；也不能误称四个环境都有有效更新项。
  - 影响：服务端/静态部署遗漏更新字段或返回空更新项时，当前会在没有有效版本信息的情况下进入；正常有效配置不受本条影响。恢复旧行为会让上述空项重新停在启动失败页，包含实际走此分支的 dev 空配置。
  - 验证：提取 origin/develop 和当前真实 getUpdateConfig 方法，当前同时执行真实 checkResponse、startClient、checkVersion、runMain；网络、Service/IPC、定时器及主进程交接使用替身，无磁盘修改。缺失/null/[]/[null]/有效项 × 两版本共 10 场景通过断言：前四类 develop 不下发参数、不进入启动分流并显示失败；当前下发参数且调用 launch 一次。有效项两者均继续，旧 startClient 为计数替身，当前实际执行到交接。未声称真实 HTTP、窗口或完整客户端验证，未改实现。
  - 用户决定：选择 1，恢复 develop 在缺少可用更新项时的原失败提示，不额外新增版本/下载地址等校验；不将“无更新项即允许进入”扩展为新业务功能。源码与验证已完成，结果及新进度见上方。

- **第 22 条 P5：源码已完成，待 frame 集中发布接入**（2026-12-20 用户选择 1）。
  - 用户确认恢复旧能力，并追问提取后的 zip 如何处理。旧实现清空 client/ 后回填整理包，因此原 zip 会删除；新实现保留 resources/packages/ 中的原目录与 zip，只在构建输出中整理，安装资源不带这些 zip。最终加载与更新分发结果对齐 develop，构建不再破坏原始输入。
  - 实施：frame stageResources 调用新增 src/pack/builtin-packages.js，递归收集 .asax/.asar、提取 zip 各层包条目，展开为 dist/resources/packages/ 第一层 .asar，同时输出 dist/ 根目录 .asax 副本；业务无需新增配置或脚本。不同目录、zip、同一 zip 或自身包出现相同落盘名时报错，沿用 frame 已有的不覆盖规则。普通业务资源仍按相对路径复制；packages/ 以外的 zip 不解包；zip 中其他文件/嵌套 zip 不提取；--pkg-only 不整理内置资源。新增正式构建依赖 adm-zip，未更改业务正式依赖或 node_modules。
  - 验证结果：frame 全量 59 文件 / 410 用例、lint 通过；新增 7 个资源整理场景并补强直接包分发副本断言，覆盖递归目录、真实 asar/zip 提取及副本可读、源 zip 字节不变/重复构建、目录及 zip 重名、自身包冲突、损坏 zip、其他资源 zip 保留。之后扩展并单独复跑现有 2 个真实编译 pack 场景：完整 pack 输出子应用安装包与分发副本、保留源 zip；--pkg-only 不处理损坏的内置 zip。electron-builder 为既有替身，未执行实际安装器生成/安装。另用 PowerShell Compress-Archive 生成 zip，与实际 stageResources 及 asar 读取交叉验证成功；构造探针最初因新建归档的未关闭写句柄导致系统压缩失败，改用已同步落盘的独立输入副本后通过，未改生产逻辑。临时根目录校验后清理。npm pack --dry-run 确认新增模块包含在发布文件中。
  - 发布与进度：当前正式 frame 0.1.1 仍不支持本能力，待用户明确要求后集中发布、更新业务正式依赖与锁文件并复验，才计入完成。同 Q7/P3/Q10 暂不计完成；整体仍 13/42（严重 3/4、高 8/10、中高 1/2、中 1/11、中低 0/8、低 0/6）。本次未发布、未提交；下一条第 23 条 R2。以下保留修复前取证。
  - develop：整合 builderClient/build.js 的 initChildSystemPkg 递归扫描 client/，接收 .asax/.asar，并从 zip 的各层条目中提取这两种包；注释明确说明 zip 来自质效平台构建。全部包展开到 client/ 第一层，以 .asar 随安装包分发；另外在 pack/ 输出同名 .asax，供自动更新分发。
  - 当前：frame 的 stageResources 将 resources/ 整体复制到 dist/resources/，仅将 packages/ 第一层 .asax 改为 .asar；第一层已有 .asar 也能使用。嵌套目录及 zip 原样复制，不展开、不解包；toolkit 选包只扫描内置目录第一层，因此不能从这些输入中找到子应用。dist/ 根目录只生成整合自身的更新包，不额外输出内置子应用的 .asax。此前清单“只找 .asax”“不往输出目录复制”的表述不精确，已更正。
  - 影响边界：按现约定将 .asax/.asar 直接放 resources/packages/ 第一层，内置加载正常。若沿用旧质效平台的 zip/嵌套目录交付，子应用包虽被当普通资源带入，却不能选中；有下载地址时转为下载，离线或缺少可用下载地址时可能无法进入子应用。更新发布流程也不能直接从 dist/ 根目录取得各子应用副本。未在本地找到当前质效平台流水线，不能断言线上仍在使用这些输入。
  - 验证：实际调用 frame stageResources，用真实 asar、由 PowerShell Compress-Archive 生成的有效 zip，分别探测第一层 .asax、第一层 .asar、嵌套 .asax、嵌套 .asar、含 .asax 的 zip 共 5 种输入。前两种包进入 packages/ 第一层，其余保持嵌套或 zip；5 种场景 dist/ 根目录均只有整合自身的 .asax。临时目录已校验路径并清理；旧流程以真实源代码核对，未执行旧构建、完整安装打包或质效平台流水线。
  - 用户决定：选择 1，按迁移对齐原则，在 frame 的既有资源整理步骤恢复递归收集、zip 提取和子应用 .asax 分发副本，仍使用 resources/packages/ 作为输入，不另加业务打包脚本或配置开关；源码及验证已完成，发布状态见上方。

- **第 23 条 R2：源码已完成，待 toolkit 集中发布接入**（2026-12-20 用户确认方案后要求“改”）。
  - 用户决定：保留 defaultSession，在首个窗口创建前清理浏览器会话存储与 HTTP 缓存；由 toolkit 提供公共函数，业务传入 Session。每次进程启动只调用一次；不删除主进程持久业务文件，不在窗口/包切换时清理。清理失败只记告警继续，不新增配置开关或失败界面。
  - 实施：新增 toolkit main/libs/clearSession，并重新生成宿主 modules 表。clearStorageData()/clearCache() 并行，全部结束后返回；单项同步抛错或异步拒绝均只记 warn，仍执行并等待另一项。无效 Session 参数作为接线错误抛 TypeError。问卷 ready 回调取得单实例锁后 await 公共函数，删除原 clearResidualCookies；整合 ready 回调改为 async，同位置 await 后再装请求钩子、创建启动窗口。未把清理放进 BaseWindow、requestPolicy 或包生命周期。
  - 验证结果：toolkit 全量 79 文件 / 704 用例（新增 8 个完成等待/故障/绑定/参数场景）、问卷 40 主进程 + 41 渲染用例退出 0，三项目 lint 通过。新增 toolkit 的 test:electron:clear-session：实际 Electron 22.3.1 跨两个进程、独立 profile 和真实 HTTP，验证 localStorage、IndexedDB、CacheStorage、cookie 和 HTTP 缓存清空，sessionStorage token 不保留；实际 toolkit Store 值、Store 文件、资源文件及更新包哨兵保持，后续新窗口仍能读取当次运行数据。临时根目录经校验后清理。问卷已有真实 Session/HTTP 的 Q7 宿主入口回归接通实际新函数，并断言首窗前完成清理，通过；业务包/日志/窗口显示仍为该测试原有替身，并非完整业务安装验收。
  - 整合验证边界：新增 2 个实际入口 VM 测试，验证首窗/请求钩子等待清理、只调用一次、未取得单实例锁时不清理。默认 npm test 在旧 update-download.test.cjs 遇到 Node runner 的 Unable to deserialize cloned data due to invalid or unsupported version，单独默认隔离执行该文件也复现；node --experimental-test-isolation=none --test "tests/*.test.cjs" 完整 22 个用例通过。未修改默认测试命令或无关业务逻辑，不能表述为默认 npm test 全绿；后续集中接入仍应复验此限制。问卷既有 log4js 收尾告警仍在，退出码 0，未扩展修复。
  - 发布与计数：新增接口不在问卷正式 toolkit 0.1.0 或整合正式 0.1.1 内；待用户明确要求集中发布、更新两项目正式依赖/锁文件并复验正常启动。当前不改正式依赖或 node_modules，不提供生产回退；同 Q7/P3/Q10/P5 暂不计完成，整体仍 13/42（严重 3/4、高 8/10、中高 1/2、中 1/11、中低 0/8、低 0/6）。未发布、未提交；下一条第 24 条 R4。以下保留修复前取证。
  - develop：问卷 main/main.js、整合 main/event.js 每次启动生成 persist:<时间戳><随机数>，启动页、主窗口以及整合子应用使用同一分区。该分区本身会持久化，但下次启动换名，因此旧 localStorage、cookie、HTTP 缓存不会被本次窗口复用；不能称其为退出时清理或内存分区。旧分区目录仍留在磁盘上。
  - 当前：两项目窗口均未传 partition/session，toolkit BaseWindow 也未补设，实际使用 defaultSession。问卷 src/main/index.js 首个窗口前 await clearResidualCookies，仅清 cookie；整合无同类 Chromium 会话数据清理。默认会话的 localStorage 和 HTTP 缓存会在同一用户数据目录下跨启动复用。Q7 的请求策略只改请求头/内存 cookie 罐，不清 localStorage 或 HTTP 缓存。
  - 业务取证：问卷 practiceLogin.vue 直接读写 school-login-name；examination/modules/navPanel.vue 从 localStorage 的 timestamp-save-paper-<resultId>（匿名时为固定匿名 key）判断两次保存的 1 分钟间隔。这些浏览器键现在可跨启动保留；保存间隔只在同一 key 且时间尚未超过 1 分钟时体现差异。旧 preload 的 CustomLocalStorage 是另一套文件事件接口，并没有替换页面的 window.localStorage。当前 StorageUtil 在客户端经主进程 store 读写，不能把它与本条的浏览器存储混为一谈。
  - HTTP 缓存边界：answerUtil.fetchJson 用原始 axios 请求 CDN 配置和试卷 JSON，没有设置 no-cache；普通业务 $ajax 则显式设置 Cache-Control:no-cache。只有服务端允许缓存、同一 URL 等缓存条件满足时才可能跨启动命中，不能断言一定使用过期配置或所有请求都受影响。问卷鉴权 token 位于 sessionStorage，正常关闭窗口/进程后不会因 defaultSession 持久化而保留。整合针对业务服务的 Cookie 会被当次进程的内存 cookieJar 覆盖，因此“不清 Chromium cookie”也不等于业务 API 一定复用上次登录状态。
  - 验证：使用实际安装的 Electron 22.3.1，临时独立 profile、隐藏 BrowserWindow 和本地 HTTP 服务，分别按旧随机 persist 分区、整合 defaultSession、问卷 defaultSession+启动清 cookie 各运行种子/重启两个独立进程，共 6 次。旧模式重启后两个 localStorage 键、sessionStorage token、持久 cookie 均为空，缓存资源重新请求；整合默认模式保留两个 localStorage 键/持久 cookie并命中 HTTP 磁盘缓存，问卷模式只额外移除了 cookie；两种当前模式 token 均为空。三种模式追加 no-cache 请求均重新访问服务器。浏览器存储键/HTTP 为真实行为，业务启动入口/请求头钩子/真实业务服务器未执行，不能称为完整客户端验收。临时目录已校验并清理。
  - 原建议已由用户确认：按迁移对齐原则保留 defaultSession，但在首个窗口请求之前统一清理 Chromium 会话存储和 HTTP 缓存，恢复每次启动从空浏览器状态开始；不恢复随机持久分区，不删除主进程 Store、Resource、Packages 等持久业务目录，不改变同次运行内各窗口共享会话的规则。源码实现及发布状态见上方。

- **第 24 条 R4：已完成；MAC/IP、黑名单、异常兜底及 Chromium 网络链路已对齐，证书验证按用户最终决定保留默认行为**（2026-12-20）。
  - 用户确认：保持 develop 的取值与匹配行为，不新增 getmac/ip 第三方依赖；允许合法进程名中的 +/半角括号，保留其余输入校验和旧平台匹配方式。用户补充，toolkit/系统接口抛错时业务必须兜底，不能导致主进程崩溃。此前一度建议恢复旧库，后经用户确认撤回，以本次无新增依赖实现为准。
  - 实施：问卷新增 capability/toolbox/networkInfo.js，从 os.networkInterfaces 读取原始网卡数据，复现旧 getmac 首个非零 MAC 和 ip.address() 默认 IPv4/回环判断/取值顺序；工具箱不再直接转发通用 env，toolkit 的设备标识约定不变。用户进一步确认：底层保留失败信号，由具体业务调用处兜底。因此无有效 MAC/系统读取失败时保留异常，经 Service 使页面调用 reject；页面 mounted 的 catch 感知失败、记录 warn，MAC 显示空串、IP 显示 127.0.0.1，连日志通道失败也不产生新的未处理拒绝。正常读取但无可用 IPv4 仍成功返回 127.0.0.1，与读取异常区分。supervision 校验仅增加 +()，既有命令及匹配语义不变。
  - 验证结果：此前已对照 19 组新旧实际代码网卡样例，包括多网卡、IPv6/IPv4 顺序、数字 family、无 IPv4、各种回环地址及非 internal 判定差异，正常取值一致。本次异常契约调整后，24 个新增主进程回归和 6 个实际 Vue mounted 回归通过，覆盖底层保留原异常、读取失败恢复、合法进程名不再过滤、危险字符继续过滤、Windows 命令/返回结果、Linux 旧命令保持、页面 Service/日志同步异步故障。真实 Electron 22.3.1 使用当前正式 toolkit 0.1.0 的 Service/Notice/preload/渲染 IPC，确认 MAC/IP 系统读取失败和无 MAC 均在具体调用处 reject 并保留错误信息，无可用 IPv4 正常 resolve；handler 同步/异步失败同样可感知，未触发主进程 uncaughtException/unhandledRejection，后续请求仍响应。完整 npm test 退出码 0（64 个 Jest + 47 个渲染用例，共 111 个），lint 通过，既有 log4js 测试收尾警告仍在。临时 profile 经路径校验并清理；系统网卡/进程依赖为注入，不是真实扫描或完整工具箱 UI 验收。
  - 地址与证书最终决定：固定三个检测目标/现有入口校验保持。用户最终同意主进程 HTTP/HTTPS 统一 Electron net/defaultSession，并保留 Chromium 默认的证书验证；私有 CA 不在本次范围。删除问卷 setupCertificatePolicy 调用、函数及放行说明；整合宿主同步删除放行开关、certificate-error 事件及 Session 验证回调。工具箱改用 net，保留超时、响应头即连通、延迟及失败结果；显式 manual 重定向，收到 3xx 仍按旧逻辑算连通并中止，不访问目标。toolkit devServer 描述文件读取改用 net，保留仅 200 解析、JSON 错误、5 秒等待/读取停顿超时及重定向非 200 错误；下载已使用 net，仅明确 defaultSession，进度/取消/并发隔离不变。页面 Axios/fetch 不改。
  - 网络验证：新增 9 个工具箱请求回归和 10 个 toolkit 描述文件传输回归，三仓 lint 通过。问卷默认 npm test 复验 73 个 Jest + 47 个渲染用例共 120 个通过，额外一次 Jest JSON 报告 73/73；toolkit 全量 80 文件/714 用例通过；整合 --experimental-test-isolation=none 下 22 用例通过，默认隔离模式的既有问题仍按 R2 记录。真实 Electron 22.3.1 用本地 HTTP/自签名 HTTPS 验证页面/描述文件/下载共享 Session 请求头、描述文件重定向不跟随，页面/描述文件/工具箱/下载四路均拒绝无信任证书，失败后主进程仍响应；未修改验证器或信任库，不是线上考场/代理端到端验证。Q7 实际宿主入口/Session 请求规则及工具箱 Service/preload/渲染 IPC 回归继续通过。一次初始并行全量测试有 1 用例失败，当次只留摘要、未定位具体原因；后续全量与额外 Jest 均通过，不能据此将首次失败归因于既有 log4js 收尾警告，两者分别记录。
  - 最终收尾：用户明确要求按当前删除结果继续完成后，复核三个仓库的自有主进程请求入口，无残留 Node HTTP/HTTPS 客户端调用。补充真实 Electron 回归：包描述文件响应体停顿 5 秒后中止并向调用方报超时；工具箱证书失败通过当前正式 Service/Notice/preload 在具体页面调用处 reject；失败后正常请求与后续 IPC 均成功，主进程未出现未捕获异常或未处理拒绝。新增测试及业务 lint 通过，未新增运行时公共接口。
  - 发布与计数：R4 业务侧修改使用已有 Electron/Service API，不依赖新公共接口，已验证并计入完成，整体 14/42（严重 3/4、高 8/10、中高 1/2、中 2/11、中低 0/8、低 0/6），下一条第 25 条 R3。额外的 toolkit 内部网络统一变更与此前积累项一起等待用户明确发布指令；正式依赖、锁文件、node_modules 未替换，不宣称正式依赖下宿主入口已完成正常启动验证（Q7/R2 仍待发布接入）。未发布、未提交。以下保留修复前取证。
  - MAC：develop 工具箱 main/libs/js/toolbox.js 调用 getmac@6.6.0，返回第一个非零 MAC；当前工具箱直接转发 toolkit env.getMac，拼接全部网卡条目，IPv4/IPv6 的同一 MAC 还会重复。多网卡下显示结果确有差异。无有效 MAC 时旧 getmac 抛错，当前返回空串。旧 preload/index.js 的 window.networkInterfaces 原本就收集所有 MAC，现通用 env 的多 MAC 约定不能为修工具箱显示而全局改成单 MAC。
  - IP：旧 ip@2.0.1 的 address() 找不到非回环 IPv4 时回落 127.0.0.1；当前 env.getIp 返回空串。正常有效 IPv4 样例一致。本项只涉及工具箱显示，不应改通用 env.getIp 的已有接口约定。
  - 连通检测地址：旧实现也是 https.get，并非支持任意协议；差异是旧可接收任意 HTTPS host，当前限制 connectionCheckList 的 host。页面三项检测地址与 develop 完全一致，均在当前白名单内；正常页面不会触发地址限制。不能把“只允许 HTTPS”本身列为迁移遗漏，不建议为无现有业务调用的任意地址扩大入口。
  - 证书差异：旧 toolbox 模块顶层全局关闭 Node TLS 证书验证，当前 Node https.get 使用正常验证；证书不受信任或失效时，当前可能显示受阻。宿主 defaultSession 的证书回调属于 Chromium Session，不能据此推断 Node https.get 同样放行。旧全局行为的作用域超出工具箱，不建议恢复全局关闭验证；考场代理可讨论受信任证书接入，具体方案待单独确认。依据：Node 官方 https://nodejs.org/api/cli.html#node_tls_reject_unauthorizedvalue 及 Electron 官方 https://www.electronjs.org/docs/latest/api/session#sessetcertificateverifyprocproc。未执行代理或实际证书故障测试。
  - 黑名单：工具箱与作答监管共用当前 supervision.checkProcess。新增 isValidProcessName 会在进入 shell 前过滤 +、半角括号等字符；旧 Windows findstr 对 +/括号是字面匹配，因此此类合法名称被丢弃是 Windows 迁移退化。Linux/macOS 旧 grep -E 已将这些字符作为正则解释，对同名样例也可能匹配不到，不能把所有平台都称为新增漏检。当前实际后台名单是否使用这些名称尚未确认，配置来自 frameArgs.processBlacklist，影响需以名单为条件。
  - 验证：读取只读旧副本内实际 getmac@6.6.0、ip@2.0.1 源码，注入多网卡/仅回环两组数据，对照当前实际 env 模块：多网卡旧单 MAC、当前 3 条（含重复），IP 均 192.0.2.10；仅回环时旧 MAC 抛错/当前空串，旧 IP 127.0.0.1/当前空串。执行旧/新真实 supervision 模块，以进程枚举替身返回 notepad++.exe，旧判正在运行、当前不调用枚举即判未运行；使用实际 Windows findstr 和 Git 的 grep -E 对 notepad++.exe、app(test).exe 两份合成文本验证，Windows 均命中，grep 均未命中。对旧/新 toolbox 实际模块注入 HTTPS 替身，3 个实际清单 URL 均通过；额外 HTTPS host 仅新版本拒绝，HTTP 在当前入口拒绝，不对外发请求。旧 toolbox 的 process.env 写入被隔离到替身对象，未改真实 TLS 环境；未扫描实际进程、未测完整工具箱 UI，未修改实现。
  - MAC/IP、黑名单与异常兜底已实现；固定地址标记正常，网络栈及证书按用户最终同意的默认验证方案完成。实施及验证状态见上方，整体 14/42。

本轮本地 Git 提交（2026-12-18 用户要求“改完的都提交一下”）：
- 问卷 feature-base-client：96def822，Q3 的 iframe MAC 来源对齐。
- 整合 feature-base-client：312e37a，Z2/Z3/Z4 启动分流、下载取消及回归验证，正式 toolkit 依赖为 ^0.1.1。
- toolkit main：f35c8c0，包下载 AbortSignal、Notice 运行期容错、测试与设计/进度记录；源码版本 0.1.2 仍待集中发布。
- 三个仓库本轮完成的变更均已本地提交，未推送、未新增 npm 发布。本文件位于 Git 仓库外，提交记录保存在此；frame 既有计划文件、bake 本地配置与其他非本轮文件未纳入。

临时插入的底座问题（不计入本表 42 项）：2026-12-18 用户发现 Notice 发送未注册事件会抛错，已确认并实现运行期容错方案，登记为 toolkit 基线 K23。全量 678 用例、lint、问卷测试、整合回归及 Electron 真实下载链路验证通过。用户决定先不发布、积累后统一发版：已取消等待授权的 0.1.2 发布命令，正式依赖与 node_modules 恢复为问卷 0.1.0、整合 0.1.1；本地 toolkit 源码和回归测试保留。后续没有明确发布指令时只积累修复，K23 的后续状态以 toolkit 基线清单为准。

## 〇、处理顺序（按严重程度）

逐条确认时按下表顺序。详细内容见后面各节，用 # 编号对应。

| 序 | # | 一句话 | 严重程度 |
|---|---|---|---|
| 1 | Z1 | 整合 Linux 请求更新配置的标识不再带 `-linux-<arch>` | 严重：Linux 可能取到别的平台的版本和安装包 |
| 2 | Q12 | 问卷 web 只产出 index.html、不产出 update.json | 严重：web 端入口可能 404，客户端更新配置缺失 |
| 3 | Q1 | 问卷客户端打不开交互式测评 iframe | 严重：一类试卷不可用 |
| 4 | Q8 | web 端 Base64 匿名、模拟测评链接解码变晚 | 严重：入口可能失效 |
| 5 | Q2 | 问卷客户端图片兜底地址变成相对路径 | 高：历史图片、OSS 失败时不显示 |
| 6 | P2 | 新旧更新包格式不兼容，版本号仍为 2.7.2 | 高：发布时升级链路断 |
| 7 | Q5 | 低分辨率提示点「确定」被 beforeunload 挡住 | 高：退不出去 |
| 8 | Q4 | 问卷主窗口不再拦截关闭 | 高：Alt+F4 直接退出 |
| 9 | Z2 | 整合启动页取消下载后卡在「加载中」 | 高 |
| 10 | Z4 | 整合启动页选包出错卡在「启动中」 | 高 |
| 11 | Z3 | 整合大版本下载重试时两个下载并发 | 高 |
| 12 | Z5 | 子应用页面加载失败的恢复：正常，用户确认不在本次范围 | 原列高；已关闭，不计入已修复，保留原统计口径 |
| 13 | Q3 | 交互测评 iframe 收到的 mac 恒为空 | 高：后台少数据 |
| 14 | Q6 | 问卷去掉 disable-gpu、证书开关、webSecurity:false（整合保留） | 高：两个宿主不一致，渲染、跨域有风险 |
| 15 | Q7 | 问卷的 cookie、Origin、Referer 处理变了 | 中高 |
| 16 | Q9 | 第一个页面不再等用户信息 | 中高 |
| 17 | P1 | 问卷 NSIS 少了删除 HKCU 卸载项 | 中 |
| 18 | P3 | Linux 卸载旧包 guojiajiance 会删新快捷方式 | 中 |
| 19 | P4 | 环境名写错只警告 | 中 |
| 20 | Q10 | 问卷旧热更包不清理 | 中 |
| 21 | Q11 | update.json 缺 update 字段不再提示 | 中 |
| 22 | P5 | 整合内置子应用不支持 zip、不复制到输出目录 | 中 |
| 23 | R2 | 会话数据跨启动保留 | 中 |
| 24 | R4 | 工具箱 MAC、IP、连通检测、黑名单 | 中 |
| 25 | R3 | 本地存储格式与取值 | 中 |
| 26 | Z6 | 只有一个子应用时退出子应用 | 中 |
| 27 | R9 | 整合子应用包存储、清理、childClient 隔离 | 中 |
| 28 | R1 | 问卷退出码 1 变成 0 | 中低 |
| 29 | P6 | 整合签名时间戳服务器换了 | 中低 |
| 30 | P8 | 问卷 Windows 卸载删除的数据目录 | 中低 |
| 31 | R10 | 整合启动页也注入 cookie：正常，用户确认全生命周期共享 | 中低 |
| 32 | R5 | 异常上报日志包 | 中低 |
| 33 | R6 | 监管绑定窗口、截屏热键：正常，用户确认保留当前行为 | 中低 |
| 34 | R7 | 资源缓存停止、交互题解压超时 | 中低 |
| 35 | R13 | 整合子应用文件协议（MIME、Range）：正常，用户确认保留当前行为 | 中低 |
| 36 | P7 | Windows 图标改为自动生成：正常，用户确认保留当前方式 | 低 |
| 37 | R11 | 进入子应用 loading 时机：正常，用户确认保留当前行为 | 低 |
| 38 | R12 | 整合页面标题：正常，用户确认保留当前行为 | 低 |
| 39 | R8 | Vue 警告、iviewui 样式重复：已对齐并本地验证，已提交 39577cae，已推送，未发布 | 低 |
| 40 | R14 | 打包快捷命令：已按用户最终方案修改并本地验证，已提交推送，未发布 | 低 |
| 41 | R15 | 整合页面上下文、遗留配置及 README：已按用户修订方案完成并本地验证，已提交推送，未发布 | 低 |
| 42 | F1–F10 | 已全部逐项处理：F4/F6/F7 修改完成，其余按明确选择或已有决定关闭；F7 已推送 52fee910 | 额外一组，已完成 |

## 一、原始差异与处理记录（当前待决定仅 Z1）

### 1. 影响功能的遗漏或退化（建议优先看）

> 本节保留最初发现差异时的新旧表现快照；部分行尚未重写为最终实现，不能据此认定问题仍未修复。最终状态以本次 42 项盘点表及最新逐条决定为准。

| # | 项目 | 场景 | develop | 现在 | 性质 | 核实 |
|---|---|---|---|---|---|---|
| Q1 | 问卷 | 客户端打开交互式测评 iframe | 地址是 `${context.serverUrl}/wjkx/display/index.html`，打包时写成服务器域名，是绝对地址（develop `guideCom.vue:131`） | 改成相对路径 `/wjkx/display/index.html`（`guideCom.vue:132`）。主窗口加载的是 `file://`，地址会被解析成 `file:///wjkx/...`，打不开。迁移提交 `12f8ca8c` 改的 | 退化 | ✔ |
| Q2 | 问卷 | 客户端里题本历史图片、OSS 图片加载失败后用的兜底地址 | `publicUrl.getImage` 等于 `context.api` + 路径，客户端里是绝对地址 | 等于 `bizConfig.apiContext`（值为 `/wj/api`）+ 路径。这个地址直接赋给 `<img src>`，没有经过 axios 的 baseURL 补全，客户端里会请求 `file:///wj/api/...`（`utils.js:39`、`richHtmlUtil.js:68`） | 退化 | ✔ |
| Q3 | 问卷 | 交互式测评 iframe 收到的 mac | preload 写入 window.networkInterfaces，再传给 iframe | 已改为读取 Vuex networkInterfaces 并沿用原 postMessage 字段和格式 | 迁移遗漏已对齐（2026-12-18） | ✔（实际映射与发送方法验证） |
| Q4 | 问卷 | 主窗口被 Alt+F4 或任务栏关闭 | 主窗口 `close` 一律拦下，关不掉（`main/win/index.js:115-118`） | 不拦截。登录页等没设 beforeunload 的页面会直接退出，不弹确认；作答页会被 beforeunload 静默挡住。整合现在仍然一律拦截（`src/main/win/main.js:63`） | 改动 / 退化 | ✔ |
| Q5 | 问卷 | 登录后分辨率降到 1280×720 以下，在提示框点「确定」 | `app.exit(1)`，不受 beforeunload 影响 | 调 `app.quit()` 前没有清 `onbeforeunload`（`App.vue:162-171`），在 examFlow 和作答页上会被挡住，应用退不出去。右上角的退出按钮那条路径清了 | 退化 | ○ |
| Q6 | 问卷 | 进程开关和窗口策略 | 启动时禁用 GPU 并放行证书错误；两窗口 `webSecurity:false`、`safeDialogs:true`；macOS 透明窗口及 simpleFullscreen 等选项 | 已恢复禁用 GPU、两窗口网络/弹窗策略与 macOS 选项，保留新架构页面隔离；证书由 verifyProc 放行，Linux 桌面 no-sandbox 已按 F7-S5/F15 决定交给 frame。嵌套 iframe 无 CORS 请求限制已用 develop 配置/协议复现，不扩展修复 | 已对齐（2026-12-18） | ✔（macOS 表现待实测） |
| Q7 | 问卷 | Cookie 和请求头 | 主窗口阶段对旧服务地址范围自管 cookie，并改写 Origin/Referer；启动页阶段仅为请求补 Referer | toolkit Session 公共管理器与问卷两阶段接入已随 0.1.2 发布，只有作用地址可配置；正式依赖的实际宿主/Session/HTTP 与打包交接验证通过，整合 R10 未提前修改 | 已完成（2026-12-21 发布并正式接入） | ✔（真实 Session/HTTP 与隔离编译宿主，非线上后台验收） |
| Q8 | 问卷 | web 端用 Base64 加密的匿名作答链接、模拟测评链接 | `main.js` 在创建路由前先把参数解成明文 | 解码挪到了 `App.vue` 的 mounted 里，晚于第一个路由，第一个页面拿到的还是 Base64 原文。匿名页可能不校验项目，模拟测评可能跳回登录页 | 退化 | ○（待实测） |
| Q9 | 问卷 | 进入第一个页面前是否等用户信息 | 拦下第一次导航，取到用户信息后再进入 | 直接放行，同时去取用户信息。web 端刷新内页、客户端点「重试」时，会先用空的 userInfo 渲染一次（例如教师刷新会被当成非教师） | 改动 | ○（待实测） |
| Q10 | 问卷 | 下载的热更包清理 | 按名称和环境筛选后尝试清理旧下载版本，删除失败不阻断 | 加载前清理同名同环境其他下载版本，保留选中版本，其他来源不处理；失败继续启动，选包差异保留 | 已完成（2026-12-21 toolkit 0.1.2 发布并正式接入） | ✔（正式依赖的真实 Electron/asar 清理、Windows 占用和编译宿主交接通过） |
| Q11 | 问卷 | 成功更新响应缺少 `update` 或无首项 | 缺失/null/[]/[null] 均进入原启动失败提示 | 已恢复缺少更新项时停止进入与原提示；有效配置、原参数下发、最短展示及 net 绕过保持；不扩展其他校验 | 已对齐（2026-12-19） | ✔（新增 7 个组件/解析回归，问卷 81 用例及 lint 通过） |
| Q12 | 问卷 | web 部署产物 | 每个路由生成一个 `dist/wj/*.html`，并按环境复制 `dist/wj/update/update.json` | 只有 `index.html`；`default.conf` 只有 `location /wj`，没有回落规则，`/wj/login.html` 这类地址可能 404；update.json 不再产出 | 遗漏 / 退化 | ✔（是否 404 待实测） |
| Z1 | 整合 | Linux 客户端向后台请求更新配置时用的标识 | 打 Linux 包时把 name 改成 `eachinacoreframe-linux-<arch>`（`builderClient/build.js` 的 `writeIdentityToPkgJson`，提交 `7661129`），启动页和首页都用它请求 | 所有平台都是 `eachinacoreframe`。Linux 可能拿到 Windows 的版本号和 exe 安装包；自身包描述文件里的 name、更新包文件名也随之不同 | 遗漏 | ✔ |
| Z2 | 整合 | 启动页下载热更包时断网或取消 | axios 真正取消请求，进入 catch，显示「加载失败」 | `cancel` 只设一个标志，主进程照常下载，结束后在 `if (cancelled) return` 处返回，页面一直停在「加载中」 | 退化 | ○ |
| Z3 | 整合 | 大版本下载中断网后点重试 | offline 调用 axios 取消函数，真正中止原请求后重试 | 已接入底层真实取消、等待旧任务清理与重试隔离；旧任务不再混入进度或待安装结果。每次文件名独立，原记录的同目标写入不成立 | 迁移差异已对齐（2026-12-18） | ✔（含真实 Electron/HTTP 验证，未运行安装程序） |
| Z4 | 整合 | 启动页选包出错 | 立即调用时同步选包异常进入外层 catch，显示 networkError；先判断大版本再选包；setTimeout 分支原本就漏接异常 | 已对齐正式运行的大版本判断顺序，并接回立即启动分支的 Promise 异常；延时分支旧问题保留 | 迁移差异已对齐（2026-12-18） | ✔ |
| Z5 | 整合 | 进入子应用时页面加载失败 | 子应用自建窗口，页面异步失败无统一恢复；以问卷为例窗口同样拦截关闭，首页已被销毁 | 复用主窗口为用户已确认的新架构行为；页面加载失败的恢复与 develop 一样不在本次处理，后续优化另议 | 正常，用户确认不改（2026-12-18），本次关闭 | ✔（当前真实 Electron 失败验证、develop 源码复核） |
| Z6 | 整合 | 只有一个子应用时退出子应用 | 子应用全部窗口关闭后，多应用回首页、单应用 `app.exit(1)`；问卷右上角关闭确认走 quitApp → main-quit，始终退出整个客户端 | 用户确认接口语义：退出整个客户端调用 app.quit 能力，卸载子应用并返回首页调用 exitPkg；单应用首页自动进入属于整合首页业务。问卷重选按钮由 showRechooseBtn 控制，仅多应用显示；exitPkg 本身无数量限制。已核对问卷右上角关闭按钮，单/多应用均退出整个客户端，与 develop 一致。新旧实际函数配合依赖替身验证了旧关闭回调的数量分支、当前卸载/回首页、首页自动进入及整合退出能力，未启动完整客户端；其他子应用的具体入口未据此断言 | 正常，用户确认不改（2026-12-21），本次关闭、不计修复 | ✔（源码与函数级验证，非完整界面验收） |

### 2. 打包、安装、升级

| # | 项目 | 场景 | develop | 现在 | 性质 | 核实 |
|---|---|---|---|---|---|---|
| P1 | 问卷 | 安装前删除 HKCU 卸载项 | customInit 删除安装进程 HKCU 下的问卷卸载项 | 用户判断历史补丁现在不需要，保留当前默认安装流程；不恢复、不增加开关。未来若需恢复，直接使用 frame NSIS 模板现成的卸载键变量生成命令 | 不改，已关闭（2026-12-18；不计修复） | ✔（源码，历史 bug 因果未证实） |
| P2 | 两者 | 新旧更新包格式不兼容 | 识别 `packageData.json` 和 `versionType`（release） | 识别 `package.json`，要求 `env` 字段（prod）和 `main` 字段。develop 客户端只能通过大版本升上来；问卷当前版本仍是 2.7.2，和 develop 相同 | 改动（发布风险） | ○ |
| P3 | 两者 | Linux deb 包名与升级 | 旧版按同一个 deb 包名 guojiajiance 升级 | 两项目同为 guojiajiance、无 Replaces；仅 deb.packageName 配置，frame 自动注入并记录实际宿主，installer 复用前核对 | 已完成（2026-12-21 frame 0.1.2 发布并正式接入） | ✔（正式依赖打包、两个真实宿主 asar 记录和复用检查通过；真实 Linux 安装升级未测） |
| P4 | 两者 | 构建环境名写错或沿用旧名（如 `--env release`） | 未识别名称回落 release | 找不到专属 .env 文件时保留公共配置并提示；两项目服务地址会被编译为 undefined 并警告。问卷 Web 还可能因缺少 update JSON 构建失败；正确 dev/test/net/prod 不受本条影响 | 正常差异，不改，已关闭（2026-12-19 用户确认；不计修复） | ✔（12 个旧选择场景、6 个真实配置编译；未构建完整安装包） |
| P5 | 整合 | 内置子应用 | 在 `client/` 下递归查找，能从质效平台的 zip 里解出 `.asax`/`.asar`，并复制一份 `.asax` 到输出目录供上传 | frame 恢复递归及 zip 提取，安装资源第一层 `.asar`，另输出 `dist/*.asax`；源目录和 zip 保留，安装资源不携带这些 zip | 已完成（2026-12-21 frame 0.1.2 发布并正式接入） | ✔（正式 stageResources 与实际两客户端更新包的嵌套 zip/资源/分发验证通过） |
| P6 | 整合 | Windows 签名的时间戳服务器 | develop builderClient/build.js 显式配置 http://timestamp.globalsign.com/tsa/r6advanced1，签名算法 sha256 | 当前 electron-builder.config.js 在 cliOptions.sign 时显式配置 http://timestamp.digicert.com，仍为 sha256；问卷 develop 与当前本就用 DigiCert。配置函数 sign=false/true 的只读执行确认该字段开关，迁移提交 d2ee39e 引入但未解释更换原因；所装 builder 的默认 RFC3161 地址也为 DigiCert。2026-12-21 官方资料确认 DigiCert 仍公布该 RFC3161 地址；GlobalSign 当前指南示例为 /tsa/r45standard，不能据此认定旧 r6advanced1 已停用。用户选 1，保留当前 DigiCert，本条正常关闭；未使用真实签名证书、未联系 TSA 签发或验签，不将接受配置差异视为目标系统签名/时间戳信任验收。参考 https://knowledge.digicert.com/general-information/rfc3161-compliant-time-stamp-authority-server 与 https://support.globalsign.com/code-signing/code-signing/code-signing-windows-7-8-and-10 | 正常差异，用户确认不改并关闭（2026-12-21）；不计修复 | ✔（源码、参数与官方文档核实；非真实签名验收） |
| P7 | 两者 | Windows 图标 | develop 直接使用预制 icon.ico，实际仅含 256×256 一层；未由源码证明具体制作工艺 | 正式 frame 0.1.2 从与 develop 1024 PNG 逐字节一致的源图自动生成九层 ICO；重新生成与实际 pack 产物一致，两项目实际 EXE 内嵌九层负载核对一致。Windows 白底/深底小尺寸渲染已对照，字形边缘与底部小字有差异，图标内容一致 | 正常，用户确认关闭（2026-12-21），保留当前自动生成方式、未改实现，不计修复；整体仍 22/42，下一条第 37 条 R11 | ✔（源图、真实生成、EXE 资源与 Windows 渲染；非安装器/桌面快捷方式缓存/实际任务栏验收） |
| P8 | 问卷 | Windows 卸载删除的用户数据 | 2026-12-21 复核纠正：develop 运行数据默认位于产品名目录，但普通卸载原本就同时清理 `%APPDATA%\questionaire` 与 `%APPDATA%\专项数据采集系统`（当前配置示例，非写死目录名） | 当前运行数据按 K13 既定决定放入客户端 name 目录、不迁移旧数据；普通卸载仍清理上述两目录，未丢失旧目录清理。旧只读副本的 app-builder-lib 24.13.3 与当前正式 @base-client/app-builder-lib 24.13.3-bc.1 的 uninstaller.nsh 字节一致；执行两者真实 AppInfo、NSIS 宏值计算方法及当前正式 frame 配置合并，均得 deleteAppDataOnUninstall=true、APP_FILENAME=questionaire、APP_PRODUCT_FILENAME=专项数据采集系统、APP_PACKAGE_NAME=questionaire。普通升级传 --updated 时不因该配置清理用户数据；显式 --delete-app-data 除外。其他新客户端按各自 name 存储的目录不在这组删除目标中；若旧客户端仍共用产品名目录，普通卸载影响该共享目录是 develop 已有行为。用户确认标记正常，只更正技术约定 §6 为动态宿主 name，并强调 questionaire 不是写死值：package.json.name → frame __BC_BUILD__.name → appInfo.name → setUserDataDirByName；当前独立问卷示例为 questionaire，作为子应用使用整合宿主根目录。未运行真实卸载或删除用户数据 | 正常，用户确认关闭（2026-12-21）；仅修正文档，不改运行/卸载实现，不计修复 | ✔（模板逐字比较、真实宏值与配置计算及目录传递链，非实际卸载/升级验收） |

### 3. 运行时的其他改动（最终决定见当前盘点）

| # | 项目 | 场景 | develop → 现在 | 性质 | 核实 |
|---|---|---|---|---|---|
| R1 | 两者 / toolkit | 退出码 | 用户决定正常退出统一 0、明确失败保留 1；保持日志 flush、关闭保护与延时确认。问卷正常退出原已为 0；整合普通/全部关闭恢复 0；toolkit 安装交接成功 0、失败 1，启动失败保留 1。正式依赖的 8 个 Electron 隔离进程验证退出码和异步日志写入通过，安装器调用为替身 | 已完成（2026-12-21，toolkit 0.1.3 发布，两业务正式依赖接入并验证） | ✔（真实进程退出状态，非真实安装验收） |
| R2 | 两者 | 会话 | 每次进程启动首窗前 await clearSession(defaultSession)，清浏览器存储及 HTTP 缓存；主进程持久业务文件保留，同次运行不重复清理 | 已完成（2026-12-21 toolkit 0.1.2 发布并正式接入） | ✔（正式依赖跨进程清理、同次共享及编译宿主首窗/交接通过；整合默认测试 22 项通过） |
| R3 | 问卷 | 本地数据的格式和位置 | `.lj` 文件、`CustomLocalStorage`、`storageFile` → `UserData/Store`、`__store__.json`、`Resource`，都不迁移（K13 已定）。2026-12-21 用户确认缺失值返回 undefined 更符合 JS 习惯，`a.b` 应表示上下级关系；保留当前实现，撤回恢复 null 和独立键的建议。已核对两宿主自有存储调用，未发现仅以 === null 判断无缓存的调用；问卷工具箱用真假判断，媒体恢复经 ensureJson 兜底，整合读取 childClient.* 用 || {}。交互题 getStorage 直接向外返回，尚无题包实际使用严格 null 判断的证据，不能认定现有业务已受影响。旧真实处理函数与正式 toolkit 的隔离临时目录对照验证了缺失值和点路径差异 | 已关闭（2026-12-21 用户接受差异，保持现状、不改代码、不计修复） | ✔（调用方源码与隔离存储验证，非题包兼容性验收） |
| R4 | 问卷 | 工具箱 | MAC/IP 原生实现对齐旧默认值，错误传到具体调用点兜底；黑名单允许 +/括号、保留旧平台匹配；检测改走 Electron net/defaultSession，两宿主使用默认的证书验证，固定地址保持 | 已完成（2026-12-20）；2026-12-21 toolkit 0.1.2 发布并正式依赖复验通过 | ✔ |
| R5 | 问卷 / toolkit | 异常上报附带的日志包 | 用户确认保留普通 .log 直接 zip、滚动 .gz 原样加入；toolkit.releaseLog 仅释放本进程登记的导出 URL，未知/重复返回 false。问卷完整读取 Blob 后在 finally 释放，读取失败也清理，清理与诊断失败不影响 Blob/上报；原始日志保留。正式模块的 Electron/Service/preload/resource 协议与异常出口验证通过，未上传后台 | 已完成（2026-12-21，toolkit 0.1.3 发布，问卷/整合两实际宿主正式接入并验证） | ✔（真实文件/Blob/IPC/协议，非线上异常上报验收） |
| R6 | 问卷 | 监管 | 复核纠正：develop 整合子应用已显式绑定问卷窗口；独立版初始化焦点监听时取一次焦点窗口，置顶/内容保护及截屏通知则在调用时取焦点窗口。当前统一绑定承载问卷的宿主主窗口，通知经 Notice 广播，作答监管启动/停止时订阅/取消订阅；包卸载时解绑焦点监听并注销本包成功注册的热键。独立客户端完全失焦后，旧独立版不发送截屏通知，当前仍通知正在监管的作答页面，旧整合子应用原本也会继续通知。用户理解后确认保留当前行为：记录注册成功的截屏热键按键，不代表系统截图成功；当前无多个监管页面同时订阅的自有业务场景证据。未改代码 | 正常，用户确认关闭（2026-12-21），不计修复；整体仍 19/42，下一条第 34 条 R7 | ✔（新旧真实处理函数配合模拟窗口/热键回调核对，未操作真实系统热键） |
| R7 | 问卷 / toolkit | 资源缓存 | 已按 develop 4f0894b4 对齐：stop 只阻止后续文件，当前文件继续完成并发 progress，不发 finish；移除解密/解压整体 30 秒限制。业务传 flushTimeoutMs=3000，只限制 ZIP 解析结束后的写入等待。正式模块的真实 HTTP/Service/preload/IPC 和业务入口验证通过，慢输入成功、写入超时返回空值并清理 | 已完成（2026-12-21，toolkit 0.1.3 发布，两业务正式接入并验证） | ✔（真实 Electron/业务入口/文件，延迟写入为测试注入） |
| R8 | 问卷 | Vue 与样式 | 已恢复统一入口 Vue.config.silent=true，并移除直接 iviewui.less 导入，保留 public.less 内规范导入；主题不改 | 已完成（2026-12-21，用户选 1，本地对齐并验证；代码已提交 39577cae，已推送，未发布） | ✔（lint、实际入口设置/Vue 警告与 Less 编译，非整页或整包发布验收） |
| R9 | 整合 / toolkit | 子应用包存储 | 正式 0.1.3 仍按 URL basename，有同名覆盖；已按用户批准修改源码为描述校验后按 name/env/version 编码命名，旧缓存仍可选，其他选包/清理规则不变 | 源码修复完成，57 项相关测试及真实 Electron/5 个归档验证通过；待公共包发布与业务正式接入，未提交/推送/发布，不计整体完成 | ✔（源码/回归/真实归档与页面加载；复制代替网络，非完整业务验收） |
| R10 | 整合 | 启动页请求头 | develop 启动页仅改写 Origin / Referer，主窗口才启用自管 cookie；当前从启动页起收集和使用自管 cookie，并延续到主窗口 | 用户确认保留当前行为：同一服务的 cookie 在整个应用生命周期持续收集和使用，不因启动页/主窗口切换而重置；不同域名的服务隔离。源码已核实 cookieJar 按 URL hostname 存取，因此不同 hostname（包括不同 IP）分开；同 hostname 的不同端口不区分。策略仅作用于 bizConfig.hostMap 配置的请求范围。不修改整合或 toolkit 实现，也不扩大为修改问卷 Q7 的授权 | 正常，用户确认关闭（2026-12-21），不计修复；整体仍 19/42，下一条第 32 条 R5 | ✔（源码与回调执行核对，非线上服务验收） |
| R11 | 整合 | 进入子应用时的 loading | 两版请求配置时都显示 loading。develop 配置返回后，本地命中直接启动、不重新显示；下载开始即显示 loading 和进度条。当前统一进入前显示 loading，覆盖异步选包/挂载/页面切换，进度条收到下载进度事件后出现 | 正常，用户确认关闭（2026-12-21），保留当前 loading 时机、未改实现，不计修复；整体仍 22/42，下一条第 38 条 R12 | ✔（新旧实际页面方法与当前服务处理器共 16 个受控场景，非 DOM/真实页面导航验收） |
| R12 | 整合 | 页面标题 | develop 启动页及首页初始 HTML 标题为“加载中...”，当前为 productName；首页路由在两版都覆盖为“首页”，最终首页标题未改变。只有旧首页配置网页 favicon，当前两页均未配置；两版 Windows 原本都使用 EXE 图标，不能据网页 favicon 推断程序图标缺失 | 正常，用户确认关闭（2026-12-21），保留当前行为、未改实现、不计修复；问卷网页版仍保留 favicon，整体仍 22/42 | ✔（4 个 Electron 元数据场景与当前实际编译宿主/包/preload/IPC 的启动页→首页交接，非线上或实际任务栏/Alt+Tab 验收） |
| R13 | 整合 / toolkit | 子应用文件读取方式 | develop 的 file:// 拦截整文件读取、固定 MIME、忽略 Range；当前使用原生 file。resource:// 与 iframe-resource:// 两版原本都委托文件协议，当前额外限制允许目录。Electron 22 合成 MP4：旧 file MIME text/html 导致格式错误，当前 video/mp4 可加载并跳进度；两自定义协议在两版均可加载与跳进度。范围字节、相对 URL、安全上下文和允许目录已实测 | 正常，用户确认关闭（2026-12-21），保留当前行为、未改实现，不计修复；整体仍 22/42，下一条第 36 条 P7 | ✔（Windows/合成文件/真实 Electron，非全格式或大文件验收） |
| R14 | 两者 | 打包命令 | 原快捷命令缺失；旧裸参数不被当前 CLI 消费，批量串联会清除先前产物 | 已按用户最终决定修复：删除 npm pack、恢复显式目标入口、仅 pack:win:sign 固定 ia32 签名、龙芯名 loongarch64、问卷 child/pkg 并存及安全归集双架构；标准命名参数不做旧裸参数兼容，未改 frame/toolkit；已提交并推送，未发布 | ✔（137 项测试、28 次真实 npm/CLI 入口+替换构建 action、lint；未真实编译安装包/执行证书签名） |
| R15 | 整合 | 遗留配置与文档 | 按用户要求接入 env → bizConfig → /portal/index.html，支持按环境覆盖；删除无用 BC_DEV_PKGS，README 更新正式 npm 安装说明；保留 hostMap/R10 等在用配置 | 已完成并计修复：当时整体 25/42、低 3/6；已提交并推送，未发布，无需发布公共包 | ✔（3 组实际 env/webpack 编译、6 次路由导航、28 项回归及 lint；4 环境配置比对、npm ls/lock 一致；未运行完整客户端/真实首页） |

---

## 二、修复与增强的逐项决定（F1–F10 已全部处理）

本组已按用户逐项选择及已有 K13/Z5 决定全部处理。以下为各项结果，较早验证记录和计数以最新盘点及推送收尾为准。

| # | 项目 | 内容 |
|---|---|---|
| F1 | 问卷 | 用户明确批准保留现有修复并关闭此子项：choosePaper 的重新登录事件由父级监听并执行 reLogin；原版漏接。当前已有正确监听，无需再改业务代码，4 组事件链验证通过。此次仅授权 F1，明确不延伸到其他清单项；F 组现已结束、整体计数不变 |
| F2 | 问卷 | 用户已明确批准保留当前 $router 拼写修正并关闭子项；最新 develop 仍为错误的 $rtoer，当前参数异常可正确回登录，正常查询未变。12 组实际 mounted 探针通过，未整页/后台验收。无新增业务修改，授权仅本项；每条先 fetch 并对比最新 develop 的用户要求已记录 |
| F3 | 问卷 | 按用户澄清的匿名 Web/localStorage 范围，最新 develop 与当前实际清理时机/key/路由一致；12 次新旧方法/适配层调用、6 组场景对比通过。此前客户端文件分支不计实际业务差异，“需接受新清草稿语义”的判断撤回。用户回复下一条，正常关闭、保留当前封装，不改业务代码、不计修复 |
| F4 | 问卷 | 已按用户批准完全恢复旧行为：根字体仅挂载时计算一次，移除 0 防护/字体 resize 与额外 onReady 校时及无实测支持的注释；保留路由/可见性校时、安卓高度监听及失败捕获。最新 develop 4f0894b4 对比、4 次实际宽度调用、6 组浏览器受控用例、脚本 lint/模板编译/diff 均通过；未完整客户端或真实后台验收，已提交并推送，未发布。整组现已结束，整体已计入修复 |
| F5 | 问卷 | 用户明确“保留正确排序”，已正常关闭：保留正式 toolkit semver.rcompare 降序及同版本内置优先，无新增业务代码修改。旧 getHigherFile 对人工 2.7.10/2.8.0 错选前者，当前选后者，三组实际函数/合成临时文件验证通过；不承诺所有重复下载消失，不扩展其他项授权 |
| F6 | 问卷 | 已完成本子项：①保留缓存校验；②恢复统一先经既有解密函数再解压；③按用户批准在 Resource 下新增 _interactive 专用工作区，按宿主隔离并等待初始化，仅清工作产物，保留持久缓存与旧共享临时根；协议允许根沿用 R13。5 套件 15 项、lint/diff 与文档链接检查通过；四仓目录说明已补齐，未完整客户端/真实题包/全平台验收，已提交并推送，未发布。F 组现已结束，组内已全部处理 |
| F7 | 问卷 | 已按用户方案 1 恢复每批读取一次代理地址，下一批重读；单资源现取、主进程读取与 OSS 回退保留。新增回归及既有测试合计 11 项、lint/diff 通过；已提交并推送，未发布 |
| F8 | 两者 | 用户明确保留当前行为并关闭。独立暂存/身份校验、Windows 安装扩展边界、问卷明确失败提示保留；整合缺地址新旧一致。16 组方法链及正式工厂受控验证通过，无新业务修改 |
| F9 | 整合 | 已复核最新 develop 并按 Z5 既有决定关闭。当前没有导航失败回滚；errorModal 仅在首页上下文仍存在时有效。旧也无统一恢复，本次不新增机制、无需重复决策 |
| F10 | 整合 | 最新两仓 develop 复核后按 K13 关闭。抢锁前按宿主 name 设置 userData，锁 API 无参数；按 name 隔离、不迁移，整合子应用使用整合根。无新业务修改，F 组已结束 |

---

## 三、已定（仅供知悉，带编号）

- **P14**：热更新后不重启；启动页显示本地最新包的版本。
- **P8 / K16**：选包逻辑；包描述文件格式改为 `package.json` + `env`，更新包改名为 `<name>-<env>-v<ver>.asax`。
- **K13**：
  - **2026-12-18 修订**：撤回 deb 包名按客户端 name 区分及 Replaces 过渡；本迁移分支问卷与整合均沿用 develop 的 guojiajiance，不使用 Replaces。正式业务使用整合，独立客户端测试/演示范围可控且不与整合同时安装。包名按业务项目区分（国家监测 guojiajiance、区域监测 quyujiance），与客户端形态无关；安装前包名校验须与打包配置一致。
  - 同日追加决定：包名只配置于 deb.packageName，由 frame 注入构建信息供业务安装校验读取；修改后必须重新构建宿主，Linux installer 检查实际复用产物的记录。只处理 deb 包名，未扩大到其他 builder 元数据。源码已实现并验证，待 frame 集中发布后更新正式依赖并验收。
  - 安装目录改为 `/opt/<appId>`；
  - 用户数据目录改为 `<appData>/<name>`，不迁移；
  - 桌面快捷方式权限改为 755，归属对应用户。
- **K14 / K20**：Linux 大版本安装（安装器 → 终端 + pkexec → 静默），交出后退出；静默安装后自动重启并报告结果；deb 包名校验。
- **K5**：Windows 大版本改用 `shell.openPath` 拉起安装程序。
- **K10 / K4**：下载超时改为等响应头 180 秒、传输停顿 60 秒中止。
- **P13**：安装包留在系统临时目录，不删除。
- **F15 ④**：安装包文件名的环境段 `release` 改为 `prod`。
- **F15 ②**：mac `identity:null`。
- **F7-S6**：
  - 去掉默认菜单（Ctrl+R、DevTools、缩放、F11 失效）；
  - DevTools 热键改为 F5；
  - `window.open` 和外链交给系统浏览器，只接受 http(s)；
  - Linux 窗口图标改为 `app-icon.png`。
- **F7-S4**：页面加载失败、渲染进程崩溃写日志。
- **F7-R1**（整合）：主进程未捕获异常只写日志、不弹框。
- **F7-R2**（整合）：退出前等日志写完。
- **F7-R3**：打开系统时间设置改用 toolkit，失败时弹框提示。
- **F7-S1 / F7-S2**：暂不加密（F7-S2 待讨论）。
- **F7-S3 / F16**：不再打包 `addons/`、`resources/icons`。
- **F7-B3**：主进程不再去掉 console。
- **F7-S7**：splitChunks。
- **F8 / F13 / F12**：龙芯改为 `loongarch64`，不再依赖龙芯的 npm 源。
- **F7-T2**：Electron 改从 npmmirror 下载。
- **K18 / P11**：单实例抢锁失败后直接返回。
- **K17**：systemDesc 去掉换行。
- **K1 / K2 / K8**：日志改为 `UserData/Logs`，跨上下文的 Error 能正确记录，增加六个级别。
- **§8.3**：启动页 ready-to-show 后淡入；主窗口 ready-to-show 后显示、不淡入；问卷启动页去掉图标字体。
- **记忆：子应用重构**：子应用在同一窗口切页面；不再提供 vm 沙箱上下文（宿主的 require、`coreFrameCookie`、`coreFrameSoftware`、partition、filePath）；子应用自己的 preload 不执行；可直接从一个子应用切到另一个。
- **记忆：暂不开放项目自定义 NSIS 片段**：整合 develop 的 `customUnInstall` 额外清理（`%LOCALAPPDATA%`、`%APPDATA%\eachina`、`%TEMP%\eaChina*`）暂不要。
- **bake 盘点「有意去掉」**：渲染进程 Node / remote、partition、子应用标志改为运行时判断、输出目录改为 `dist/`。

## 四、需要实测才能下结论的点

1. Q1、Q2、Q3：在客户端里打开交互式测评卷、显示历史图片。
2. Q4、Q5：在登录页、examFlow、作答页分别按 Alt+F4、在任务栏关闭、在低分辨率弹框点「确定」。
3. Q6：`webSecurity` 开启后跨域请求、OSS fetch、canvas；去掉 `disable-gpu` 后在虚拟机和云桌面上的渲染。
4. Q8、Q9：web 端的 Base64 匿名链接和模拟测评链接；刷新内页时首屏的表现。
5. Q12：用现有的 Dockerfile 和 default.conf 部署后访问 `/wj/login.html`；update.json 由谁提供。
6. Z1：后台 `/portal/api/func/client/version/info` 是否为 `eachinacoreframe-linux-<arch>` 单独配置了版本。
7. Z2–Z5：断网、取消、重试、加载失败这几种异常路径。
8. P1、P3、P8：Windows 覆盖安装与卸载；Linux 卸载旧包 `guojiajiance` 后的影响。
9. R2：重启后 CDN 配置是否取到旧缓存。
10. R4：考场有代理时工具箱的连通检测结果。
