# Tasks: 升级 DSH 依赖至最新版本

**Input**: Design documents from `specs/029-upgrade-dsh-deps/`

**Prerequisites**: `plan.md`、`spec.md`、`research.md`、`data-model.md`、`quickstart.md`

**Tests**: 宪章要求代码变更同步测试，并在阶段结束与合并前通过 `pnpm check` / `pnpm full-check` 及实机测试。

**Organization**: 每个阶段对应一次提交；同一阶段内标记 `[P]` 的不同文件修改可并行执行。

## Phase 1: 规格与计划基线

**Purpose**: 固化本次依赖升级的规格、研究、数据模型、验证指南与任务清单。

**Commit**: `docs(029): 规格与计划`

- [x] T001 完善并提交 `specs/029-upgrade-dsh-deps/` 下的 `spec.md`、`checklists/requirements.md`、`research.md`、`data-model.md`、`quickstart.md`、`plan.md`、`tasks.md`，并在 `CHANGELOG.md` 新增升级条目

---

## Phase 2: User Story 1 - 宿主依赖对齐目标版本 (Priority: P1) 🎯 MVP

**Goal**: 将插件全部 `@deepseek-ai/*`、React 19 与 `engines.node` 对齐 `@deepseek-ai/dsh@0.3.0-rc.1`，并使依赖树可完整安装。

**Independent Test**: `package.json` 与 `pnpm-workspace.yaml` 均对齐 `0.3.0-rc.1`，`pnpm install` 退出码 0。

**Commit**: `chore(029): 对齐 DSH 0.3.0-rc.1 依赖清单`

- [x] T002 [P] [US1] 更新 `package.json`：`engines.node` 设为 `^24.22.3 || >=26.13.1`，全部 `@deepseek-ai/dsh-*` 设为 `0.3.0-rc.1` 并新增 `@deepseek-ai/dsh-api-settings-controller`，`cordis`/`cordis-plugin-loader`/`schemastery` 对齐 `~4.2.0`/`~1.2.0`/`~3.20.0`，`react`/`react-dom` 设为 `^19.3.1`，`@types/react`/`@types/react-dom` 设为 `~19.3.0`
- [x] T003 [P] [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，列入全部直属 `@deepseek-ai/dsh-*@0.3.0-rc.1`
- [x] T004 [US1] 运行 `pnpm install` 同步更新 `pnpm-lock.yaml` 并验证全部依赖正常安装

---

## Phase 3: User Story 2 - 既有插件能力在新版依赖下保持可用 (Priority: P1)

**Goal**: 适配 `0.3.0-rc.1` 的平台外部模块表、客户端模型目录、React 19 类型与测试设施，确保全部静态检查、测试与构建通过。

**Independent Test**: 运行 `pnpm format && pnpm full-check`，全部类型检查、lint、源码测试、构建与产物测试通过。

**Commit**: `fix(029): 适配 0.3.0-rc.1 客户端接口与测试`

- [x] T005 [P] [US2] 更新 `tsdown.config.ts` 的 `PLATFORM_MODULES` 对齐 `@deepseek-ai/dsh-client-web@0.3.0-rc.1`，并将动态平台包 `/client` 子路径保持 external
- [x] T006 [P] [US2] 更新 `vitest.config.ts` 的别名配置，同时覆盖 `@deepseek-ai/dsh-client-ui-primitives` 与 `@deepseek-ai/dsh-client-ui-primitives/client`
- [x] T007 [P] [US2] 更新 `src/types.ts` 中宿主版本注释为 `0.3.0-rc.1`
- [x] T008 [P] [US2] 更新 `src/client/index.ts` 的 `inject` 为 `['slots', 'locale', 'configForms', 'remote', 'remote.models', 'uiResponsive']`
- [x] T009 [P] [US2] 更新 `src/client/model-defaults.ts`，从 `@deepseek-ai/dsh-api-settings-controller/types` 导入 `ModelCatalogModel`
- [x] T010 [P] [US2] 更新 `src/client/locales.ts`、`src/client/config-form.ts` 与 `src/client/preset-select.tsx`，统一使用 `/client` 子路径导入与模块扩展
- [x] T011 [P] [US2] 更新 `src/client/config-page.tsx`，统一 `/client` 导入并向 `<ModelSelect />` 透传 `useMobile` 与 `useDocumentPortal`
- [x] T012 [P] [US2] 更新 `tests/support/primitives.ts` 中 `@deepseek-ai/dsh-client-ui-primitives/src/*` 为 `@deepseek-ai/dsh-client-ui-primitives/src/client/*`
- [x] T013 [P] [US2] 更新 `tests/helpers.ts`、`tests/model-defaults.test.ts`、`tests/client.test.ts` 与 `tests/client-bundle.test.ts`，对齐 `remote.models.catalog`、`inject` 断言、`ModelSelect` 标准 props 与 `/client` 模块桩
- [x] T014 [US2] 运行 `pnpm format && pnpm full-check` 修复并验证全部静态检查、源码测试、构建与产物测试通过

---

## Phase 4: User Story 3 - 文档同步与串行实机测试 (Priority: P2)

**Goal**: 同步开发与风险文档，并在 `@deepseek-ai/dsh@0.3.0-rc.1` 真实宿主上串行完成后端、浏览器与 HMR 热更新实机测试。

**Independent Test**: `specs/029-upgrade-dsh-deps/rdt-report.md` 完整记录通过的实机结果，且 `pnpm full-check` 退出码 0。

**Commit**: `docs(029): 同步文档并记录 0.3.0-rc.1 实机测试报告`

- [ ] T015 [P] [US3] 更新 `docs/development.md` 的 Node.js 版本要求与 `docs/known-risks.md` 的当前宿主版本说明
- [ ] T016 [US3] 串行执行基于 `@deepseek-ai/dsh@0.3.0-rc.1` 的实机测试（环境搭建、后端装载/工具/热更新、Playwright 浏览器配置页/热更新、清理测试 profile 与进程），输出报告至 `specs/029-upgrade-dsh-deps/rdt-report.md`
- [ ] T017 [US3] 复核 `CHANGELOG.md` 措辞并运行 `pnpm format && pnpm full-check` 确保最终门禁通过

---

## Phase 5: 合并收尾与 npm 发版

**Purpose**: 将经过验证的变更合并到 `main`，清理 worktree 并发布 npm 新版本。

- [ ] T018 [US3] 执行 `speckit-worktree-finish`：检查编号、推送分支、创建 PR、等待 CI 通过并合并 PR、清理 worktree 与远程分支、同步主工作区 `main`
- [ ] T019 [US3] 在干净主工作区执行 `pnpm run release` 完成 npm patch 发版与 tag 推送，并校验 npm registry 已发布新版本

---

## Dependencies & Execution Order

- Phase 1 无依赖。
- Phase 2 依赖 Phase 1；其中 T002 与 T003 可并行，T004 依赖 T002、T003。
- Phase 3 依赖 Phase 2（需新依赖已安装）；其中 T005–T013 分属不同文件，可并行，T014 依赖 T005–T013。
- Phase 4 依赖 Phase 3；其中 T015 与 T016 完成后再执行 T017 最终门禁。
- Phase 5 依赖 Phase 4 全部通过。

## Parallel Example

```text
Phase 2: T002 (package.json) 与 T003 (pnpm-workspace.yaml) 并行
Phase 3: T005–T013 分别修改 tsdown.config.ts、vitest.config.ts、src/、tests/ 下不同文件，可并行
```

## Implementation Strategy

先完成规格与计划基线提交，再锁定并安装 `0.3.0-rc.1` 依赖，接着统一适配构建配置、客户端代码与单元测试并通过 `pnpm full-check`，最后同步文档并串行执行实机测试、合并 PR 与发布 npm 版本。
