# Feature Specification: 迁移插件模板 Spec 流程与全部 Skill

**Feature Branch**: `chore/034-migrate-spec-skills`

**Created**: 2026-12-21

**Status**: Waived

**Input**: User description: "将插件模板 dsh-plugin-template 的 spec 流程完整迁移到本项目，并把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

- 无

## Clarifications

### Session 2026-12-21

- [D-001] Q: 模板 `.dsh/skills` 中 `real-device-test` 与 `release` 在本项目中存在包名或用例适配差异，是否全部按模板版本覆盖（含删除模板已移除的 `speckit-checklist`）？ -> A: 是。按用户指令「把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）」全部对齐模板版本，并删除 `speckit-checklist/`。
- [D-002] Q: 本次流程迁移是否保持在纯流程/文档/skill 范围，不改插件源码 `src/` 与单元测试 `tests/`？ -> A: 是。仅迁移 Spec 流程模板、`.dsh/skills/`、流程文档与 `CHANGELOG.md`，不改动 `src/` 与 `tests/`。
- [D-003] Q: 是否按用户授权跳过逐轮人工访谈与审查，以 `Waived` 推进至创建并合并 PR？ -> A: 是。按用户「自行推进到合并 PR（实现、验证、提 PR 并合并）」授权记为 `Waived` 并直接推进。

## Review Record

- 2026-12-21 | Decision: Waived | Scope: current full document | Open items: none | Risks: 覆盖 `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/SKILL.md` 后，其中包名与实机用例将回到插件模板版本；该取舍直接遵循用户「以模板版本为准，与项目现有 skill 的差异按模板对齐」指令。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 完整同步模板 `.dsh/skills` 全部技能 (Priority: P1)

开发者与 Agent 在本项目中使用 `.dsh/skills/` 时，全部技能目录与文件内容与插件模板 `dsh-plugin-template` 保持完全一致，使 Spec Kit、`release` 与 `real-device-test` 技能遵循模板最新版本。

**Why this priority**: 用户明确要求将模板 `.dsh/skills` 下全部 skill 完整复制并以模板版本为准，这是本次迁移的核心交付范围。

**Independent Test**: 对比插件模板 `.dsh/skills/` 与本项目 `.dsh/skills/` 的目录清单与文件内容，确认无遗漏、无多余技能且逐文件一致。

**Acceptance Scenarios**:

1. **Given** 本项目当前存在 `.dsh/skills/speckit-checklist/` 且部分技能与模板存在差异，**When** 完成技能迁移，**Then** 删除 `speckit-checklist/`，保留与模板一致的 13 个技能目录，且目录下所有文件内容与模板完全一致（结构差异比对 + `[Unit: Function I/O]` 门禁回归）。
2. **Given** 模板中的 `speckit-*` 技能包含分支格式校验、前置产物拦截、`speckit-implement` 阶段提交与敏感信息禁止、外部缓存公开引用以及 `worktree-finish` 主工作区与禁强删护栏，**When** 检查迁移后的 `.dsh/skills/speckit-*/SKILL.md`，**Then** 上述规则完整保留且与模板一致（纯文档与技能规则核查，不涉及 `[Real-Device: DSH]` 运行时改动）。

---

### User Story 2 - 迁移模板 Spec 流程模板与研究产物约定 (Priority: P1)

开发者与 Agent 执行 Spec Kit 流程时，`.specify/templates/` 与模板保持一致，提供统一的 `research-template.md` 骨架，并移除已废弃的审查区块与 `checklist-template.md`。

**Why this priority**: `speckit-specify` 与 `speckit-plan` 技能依赖 `.specify/templates/` 下的模板文件，模板不对齐会导致技能与产物模板脱节。

**Independent Test**: 核查 `.specify/templates/` 文件清单与各模板内容，确认与插件模板一致；确认 `.specify/constitution.md` 保持项目既有插件定制条款不变。

**Acceptance Scenarios**:

1. **Given** `.specify/templates/` 当前存在 `checklist-template.md` 且缺少 `research-template.md`，**When** 完成模板迁移，**Then** 删除 `checklist-template.md`，新增 `research-template.md`，并使 `spec-template.md` 与 `plan-template.md` 与插件模板完全一致。
2. **Given** `.specify/scripts/`、`.specify/worktree-config.yml`、`tasks-template.md` 与 `constitution-template.md`，**When** 对比插件模板，**Then** 全部脚本、配置与其余模板继续与插件模板保持一致。

---

### User Story 3 - 同步项目开发流程文档与变更日志 (Priority: P2)

开发者与 Agent 阅读 `AGENTS.md` 与 `docs/development.md` 时，看到的主流程步骤、技能职责、`speckit-clarify` 通用提问定位、提交规则及文件地图与迁入的 Spec Kit 流程一致，同时保留本项目的插件说明与代码结构信息。

**Why this priority**: 文档与技能口径一致才能保证后续会话按新流程执行而不产生规则冲突。

**Independent Test**: 逐节核查 `AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md`，确认流程说明与新技能一致且未丢失本项目特有的插件名称、测试清单与源码地图。

**Acceptance Scenarios**:

1. **Given** `AGENTS.md` 的「开发流程」与「提交规则」，**When** 同步模板流程，**Then** 主流程为 7 步（`speckit-worktree-create` → `speckit-specify` → `speckit-plan` → `speckit-tasks` → `speckit-analyze` → `speckit-implement` → `speckit-worktree-finish`），保留「关于 `issue` 的说明」，并将提交规则对齐为「产生文件变更的每个步骤结束后 commit、每个实施阶段对应一个 commit、禁止抹除已提交 commit」，同时保留本项目的「项目说明」与「文档索引」。
2. **Given** `docs/development.md` 的「Spec Kit 流程」「维护 Spec Kit 流程」与「文件地图」，**When** 同步模板流程，**Then** 命令表、技能职责与 `.dsh/skills/` / `.specify/` 文件地图对齐模板新流程，同时保留本项目特有的安装、测试文件清单与 `src/` 文件地图；`CHANGELOG.md` 在 `## Unreleased` 下补充本次迁移条目。

---

### Edge Cases

- 模板 `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/SKILL.md` 覆盖后，其中包含面向模板的包名与示例工具名；该行为由用户「以模板版本为准，与项目现有 skill 的差异按模板对齐」的明确要求决定，不额外引入偏离模板的本地修改。
- 本次迁移仅变更流程文档、模板与技能文件，不修改 `src/` 与 `tests/`；仍须执行 `pnpm format && pnpm run full-check` 门禁验证。
- 本次不将模板独有的 `.github/workflows/ci.yml`（模板禁用发布）、`docs/template-conversion.md` 与 `.agents/` 并入本项目，避免覆盖本插件已启用的发布流水线。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 仓库 `.dsh/skills/` MUST 与插件模板 `dsh-plugin-template` 的 `.dsh/skills/` 完全一致，包含全部 13 个技能目录及内部脚本与参考文档，并移除模板已删除的 `.dsh/skills/speckit-checklist/`。
- **FR-002**: 仓库 `.specify/templates/` MUST 与插件模板的 `.specify/templates/` 完全一致：新增 `research-template.md`，删除 `checklist-template.md`，并按模板更新 `spec-template.md` 与 `plan-template.md`。
- **FR-003**: 仓库 `.specify/constitution.md`、`.specify/scripts/` 与 `.specify/worktree-config.yml` MUST 保持项目现有有效约束与脚本不变，不引入 `dsh-plugin-template` 的模板转化或示例插件专属文案。
- **FR-004**: `AGENTS.md` MUST 将「开发流程」与「提交规则」同步为模板的 7 步主流程与步骤/阶段提交规则，同时保留本项目的「项目说明」「文档索引」「主工作区」「关于 `issue` 的说明」与「写作规范」。
- **FR-005**: `docs/development.md` MUST 将「Spec Kit 流程」「维护 Spec Kit 流程」及文件地图中的 `.dsh/skills/`、`.specify/` 描述同步为模板口径，同时保留本项目的环境要求、安装说明、命令表、测试表与 `src/` 文件地图。
- **FR-006**: `CHANGELOG.md` MUST 在 `## Unreleased` 节追加本次流程与技能迁移说明，且所有跟踪文件 MUST 遵守宪章原则 V（禁止包含本机盘符绝对路径）。
- **FR-007**: 变更完成后 MUST 通过 `pnpm format && pnpm run full-check` 交付门禁（`[Unit: Function I/O]` 现有全量源码测试与产物打包测试均通过）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 与 `.specify/templates/` 对插件模板执行目录与文件差异比对时，差异数为 0。
- **SC-002**: `AGENTS.md` 与 `docs/development.md` 中不再存在 `speckit-checklist`、`checklist-template.md` 或已废弃的 `Approved`/`Waived` 门禁流程描述。
- **SC-003**: 所有新增或修改的跟踪文件中不包含任何本机绝对路径（符合宪章原则 V）。
- **SC-004**: `pnpm format && pnpm run full-check` 以退出码 0 通过。

## Assumptions

- `.specify/scripts/`、`tasks-template.md`、`constitution-template.md` 与 `.specify/worktree-config.yml` 在当前仓库中已与模板一致，迁移后经比对确认无差异即可。
- 本次变更属于纯流程、模板、技能与文档迁移，不涉及运行时前端或后端代码改动，无需执行真实宿主实机测试。
