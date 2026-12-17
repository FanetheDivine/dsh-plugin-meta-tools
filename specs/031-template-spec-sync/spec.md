# Feature Specification: 同步模板的 Spec 工作流变更

**Feature Branch**: `docs/031-template-spec-sync`

**Created**: 2026-12-17

**Status**: Waived

**Input**: User description: "要求完全同步模板的 spec 变更，包括前端和移除 `.specify` 上游外壳两个主要部分。完全自行推进，包括合并 PR 和收尾。参考模板仓库：`D:\Git\self\dsh-plugin-template`（最新变更见 PR #31 等）。"

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-17

- [D-001] Q: 同步范围如何界定？ -> A: 同步模板自 PR #22 之后与 Spec 工作流相关的全部变更，包括合并轮询与主工作区整理、放弃模式关闭 PR 与删除远程分支、中途 intake、宪章原则 VI（前端 UI 风格）、阶段提交规则与移除 `.specify` 上游外壳；不复制模板的项目专属源码、示例与 README 变更。
- [D-002] Q: 是否保留本项目宪章的既有本地化内容？ -> A: 保留原则 I 的传递依赖校验、原则 II 至 V 的本项目口径与既有修订记录，只新增原则 VI、迁移路径并升级版本。
- [D-003] Q: 是否保留本项目的实机测试 skill 本地化内容？ -> A: 保留，不同步模板的 `real-device-test` skill。
- [D-004] Q: skill 的 front matter 如何处理？ -> A: 与模板一致删除 `compatibility`，`source: local`；`author` 写本仓库 `dsh-plugin-meta-tools`。
- [D-005] Q: 是否执行交互式访谈、计划审查与用户验收？ -> A: 用户已授权完全自行推进，包括创建并合并 PR、完成收尾；本轮按推荐方案执行，完整规格与计划记为 `Waived`。

## Review Record

- 2026-12-17 | Decision: Waived | Scope: current full document | Open items: none | Risks: 同步范围由模板当前文件决定；模板后续再变时需再次同步；worktree 脚本行为变化由既有测试覆盖，未做实机验证

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 前端 UI 遵循 DSH 原生风格 (Priority: P1)

开发前端界面时，Agent 在宪章中读到原则 VI，按 DSH 原生风格实现，优先复用宿主组件与主题令牌；需要偏离时在计划的 Complexity Tracking 中记录理由。

**Why this priority**: 前端界面直接嵌入 DSH，原生风格与组件复用是后续前端变更的共同约束。

**Independent Test**: 阅读 `.specify/constitution.md`，确认存在原则 VI、版本为 `2.2.0`，且 `docs/development.md` 只链接该条款。

**Acceptance Scenarios**:

1. **Given** 查阅 `.specify/constitution.md`，**When** 查看原则列表，**Then** 存在 `VI. 前端 UI 风格`，包含 MUST 原生风格、SHOULD 微调与复用、偏离时记录 Complexity Tracking。
2. **Given** 查阅 `docs/development.md` 的「前端构建」，**When** 查找 UI 约束，**Then** 链接指向 `.specify/constitution.md` 原则 VI。

### User Story 2 - `.specify/` 只保留自有资产且 skill 直接定位 (Priority: P1)

Agent 在特性 worktree 中执行任一 `speckit-*` skill，按当前分支定位 `specs/<NNN>-<name>/`，直接读取 `.specify/templates/` 与 `.specify/constitution.md`，不调用上游 bash 脚本，也不读取 hook 配置。

**Why this priority**: 上游脚本在 Windows 上阻断流程，hook 与双份渲染源增加维护负担。

**Independent Test**: 列出 `.specify/` 跟踪文件恰好 13 个；在 `.dsh/skills/` 搜索 `extensions.yml`、`hooks.` 无结果；审读 skill 定位步骤。

**Acceptance Scenarios**:

1. **Given** 本变更完成，**When** 列出 `.specify/` 跟踪文件，**Then** 只有 `constitution.md`、`worktree-config.yml`、5 个模板与 6 个脚本。
2. **Given** 位于 `docs/031-template-spec-sync` 分支，**When** 执行 `speckit-plan`，**Then** feature 目录解析为 `specs/031-template-spec-sync/`。
3. **Given** 不在符合约定的分支，**When** 执行需要 feature 目录的 skill，**Then** 停止并指引先执行 `speckit-worktree-create`。

### User Story 3 - 主流程与 issue 规则对齐模板 (Priority: P1)

Agent 查阅 `AGENTS.md`，主流程以 `speckit-worktree-create` 为步骤 1，`speckit-intake` 处理任意来源的 issue，规划文档与实施阶段按门禁分别提交。

**Why this priority**: 流程入口、issue 记录与提交边界需要与 skill 配合，缺一项就会绕过分流或破坏历史。

**Independent Test**: 阅读 `AGENTS.md` 流程表、issue 说明与提交规则，确认与 skill 描述一致。

**Acceptance Scenarios**:

1. **Given** 收到新需求，**When** 查看主流程，**Then** 步骤 1 为 `speckit-worktree-create`，步骤 2–8 依次为 specify、clarify、plan、tasks、analyze、implement、worktree-finish，末行为 `speckit-intake`。
2. **Given** 流程途中收到子代理汇报或自行发现的缺陷，**When** 查看 issue 说明，**Then** 任一来源都先经 `speckit-intake` 记录到 `specs/<NNN>-<name>/issues.md`。
3. **Given** 规划文档更新或实施阶段完成，**When** 查看提交规则，**Then** 明确门禁节点独立提交、每阶段一个实施 commit、禁止用 reset 或 rebase 抹除历史。

### User Story 4 - worktree 脚本与测试同步模板最新行为 (Priority: P2)

维护者运行 worktree 脚本时，交付与放弃模式按模板最新行为整理主工作区、关闭 PR 并删除远程分支；测试覆盖这些行为并通过质量门禁。

**Why this priority**: 脚本移动路径后，测试与脚本行为必须与模板一致才能收尾。

**Independent Test**: 运行 `pnpm format && pnpm full-check`，worktree 与 sync-main 测试全部通过。

**Acceptance Scenarios**:

1. **Given** 主工作区不满足约束，**When** 运行 `sync-main.sh --prepare`，**Then** 保存未提交变更与未推送提交后快进 `main`。
2. **Given** 放弃模式存在 open PR 与远程分支，**When** 运行 `finish-worktree.sh --abandon`，**Then** 关闭 PR、删除远程分支并清理本地 worktree 与分支。

### Edge Cases

- 历史 `specs/` 与 `changelogs/` 中的旧 `.specify/` 路径保持原样。
- 其他 worktree 合并新 `main` 后按新路径继续工作。
- 分支名不含编号段时，需要 feature 目录的 skill 停止并给出指引。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/` MUST 只保留宪章、`worktree-config.yml`、5 个产物模板与 6 个 worktree 脚本，布局为 `.specify/constitution.md`、`.specify/worktree-config.yml`、`.specify/templates/`、`.specify/scripts/`。
- **FR-002**: `.specify/` 中的上游外壳 MUST 删除，包括 `.specify/.gitignore`、`extensions.yml`、`extensions/`、`init-options.json`、`integration.json`、`integrations/`、`scripts/bash/`、`workflows/` 与 `memory/.constitution-template.json`。
- **FR-003**: 宪章 MUST 新增原则 `VI. 前端 UI 风格`，版本升至 `2.2.0`，保留本项目既有原则与修订记录。
- **FR-004**: `.dsh/skills/speckit-*` MUST 同步模板当前内容，删除 hook 检查段与上游脚本调用，按当前分支定位 feature 目录并直接读取模板与宪章，front matter 反映本仓库自有。
- **FR-005**: `.dsh/skills/speckit-intake/SKILL.md` MUST 新增并同步模板内容。
- **FR-006**: `tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts` MUST 同步模板当前内容并从 `.specify/scripts/` 运行脚本。
- **FR-007**: `.specify/scripts/` MUST 同步模板当前脚本行为，配置读取与 base ref 校验使用新布局。
- **FR-008**: `AGENTS.md` MUST 同步模板当前主工作区约束、主流程表、issue 说明与提交规则，并保留本项目说明。
- **FR-009**: `docs/development.md` MUST 更新宪章链接、Spec Kit 流程表、维护说明、文件地图，并在「前端构建」加入原则 VI 链接。
- **FR-010**: `docs/how-it-works.md` 与 `docs/known-risks.md` 的宪章链接 MUST 指向 `.specify/constitution.md`。
- **FR-011**: 根目录 `.gitignore` MUST 删除 `.specify/extensions/*/.specify-dev/` 条目。
- **FR-012**: `src/` 运行时源码 MUST 保持不变。
- **FR-013**: `CHANGELOG.md` MUST 记录本次同步。

### Key Entities

- **宪章**：`.specify/constitution.md`，项目硬约束。
- **工作流 skill**：`.dsh/skills/speckit-*`，由本仓库维护的流程说明。
- **worktree 脚本**：`.specify/scripts/*.sh` 与 `.specify/worktree-config.yml`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `git ls-files .specify` 恰好列出 13 个文件。
- **SC-002**: 除 `specs/` 与 `changelogs/` 外，搜索旧 `.specify/` 路径与 `extensions.yml` 无有效引用。
- **SC-003**: `.dsh/skills/` 中搜索 `extensions.yml`、`hooks.`、`before_specify`、`after_implement` 无结果。
- **SC-004**: `git diff main -- src/` 输出为空。
- **SC-005**: `pnpm format && pnpm full-check` 退出码为 0。
- **SC-006**: 宪章版本为 `2.2.0`，含原则 VI；`docs/development.md` 含指向新路径原则 VI 的链接。

## Assumptions

- 模板仓库当前 `main`（提交 `3ecd88a`）代表最新状态。
- 本项目已有的依赖治理与元工具文档内容保持不变。
- 不复制模板的 `real-device-test`、示例工具与 README 变更。
