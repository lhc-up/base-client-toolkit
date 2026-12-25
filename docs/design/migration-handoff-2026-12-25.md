# 迁移阶段交接与源码重新检出

2026-12-25，用户决定本轮迁移告一段落，删除旧工作目录，长期维护的 npm 包以后从远程仓库重新 clone。本文记录阶段状态，不因此启动新修复、发版或部署。

## 长期维护仓库

| 仓库 | npm 包及当前版本 | 职责 |
|---|---|---|
| [base-client-frame](https://github.com/lhc-up/base-client-frame) | `@base-client/frame@0.1.2` | 构建、打包与安装器预设 |
| [base-client-toolkit](https://github.com/lhc-up/base-client-toolkit) | `@base-client/toolkit@0.1.4` | 运行时通信、宿主、包管理与工具能力 |
| [base-client-deb-installer](https://github.com/lhc-up/base-client-deb-installer) | `@base-client/deb-installer@0.1.1` | Linux deb 安装流程 |
| [base-client-electron-builder](https://github.com/lhc-up/base-client-electron-builder) | 下列 6 个改版包 | electron-builder 改版与内部依赖 |

改版仓库中的 `@base-client/app-builder-lib`、`@base-client/dmg-builder`、`@base-client/electron-builder-squirrel-windows`、`@base-client/electron-builder` 为 `24.13.3-bc.1`；`@base-client/builder-util`、`@base-client/electron-publish` 为 `24.13.1-bc.1`。整个仓库一起维护，不拆开迁移这些子包。

依赖关系：frame 使用改版 electron-builder；toolkit 使用 deb-installer。业务项目依赖正式 npm 版本，不依赖这些源码仓库的本地路径。此次整理只提交文档和既有未跟踪资料，不修改包代码、版本或发布 npm。

## 业务项目状态

| 项目 | 分支 | 阶段最后代码提交 |
|---|---|---|
| 问卷 `questionnaire-answer-v3.0` | `feature-base-client` | `b832243b8f13676531ca45f26cd1aad0b1fc25b8` |
| 整合 `eachinaclientframe` | `feature-base-client` | `d8dcaa34c6075cf8ae874532edc0fd2b6e53a6da` |

两项目使用 toolkit `^0.1.4`、frame `^0.1.2`，阶段验证时实际安装为 0.1.4 / 0.1.2。业务主仓在既有代码目录，旧工作目录内的问卷副本和旧迁移仓不再作为维护入口。

原差异清单 42 项加本轮复核 N1、N2，共 44 项。状态为：27 项完成接入、15 项保留关闭、N1 代码已提交推送且候选包构建验证完成但未实际分发验收、Z1 暂缓。不要将这些状态合并声称“全部已生产发布”。F1–F10 按一组计，不另增加十个问题。

- **N1**：只修改问卷 answerUtil 的删除 Promise 返回和 await 顺序，并补四项回归，已随 b832243b 推送。Jest 83 项、renderer/script 65 项、lint/diff 通过；实际源码及包内编译方法的真实 Electron IPC 对照各 50 次，旧 develop 和修复版均未命中旧题本，使用受控后台数据。无需发布 npm。
- **N1 分发状态**：隔离构建的候选为 `questionaire-prod-v2.7.2.asax`，SHA-256 `a1258ecb309d07d9ba37058cfe3d4e782d60afd2b0f08c7bb49de7fa78a83a45`，295 个归档条目。未上传 OSS、未改线上 update.json、未发布安装包；该同版本候选不代表能触发升级。以后实际分发需另行明确环境、版本和入口。仍运行旧架构的客户端首次迁移需安装包升级。
- **N2**：旧资源下载尚未结束时快速退出、重新进入，旧循环可能受共用 canDownload 重置影响，继续下载及发通知。用户基于实际资源体积较小、退出通常已足够下载完成，接受现有风险并保留关闭；未实施挂载标记、暂停/恢复/停止改造。不需要新增恢复机制：进入概览会重新预加载并复用已完成缓存。
- **Z1**：整合 Linux 请求更新的 identification 未恢复 `eachinacoreframe-linux-<arch>` 后缀，沿用前后端共同讨论的暂缓决定。Linux 生产发布前需单独确认，不应擅自改宿主 name 或数据目录。

最后实际比对的 develop：问卷 `4f0894b491a5e6ea0f649ed7dac18120108623e5`，整合 `7ebf12e9fde82bf635d7e9a5c66cb7624f212492`。以后重新核对业务差异，仍应分别 fetch 两项目最新 develop，再记录 SHA 和实际对比，不把本文旧 SHA 当作届时的最新基线。逐条决策后实施，已接受的行为不自动重开。

## 维护资料归属

- 当前底座契约：各包 README、`docs/design/`，frame 的 `docs/*-contract.md`。
- 跨仓库基线条目：[baseline-checklist.md](baseline-checklist.md)。旧进度段落属于历史，以本文的阶段状态说明为准。
- 最终业务决定明细：[原差异清单存档](history/develop-diff-2026-12-01.md)、[追加业务复核存档](history/develop-business-recheck-2026-12-24.md)。它们是冻结历史，后续状态维护在本文，不把里面的临时路径视作依赖。
- 原始设计来源：[历史设计索引](history/README.md)。仅保留必要设计文档，旧 bake 项目、示例、测试目录和工作区不需要一起恢复。
- frame 未决构建元数据讨论：[讨论文档](https://github.com/lhc-up/base-client-frame/blob/main/docs/plans/2026-09-25-effective-builder-metadata-discussion.md)。保留为待讨论事项，不作为本轮已实施功能。

真实后台完整作答、真实局域网和全部 Linux/macOS 安装升级未因此补做验收；已有受控验证的边界继续保留。

## 重新 clone

可在任意新的代码目录执行，例如 `E:\code\npm`：

```powershell
git clone https://github.com/lhc-up/base-client-frame.git
git clone https://github.com/lhc-up/base-client-toolkit.git
git clone https://github.com/lhc-up/base-client-deb-installer.git
git clone https://github.com/lhc-up/base-client-electron-builder.git
```

各仓按自身 README 安装开发依赖。frame 的 Node 要求为 `^20.19.0 || ^22.13.0 || >=24`；本轮使用 Node 22.15.1。运行时 Node 与构建期 Node 不是同一约束，见 toolkit README。

旧工作目录、node_modules、构建缓存、CodeGraph 索引、临时探针及过程产物都不是 clone 必需项。全局 npm link 若仍指向旧 toolkit 目录，应先解除；以后确需本地联调，再从新源码目录建立链接。正式业务继续使用已发布的 npm 依赖。
