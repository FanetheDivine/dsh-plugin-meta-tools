# Tasks: 同步模板的 Spec 工作流变更

**Input**: `specs/031-template-spec-sync/` 中的 spec、plan、research、quickstart

**Tests**: 同步既有脚本测试，不新增测试文件。

每个阶段对应一个 commit。

## Phase 1: `.specify/` 打薄、脚本与测试

- [x] T001 用 `git mv` 移动 `.specify/memory/constitution.md` → `.specify/constitution.md`、`.specify/extensions/worktree/worktree-config.yml` → `.specify/worktree-config.yml`、`.specify/extensions/worktree/scripts/bash/*.sh` → `.specify/scripts/`，并用模板当前版本覆盖脚本与配置
- [x] T002 删除 `.specify/.gitignore`、`extensions.yml`、`extensions/`、`init-options.json`、`integration.json`、`integrations/`、`scripts/bash/`、`workflows/` 与 `memory/` 剩余文件
- [x] T003 [P] 用模板当前版本覆盖 `tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts`
- [x] T004 [P] 更新 `.gitignore`，删除 `.specify/extensions/*/.specify-dev/` 条目
- [x] T005 运行 `pnpm format && pnpm check`，确认脚本测试通过并提交 Phase 1

## Phase 2: 前端 UI 风格原则（US1）

- [x] T006 更新 `.specify/constitution.md`：新增原则 `VI. 前端 UI 风格`，版本升至 `2.2.0`，更新 `Last Amended` 与 Sync Impact Report，保留既有原则与修订记录
- [x] T007 在 `docs/development.md` 的「前端构建」小节追加指向宪章原则 VI 的单行链接
- [x] T008 运行 `pnpm format && pnpm check`，提交 Phase 2

## Phase 3: skill 与 AGENTS 同步（US2、US3）

- [x] T009 同步 `.dsh/skills/` 下现有 11 个 `speckit-*/SKILL.md` 为模板当前内容，删除 hook 段与上游脚本调用，front matter 的 `author` 改为 `dsh-plugin-meta-tools`
- [x] T010 新增 `.dsh/skills/speckit-intake/SKILL.md`，内容与模板一致，`author` 为 `dsh-plugin-meta-tools`
- [x] T011 更新 `AGENTS.md`：同步主工作区约束、主流程表（步骤 1 为 `speckit-worktree-create`，末行为 `speckit-intake`）、issue 说明、提交规则与文档索引，保留本项目说明
- [x] T012 运行 `pnpm format && pnpm check`，提交 Phase 3

## Phase 4: 文档、变更记录与收尾验收（US4）

- [x] T013 更新 `docs/development.md`：宪章链接、Spec Kit 流程表、维护 Spec Kit 流程、维护 worktree 脚本与文件地图
- [x] T014 [P] 更新 `docs/how-it-works.md` 与 `docs/known-risks.md` 的宪章链接
- [x] T015 [P] 更新 `CHANGELOG.md` 记录本次同步
- [x] T016 运行 `pnpm format && pnpm full-check`，按 `quickstart.md` 逐项核对并提交 Phase 4

## Dependencies

- Phase 1 → Phase 2 → Phase 3 → Phase 4。
- Phase 2 与 Phase 3 文件互不依赖，按顺序提交。
- Phase 4 最后完成全量验收。
