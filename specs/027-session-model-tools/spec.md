# Feature Specification: 迁移会话模型工具

**Feature Branch**: `feat/027-session-model-tools`

**Created**: 2026-12-01

**Status**: Approved

**Input**: User description: "D:\Git\self\dsh-plugin-lark-bridge 这个工作区的插件使用了meta-tools插件 我希望可以把里面增加的功能迁移进来"

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 把哪些 lark-bridge 在 meta-tools 之上新增的能力迁移进本插件？ -> A: 只迁移 `list_models` 与 `session_model`。任务类型映射依赖调度配置，留在 lark-bridge。
- [D-002] Q: 两个新工具的默认开关取什么？ -> A: 默认开启，与现有十一个工具一致。
- [D-003] Q: 配置的默认模型不可用时，新建会话如何处理？ -> A: 不适用。本次不修改 `session_create`，沿用现有行为。
- [D-004] Q: 工具名、参数名与结果字段名怎么定？ -> A: 沿用 lark-bridge 的名称与字段。
- [D-005] Q: 本次是否同时修改 lark-bridge 删除它自己的实现？ -> A: 只交付 meta-tools。lark-bridge 的移除与预设调整另开变更。
- [D-006] Q: 两个新工具开关在配置页放在哪个分组？ -> A: 都放入“管理会话”分组。

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 新工具与 lark-bridge 调度预设重名，lark-bridge 升级前必须关闭 meta-tools 行的同名工具；新增两个工具需要同步配置页文案、测试与文档。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 查看可用模型与推理等级 (Priority: P1)

用户让 AI 选择模型时，AI 先列出宿主当前可用的全部 provider、每个 provider 下的模型，以及每条路由支持的推理等级，再据此选择路由。

**Why this priority**: 选择模型与推理等级依赖真实可用的路由。缺少目录时，AI 只能凭记忆编造 provider 或等级，请求会被宿主拒绝。

**Independent Test**: 在宿主挂载多个 provider 时调用列模型工具，检查结果覆盖每个 provider 与模型，并且每条路由的推理等级与宿主一致。

**Acceptance Scenarios**:

1. **Given** 宿主挂载了多个 provider，**When** AI 请求模型目录，**Then** 结果按 provider 列出每个模型的 id 与支持的推理等级。
2. **Given** 某个 provider 或模型的元数据读取失败，**When** AI 请求模型目录，**Then** 其余条目照常返回，失败项记录在单独的跳过列表中并注明原因。
3. **Given** 宿主未挂载模型目录服务，**When** AI 请求模型目录，**Then** 返回可理解的错误，说明服务不可用。

---

### User Story 2 - 切换已有会话的模型 (Priority: P1)

用户要求某个会话换用另一个模型。AI 校验路由后把选择写入该会话，切换从该会话的下一步开始生效，正在进行的回合保持原模型。

**Why this priority**: 会话创建后仍可能需要更强或更便宜的模型。没有切换工具时，用户只能重建会话，丢失上下文。

**Independent Test**: 对一个空闲会话切换模型，再发起一轮工作，检查该轮使用新路由，并确认结果报告了切换前的路由。

**Acceptance Scenarios**:

1. **Given** 目标会话存在且路由有效，**When** AI 切换该会话的模型，**Then** 该会话从下一步开始使用新路由。
2. **Given** 用户省略会话 id，**When** AI 切换模型，**Then** 切换 AI 自己所在的会话。
3. **Given** provider 或 model 为空，**When** AI 切换模型，**Then** 请求在写入前返回参数错误。
4. **Given** 路由不受宿主支持，**When** AI 切换模型，**Then** 返回可理解的错误，目标会话保持原路由。
5. **Given** 目标会话已归档，**When** AI 切换模型，**Then** 切换被记录，结果标明该会话已归档，恢复后生效。
6. **Given** 切换成功，**When** AI 读取结果，**Then** 结果包含会话 id、新路由与切换前的路由。

---

### Edge Cases

- provider、model 或 effort 只包含空白字符时，按未提供处理。
- 只提供 provider 或只提供 model 时，请求在写入前返回参数错误。
- 提供 effort 但缺少 provider 与 model 时，请求在写入前返回参数错误。
- 会话 id 不存在时，返回宿主错误，不改变任何会话。
- 列模型过程中操作被取消时，返回取消结果，不返回部分目录。
- 新工具被关闭时，AI 看不到该工具，配置页仍可重新开启。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 当列模型工具开启时，插件 MUST 向 AI 注册该工具；关闭时 MUST 注销。
- **FR-002**: 列模型工具 MUST 返回全部可用 provider、每个 provider 下的模型 id，以及每条路由支持的推理等级。
- **FR-003**: 单个 provider 或模型读取失败时，列模型工具 MUST 继续返回其余条目，并把失败项与原因放入跳过列表。
- **FR-004**: 宿主未挂载模型目录服务时，列模型工具 MUST 返回可理解的错误。
- **FR-005**: 当切换模型工具开启时，插件 MUST 向 AI 注册该工具；关闭时 MUST 注销。
- **FR-006**: 切换模型工具 MUST 在写入前校验 provider、model 与可选 effort；无效路由 MUST 返回可理解的错误，且不改变会话。
- **FR-007**: 切换模型工具 MUST 接受目标会话 id；省略时 MUST 作用于调用方会话。
- **FR-008**: 切换模型工具成功时 MUST 返回会话 id、新路由、切换前路由与该会话是否归档。
- **FR-009**: 模型切换 MUST 从目标会话的下一步生效，正在进行的回合保持原路由。
- **FR-010**: 已归档会话的模型切换 MUST 被记录，并在恢复后生效。
- **FR-011**: 两个工具 MUST 使用 `list_models` 与 `session_model` 两个工具名，参数使用 `session_id`、`provider`、`model`、`effort`，结果使用 `sessionId`、`provider`、`model`、`effort`、`previous` 与 `archived`。
- **FR-012**: 两个工具的开关 MUST 显示在配置页“管理会话”分组，保存后立即生效，无需重启。
- **FR-013**: 开关 MUST 与其余工具一致：关闭的能力对 AI 不可见。

### Key Entities

- **模型路由**：provider、model 与可选 reasoning effort 组成的一次选择。
- **模型目录条目**：一个 provider 下的模型，以及该路由支持的推理等级。
- **跳过条目**：读取失败的 provider 或模型，记录其原因。
- **会话模型切换**：目标会话、新路由与切换前路由的记录。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: AI 能在一次调用中取得宿主全部可用 provider 与模型，并按路由取得支持的推理等级。
- **SC-002**: 路由无效时，切换请求不改变目标会话，并返回足以让 AI 修正参数的错误说明。
- **SC-003**: 关闭任一工具后，AI 的工具列表不再包含该工具，重新开启后立即恢复。
- **SC-004**: lark-bridge 的调度预设能通过关闭 meta-tools 行的同名工具继续加载，无需保留自己的实现。

## Assumptions

- 迁移来源是 lark-bridge 的 `sa-dispatch` 子行中新增的 `list_models` 与 `session_model`。
- 现有 `session_create` 的模型、推理等级与预设参数保留，行为不变。
- 两个工具不新增前端界面，只增加配置页开关。
- 本次不迁移任务类型模型映射、`sa-dispatch` 的任务工具与飞书通知工具。
- lark-bridge 删除自己的实现属于另一个仓库的变更，本次只交付 meta-tools 的能力。