# Feature Specification: 统一 release skill 脚本调用路径

**Feature Branch**: `fix/037-release-skill-paths`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "将 dsh-plugin-template 的提交 e3f9322a619f9cd2e876412ae75e9d659ce5f9a0 同步到本仓库。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 统一 release skill 命令块中的脚本路径 (Priority: P1)

维护者在仓库主工作区执行 `/release` 流程时，`.dsh/skills/release/SKILL.md` 中 `sh` 代码块的脚本调用路径直接以仓库根目录为基准。执行命令时无需按 skill 基目录人工改写路径，也避免了与仓库根目录 `scripts/` 混淆。

**Why this priority**: 仓库根目录存在 `scripts/` 目录，且其余 skill 的 `sh` 命令块均以仓库根目录为路径基准。统一 `release` skill 路径可直接消除执行报错与约定冲突。

**Independent Test**: 检查 `.dsh/skills/release/SKILL.md` 中两个脚本调用命令均指向 `.dsh/skills/release/scripts/` 下实际存在的脚本文件，核对 `CHANGELOG.md` 记录本次变更，并运行 `pnpm format && pnpm run full-check` 全部通过。

**Acceptance Scenarios**:

1. **Given** 维护者位于仓库主工作区根目录并加载 `release` skill，**When** 按 `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 执行 CI 等待与 npm 版本轮询命令，**Then** 命令块使用 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，且在仓库根目录直接执行 `--help` 可正确解析脚本文件。 `[Unit: N/A — 文档路径契约；通过脚本 --help 与全仓检查验证]`
2. **Given** `CHANGELOG.md` 当前为空白模板且 `changelogs/CHANGE.0.2.2.md` 为已归档历史，**When** 完成 `release` skill 路径同步，**Then** `CHANGELOG.md` 在 `## Unreleased` 下记录本次同步条目，`changelogs/CHANGE.0.2.2.md` 保持原样不变。 `[Unit: N/A — 文档一致性核对]`

---

### Edge Cases

- 在主工作区根目录直接执行命令块时，路径直接解析到 `.dsh/skills/release/scripts/`，与根目录 `scripts/release-archive.mjs` 互不冲突。
- 本次变更仅涉及 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，保持 `.dsh/skills/release/scripts/` 下脚本逻辑与输出契约不变，也不改动插件源码与已有 `changelogs/` 归档文件。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 的 `sh` 代码块 MUST 使用仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`。
- **FR-002**: `.dsh/skills/release/SKILL.md` 引用的全部仓库内路径 MUST 指向实际存在的文件，并遵守 `.specify/constitution.md` 原则 V（仅使用仓库内相对路径或公开引用）。
- **FR-003**: `CHANGELOG.md` MUST 在 `## Unreleased` 下记录本次同步条目，说明 `release` skill 改用 `.dsh/skills/release/scripts/` 调用两个发布轮询脚本。
- **FR-004**: 已归档的 `changelogs/CHANGE.0.2.2.md` MUST 保持不变。
- **FR-005**: 仓库交付门禁 `pnpm format && pnpm run full-check` MUST 退出码为 0。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 下全部 `SKILL.md` 的 `sh` 命令块均使用仓库根目录相对路径，不存在 `./scripts/` 路径。
- **SC-002**: `.dsh/skills/release/SKILL.md` 与 `dsh-plugin-template` 提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 中的对应文件完全一致，且 `CHANGELOG.md` 在 `## Unreleased` 包含对应条目。
- **SC-003**: 在仓库根目录执行 `.dsh/skills/release/scripts/wait-ci-run.sh --help`、`.dsh/skills/release/scripts/wait-npm-version.sh --help` 与 `pnpm format && pnpm run full-check`，退出码均为 0。

## Assumptions

- 本次同步仅调整 `release` skill 的命令路径约定与 `CHANGELOG.md` 记录，保持 `wait-ci-run.sh` 和 `wait-npm-version.sh` 的位置与参数接口不变。
- 本次变更不涉及插件源码、前端 UI 或宿主通信，无需新增 Vitest 单元测试文件，也无需执行隔离实机测试。
