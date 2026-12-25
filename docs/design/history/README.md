# 历史设计与迁移记录

这些资料于 2026-12-25 清理旧工作目录前纳入版本管理。原始设计来自本地 `base-client.bake` 提交 `2c7f77ab611521194c13639daed57b6a6b221426`，仅在正文前增加历史说明，未修改原始正文。

当前接口及行为以本仓 README、`docs/design/` 与 [阶段交接](../migration-handoff-2026-12-25.md) 为准。历史设计中的提议、旧示例和待办不自动成为现行规范。

| 文件 | 内容 |
|---|---|
| [统一架构](2026-05-15-unified-architecture-design.md) | 原始包边界与整体架构 |
| [Toolkit](2026-05-15-toolkit-design.md) | 原始运行时工具包设计 |
| [Service](2026-05-15-service-design.md) | 原始跨进程请求设计 |
| [Notice](2026-05-17-notice-design.md) | 原始通知设计 |
| [业务差异清单](develop-diff-2026-12-01.md) | 逐项历史决定与验证范围 |
| [追加业务复核](develop-business-recheck-2026-12-24.md) | N1、N2 的触发条件、证据及处置 |

frame 的原始设计保存在 [frame 仓库](https://github.com/lhc-up/base-client-frame/blob/main/docs/design/history/README.md)。历史记录中的旧工作区和临时路径仅作出处，删除它们不会影响包的安装与运行。
