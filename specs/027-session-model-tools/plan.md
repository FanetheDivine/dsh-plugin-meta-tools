# 实现计划：迁移会话模型工具

**Branch**: `feat/027-session-model-tools` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/027-session-model-tools/spec.md`

**Status**: Approved

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-P-001] Q: 现有配置键 `session_model` 已被“新建会话默认模型”占用，迁移工具也叫 `session_model`，开关如何处理？ -> A: 工具名保持 `session_model`，开关键使用 `session_switch_model`；在 `docs/how-it-works.md` 记录这一例外。
- [D-P-002] Q: 两个工具的注册依赖哪些宿主服务？ -> A: 都注册在现有 `sessionController` 工具组；`llm` 与 `workspaceRegistry` 在调用时按需读取，缺失时返回可理解的错误或空集合。
- [D-P-003] Q: 结果 schema 用来源的显式 JSON Schema，还是本仓库的 `{ type: 'json' }`？ -> A: 用本仓库的 `{ type: 'json' }`；返回字段与来源一致。
- [D-P-004] Q: 迁移是否引入新的依赖或前端组件？ -> A: 不引入。只用现有 `@deepseek-ai/dsh-tools`、`dsh-agent`、`dsh-llm` 类型与配置页开关。
- [D-P-005] Q: `list_presets` 的实现放在哪个模块？ -> A: 新增 `src/preset-tools.ts`，与 `model-tools.ts` 分开。
- [D-P-006] Q: 预设名册在何时读取？ -> A: 每次执行时经 `ctx.get('agentPresets')` 读取，服务晚到也能用；缺失时返回错误。
- [D-P-007] Q: 列预设返回哪些字段？ -> A: `id`、`name`，不可用项附带 `broken`；读取失败由工具返回错误。

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document with list_presets | Open items: none | Risks: 预设名册由宿主提供，损坏项照常返回；名册读取失败时工具报错。

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 开关键与工具名不同名，需要文档说明；lark-bridge 升级后必须先关闭同名工具再删除实现；模型目录遍历依赖宿主 `llm.resolveModelInfo` 的稳定性。

## Summary

把 lark-bridge `sa-dispatch` 子行中的 `list_models` 与 `session_model` 迁入元工具，让任意部署都能枚举模型路由并切换已有会话的模型。工具名、参数与结果字段沿用来源；两个开关默认开启并放入配置页“管理会话”分组。工具名 `session_model` 与既有默认模型配置键冲突，开关键改用 `session_switch_model`。另外新增 `list_presets`，一次返回宿主全部预设的 `id` 与 `name`，损坏项附带原因。本次不修改 lark-bridge，也不迁移任务类型模型映射。

## Technical Context

**Language/Version**: TypeScript 6.0.3，Node.js 24.9+

**Primary Dependencies**: DSH 0.2.2-rc.5 的 `@deepseek-ai/dsh-tools`、`@deepseek-ai/dsh-agent`、`@deepseek-ai/dsh-llm`；Cordis 4.1；tsdown 0.22.14；vitest 4；biome 2.5

**Storage**: 插件配置新增两个布尔开关；不新增持久化数据

**Testing**: `pnpm test:code` 覆盖源码行为，`tests/contract.test.ts` 固定工具契约，`pnpm build` 末尾的 `test:dist` 覆盖产物

**Target Platform**: DSH Desktop 与 Web 宿主

**Project Type**: DSH 插件

**Performance Goals**: `list_models` 一次调用遍历当前 provider 名册与模型目录；单个路由失败记入跳过列表，不重试

**Constraints**: 工具名与字段沿用 lark-bridge；开关键 `session_switch_model` 是“开关与工具名一一对应”的唯一例外；结果 schema 沿用 `{ type: 'json' }`

**Scale/Scope**: 三个工具、三个配置开关、两个源码模块、配置页三个开关行、相应测试与文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本：通过。** 不新增依赖，现有 `@deepseek-ai/dsh-*` 保持 `0.2.2-rc.5`，`minimumReleaseAgeExclude` 无需改动。
- **II. 测试同步：通过。** 新增 `tests/model-tools.test.ts` 与 `tests/preset-tools.test.ts`，更新 contract、config、plugin、client、config-form 测试；产物测试由 `pnpm build` 回归。
- **III. 文档结构：通过。** README 增加两项能力；`docs/how-it-works.md` 增加工具表、行为与开关例外；`docs/development.md` 更新测试表；CHANGELOG 在推送前增加条目。
- **IV. 质量门禁：通过。** 实现后运行 `pnpm format && pnpm check`，交付前运行 `pnpm full-check`。
- **V. 公开引用：通过。** 只引用仓库内相对路径、包名与公网链接。

**Post-design re-check**: 五项全部通过。开关命名例外记录在 Complexity Tracking。

## Project Structure

### Documentation (this feature)

```text
specs/027-session-model-tools/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── model-tools.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── index.ts              # 接线：在 sessionController 组注册两个模型工具
├── constants.ts          # 工具名、开关键映射、能力分组
├── config.ts             # list_models 与 session_switch_model 开关
├── model-tools.ts        # list_models 与 session_model
├── preset-tools.ts       # list_presets
├── session-ops.ts        # 现有会话工具，不改行为
├── types.ts              # 模型目录与切换结果的最小接口
└── client/
    ├── config-form.ts    # 开关字段按配置键生成
    ├── config-page.tsx   # 按工具名取标签、按配置键读写草稿
    └── locales.ts        # 两个工具的标签与说明

tests/
├── model-tools.test.ts   # 模型工具行为
├── preset-tools.test.ts  # 列预设行为
├── contract.test.ts      # 十四个工具契约
├── config.test.ts        # 十四个开关
├── plugin.test.ts        # 注册、注销与热重载
├── config-form.test.ts   # 开关键草稿
└── client.test.ts        # 字典与分组
```

**Structure Decision**: 新增 `src/model-tools.ts` 承接两个工具，避免把模型目录逻辑塞进 `session-ops.ts`；常量层引入“工具名 → 配置键”映射，其余模块沿用现有结构。

## Module Design

- **常量**：`MODEL_TOOL_NAMES = ['list_models', 'session_model']`；`PRESET_TOOL_NAMES = ['list_presets']`；`TOOL_CONFIG_KEYS` 把每个工具名映射到开关键，`session_model` 映射到 `session_switch_model`，其余同名；`TOOL_CONFIG_KEY_NAMES` 供配置与表单遍历；`TOOL_GROUPS.sessionManage` 追加三个工具。
- **配置**：新增 `list_models`、`session_switch_model` 与 `list_presets` 三个 `.volatile()` 布尔字段，默认 `true`；`PluginConfig` 与严格校验按开关键集合生成；`session_model` 字符串仍是默认模型。
- **类型**：新增 `LlmCatalogLike`（`listProviders`、`listModels`、`resolveModelInfo`）、`ModelCatalogView`、`ModelSwitchView`；`SessionControllerLike` 已有 `resolveAgent`。
- **`list_models`**：无参数；遍历 provider 与 model，收集支持的 effort；单个失败写入 `skipped`；取消时抛出取消结果；`llm` 缺失时返回“模型目录不可用”。
- **`session_model`**：参数 `session_id?`、`provider`、`model`、`effort?`；省略 `session_id` 时用调用方会话；校验必填与空白；经 `llm.resolveCallConfig` 校验后 `resolveAgent`，读取 `agent.model.current()`，再 `agent.model.select()`；返回新路由、旧路由与 `archived`；归档集合在调用时从 `workspaceRegistry` 读取。
- **`list_presets`**：无参数；每次执行经 `ctx.get('agentPresets')` 读取名册，返回 `{ presets: [{ id, name, broken? }] }`；`name` 缺失时用 `id`；服务缺失或 `list()` 失败时返回可理解的错误；输出 `{ type: 'json' }`。
- **接线**：三个工具加入现有 `sessionController` 工具组，`llm` 在注册时读取，`workspaceRegistry` 与 `agentPresets` 在调用时读取；配置变化与卸载沿用组内 disposer。
- **配置页**：开关遍历 `TOOL_CONFIG_KEYS`；标签键沿用 `config.<工具名>.label`，读写草稿使用开关键；`session_model` 行显示工具名与“切换会话模型”文案；`list_presets` 行显示“列出预设”。
- **文档**：README 的“管理会话”增加三项；`how-it-works` 增加工具表行、行为段与开关键例外；`development` 测试表增加 `model-tools` 与 `preset-tools`。

## Complexity Tracking

| 偏离 | 理由 |
| --- | --- |
| 开关键 `session_switch_model` 与工具名 `session_model` 不一致 | 用户要求保留工具名，同时保留既有默认模型配置键 `session_model`；在 `docs/how-it-works.md` 记录为唯一例外。 |