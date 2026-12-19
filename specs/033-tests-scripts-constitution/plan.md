# Implementation Plan: 迁移模板测试优化、四重隔离实机脚本、轮询脚本与宪章 v3.0.0

**Branch**: `refactor/033-tests-scripts-constitution` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Status**: Waived

## Open Decisions

*None — technical decisions resolved per `dsh-plugin-template` commit `3658e9f` alignment and codebase inspection.*

## Clarifications

### Session 2026-12-20

- 纯逻辑抽离：`src/client/preset-select.tsx` 的 `currentText` 与 `menuItems` 抽离到 `src/client/preset-select-model.ts` 并从 `preset-select.tsx` 再导出，避免 `tests/preset-select.test.ts` 导入 JSX 文件触发对 `Menu`/`IconChevronDownOutlineRegular` 桩的依赖。
- 实机配置适配：`setup-env.sh` 与 `run-test.mjs` 中的 `cordis.patch.yml` 移除模板专用键 `prefix: rdt`，保持 `dsh-plugin-meta-tools` 默认合法配置与 14 个元工具开关。

## Review Record

- 2026-12-20 | Decision: Waived | Scope: current full plan | Open items: none | Risks: 用户明确指令「自行推进到合并 PR」，按模板 `3658e9f` 对齐并适配后推进实施与验证。

## Summary

迁移 `dsh-plugin-template` commit `3658e9f` 的全部优化到 `dsh-plugin-meta-tools` 并适配本项目：清理 7 个低价值/非插件/伪渲染测试及 `makeClientCtx` 等前端假上下文，补强纯函数边界测试、无损 JSON 契约校验、`yaml` 解析依赖版本测试与单一事实源产物防线；新增 `.specify/scripts/wait-*.sh` 轮询脚本并修复 `release` 脚本顺序；重构 `.dsh/skills/real-device-test/` 为四重隔离并适配元工具全链路端到端验证；升级 `.specify/constitution.md` 至 v3.0.0 并同步模板、技能与 `docs/`。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.22.3 / Bash（`.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/`）

**Primary Dependencies**: Vitest 4.1（纯 Node 环境，零 DOM 模拟）、Playwright 1.65（实机浏览器端到端）、`yaml` ^2.9.1、`@deepseek-ai/dsh-*` `0.3.0-rc.1`、`gh` CLI

**Storage**: 单元测试使用按用例隔离的临时目录并在 `afterEach` 清理；实机测试使用隔离临时 `DSH_HOME` 与独立 `test-workspace`

**Testing**:
- `pnpm test:code`：纯 Node 函数边界单测 + `tests/dependency-versions.test.ts` + `tests/contract.test.ts`（含全量工具 `assertLosslessJson`）
- `pnpm test:dist`：`tests/package-pack.test.ts` + 单一事实源 `tests/support/dist-freshness.ts`
- `.dsh/skills/real-device-test/`：四重隔离 `@deepseek-ai/dsh@0.3.0-rc.1` 端到端实机验证
- 非 TTY 轮询验证：以模拟 `WORKTREE_GH` 验证 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`

**Target Platform**: 跨平台（Windows Git Bash / Linux / macOS）

**Project Type**: DSH 插件（宿主入口 `dist/index.mjs` + 浏览器入口 `dist/client.js`）

**Performance Goals**: 移除 shell 子进程测试与 React 静态渲染后，`pnpm test:code` 迅速确定执行；轮询脚本在未变周期 0 行输出

**Constraints**:
- 不升级 `@deepseek-ai/dsh-*` 锁定版本（保持 `0.3.0-rc.1`）
- 单元测试保持纯 Node 环境，不引入 DOM 模拟库
- 实机测试强制四重隔离，严禁触碰 `~/.dsh` 与项目仓库/worktree

**Scale/Scope**: 删除 7 个废弃测试文件，新增 5 个文件（`pack-report.ts`、`lossless-json.ts`、`preset-select-model.ts`、`pack-report.test.ts`、`dependency-versions.test.ts`），重构/补强 8 个测试与配置支持文件，新增 3 个轮询脚本与 1 个 `gui-down.sh`，重构 6 个实机脚本，升级宪章 v3.0.0 并同步模板、技能与 3 份文档

## Constitution Check

| 原则 / 条款 | Phase 0 前核查 | Phase 1 设计后复核 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | PASS | PASS | 保持 `@deepseek-ai/dsh-*` 为 `0.3.0-rc.1`；新增 `yaml` 为非 `@deepseek-ai/*` devDependency；新增 `dependency-versions.test.ts` 巩固本原则 |
| II. 测试原则（现行 2.2.0 → 升级为 3.0.0） | DEVIATION（见 Complexity Tracking） | DEVIATION（见 Complexity Tracking） | 移除 `makeClientCtx`、非插件脚本测试、静态元数据测试与 `renderToStaticMarkup`，同步升级宪章至 v3.0.0 |
| III. 文档结构 | PASS | PASS | 按 `data-model.md` 单一归属映射同步更新，技术文档间仅用链接引用；交付前更新 `CHANGELOG.md` |
| IV. 质量门禁 | PASS | PASS | 交付门禁升级为 `pnpm format && pnpm run full-check` |
| V. 公开引用 | PASS | PASS | 所有文件仅使用公网 URL、仓库相对路径、占位符或 `127.0.0.1:<port>` |
| VI. 前端 UI 风格 | N/A | N/A | 本次不改变前端 UI 视觉或交互实现 |
| VII. 脚本输出克制（本次新增） | PASS | PASS | 轮询脚本与 `setup-env.sh` 遵守三点克制输出契约 |

## Project Structure

### Documentation (this feature)

```text
specs/033-tests-scripts-constitution/
├── checklists/requirements.md
├── spec.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md
```

### Source Code & Governance Files (repository root)

```text
.specify/
├── constitution.md                      # 升级至 v3.0.0（原则 II、IV、VII 与 Spec 阶段门禁表）
├── templates/tasks-template.md          # 移除 Tests are OPTIONAL 冲突表述
└── scripts/
    ├── wait-pr-checks.sh                # 新增：克制输出等待 PR CI 检查
    ├── wait-pr-merge.sh                 # 新增：克制输出等待 PR 合并或反馈
    └── wait-ci-run.sh                   # 新增：克制输出等待 GitHub Actions run

.dsh/skills/
├── speckit-tasks/SKILL.md               # 移除 Tests are OPTIONAL 冲突表述
├── speckit-worktree-finish/SKILL.md     # 门禁引用原则 II/IV，等待改调 wait-pr-checks.sh 与 wait-pr-merge.sh
├── release/SKILL.md                     # 门禁改为 full-check，等待改调 wait-ci-run.sh，修正包名为 dsh-plugin-meta-tools
└── real-device-test/                    # 迁移四重隔离并适配元工具真实链路

package.json                             # 新增 yaml devDependency，修复 release 脚本顺序
tsdown.config.ts                         # 导出 HOST_ENTRIES 与 CLIENT_BUNDLE_FILES
vitest.config.ts                         # DIST_TESTS 仅含 package-pack.test.ts，启用 clearMocks/restoreMocks
src/client/preset-select-model.ts        # 新增：纯函数 currentText 与 menuItems
src/client/preset-select.tsx             # 复用并再导出 preset-select-model.ts
tests/                                   # 清理 7 个废弃测试，精简 helpers/primitives，补强纯函数单测、lossless-json、dependency-versions 与单一事实源发布防线
docs/                                    # 同步 development.md、i18n.md、known-risks.md
```

**Structure Decision**: 保持现有扁平结构，新增纯前端逻辑模块 `src/client/preset-select-model.ts` 与测试支持文件 `tests/support/pack-report.ts`、`tests/support/lossless-json.ts`。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 偏离现行宪章 2.2.0 原则 II「单元测试 MUST 使用 `tests/helpers.ts` 的模拟 `ctx`」 | 迁移模板 commit `3658e9f` 重构测试体系，移除 `makeClientCtx` 等失真模拟与低价值测试，并同步将宪章升级至 v3.0.0 | 继续保留 `makeClientCtx` 与 `renderToStaticMarkup` 违背五项测试原则 |
