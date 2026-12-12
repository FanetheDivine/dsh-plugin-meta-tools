# Implementation Plan: 对齐传递依赖并完善升级规范

**Branch**: `chore/030-align-transitive-deps` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/030-align-transitive-deps/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-12

- [P-001] Q: 如何在不改动 `package.json` 直接依赖清单的前提下更新 `pnpm-lock.yaml` 中的传递 peer 依赖？ -> A: 优先执行 pnpm 定向更新或定向重解析使 `@deepseek-ai/cordis-plugin-include` 与 `@deepseek-ai/cordis-plugin-group` 锁定至 `1.2.0`、消除 `@deepseek-ai/cosmokit@1.9.0`；若定向更新未刷新 `autoInstallPeers` 条目，则移除旧锁条目后重解析并确认 `package.json` 与无关依赖保持稳定。
- [P-002] Q: 宪章原则 I 与 `docs/` 如何分工以避免违反原则 III 的单点归属规则？ -> A: `.specify/memory/constitution.md` 原则 I 承担硬约束本身（按 MINOR 升至 `2.1.0`）；`docs/known-risks.md` 承担 pnpm 保留旧锁传递 peers 的风险说明，`docs/development.md` 承担升级后的 `pnpm peers check` 核验步骤说明，文档均只链接宪章原则 I。
- [P-003] Q: 是否修改 `package.json` 的脚本或 `.github/workflows/ci.yml`？ -> A: 保持现有脚本与 CI 配置不变，将变更范围严格收敛在 `pnpm-lock.yaml`、`.specify/memory/constitution.md`、`docs/`、`CHANGELOG.md` 与本特性 spec 产物，符合最小变更原则与用户要求。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户明确授权自行推进并合并 PR、跳过发版，规格与计划跳过逐轮人工送审；本机 Node.js 为 `v24.9.0`，低于 `engines.node` 声明的 `^24.22.3`，最终完整环境由 GitHub Actions CI 的 Node 24 验证。

## Summary

将 `pnpm-lock.yaml` 中残留的旧版本传递依赖 `@deepseek-ai/cordis-plugin-include@1.1.0` 与 `@deepseek-ai/cordis-plugin-group@1.1.0` 重新锁定至 `1.2.0`（满足 `~1.2.0`），同步消除 `@deepseek-ai/cosmokit@1.9.0` 使全仓统一为 `1.10.0`。依据用户要求与宪章原则 III 修订 `.specify/memory/constitution.md` 原则 I（版本升至 `2.1.0`），并同步更新 `docs/known-risks.md`、`docs/development.md` 与 `CHANGELOG.md`。最后通过 `pnpm peers check`、`pnpm install --frozen-lockfile`、`pnpm format && pnpm check` 与 `pnpm full-check`，完成 PR 合并与 worktree 清理（跳过发版）。

## Technical Context

**Language/Version**: TypeScript / pnpm@11.7.0（Node.js `^24.22.3 || >=26.13.1`，本地 `v24.9.0`）

**Primary Dependencies**: `@deepseek-ai/dsh-*@0.3.0-rc.1`、`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/cordis-plugin-loader@1.2.0`、`@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0`、`@deepseek-ai/cosmokit@1.10.0`、`@deepseek-ai/schemastery@3.20.0`

**Storage**: N/A

**Testing**: `pnpm peers check`、`pnpm install --frozen-lockfile`、`pnpm format && pnpm check`、`pnpm full-check`（含 `vitest` `code` 与 `dist` 双 project、`tsc`、`biome`）

**Target Platform**: DSH Host（Node.js）与 Web/Desktop Client

**Project Type**: DSH 插件（双构建入口：`dist/index.mjs` 与 `dist/client.js`）

**Performance Goals**: 消除重复 `@deepseek-ai/cosmokit` 实例，保持现有构建体积与运行时单实例约束

**Constraints**: 不修改 `package.json`、不调整 14 个工具契约、遵守宪章原则 III 单点归属与原则 V 公开引用、不重新发版

**Scale/Scope**: `pnpm-lock.yaml`、`.specify/memory/constitution.md`、`docs/known-risks.md`、`docs/development.md`、`CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查项 | 结果 |
| --- | --- | --- |
| I. 宿主依赖版本 | 全部 `@deepseek-ai/*` 对齐 `0.3.0-rc.1` 及其声明版本；`cordis-plugin-include` 与 `cordis-plugin-group` 锁定为 `1.2.0`；`cosmokit` 统一为 `1.10.0`；全部版本均在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 中 | 通过 |
| II. 测试同步 | 不改动 `src/` 运行时逻辑与工具契约；通过 `pnpm check`（含 `test:code`）与 `pnpm full-check`（含 `build`、`test:dist` 与 `package-pack`）验证既有测试与产物回归；`dsh` 版本未变化，无需新增实机测试 | 通过 |
| III. 文档结构 | 硬约束归属 `.specify/memory/constitution.md` 原则 I；风险说明归属 `docs/known-risks.md`；核验步骤归属 `docs/development.md`；文档间仅放链接不复述；`CHANGELOG.md` 同步更新；遵循写作规范 | 通过 |
| IV. 质量门禁 | 文件变更后运行 `pnpm format && pnpm check`，合并前通过 `pnpm full-check` | 通过 |
| V. 公开引用 | 跟踪文件、宪章、文档与 spec 产物只使用仓库内路径或公网 URL，不含本机绝对路径 | 通过 |

## Project Structure

### Documentation (this feature)

```text
specs/030-align-transitive-deps/
├── spec.md
├── checklists/
│   └── requirements.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md             # 下一步 /speckit-tasks 生成
```

### Source Code (repository root)

```text
pnpm-lock.yaml                     # 更新 cordis-plugin-include、cordis-plugin-group 与 cosmokit 锁定版本
.specify/memory/constitution.md    # 修订原则 I（2.0.1 → 2.1.0），纳入传递依赖与 peers 校验要求
docs/known-risks.md                # 补充 pnpm 保留旧锁传递 peerDependencies 风险并链接原则 I
docs/development.md                # 补充升级宿主依赖后的锁文件与 peers 校验步骤并链接原则 I
CHANGELOG.md                       # 记录本分支变更条目
```

**Structure Decision**: 维持现有项目目录结构与 `package.json` 直接依赖清单，仅更新锁文件、宪章、文档与变更日志。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 跳过 spec 与 plan 逐轮人工送审，记为 `Waived` | 用户明确授权：「自行推进，合并 PR。」 | 等待逐轮审批违背用户直接推进的指令，且需求与技术方案已全部消解 |
