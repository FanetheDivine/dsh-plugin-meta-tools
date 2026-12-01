# 研究：迁移会话模型工具

## R1 迁移来源与契约

**决策**：从 lark-bridge `src/sa-dispatch/` 迁移 `list_models` 与 `session_model` 的行为，工具名、参数名与结果字段保持不变。

**依据**：两项能力与业务无关；`session_create` 覆写依赖 lark 的任务类型模型配置，留在原仓库。

**备选**：迁移整个 `sa-dispatch` 工具集。需要连带迁入任务、上报与飞书通知服务，超出本插件边界。

**备选**：只迁移 `session_model`。缺口会让 AI 在切换模型前无法确认有效路由，来源实现也是成对提供。

## R2 工具名与开关键冲突

**决策**：工具名保持 `session_model`；开关键使用 `session_switch_model`。

**依据**：`config.ts` 的 `session_model` 已是“新建会话默认模型”的字符串配置，布尔开关无法复用同名键。改名工具会破坏用户选定的契约一致性。

**实现**：常量层新增 `TOOL_CONFIG_KEYS`，把工具名映射到开关键；配置、表单与接线只遍历开关键，标签与契约测试继续用工具名。`docs/how-it-works.md` 记录这是“开关与工具名一一对应”的唯一例外。

**备选**：把默认模型键改成 `session_default_model`。会改变已有用户的配置文件，升级即失效。

**备选**：工具改名为 `session_set_model`。lark-bridge 删除覆盖实现时需要同时改调用名与提示词，迁移收益降低。

## R3 注册与依赖

**决策**：两个工具注册在现有 `sessionController` 工具组；`llm` 在注册时读取，`workspaceRegistry.archivedSessionIds` 在每次调用时读取。

**依据**：与 `session_create` 的模型校验方式一致；归档集合会随用户操作变化，注册时缓存会返回过期值。`sessionController` 是模型操作的前提，缺失时整组跳过符合现有“缺少服务只跳过依赖它的工具”。

**备选**：为 `list_models` 单独建无服务工具组。能让它在没有 `sessionController` 时可用，但该部署本身无法使用元工具，收益为零，还多一套生命周期。

**备选**：把 `list_models` 放进只看 `llm` 的组。`llm` 缺失时工具消失，与规格“返回可理解的错误”冲突。

## R4 结果 schema 与渲染

**决策**：两个工具的输出用 `{ type: 'json' }`，渲染为 JSON 文本；字段与来源一致。

**依据**：本仓库现有工具全部使用 `{ type: 'json' }`，`tests/contract.test.ts` 以 `output.schema === {}` 统一断言。来源的显式 JSON Schema 会把契约测试拆成两套风格。

**备选**：逐字段声明显式 JSON Schema。参数校验更严，但与现有契约测试和渲染约定不一致。

## R5 模型目录遍历

**决策**：`list_models` 依次调用 `llm.listProviders()`、每个 provider 的 `listModels()`、每个 model 的 `resolveModelInfo()`；单点失败写入 `skipped` 并继续；每个循环检查 `AbortSignal`。

**依据**：与来源实现一致；`resolveModelInfo` 的第三参数就是 `signal`（`@deepseek-ai/dsh-llm@0.2.2-rc.5`）。

**备选**：在 `skipped` 中返回部分 efforts。目录不可读时没有可信 effort，保留跳过条目更诚实。

## R6 模型切换的生效边界

**决策**：校验路由后用 `sessionController.resolveAgent` 取 Agent，读取 `agent.model.current()` 作为旧路由，再 `agent.model.select()`；不调用 `sessionController.selectModel`。

**依据**：`selectModel` 会写宿主全局默认；`Agent.model.select` 只作用于目标会话，从下一步生效，与来源和 `session_create` 的做法一致。

**备选**：用 `selectModel`。会改变新任务默认模型，超出“切换这个会话”的语义。

## R7 测试与门禁

**决策**：新增 `tests/model-tools.test.ts`；更新 `contract.test.ts`（13 个工具）、`config.test.ts`（13 个开关）、`plugin.test.ts`（注册/注销/热重载/服务缺失）、`config-form.test.ts` 与 `client.test.ts`（字段、字典、分组）；实现后运行 `pnpm format && pnpm check`，交付前运行 `pnpm full-check`。

**依据**：宪章原则 II、IV；现有测试按工具与配置键固定数量与顺序。

**备选**：只补新工具测试。开关与字典的数量断言会失败，必须同步更新。

## R8 文档与发布内容

**决策**：README 增加两项管理能力；`docs/how-it-works.md` 增加工具行、行为说明、配置键与命名例外；`docs/development.md` 测试表增加新文件；`CHANGELOG.md` 在推送前增加 `Unreleased` 条目。发布内容不含新文件，`package-pack` 测试预期不变。

**依据**：宪章原则 III 与现有文档分工。

**备选**：不改文档。用户可见能力变化未记录，违反文档归属规则。
## R9 列预设的字段与读取时机

**决策**：`list_presets` 返回 `{ presets: [{ id, name, broken? }] }`；每次执行经 `ctx.get('agentPresets')` 读取名册；`name` 缺失时用 id；服务缺失或读取失败时返回错误。

**依据**：用户只要名称与 id；`broken` 让 AI 知道该项不可用于新建会话。调用时读取与服务晚到一致，注册时缓存会留下过期值。

**备选**：返回描述、默认标记与完整名册字段。用户明确只要名称与 id，多余字段增加选择成本。

**备选**：过滤损坏预设。AI 看不到不可用原因，容易把缺失当成宿主错误。

## R10 模块归属

**决策**：新增 `src/preset-tools.ts`，与 `model-tools.ts` 分开。

**依据**：模型工具依赖 `llm`，列预设依赖 `agentPresets`；分文件让依赖与测试边界清楚。
