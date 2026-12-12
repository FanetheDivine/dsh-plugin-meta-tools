# Data Model: 对齐传递依赖并完善升级规范

## 1. 传递依赖锁定目标清单

| 包名 | 修复前锁定版本 | 目标范围 | 期望锁定版本 | 对应 `minimumReleaseAgeExclude` |
| --- | --- | --- | --- | --- |
| `@deepseek-ai/cordis-plugin-include` | `1.1.0` | `~1.2.0` | `1.2.0` | `@deepseek-ai/cordis-plugin-include@1.2.0` |
| `@deepseek-ai/cordis-plugin-group` | `1.1.0` | `~1.2.0` | `1.2.0` | `@deepseek-ai/cordis-plugin-group@1.2.0` |
| `@deepseek-ai/cosmokit` | `1.9.0` 与 `1.10.0` | `~1.10.0` | 仅 `1.10.0` | `@deepseek-ai/cosmokit@1.10.0` |

## 2. 宪章与文档归属映射

| 文档 | 职责归属 | 本次变更内容 |
| --- | --- | --- |
| `.specify/memory/constitution.md` | 变更硬约束唯一事实源 | 原则 I 补充传递依赖与传递 `peerDependencies` 更新校验规则，版本号 `2.0.1` → `2.1.0` |
| `docs/known-risks.md` | 宿主与依赖风险说明 | `## 宿主版本` 补充旧版传递 `peerDependencies` 锁留风险，链接宪章原则 I |
| `docs/development.md` | 开发者命令与流程说明 | 补充升级宿主依赖后的锁文件与 `pnpm peers check` 核验步骤，链接宪章原则 I |
| `CHANGELOG.md` | 分支变更日志 | 记录本次传递依赖对齐与规范更新条目 |
