---
description: "Task list for 032-gui-port-fallback implementation"
---

# Tasks: GUI 端口占用时的系统分配回退

**Input**: Design documents from `/specs/032-gui-port-fallback/`

**Prerequisites**: plan.md (Waived), spec.md (Waived), research.md, quickstart.md

**Tests**: 新增 `tests/gui-up.test.ts` 覆盖端口空闲、占用回退、端口来源顺序与日志缺失失败。

**Organization**: 按实施阶段分组，每个阶段完成后勾选本阶段 `[X]` 并形成 1 个独立实施 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可在同一阶段内并行修改不同文件
- **[Story]**: 所属用户故事（US1）

## Phase 1: 端口回退脚本与行为测试（US1）

**Goal**: `gui-up.sh` 在期望端口被占用时保留占用进程并改由系统分配端口，把实际端口导出为 `RDT_GUI_PORT` 与 `RDT_GUI_URL`；新增测试覆盖 FR-001 至 FR-005。

**Independent Test**: 运行 `pnpm run test:code -- tests/gui-up.test.ts`，空闲、占用、未指定端口与日志缺失四组用例全部通过。

- [X] T001 [US1] 修改 `.dsh/skills/real-device-test/scripts/gui-up.sh`：删除按端口 `taskkill` 占用进程的逻辑；期望端口非 `0` 且 `netstat -ano` 显示该端口处于 `LISTENING` 时改为 `--port 0`；从 `gui-run.log` 的访问地址解析实际端口，地址缺失时在期望端口非 `0` 时回退该端口，无法确定或地址与 token 都缺失时打印日志路径并以非零码退出；导出 `RDT_GUI_PORT` 为实际端口并据此输出 `RDT_GUI_URL`；更新脚本顶部注释
- [X] T002 [US1] 新增 `tests/gui-up.test.ts`：在临时目录创建 profile 与 POSIX 桩命令（`dsh`、`netstat`、`cygpath`、`taskkill`），覆盖端口空闲、端口占用传 `--port 0` 且不调用 `taskkill`、参数优先级（命令行 > `RDT_GUI_PORT` > `3210`）、日志缺少地址与 token 失败及系统分配端口日志无地址失败
- [X] T003 [US1] 运行 `pnpm format && pnpm check`，确认 `tests/gui-up.test.ts` 与既有门禁通过

**Checkpoint**: `gui-up.sh` 的端口回退与导出行为由自动化测试验证；本阶段形成 1 个实施 commit。

---

## Phase 2: skill 文档、开发者文档与变更记录（Polish）

**Goal**: 文档与脚本行为一致（FR-006），补齐 `docs/development.md` 与 `CHANGELOG.md`，通过全量质量门禁。

**Independent Test**: 审读 `.dsh/skills/real-device-test/SKILL.md`、`.dsh/skills/real-device-test/references/pitfalls.md` 与 `docs/development.md`，确认端口说明、测试列表与实际脚本一致，且 `pnpm full-check` 通过。

- [ ] T004 [P] 更新 `.dsh/skills/real-device-test/SKILL.md` 与 `.dsh/skills/real-device-test/references/pitfalls.md`：环境变量表 `RDT_GUI_PORT` 说明改为期望端口与占用回退，实际端口以导出值为准；阶段 3 说明占用时使用系统分配端口；阶段 2 迭代与阶段 5 清理按导出的 `$RDT_GUI_PORT` 定位 GUI 进程号（保留 `src/client/locales.ts` 热更新步骤）；同步 `pitfalls.md` 第 14 行的占用处理说明
- [ ] T005 [P] 更新 `docs/development.md` 测试表补充 `tests/gui-up.test.ts`，并在 `CHANGELOG.md` 补充本次变更条目
- [ ] T006 运行 `pnpm format && pnpm full-check`，确认代码检查、构建与产物测试全部通过

**Checkpoint**: 文档与脚本一致，全量门禁通过；本阶段形成 1 个实施 commit。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1（US1）**：无依赖，先完成脚本与测试。
- **Phase 2（Polish）**：依赖 Phase 1，文档描述最终行为并执行全量门禁。

### Within Each Phase

- T001 先于 T002、T003；T002 后运行 T003。
- T004 与 T005 可并行修改不同文件；之后运行 T006。

### Parallel Opportunities

- T004 与 T005 位于不同文档文件，可并行完成。

---

## Implementation Strategy

1. 完成 Phase 1：改脚本、写测试、跑门禁，提交实施阶段 commit。
2. 完成 Phase 2：更新 skill 文档、开发者文档与变更记录，跑全量门禁，提交实施阶段 commit。
3. 按 `quickstart.md` 可选做一次实机确认。

## Notes

- 不改动插件源码与发布内容，`dist` 构建产物不受影响。
- 提交规则遵循 `AGENTS.md`：规划文档在门禁节点提交；本文件随计划就绪提交。
