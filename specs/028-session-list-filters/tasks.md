# Tasks: 会话列表按 id 与标题筛选

**Input**: Design documents from `/specs/028-session-list-filters/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/session-list.md

**Tests**: 宪法要求代码变更同步测试，因此每个故事阶段都含测试任务。

**Organization**: 按用户故事分阶段，每个阶段对应一次提交。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行，文件不同且无未完成依赖
- 每个任务给出确切文件路径

## Phase 1: 文档基线

**Purpose**: 固化规格、计划与设计产物。

- [ ] T001 提交 `specs/028-session-list-filters/` 下的 spec.md、plan.md、research.md、data-model.md、contracts/session-list.md、quickstart.md、checklists/requirements.md 与 tasks.md
- [ ] T002 在 `CHANGELOG.md` 增加本次变更条目

**Commit**: `docs(028): 规格与计划`

---

## Phase 2: 参数契约（Foundational）

**Purpose**: 建立两个新参数的对外表面，后续筛选逻辑都挂在这里。

- [ ] T003 在 `src/session-tools.ts` 的参数表中删除 `query`，加入 `session_id` 与 `title`（type string），改写工具说明描述两种片段筛选
- [ ] T004 在 `src/session-tools.ts` 把 `titles` 参数的说明改为「给出 `title` 时必定读取」
- [ ] T005 [P] 在 `tests/contract.test.ts` 同步 `DESCRIPTIONS.session_list`，把 `query` 断言换为 `session_id` 与 `title` 断言
- [ ] T006 运行 `pnpm format && pnpm check`

**Checkpoint**: 参数表面就位，工具可调用，筛选行为尚未加入。

**Commit**: `feat(028): 参数改为 session_id 与 title`

---

## Phase 3: User Story 1 - 按会话 id 片段定位会话 (P1) 🎯 MVP

**Goal**: `session_id` 片段命中主会话或任一 subagent 时列出其主会话。

**Independent Test**: 构造 id 交叉相似的记录，用大小写不同的片段调用，检查结果集合。

- [ ] T007 [US1] 在 `tests/session-tools.test.ts` 增加 id 片段用例：大小写不敏感、命中 subagent 归并到主会话、空白片段等同未提供
- [ ] T008 [US1] 在 `src/session-tools.ts` 增加片段归一（`trim().toLowerCase()`，空串视为未提供）并实现命中主会话集合的过滤
- [ ] T009 [US1] 运行 `pnpm vitest run tests/session-tools.test.ts`

**Checkpoint**: 只交付 US1 也能定位会话。

**Commit**: `feat(028): 按会话 id 片段筛选`

---

## Phase 4: User Story 2 - 按标题片段查找会话 (P1)

**Goal**: `title` 承担原 `query` 的标题片段筛选，空白值不改变结果。

**Independent Test**: 用与原 `query` 用例相同的记录，改用 `title` 调用，检查结果一致；再传空白值检查返回全部。

- [ ] T010 [US2] 在 `tests/session-tools.test.ts` 把既有 `query` 用例改为 `title`，补充空白值用例
- [ ] T011 [US2] 在 `src/session-tools.ts` 让标题匹配读取 `args.title`，保持 `titles: false` 的其他行为
- [ ] T012 [US2] 运行 `pnpm vitest run tests/session-tools.test.ts tests/contract.test.ts`

**Checkpoint**: 标题筛选与旧的 `query` 行为等价。

**Commit**: `feat(028): 标题片段筛选`

---

## Phase 5: User Story 3 - 两个片段同时收窄结果 (P2)

**Goal**: 两项片段与其他筛选取交集，`session_id` 先缩小标题扫描范围，说明文案给出可用的收窄参数。

**Independent Test**: 201 个候选加 id 片段与标题片段，检查扫描条数、结果交集与说明文案。

- [ ] T013 [P] [US3] 在 `tests/session-tools.test.ts` 增加组合筛选、`session_id` 优先于扫描上限、说明文案含 `session_id` 的用例
- [ ] T014 [US3] 在 `src/session-tools.ts` 调整流水线顺序与 `note` 文案
- [ ] T015 [US3] 运行 `pnpm vitest run tests/session-tools.test.ts`

**Checkpoint**: 三个故事同时可用。

**Commit**: `feat(028): 组合筛选与扫描说明`

---

## Phase 6: 文档同步

**Purpose**: 用户可见行为与机制文档跟随参数改动。

- [ ] T016 [P] 更新 `README.md` 的查找会话能力与标题检索限制说明
- [ ] T017 [P] 更新 `docs/how-it-works.md` 的工具参数表与会话列表行为
- [ ] T018 [P] 更新 `docs/known-risks.md` 的标题查询风险，参数名改为 `title` 并说明 id 片段不读日志
- [ ] T019 [P] 更新 `src/client/locales.ts` 的 `config.session_list.description` 中英文案
- [ ] T020 更新 `CHANGELOG.md` 条目为最终措辞，运行 `pnpm full-check`

**Commit**: `docs(028): 同步参数文档与配置页文案`

---

## Phase 7: 发布

**Purpose**: 交付到 npm 并校验 registry。

- [ ] T021 推送分支、创建 PR、等 CI 通过后合并到 `main`
- [ ] T022 在主工作区执行 `npm version minor`、`node scripts/release-archive.mjs`、推送 tag
- [ ] T023 轮询 `npm view dsh-plugin-meta-tools version` 直到返回 `0.2.0`

**Commit**: `chore(release): 0.2.0`（由发布脚本产生）

---

## Dependencies & Execution Order

- Phase 1 无依赖。
- Phase 2 依赖 Phase 1，阻塞后续故事。
- Phase 3 与 Phase 4 都依赖 Phase 2，改动同一文件，按顺序执行。
- Phase 5 依赖 Phase 3 与 Phase 4。
- Phase 6 依赖 Phase 5。
- Phase 7 依赖 Phase 6 与全量检查通过。

## Parallel Example

```text
Phase 3: T007（测试）→ T008（实现）→ T009（验证）
Phase 5: T013 与文档任务无关，可先行编写
Phase 6: T016、T017、T018、T019 分属不同文件，可并行
```

## Implementation Strategy

先完成 Phase 2 的参数表面，再按 P1 故事顺序实现 id 片段与标题片段；每个阶段用一次提交固化，最后统一同步文档并发布。