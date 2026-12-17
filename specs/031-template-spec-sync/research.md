# Research: 同步模板的 Spec 工作流变更

## R-001 同步来源

- Decision: 以模板仓库 `main` 当前提交 `3ecd88a` 为准，同步 `PR #22` 至 `#31` 中与 Spec 工作流相关的资产。
- Rationale: 模板已将工作流沉淀为自有资产，`.specify/` 精简为 13 个文件，skill 直接按分支定位。
- Alternatives Considered: 只同步 `#29` 与 `#31`。会遗漏 worktree 脚本行为、intake 与阶段提交规则，导致 skill 与脚本不一致。

## R-002 冲突文件处理

- Decision: 宪章保留本项目原则 I–V 与既有修订记录，只新增原则 VI、迁移路径并升至 `2.2.0`；`AGENTS.md` 与 `docs/development.md` 按模板当前结构合并本项目说明；skill 内容与模板一致，仅 `author` 改为本仓库。
- Rationale: 保留本项目已确认的依赖治理与元工具文档，同时获得模板完整工作流。
- Alternatives Considered: 整体覆盖模板文件。会丢失本项目专属宪章口径、工具文档与文件地图。

## R-003 测试与脚本

- Decision: 直接复制模板当前的 `.specify/scripts/`、`.specify/worktree-config.yml`、`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts`。
- Rationale: 脚本路径与行为、测试断言是一组变更，整体复制可保证测试覆盖与实现一致。
- Alternatives Considered: 只改测试路径。会遗漏 `--prepare`、放弃模式关闭 PR 与删除远程分支的最新行为。

## R-004 不纳入范围

- Decision: 不同步模板的 `src/`、`demo_echo` 示例、README、`real-device-test` skill、`docs/template-conversion.md` 与依赖版本。
- Rationale: 这些内容属于模板示例或本项目已有独立实现，与本次 Spec 工作流同步无关。
