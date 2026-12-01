# Tasks: 迁移会话模型工具

**Input**: Design documents from `specs/027-session-model-tools/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/model-tools.md

**Tests**: 宪章原则 II 要求代码变更同步更新测试，本清单包含测试任务。

**Organization**: 每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可与同阶段其他任务并行（不同文件、无依赖）
- **[Story]**: 所属用户故事
- 描述包含精确文件路径

## Phase 1: 规格与计划（commit aa6a66f）

- [x] T001 写入 `specs/027-session-model-tools/spec.md`，记录范围、待确认决策与审查记录。
- [x] T002 写入 `plan.md`、`research.md`、`data-model.md`、`contracts/model-tools.md`、`quickstart.md` 与 `checklists/requirements.md`。
- [x] T003 生成 `tasks.md` 与阶段划分。

**Checkpoint**: 规格与计划均为 `Approved`，无待决项。

---

## Phase 2: 配置与配置页（commit df793c9）

- [x] T004 在 `src/constants.ts` 增加 `MODEL_TOOL_NAMES`、`TOOL_CONFIG_KEYS`（`session_model` 映射到 `session_switch_model`）、`TOOL_CONFIG_KEY_NAMES` 与 `ToolConfigKey`，并加入 `TOOL_GROUPS.sessionManage`。
- [x] T005 在 `src/config.ts` 增加 `list_models` 与 `session_switch_model` 布尔字段、schema、默认值与严格校验；`session_model` 字符串配置保持不变。
- [x] T006 [P] 在 `src/types.ts` 增加 `LlmCatalogLike`、`LlmProviderLike`、`LlmModelLike`、`LlmModelInfoLike`、`ModelCatalogView`、`ProviderCatalogView`、`SkippedModelView`、`ModelSwitchView`。
- [x] T007 在 `src/client/config-form.ts` 用 `TOOL_CONFIG_KEY_NAMES` 生成字段，`ConfigFields` 改用 `ToolConfigKey`。
- [x] T008 在 `src/client/config-page.tsx` 用 `TOOL_CONFIG_KEYS` 读写草稿，并增加两个工具的标签键。
- [x] T009 在 `src/client/locales.ts` 增加两个工具的中英文标签与说明。
- [x] T010 [P] 更新 `tests/config.test.ts` 为 13 个开关。
- [x] T011 [P] 更新 `tests/config-form.test.ts`、`tests/client.test.ts`、`tests/plugin.test.ts` 的字段、字典、分组与开关数量断言。

**Checkpoint**: `pnpm typecheck` 与 `pnpm test:code` 通过；配置页显示 13 个开关。

---

## Phase 3: User Story 1 - 查看可用模型与推理等级 (Priority: P1)（commit 419b0a8）

**Goal**: AI 能一次取得宿主全部 provider、model 与支持的 reasoning effort。

**Independent Test**: 调用 `list_models`，结果覆盖每个 provider 与 model；失败项进入 `skipped`。

- [x] T012 [US1] 新增 `src/model-tools.ts`，实现 `buildListModelsTool`：遍历 provider 与 model，收集 `reasoning.efforts[].id`；单个失败写入 `skipped`；检查 `AbortSignal`；`llm` 缺失时报错；输出 `{ type: 'json' }`。
- [x] T013 [US1] 在 `src/index.ts` 的 `sessionController` 组按 `current.list_models` 注册与注销工具。
- [x] T014 [P] [US1] 新增 `tests/model-tools.test.ts` 的 `list_models` 用例：多 provider、provider 级失败、model 级失败、取消、服务缺失与渲染。
- [x] T015 [P] [US1] 更新 `tests/contract.test.ts` 与 `tests/plugin.test.ts` 的 `list_models` 契约与注册断言。
- [x] T016 [US1] 更新 `README.md` 与 `docs/how-it-works.md` 的列模型能力。

**Checkpoint**: AI 可枚举模型路由；`pnpm test:code` 通过。

---

## Phase 4: User Story 2 - 切换已有会话的模型 (Priority: P1)（commit c0ef606）

**Goal**: AI 校验路由后切换目标会话的模型，下一步生效。

**Independent Test**: 对空闲会话切换模型，结果返回新路由与旧路由；无效路由不改变会话。

- [x] T017 [US2] 在 `src/model-tools.ts` 增加 `buildSessionModelTool`：参数校验、调用方会话回退、路由校验、`agent.model.current()` 与 `agent.model.select`、归档集合、结果字段与渲染。
- [x] T018 [US2] 在 `src/index.ts` 按 `current.session_switch_model` 注册与注销 `session_model`。
- [x] T019 [P] [US2] 在 `tests/model-tools.test.ts` 增加切换用例：指定会话、省略会话、空白参数、无效路由、解析失败、归档标记、旧路由与渲染。
- [x] T020 [P] [US2] 更新 `tests/contract.test.ts` 与 `tests/plugin.test.ts` 的 `session_model` 契约与独立开关键。
- [x] T021 [US2] 更新 `README.md` 与 `docs/how-it-works.md` 的切换能力、工具表、配置键例外与生效边界。

**Checkpoint**: 两个故事均可独立验证；`pnpm test:code` 通过。

---

## Phase 5: 文档与门禁

- [x] T022 [P] 更新 `docs/development.md` 测试表与工具数量说明。
- [x] T023 [P] 在 `CHANGELOG.md` 的 `Unreleased` 增加两条 Added 与开关命名例外。
- [x] T024 运行 `pnpm format && pnpm check`，修复格式、类型、lint 与测试问题。
- [x] T025 运行 `pnpm full-check`，确认构建与 `test:dist` 通过。
- [x] T026 提交阶段 5：`git add docs/development.md CHANGELOG.md tests/contract.test.ts specs/027-session-model-tools/tasks.md && git commit -m "docs(027): 补模型工具文档与验收记录"`。

## Phase 8: 实机测试

- [x] T038 在真实宿主运行后端用例：装载、list_models、list_presets、session_model、无效路由与开关热更新，10/10 通过。
- [x] T039 运行浏览器用例：对话工具卡片、插件页、配置页 14 个开关、开关热更新，4/4 通过。
- [x] T040 写入 `real-device-report.md`，归档结果 JSON 与截图。
- [x] T041 提交阶段 8：`git add specs/027-session-model-tools && git commit -m "docs(027): 实机测试报告"`。

---

## Phase 6: User Story 3 - 列出预设的名称与 id (Priority: P2)

**Goal**: AI 一次取得宿主全部预设的 `id` 与 `name`，损坏项附带原因。

**Independent Test**: 调用 `list_presets`，结果与宿主名册一致；损坏项带 `broken`。

- [x] T027 在 `src/constants.ts` 增加 `PRESET_TOOL_NAMES = ['list_presets']` 与 `TOOL_CONFIG_KEYS.list_presets`；在 `src/config.ts` 增加默认开启的 `list_presets` 开关。
- [x] T028 [US3] 新增 `src/preset-tools.ts` 的 `buildListPresetsTool`：每次执行经 `ctx.get('agentPresets')` 读取名册，返回 `{ presets: [{ id, name, broken? }] }`，名称为空时用 id；服务缺失与读取失败各返回可理解错误；输出 `{ type: 'json' }`。
- [x] T029 [US3] 在 `src/index.ts` 的 `sessionController` 组按 `current.list_presets` 注册与注销工具。
- [x] T030 [US3] 在 `src/client/config-form.ts`、`config-page.tsx`、`locales.ts` 增加“列出预设”开关与中英文文案。
- [x] T031 [P] [US3] 新增 `tests/preset-tools.test.ts`：名册顺序、名称回退、broken 保留、空名册、服务缺失、读取失败、渲染与取消。
- [x] T032 [P] [US3] 更新 `tests/contract.test.ts`、`tests/plugin.test.ts`、`tests/config.test.ts`、`tests/config-form.test.ts`、`tests/client.test.ts` 的 14 工具/开关断言。
- [x] T033 [US3] 更新 `README.md`、`docs/how-it-works.md` 的列预设能力、工具行与配置键。
- [x] T034 [US3] 提交阶段 6：`git add ... && git commit -m "feat(027): 增加 list_presets 元工具"`。

---

## Phase 7: 文档与门禁收尾

- [x] T035 [P] 更新 `docs/development.md` 测试表与 `CHANGELOG.md` 条目。
- [x] T036 运行 `pnpm format && pnpm check` 与 `pnpm full-check`。
- [x] T037 提交阶段 7：`git add docs CHANGELOG.md tests specs/027-session-model-tools/tasks.md && git commit -m "docs(027): 补列预设文档与验收记录"`。

---

## Dependencies & Execution Order

- Phase 1 无依赖。
- Phase 2 依赖 Phase 1，阻塞两个用户故事。
- Phase 3 与 Phase 4 依赖 Phase 2；两者修改同一文件，按顺序执行。
- Phase 5 依赖两个故事完成。
- Phase 6 依赖 Phase 2；与 Phase 5 独立。
- Phase 7 依赖全部故事完成。

## Notes

- 开关键 `session_switch_model` 与工具名 `session_model` 不同名，是本功能唯一例外。
- 不在本仓库修改 lark-bridge。