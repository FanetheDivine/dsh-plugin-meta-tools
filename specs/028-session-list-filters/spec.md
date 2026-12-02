# Feature Specification: 会话列表按 id 与标题筛选

**Feature Branch**: `feat/028-session-list-filters`

**Created**: 2026-12-02

**Status**: Waived

**Input**: User description: "meta-tools 的 `session_list` 工具增加两个参数——`sessionId` 和 `title`，两者都按模糊匹配、忽略大小写来筛选会话。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-02

- [D-001] Q: 两个参数的宿主名用 camelCase 还是 snake_case？ -> A: 用 `session_id` 与 `title`。宿主工具参数统一 snake_case，其他会话工具已使用 `session_id`。
- [D-002] Q: `title` 与既有 `query` 参数的关系？ -> A: `title` 取代 `query`，筛选语义保持不变。两个同义参数会让调用方二选一，因此只保留一个名字。
- [D-003] Q: 「模糊匹配」的口径？ -> A: 忽略大小写的子串匹配。参数值先裁掉前后空白，空串等同未提供。
- [D-004] Q: 两个参数同时给出时如何组合？ -> A: 与其他筛选取交集。`session_id` 先过滤，标题扫描只覆盖它命中的会话。
- [D-005] Q: `session_id` 片段命中 subagent 会话时如何处理？ -> A: 命中 subagent 时列出其主会话。结果仍按主会话输出，id 显示主会话 id。

## Review Record

- 2026-12-02 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户委托自行决策并发布，规格与计划不再逐轮送审；移除 `query` 属于参数改名，需要随 0.2.0 发布告知调用方。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 按会话 id 片段定位会话 (Priority: P1)

用户给出一截会话 id，AI 用它查列表，拿到完整 id 与标题，再读取日志或指挥该会话。

**Why this priority**: 日志、配置与用户消息里出现的常是 id 片段。缺少片段匹配时，AI 只能要求用户补全完整 id。

**Independent Test**: 在多个会话并存时用 id 片段调用列表工具，检查结果只含 id 含该片段的会话。

**Acceptance Scenarios**:

1. **Given** 存在 id 含 `0f3a` 的会话，**When** AI 用 `session_id: "0f3a"` 请求列表，**Then** 结果只含该会话。
2. **Given** 片段大小写与会话 id 不一致，**When** AI 请求列表，**Then** 结果与大小写一致时相同。
3. **Given** 片段属于某个 subagent 会话，**When** AI 请求列表，**Then** 结果列出该 subagent 的主会话。

---

### User Story 2 - 按标题片段查找会话 (Priority: P1)

用户说「找上周那个登录改造的会话」，AI 用标题片段查列表，得到匹配的会话。

**Why this priority**: 标题是用户唯一记得的线索，按标题筛选是查找历史会话的主路径。

**Independent Test**: 在多个会话并存时用标题片段调用列表工具，检查结果只含标题含该片段的会话。

**Acceptance Scenarios**:

1. **Given** 标题为 `Login refactor` 的会话，**When** AI 用 `title: "REFACTOR"` 请求列表，**Then** 结果只含该会话。
2. **Given** 参数值为空白，**When** AI 请求列表，**Then** 按未提供标题筛选处理，返回全部会话。

---

### User Story 3 - 两个片段同时收窄结果 (Priority: P2)

用户只记得标题的一小段和 id 的一小段，AI 同时给出两个片段，一次命中目标会话。

**Why this priority**: 单个片段可能有多个候选，第二个片段能省去逐条确认。

**Independent Test**: 构造多个 id 与标题交叉相似的会话，同时给出两个片段，检查结果只含两者都满足的会话。

**Acceptance Scenarios**:

1. **Given** 多个会话的 id 都含同一片段，**When** AI 同时给出标题片段，**Then** 结果只含标题也匹配的那个会话。
2. **Given** 候选超过标题扫描上限，**When** AI 给出 id 片段与标题片段，**Then** 扫描上限按 id 片段过滤后的候选计算。

---

### Edge Cases

- 参数值只有空白时按未提供处理。
- 片段命中调用方会话时，结果依既有规则排除该会话。
- 片段命中已归档会话时，依 `include_archived` 决定是否列出。
- 标题读取失败时依既有规则返回未匹配该筛选的结果并附 `note`。
- 候选超过扫描上限时，`note` 说明扫描了最新 200 个，并提示用缩小的参数收窄范围。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `session_list` MUST 接受可选参数 `session_id`（string），按会话 id 做忽略大小写的子串匹配。
- **FR-002**: `session_list` MUST 接受可选参数 `title`（string），按折叠标题做忽略大小写的子串匹配。
- **FR-003**: 两项筛选参数 MUST 先裁掉前后空白，空串按未提供处理。
- **FR-004**: 多项筛选同时给出时 MUST 取交集，包括工作区、工作目录、归档状态、`session_id` 与 `title`。
- **FR-005**: `session_id` 筛选 MUST 在标题扫描前生效，标题扫描上限按过滤后的候选计算。
- **FR-006**: `session_id` 片段命中 subagent 会话时 MUST 列出其主会话。
- **FR-007**: 候选超过标题扫描上限时 MUST 返回 `note`，说明扫描范围，并提示用 `workspace_id`、`cwd` 或 `session_id` 收窄。
- **FR-008**: 给出 `title` 时 MUST 读取折叠标题，`titles: false` 的其他行为保持不变。
- **FR-009**: 参数 `query` MUST 被移除，工具说明与配置页说明 MUST 改用 `title`。
- **FR-010**: 结果 MUST 保持 `total`、`returned`、可选 `note` 与 `sessions[]` 的结构，条目字段不变。
- **FR-011**: 用户文档 MUST 同步参数名与筛选规则。

### Key Entities *(include if feature involves data)*

- **会话记录**：宿主提供的会话日志头，含 `id`、创建时间、工作目录与父会话 id。
- **折叠标题**：从会话日志读出的标题快照，按会话 id 索引，可能缺失。
- **会话列表视图**：一次调用的结果，含候选总数、本页数量、可选说明与逐条会话摘要。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 给定大小写不一致的 id 片段，结果只含 id 含该片段的会话。
- **SC-002**: 给定大小写不一致的标题片段，结果只含标题含该片段的会话。
- **SC-003**: 同时给出两个片段时，结果只含两者都满足的会话。
- **SC-004**: `pnpm full-check` 通过，新增测试覆盖 id 片段、标题片段、两者组合与 subagent 命中。
- **SC-005**: npm registry 上的 `dsh-plugin-meta-tools@0.2.0` 可安装，包内 README 的参数说明与实际参数一致。

## Assumptions

- 会话 id 由宿主生成，比较时按字符串处理，片段匹配对大小写不敏感。
- 标题筛选依既有上限扫描最近的 200 个会话，本次不改变上限。
- 本次交付包含实现、测试、文档与 0.2.0 发布。