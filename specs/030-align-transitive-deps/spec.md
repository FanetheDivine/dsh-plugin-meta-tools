# Feature Specification: 对齐传递依赖并完善升级规范

**Feature Branch**: `chore/030-align-transitive-deps`

**Created**: 2026-12-12

**Status**: Waived

**Input**: User description: "处理上一轮升级后 pnpm-lock.yaml 里残留的旧版本传递依赖：cordis-plugin-include 1.1.0（期望 ~1.2.0）、cordis-plugin-group 1.1.0（期望 ~1.2.0）、cosmokit 1.9.0 与 1.10.0 并存（期望统一 1.10.0）。重新锁到期望版本并验证。也需要改文档或者宪法——把「升级 DSH 依赖时要一并处理/校验传递 peers 依赖」这条要求写进文档或宪法。自行推进，合并 PR。不需要重新发版。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-12

- [D-001] Q: 传递依赖重新锁定后的校验范围与其它残留旧版本处理口径？ -> A: 全量扫描 `pnpm-lock.yaml` 确认当前仅存在 `@deepseek-ai/cordis-plugin-include@1.1.0`、`@deepseek-ai/cordis-plugin-group@1.1.0` 与 `@deepseek-ai/cosmokit@1.9.0` 三项旧版本残留；其余 `@deepseek-ai/dsh-*` 均为 `0.3.0-rc.1`，`cordis` 为 `4.2.0`，`cordis-plugin-loader` 为 `1.2.0`，`schemastery` 为 `3.20.0`。将前两项更新至 `1.2.0` 后，`cosmokit` 同步收敛为单一 `1.10.0`，且锁文件内全部 `@deepseek-ai/*` 包均满足 peer 约束并被 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 覆盖。
- [D-002] Q: 「升级 DSH 依赖时一并处理与校验传递 peerDependencies」的规则归属文档与宪章修订方式？ -> A: 依照宪章原则 III 单一归属原则，硬约束写入 `.specify/memory/constitution.md` 原则 I（版本按实质扩展升至 `2.1.0`），明确升级 DSH 依赖时 MUST 一并更新并校验 `pnpm-lock.yaml` 中的传递依赖与传递 `peerDependencies`；`docs/known-risks.md` 记录 pnpm 保留旧锁传递 peers 的风险，`docs/development.md` 记录升级后的锁文件检查命令，两处均只链接宪章原则 I。
- [D-003] Q: 本次交付范围（PR 合并与跳过发版）确认？ -> A: 用户明确要求自行推进、合并 PR 且不需要重新发版；规格与计划按用户授权记为 `Waived`，交付以通过检查、合并 PR 与清理 worktree 为止。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户明确授权自行推进并合并 PR、跳过发版，规格与计划跳过逐轮人工审批；本机开发机 Node.js 版本低于 `engines.node`，完整环境验证依赖 GitHub Actions CI 的 Node 24 兜底。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 重新锁定传递 peers 依赖并消除重复版本 (Priority: P1)

维护者需要 `pnpm-lock.yaml` 中的 `@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group` 与 `@deepseek-ai/cosmokit` 对齐 `@deepseek-ai/dsh@0.3.0-rc.1` 及其子包声明的版本范围，确保仓库依赖树中每个 `@deepseek-ai/*` 包版本唯一且与目标宿主一致。

**Why this priority**: 传递 peer 依赖停留在旧版本会引发 peer 版本不匹配，并导致 `@deepseek-ai/cosmokit` 存在双份实例。

**Independent Test**: 检查 `pnpm-lock.yaml` 与 `pnpm install` 结果，`@deepseek-ai/cordis-plugin-include` 与 `@deepseek-ai/cordis-plugin-group` 锁定为 `1.2.0`，`@deepseek-ai/cosmokit` 仅存在 `1.10.0` 单一版本，且 `pnpm full-check` 通过。

**Acceptance Scenarios**:

1. **Given** `pnpm-lock.yaml` 中存在旧版本传递依赖，`When` 重新解析并锁定目标传递依赖，`Then` `@deepseek-ai/cordis-plugin-include` 与 `@deepseek-ai/cordis-plugin-group` 均锁定至 `1.2.0`（满足 `~1.2.0`）。
2. **Given** `@deepseek-ai/cordis@4.2.0` 与 `@deepseek-ai/cordis-plugin-include@1.2.0` 均依赖 `@deepseek-ai/cosmokit@~1.10.0`，`When` 检查 `pnpm-lock.yaml` 中的 `@deepseek-ai/cosmokit` 条目，`Then` 仅保留单一 `1.10.0` 版本，`1.9.0` 条目被移除。

---

### User Story 2 - 将传递 peers 校验要求固化到宪章与开发文档 (Priority: P1)

维护者需要在项目宪章与配套开发文档中明确规定：升级 DSH 依赖时必须一并更新并校验 `pnpm-lock.yaml` 中的传递依赖与传递 `peerDependencies`，防止后续升级再次遗留旧版本或多版本并存。

**Why this priority**: 仅修正当前锁文件无法防止同类问题在下次升级重现，必须形成可检查的流程约束与开发者指引。

**Independent Test**: 阅读 `.specify/memory/constitution.md` 原则 I 与 `docs/` 相关章节，确认规则归属唯一、措辞可核验，且 `Constitution Check` 可逐条核对。

**Acceptance Scenarios**:

1. **Given** 宪章原则 I 规范宿主依赖版本，`When` 检查修订后的原则 I，`Then` 明确要求升级 DSH 依赖时一并更新并校验 `pnpm-lock.yaml` 中的传递依赖与传递 `peerDependencies`，且全部 `@deepseek-ai/*` 版本均列入 `minimumReleaseAgeExclude`。
2. **Given** 宪章原则 III 要求每条信息只有一个归属文档，`When` 检查 `docs/known-risks.md` 与 `docs/development.md` 的同步更新，`Then` 仅记录风险成因或校验操作并链接至宪章原则 I，无规则复述。

---

### Edge Cases

- 本机开发环境 Node.js 版本低于 `package.json` 的 `engines.node` 时，本地验证结果仍须记录，完整环境由 GitHub Actions CI 的 Node 24 兜底核验。
- 重新锁定传递依赖后，`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 必须覆盖锁文件引入的全部 `@deepseek-ai/*` 版本，否则干净安装失败。
- 本次任务仅同步依赖锁文件、宪章、文档与变更记录，不调整 14 个工具契约，也不发布新 npm 版本。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `pnpm-lock.yaml` 中的 `@deepseek-ai/cordis-plugin-include` MUST 重新锁定至 `1.2.0`（满足 `~1.2.0`）。
- **FR-002**: `pnpm-lock.yaml` 中的 `@deepseek-ai/cordis-plugin-group` MUST 重新锁定至 `1.2.0`（满足 `~1.2.0`）。
- **FR-003**: `pnpm-lock.yaml` 中的 `@deepseek-ai/cosmokit` MUST 统一为单一 `1.10.0` 版本，移除 `1.9.0`。
- **FR-004**: `pnpm-lock.yaml` 中全部 `@deepseek-ai/*` 包的已锁定版本 MUST 满足对应 `dependencies` 与 `peerDependencies` 约束，且全部位于 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 中。
- **FR-005**: `.specify/memory/constitution.md` 原则 I MUST 补充「升级 DSH 依赖时一并更新并校验 `pnpm-lock.yaml` 中的传递依赖与传递 `peerDependencies`」的硬约束，并按语义化规则递增版本至 `2.1.0`。
- **FR-006**: `docs/known-risks.md`、`docs/development.md` 与 `CHANGELOG.md` MUST 同步更新风险提示、锁文件校验步骤与分支变更记录，遵守宪章原则 III 的单点归属要求。
- **FR-007**: 变更完成后 MUST 通过 `pnpm format && pnpm check` 与 `pnpm full-check` 门禁，随后完成 PR 创建、CI 等待与合并，跳过 npm 发版。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm-lock.yaml` 中 `@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group` 锁定为 `1.2.0`，`@deepseek-ai/cosmokit` 仅存在 `1.10.0` 一个版本，其余 `@deepseek-ai/*` 无旧版本残留与 peer 失配。
- **SC-002**: `.specify/memory/constitution.md` 升至 `2.1.0`，原则 I 包含传递依赖与传递 `peerDependencies` 升级校验规则，且宪章与文档之间无规则复述。
- **SC-003**: `pnpm format && pnpm check` 与 `pnpm full-check` 全部以退出码 `0` 通过。
- **SC-004**: PR 在 CI 全部通过后合并至 `main`，worktree 清理完毕，且未执行 npm 发版。

## Assumptions

- npm 源可正常访问 `@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0` 与 `@deepseek-ai/cosmokit@1.10.0`。
- 调整传递依赖锁版本后，`src/` 与 `tests/` 的对外契约无需改动，构建与测试由 `pnpm full-check` 验证。
