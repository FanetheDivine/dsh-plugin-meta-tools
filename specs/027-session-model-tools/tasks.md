# Tasks: 迁移会话模型工具

**Input**: Design documents from `specs/027-session-model-tools/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/model-tools.md

**Tests**: 宪章原则 II 要求代码变更同步更新测试，本任务清单包含测试任务。

**Organization**: 按用户故事分阶段；每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可与同阶段其他任务并行（不同文件、无依赖）
- **[Story]**: 所属用户故事
- 描述包含精确文件路径

## Phase 1: Setup（共享配置与类型）

**Purpose**: 工具名、开关键映射与配置字段；此阶段结束时配置层可加载，现有工具行为不变。

- [ ] T001 在 `src/constants.ts` 增加 `MODEL_TOOL_NAMES = ['list_models', 'session_model']`、`TOOL_CONFIG_KEYS`（`session_model` 映射到 `session_switch_model`，其余同名）、`TOOL_CONFIG_KEY_NAMES`、`ToolConfigKey` 类型，并把两个工具加入 `TOOL_GROUPS.sessionManage`；更新文件头说明。
- [ ] T002 在 `src/config.ts` 增加 `list_models: Volatile<boolean>` 与 `session_switch_model: Volatile<boolean>`，默认 `true`，加入 schema、`DEFAULT_CONFIG`、`CONFIG_KEYS` 与严格校验；`PluginConfig` 的布尔字段按 `ToolConfigKey` 生成；`session_model` 字符串配置保持不变。
- [ ] T003 [P] 在 `src/types.ts` 增加 `LlmCatalogLike`（`listProviders`、`listModels`、`resolveModelInfo`）、`ModelCatalogView`、`SkippedModelEntry`、`ModelSwitchView` 与 `LlmProviderLike` 最小接口。
- [ ] T004 [P] 更新 `tests/config.test.ts`：13 个开关的默认值、覆盖、冻结与非法键断言；`ALL_ON` 增加两个布尔键。
- [ ] T005 更新 `tests/plugin.test.ts` 默认日志断言为 13 个开启工具（注册数量断言留到对应故事阶段）。
- [ ] T006 提交阶段 1：`git add src/constants.ts src/config.ts src/types.ts tests/config.test.ts tests/plugin.test.ts && git commit -m "feat(027): 增加模型工具配置键"`。

**Checkpoint**: `pnpm typecheck` 与 `pnpm test:code -- tests/config.test.ts tests/plugin.test.ts` 通过。

---

## Phase 2: Foundational（配置页开关）

**Purpose**: 让两个开关出现在配置页并保持草稿可保存；阻塞两个用户故事的前端部分。

**⚠️ CRITICAL**: 本阶段完成后才能进入用户故事。

- [ ] T007 在 `src/client/config-form.ts` 用 `TOOL_CONFIG_KEY_NAMES` 生成字段，`ConfigFields` 的布尔键改为 `ToolConfigKey`；开关 `parse` 与 `format` 保持布尔语义。
- [ ] T008 在 `src/client/config-page.tsx` 用 `TOOL_CONFIG_KEYS` 把工具名映射到草稿字段（`state[field]` 与 `props.edit(field, ...)`），`TOOL_TEXT` 增加两个工具的标签键；工具名仍显示 `<code>{tool}</code>`。
- [ ] T009 在 `src/client/locales.ts` 增加 `config.list_models.*` 与 `config.session_model.*` 的中英文标签与说明，键集保持中英一致。
- [ ] T010 [P] 更新 `tests/config-form.test.ts`：13 个字段的默认值、编辑 `session_switch_model` 变脏、保存写回。
- [ ] T011 [P] 更新 `tests/client.test.ts`：13 个工具标签与说明、标签顺序（两个模型工具位于“管理会话”分组末尾）。
- [ ] T012 提交阶段 2：`git add src/client tests/config-form.test.ts tests/client.test.ts && git commit -m "feat(027): 配置页增加模型工具开关"`。

**Checkpoint**: 配置页渲染 13 个开关；`pnpm test:code -- tests/config-form.test.ts tests/client.test.ts` 通过。

---

## Phase 3: User Story 1 - 查看可用模型与推理等级 (Priority: P1) 🎯 MVP

**Goal**: AI 能一次取得宿主全部 provider、model 与支持的 reasoning effort。

**Independent Test**: 调用 `list_models`，结果覆盖每个 provider 与 model；失败项进入 `skipped`。

- [ ] T013 [US1] 新增 `src/model-tools.ts`，实现 `buildListModelsTool`：遍历 `llm.listProviders()` 与 `llm.listModels(provider)`，对每个 model 调 `resolveModelInfo(provider, model, signal)` 收集 `reasoning.efforts[].id`；单个失败写入 `skipped`（`provider`、可选 `model`、`error`）；每个循环检查 `exec.signal`；`llm` 缺失时抛 `Model catalog is unavailable: the llm service is not mounted.`；输出 `{ type: 'json' }` 并以 JSON 文本渲染。
- [ ] T014 [US1] 在 `src/index.ts` 的 `sessionController` 工具组中按 `current.list_models` 注册 `buildListModelsTool({ ctx: scoped, llm })`，配置热重载时随现有 disposer 注销与重建。
- [ ] T015 [P] [US1] 新增 `tests/model-tools.test.ts` 的 `list_models` 用例：多 provider 成功、单 provider 失败跳过、单 model 失败跳过、effort 收集、取消、`llm` 缺失错误。
- [ ] T016 [P] [US1] 更新 `tests/contract.test.ts`：`list_models` 的名称、说明、无参数与 `output.schema` 为 `{}`。
- [ ] T017 [P] [US1] 更新 `tests/plugin.test.ts`：12 个工具注册、关闭 `list_models` 后注销、重新开启后恢复。
- [ ] T018 [US1] 更新 `README.md` 的“管理会话”与限制；更新 `docs/how-it-works.md` 工具表与“会话操作”段落，写列模型行为。
- [ ] T019 [US1] 提交阶段 3：`git add src/model-tools.ts src/index.ts tests/model-tools.test.ts tests/contract.test.ts tests/plugin.test.ts README.md docs/how-it-works.md && git commit -m "feat(027): 增加 list_models 元工具"`。

**Checkpoint**: 只实现本故事即可让 AI 枚举模型路由；`pnpm test:code` 通过。

---

## Phase 4: User Story 2 - 切换已有会话的模型 (Priority: P1)

**Goal**: AI 校验路由后切换目标会话的模型，下一步生效。

**Independent Test**: 对空闲会话切换模型，结果返回新路由与旧路由；无效路由不改变会话。

- [ ] T020 [US2] 在 `src/model-tools.ts` 增加 `buildSessionModelTool`：参数 `session_id?`、`provider`、`model`、`effort?`；去空白后 provider 与 model 必须非空（错误 `provider and model must both be non-empty`）；`session_id` 为空时取 `exec.agent?.session.header.id`，仍为空时抛 `session_id must name a session, or be omitted for the calling session`；`llm` 缺失时抛 `Model selection is unavailable: the llm service is not mounted.`；`resolveCallConfig` 失败抛 `Invalid model selection: <原因>`；`resolveAgent` 成功后读 `agent.model.current()`，调 `agent.model.select(selection)`；返回 `sessionId`、`provider`、`model`、可选 `effort`、可选 `previous`、`archived`（调用时从 `workspaceRegistry.archivedSessionIds` 读取）；渲染 `session <id> now uses <provider>/<model>` 并可追加 `(<effort>)`。
- [ ] T021 [US2] 在 `src/index.ts` 的 `sessionController` 工具组中按 `current.session_switch_model` 注册 `buildSessionModelTool`，传入 `ctx: scoped`、`sessionController` 与注册时读取的 `llm`。
- [ ] T022 [P] [US2] 在 `tests/model-tools.test.ts` 增加 `session_model` 用例：指定会话、省略会话、空白参数、无效路由、Agent 解析失败、归档标记、旧路由返回、渲染文案。
- [ ] T023 [P] [US2] 更新 `tests/contract.test.ts`：`session_model` 的参数必填（`provider`、`model`）、描述与输出 schema。
- [ ] T024 [P] [US2] 更新 `tests/plugin.test.ts`：13 个工具注册、关闭 `session_switch_model` 后注销、热重载后使用新开关。
- [ ] T025 [US2] 更新 `README.md` 的能力列表；更新 `docs/how-it-works.md` 的工具行、配置键例外与切换行为。
- [ ] T026 [US2] 提交阶段 4：`git add src/model-tools.ts src/index.ts tests/model-tools.test.ts tests/contract.test.ts tests/plugin.test.ts README.md docs/how-it-works.md && git commit -m "feat(027): 增加 session_model 元工具"`。

**Checkpoint**: 两个故事都可独立验证；`pnpm test:code` 通过。

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: 文档收尾、CHANGELOG 与全量门禁。

- [ ] T027 [P] 更新 `docs/development.md` 测试表，加入 `tests/model-tools.test.ts` 的覆盖说明。
- [ ] T028 [P] 在 `CHANGELOG.md` 的 `Unreleased` 增加两项 Added 条目与开关命名例外。
- [ ] T029 运行 `pnpm format && pnpm check`，修复格式、类型、lint 与测试问题。
- [ ] T030 运行 `pnpm build` 与 `pnpm full-check`，确认产物与 `test:dist` 通过。
- [ ] T031 按 `quickstart.md` 执行人工场景；把结果写入 `specs/027-session-model-tools/real-device-report.md`（至少覆盖列出模型、切换会话、关闭开关）。
- [ ] T032 提交阶段 5：`git add docs/development.md CHANGELOG.md specs/027-session-model-tools && git commit -m "docs(027): 补模型工具文档与验收记录"`。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: 无依赖，立即开始。
- **Phase 2**: 依赖 Phase 1，阻塞两个用户故事。
- **Phase 3 (US1)**: 依赖 Phase 2。
- **Phase 4 (US2)**: 依赖 Phase 2；与 US1 独立，可并行，但 `src/model-tools.ts` 与 `src/index.ts` 相同，实际按顺序执行。
- **Phase 5**: 依赖两个故事完成。

### Within Each Story

- 工具实现先于接线；接线先于契约与注册测试；文档随故事更新。
- 每个阶段以 commit 收尾。

### Parallel Opportunities

- T003、T004 可与 T001/T002 并行。
- T010、T011 可并行。
- T015/T016/T017 可并行；T022/T023/T024 可并行。
- T027 与 T028 可并行。

---

## Parallel Example: User Story 1

```bash
# 测试文件互不依赖，可同时编写：
Task: "list_models 用例 in tests/model-tools.test.ts"
Task: "list_models 契约 in tests/contract.test.ts"
Task: "list_models 注册 in tests/plugin.test.ts"
```

---

## Implementation Strategy

### MVP First

1. 完成 Phase 1 与 Phase 2。
2. 完成 Phase 3（US1），即可让 AI 查询模型目录。
3. 验证后再做 Phase 4（US2）。

### Incremental Delivery

1. 配置键与配置页先落地，现有工具行为不变。
2. US1 交付模型目录。
3. US2 交付模型切换。
4. Phase 5 收尾文档与门禁。

## Notes

- 开关键 `session_switch_model` 与工具名 `session_model` 不同名，是本功能唯一例外。
- 不在本仓库修改 lark-bridge。
- 每个阶段完成后运行对应测试，最终以 `pnpm full-check` 为准。