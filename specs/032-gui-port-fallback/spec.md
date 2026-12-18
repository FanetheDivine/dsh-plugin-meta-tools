# Feature Specification: GUI 端口占用时的系统分配回退

**Feature Branch**: `fix/032-gui-port-fallback`

**Created**: 2026-12-18

**Status**: Waived

**Input**: User description: "同步 dsh-plugin-template 提交 f7572fb 关于真机测试的变更：期望端口被占用时不再 kill 占用进程，而是改由系统选择空闲端口，实际端口以导出的 RDT_GUI_PORT 为准。"

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 应优先使用指定端口，还是始终由系统分配？ -> A: 指定端口空闲时使用指定端口；指定端口被占用时回退由系统分配空闲端口。
- [D-002] Q: 端口被占用时是否终止占用进程？ -> A: 保留占用进程运行，GUI 改用系统分配的端口启动。
- [D-003] Q: 实际端口如何告知后续步骤？ -> A: 脚本将实际端口导出为 `RDT_GUI_PORT`，并据此生成 `RDT_GUI_URL`。
- [D-004] Q: `real-device-test` 文档与仓库文档如何处理本仓库差异？ -> A: `SKILL.md` 保留本仓库针对 `src/client/locales.ts` 的热更新验证步骤，同步 `$RDT_GUI_PORT` 与占用回退说明；同步更新 `references/pitfalls.md` 中旧的终止进程描述；在 `docs/development.md` 测试表中补充 `tests/gui-up.test.ts`。
- [D-005] Q: 是否执行交互式访谈、计划审查与用户验收？ -> A: 用户已明确授权自行推进并合并 PR；按模板 `f7572fb` 方案推进，完整规格与计划记为 `Waived`。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 同端口遗留 GUI 进程仍保持运行，需在清理阶段按导出的 `RDT_GUI_PORT` 定位进程；本地未运行真实 DSH 宿主端到端验证，以桩命令自动化测试覆盖脚本逻辑

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 端口占用时 GUI 仍能启动 (Priority: P1)

测试者在执行 `gui-up.sh` 启动 GUI 时，目标端口已被其他进程占用。脚本保留占用进程，由系统为该 GUI 分配空闲端口，并把实际端口与访问地址导出给后续浏览器测试与清理步骤。

**Why this priority**: 终止占用进程会误杀无关服务；回退系统分配后多轮测试与并行测试都能稳定启动。

**Independent Test**: 先占用目标端口，再运行 `gui-up.sh`，确认占用进程存活、GUI 启动并可通过导出的地址访问。

**Acceptance Scenarios**:

1. **Given** 目标端口空闲，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** GUI 监听该端口。
2. **Given** 目标端口已被其他进程监听，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** 占用进程保持运行，GUI 监听系统分配的空闲端口。
3. **Given** GUI 已启动，**When** 脚本输出环境变量，**Then** `RDT_GUI_PORT` 为实际端口，`RDT_GUI_URL` 与之一致。

### Edge Cases

- 命令行未指定端口时，先按 `RDT_GUI_PORT`，再按默认端口 `3210` 取值。
- 宿主日志未给出实际端口或 token 时，脚本以失败退出并提示查看 `gui-run.log`。
- 同端口上一次测试遗留的 GUI 进程仍被保留；清理步骤依据 `RDT_GUI_PORT` 定位本轮 GUI 的进程号。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `gui-up.sh` MUST 按命令行端口参数、`RDT_GUI_PORT`、默认端口 `3210` 的顺序确定期望端口。
- **FR-002**: 期望端口空闲时，`gui-up.sh` MUST 让 GUI 监听该端口。
- **FR-003**: 期望端口被占用时，`gui-up.sh` MUST 让 GUI 监听系统分配的空闲端口，并保持占用进程运行。
- **FR-004**: `gui-up.sh` MUST 将实际监听端口导出为 `RDT_GUI_PORT`，并保证 `RDT_GUI_URL` 使用实际端口。
- **FR-005**: 宿主日志无法确定实际端口或 token 时，`gui-up.sh` MUST 以非零退出码失败并提示日志位置。
- **FR-006**: `real-device-test` skill 的说明文档 MUST 记录端口占用时由系统分配的行为与 `RDT_GUI_PORT` 的含义，并保持关联排查文档与开发者文档测试列表一致。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 目标端口被占用时执行 `gui-up.sh`，占用进程继续运行，GUI 在 1 轮尝试内启动成功。
- **SC-002**: 端口占用与空闲两种情况下，`RDT_GUI_PORT`、`RDT_GUI_URL` 都指向 GUI 实际监听的端口。

## Assumptions

- 宿主支持 `--port 0` 由系统分配端口，后端用例 `run-test.mjs` 已使用该方式。
- 改动只涉及 `real-device-test` skill 的启动脚本、说明文档与对应测试和开发者文档，不改动插件源码。
