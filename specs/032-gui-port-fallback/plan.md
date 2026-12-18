# Implementation Plan: GUI 端口占用时的系统分配回退

**Branch**: `fix/032-gui-port-fallback` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Input**: `specs/032-gui-port-fallback/spec.md`

**Status**: Waived

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 指定端口与系统分配的优先级？ -> A: 指定端口空闲时优先使用，占用时回退系统分配。
- [D-002] Q: 端口被占用时是否终止占用进程？ -> 答：保持占用进程运行，GUI 改用系统分配端口。
- [D-003] Q: 实际端口如何传给后续步骤？ -> 答：导出为 `RDT_GUI_PORT`，`RDT_GUI_URL` 使用实际端口。
- [D-004] Q: 本仓库特定文档如何对齐？ -> 答：`SKILL.md` 保留 `src/client/locales.ts` 热更新步骤并同步 `$RDT_GUI_PORT`；`references/pitfalls.md` 同步端口占用处理说明；`docs/development.md` 补充 `tests/gui-up.test.ts`。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 旧版宿主日志无访问地址且以 `--port 0` 启动时无法确定端口，脚本将失败并提示日志；本地未运行真实 DSH 宿主端到端验证，以桩命令自动化测试覆盖脚本逻辑

## Summary

`gui-up.sh` 保留占用目标端口的进程运行。目标端口空闲时沿用原端口；被占用时以 `--port 0` 启动，由宿主分配空闲端口。脚本从 `gui-run.log` 中的访问地址解析实际端口，导出为 `RDT_GUI_PORT` 并据此生成 `RDT_GUI_URL`。同步更新 `real-device-test` skill 说明与排查文档、`docs/development.md` 测试表，并用 PATH 桩新增 `tests/gui-up.test.ts` 行为测试。

## Technical Context

**Language/Version**: skill 脚本为 Bash；测试为 TypeScript + vitest

**Primary Dependencies**: Git Bash 的 `cygpath`、`netstat`；宿主 `dsh --port` 支持 `0` 由系统分配端口（`run-test.mjs` 已使用）

**Storage**: profile 目录下的 `gui-run.log`

**Testing**: 仓库门禁 `pnpm format && pnpm full-check`；新增 `tests/gui-up.test.ts` 以桩命令 `dsh`、`netstat`、`cygpath`、`taskkill` 运行脚本，无需真实宿主

**Target Platform**: Windows + Git Bash 为脚本目标环境；测试在 Windows 与 Linux CI 均可运行，桩脚本用 POSIX sh

**Project Type**: DSH 插件，含实机测试 skill 与脚本

**Constraints**: 不改动插件源码与发布内容；占用检测沿用 `netstat -ano` 输出匹配；保留清理阶段终止本轮 GUI 进程的说明

**Scale/Scope**: 改动 `gui-up.sh`、`SKILL.md`、`references/pitfalls.md`、`docs/development.md`、`CHANGELOG.md`，新增 `tests/gui-up.test.ts`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结论 | 依据 |
| --- | --- | --- |
| I 宿主依赖版本 | 通过 | 不新增或升级 `@deepseek-ai/*` 依赖 |
| II 测试同步 | 通过 | 新增 `tests/gui-up.test.ts` 验证端口回退、参数顺序、不调用 `taskkill` 与实际端口导出 |
| III 文档结构 | 通过 | 端口行为与 `RDT_GUI_PORT` 归属 `real-device-test` skill；`docs/development.md` 同步补充测试文件列表；推送前更新 `CHANGELOG.md` |
| IV 质量门禁 | 通过 | 实施后与交付前运行 `pnpm format && pnpm check` 与 `pnpm full-check` |
| V 公开引用 | 通过 | 测试、spec、plan 与文档只使用临时目录、回环地址与仓库内路径 |
| VI 前端 UI 风格 | 通过 | 不涉及前端 UI |

结论：逐条通过；流程上因用户明确要求「自行推进并合并 PR」，跳过交互式审查与仅等待合入限制，记录于下方 Complexity Tracking。

## Project Structure

### Documentation (this feature)

```text
specs/032-gui-port-fallback/
├── checklists/
│   └── requirements.md
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
.dsh/skills/real-device-test/
├── SKILL.md
├── references/
│   └── pitfalls.md
└── scripts/
    └── gui-up.sh
docs/
└── development.md
tests/
└── gui-up.test.ts
CHANGELOG.md
```

**Structure Decision**: 沿用现有 skill 目录、`docs/` 开发者文档与 `tests/` 顶层测试布局。本变更为内部脚本与文档调整，无新增实体或对外接口契约，跳过 `data-model.md` 与 `contracts/`。

## Implementation Details

### 1. 启动脚本

`.dsh/skills/real-device-test/scripts/gui-up.sh`：

1. 删除按端口查找并 `taskkill` 占用进程的两行。
2. 期望端口非 `0` 且 `netstat -ano` 显示该端口处于 `LISTENING` 时，将启动端口改为 `0`。
3. 启动后从 `gui-run.log` 的 `http://127.0.0.1:<端口>` 地址解析实际端口：
   - 地址存在时取地址中的端口。
   - 地址缺失且期望端口非 `0` 时取期望端口并拼接旧版宿主的访问地址。
   - 无法确定实际端口或地址与 token 都缺失时，打印日志路径并以非零码退出。
4. 导出实际端口为 `RDT_GUI_PORT`，`RDT_GUI_URL` 与实际端口一致。
5. 更新脚本顶部注释说明占用回退行为。

### 2. skill 文档与开发者文档

1. `.dsh/skills/real-device-test/SKILL.md`：
   - 阶段 2 迭代热更新步骤：`netstat -ano | grep ":$RDT_GUI_PORT " | grep LISTENING`（保留本仓库针对 `src/client/locales.ts` 的验证步骤）。
   - 阶段 3 说明端口占用时由系统分配空闲端口，占用进程保持运行，实际端口以导出的 `$RDT_GUI_PORT` 为准。
   - 阶段 5 清理中按 `$RDT_GUI_PORT` 查找 GUI 进程号。
   - 环境变量表：`RDT_GUI_PORT` 说明改为「期望 GUI 端口；被占用时由系统分配，`gui-up.sh` 导出实际端口」。
2. `.dsh/skills/real-device-test/references/pitfalls.md`：
   - 将第 14 行「`gui-up.sh` 启动前会结束占用端口的进程」更新为「`gui-up.sh` 在期望端口被占用时改由系统分配空闲端口，占用进程保持运行」。
3. `docs/development.md`：
   - 测试表补充 `tests/gui-up.test.ts` 一行。

### 3. 自动化测试

新增 `tests/gui-up.test.ts`：

1. 在临时目录创建 profile 与桩命令目录，把桩目录放在 `PATH` 首位。
2. 桩 `dsh` 记录参数并写 `gui-run.log`；`--port 0` 时模拟系统分配的端口。
3. 覆盖场景：
   - 端口空闲：使用期望端口，导出该端口，不调用 `taskkill`。
   - 端口占用：传入 `--port 0`，导出系统分配端口，不调用 `taskkill`。
   - 未指定端口：按命令行参数、`RDT_GUI_PORT`、默认 `3210` 顺序取值。
   - 日志缺少地址与 token：脚本非零退出。
   - 系统分配端口且日志无访问地址：脚本非零退出。

### 4. 变更记录

推送前在 `CHANGELOG.md` 补充本次变更条目。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 跳过交互式规格/计划确认与用户验收，并在 CI 通过后自行合并 PR | 用户要求「自行推进并合并 PR」 | 等待人工确认与合并违背用户明确的自主推进要求 |
