# Tasks: 会话列表按 id 与标题筛选

**Input**: Design documents from `/specs/028-session-list-filters/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/session-list.md

**Tests**: 宪法要求代码变更同步测试，实现阶段包含测试任务。

**Organization**: 每个阶段对应一次提交。两个片段共用一个执行入口，实现与测试放在同一阶段，避免中间提交出现未覆盖的行为。

## Phase 1: 文档基线

**Commit**: `docs(028): 规格与计划`

- [x] T001 提交 `specs/028-session-list-filters/` 下的 spec.md、plan.md、research.md、data-model.md、contracts/session-list.md、quickstart.md、checklists/requirements.md 与 tasks.md
- [x] T002 在 `CHANGELOG.md` 增加本次变更条目

---

## Phase 2: 参数与筛选实现

**Purpose**: 建立 `session_id` 与 `title` 两个参数，实现片段筛选、组合与扫描说明。

**Independent Test**: `pnpm vitest run tests/session-tools.test.ts tests/contract.test.ts` 全部通过。

- [x] T003 在 `src/session-tools.ts` 的参数表中删除 `query`，加入 `session_id` 与 `title`，改写工具说明
- [x] T004 在 `src/session-tools.ts` 把 `titles` 说明改为「给出 `title` 时必定读取」
- [x] T005 在 `src/session-tools.ts` 实现片段归一（`trim().toLowerCase()`，空串视为未提供）
- [x] T006 在 `src/session-tools.ts` 实现 `session_id` 命中主会话集合，命中 subagent 时归并
- [x] T007 在 `src/session-tools.ts` 让 `session_id` 先于标题扫描生效，说明文案提示用 `session_id` 收窄
- [x] T008 [P] 在 `tests/contract.test.ts` 同步 `DESCRIPTIONS.session_list` 与参数断言
- [x] T009 在 `tests/session-tools.test.ts` 把 `query` 用例改为 `title`，补充 id 片段、空白值、交集、扫描顺序与说明文案用例
- [x] T010 运行 `pnpm vitest run tests/session-tools.test.ts tests/contract.test.ts`

**Commit**: `feat(028): session_list 支持会话 id 与标题片段筛选`

---

## Phase 3: 文档同步

**Purpose**: 用户可见行为与机制文档跟随参数改动。

**Independent Test**: `pnpm full-check` 通过，README 与 `docs/` 不再出现 `query` 参数。

- [ ] T011 [P] 更新 `README.md` 的查找会话能力与标题检索限制说明
- [ ] T012 [P] 更新 `docs/how-it-works.md` 的工具参数表与会话列表行为
- [ ] T013 [P] 更新 `docs/known-risks.md` 的标题查询风险，参数名改为 `title`
- [ ] T014 [P] 更新 `src/client/locales.ts` 的 `config.session_list.description` 中英文案
- [ ] T015 更新 `CHANGELOG.md` 的最终措辞，运行 `pnpm full-check`

**Commit**: `docs(028): 同步参数文档与配置页文案`

---

## Phase 4: 发布

**Purpose**: 交付到 npm 并校验 registry。

- [ ] T016 推送分支、创建 PR、等 CI 通过后合并到 `main`
- [ ] T017 在主工作区执行 `npm version minor`、`node scripts/release-archive.mjs`、推送 tag
- [ ] T018 轮询 `npm view dsh-plugin-meta-tools version` 直到返回 `0.2.0`

**Commit**: `chore(release): 0.2.0`（由发布脚本产生）

---

## Dependencies & Execution Order

- Phase 1 无依赖。
- Phase 2 依赖 Phase 1。
- Phase 3 依赖 Phase 2。
- Phase 4 依赖 Phase 3 与 `pnpm full-check` 通过。

## Parallel Example

```text
Phase 2: T008 与 T009 分属不同测试文件，可并行
Phase 3: T011、T012、T013、T014 分属不同文件，可并行
```

## Implementation Strategy

参数与筛选一次落地，测试同阶段覆盖三个用户故事；随后同步文档，最后按 0.2.0 发布并校验 registry。