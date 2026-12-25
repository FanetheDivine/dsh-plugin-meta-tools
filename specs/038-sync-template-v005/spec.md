# Feature Specification: 同步模板 0.0.4 到 0.0.5 更新

**Feature Branch**: `chore/038-sync-template-v005`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "将 dsh-plugin-template 的 0.5 版本更新（0.0.4 → 0.0.5 的变更）同步到当前插件仓库 dsh-plugin-meta-tools（沿用之前同步模板提交 e3f9322 时的做法），保留本插件自己的定制。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 加固 Spec Kit 工作流与 PR 轮询脚本 (Priority: P1)

维护者在 Windows 或 POSIX 环境创建与清理 worktree、等待 PR 检查与合并反馈以及等待 CI 运行时，工作流脚本可靠校验目标 worktree 状态、避免产生远程孤儿占号分支、过滤 bot 噪声并保留已存在的评审变更基线，同时每轮轮询减少进程开销并维持克制输出。

**Why this priority**: 工作流与轮询脚本直接影响日常开发与 PR 交付稳定性，能立即消除半删除残留、孤儿占号分支与误报 `FEEDBACK` 等阻塞问题。

**Independent Test**: 使用隔离临时 Git 仓库与模拟 `WORKTREE_GH` 桩脚本分别验证 `create-worktree.sh`、`finish-worktree.sh`、`wait-pr-merge.sh`、`wait-pr-checks.sh` 与 `wait-ci-run.sh` 的边界分支、退出码与单行克制输出。

**Acceptance Scenarios**:

1. **Given** `--path` 指向未注册在 `git worktree list` 中的目录，**When** 直接执行 `.specify/scripts/finish-worktree.sh --path <dir>`，**Then** 脚本以非零退出码拒绝执行，保留该目录与主工作区。 `[Unit: N/A — 工作流脚本；通过隔离临时 git 仓库验证]`
2. **Given** 已注册且已合并的关联 worktree，**When** 执行 `.specify/scripts/finish-worktree.sh --json --merged --path <worktree>`，**Then** 脚本先启用长路径移除本地 worktree（失败时输出原因并用带重试的 Node 删除回退）并删除本地分支，再删除远程分支；若本地完成而远程删除失败，以退出码 `5` 退出并在 `WARNINGS` 记录原因。 `[Unit: N/A — 工作流脚本；通过隔离临时 git 仓库验证]`
3. **Given** `worktrees/<NNN>-<slug>` 目录已存在，**When** 执行 `.specify/scripts/create-worktree.sh --short-name <slug>`，**Then** 脚本在推送远程占号前报错退出，本地与远程仓库均无残留占号分支；占号后若创建 worktree 失败，自动清理占号分支。 `[Unit: N/A — 工作流脚本；通过隔离临时 git 仓库验证]`
4. **Given** PR 启动等待时已处于 `CHANGES_REQUESTED` 状态或轮询期间新增 `[bot]`/`is_bot` 评论，**When** 执行 `.specify/scripts/wait-pr-merge.sh`，**Then** 脚本继续等待而不误报 `FEEDBACK`；仅当新转为 `CHANGES_REQUESTED` 或出现新的人工评审/评论时输出 `FEEDBACK` 并退出 0。 `[Unit: N/A — 轮询脚本；通过模拟 WORKTREE_GH 桩脚本验证]`
5. **Given** `wait-pr-merge.sh`、`wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh`，**When** 执行每轮状态解析，**Then** 每轮仅启动 1 次 Node 进程，保持状态未变化周期输出 0 行的克制输出契约。 `[Unit: N/A — 轮询脚本；通过模拟桩脚本验证]`

---

### User Story 2 - 统一脚本直接调用并简化实机测试 CLI (Priority: P2)

开发者与 Agent 阅读 `real-device-test` 文档或运行实机测试脚本时，直接执行脚本路径而无需 `bash` 前缀；在仓库根目录可直接运行 `setup-env.sh --export`、`gui-up.sh` 与 `gui-down.sh --clean`，并可通过 `--help` 查看用法。

**Why this priority**: 统一全仓直接执行约定与简化参数可减少人工拼接路径和清理隔离目录的失误，并在清理时提供隔离不变量保护。

**Independent Test**: 核对 `.dsh/skills/` 与 `.specify/scripts/` 下全部 `.sh` 文件的 Git 索引权限为 `100755`，直接执行 `setup-env.sh --help`、`gui-up.sh --help`、`gui-down.sh --help` 验证退出码 `0`，并在隔离临时目录验证 `gui-down.sh --clean` 的正常清理与越界拒绝保护。

**Acceptance Scenarios**:

1. **Given** 仓库内 `.dsh/skills/real-device-test/` 下文档、脚本提示与 `browser-test.mjs` 错误信息，**When** 完成同步，**Then** 不再包含 `bash ...sh` 前缀调用，全部 `.sh` 脚本具备 `#!/usr/bin/env bash` 或有效 shebang 且 Git 索引 mode 为 `100755`。 `[Unit: N/A — 文档契约与文件权限检查]`
2. **Given** 位于仓库根目录或已导出 `RDT_PROFILE`、`RDT_RUN_ROOT`，**When** 分别执行 `.dsh/skills/real-device-test/scripts/setup-env.sh --help`、`gui-up.sh --help` 与 `gui-down.sh --help`，**Then** 三个脚本均输出简洁用法说明并以退出码 `0` 结束。 `[Unit: N/A — 实机测试脚本；通过直接执行验证]`
3. **Given** `RDT_RUN_ROOT` 指向未设置路径或与 `~/.dsh`、仓库目录重叠，**When** 执行 `.dsh/skills/real-device-test/scripts/gui-down.sh --clean`，**Then** 脚本拒绝删除并以非零退出码报错；当隔离不变量满足时安全清理 `$RDT_RUN_ROOT`。 `[Unit: N/A — 实机测试脚本；通过直接执行验证]`

---

### User Story 3 - 保留插件定制并同步变更日志 (Priority: P3)

同步模板 `0.0.4 → 0.0.5` 变更后，`dsh-plugin-meta-tools` 自身的包配置、源码、测试、文档、国际化资源与已归档 changelog 完整保留，`CHANGELOG.md` 的 `## Unreleased` 记录本次同步条目。

**Why this priority**: 确保模板基础设施同步不破坏本插件的业务定制、依赖锁定与发版记录。

**Independent Test**: 核对 `package.json`、`src/`、`tests/`、`docs/`、`changelogs/` 未被模板覆盖，`CHANGELOG.md` 保留既有条目并追加本次同步条目，且 `pnpm format && pnpm run full-check` 退出码为 `0`。

**Acceptance Scenarios**:

1. **Given** `package.json`、`src/`、`tests/`、`docs/`、`locale/`、`changelogs/` 与 `CHANGELOG.md` 现有 `## Unreleased` 条目，**When** 完成同步，**Then** 本插件全部定制内容与已归档历史保持不变，`CHANGELOG.md` 在 `## Unreleased` 新增本次同步条目。 `[Unit: N/A — 仓库定制与文档一致性核对]`
2. **Given** 同步完成后的仓库，**When** 运行 `pnpm format && pnpm run full-check`，**Then** 格式化、类型检查、lint、源码单元测试、构建与产物测试全部通过（退出码 `0`）。 `[Unit: Function I/O — 既有全量单元与产物套件]`

---

### Edge Cases

- 模板 `c92912b`、`58c9c98` 属于 `dsh-plugin-template` 自身 `0.0.5` 发版与归档提交，不同步模板 `package.json` 版本号、`changelogs/CHANGE.0.0.4.md` 与 `CHANGELOG.md` 归档清空动作。
- 模板 `specs/041-direct-script-invocation/`、`specs/042-harden-workflow-scripts/` 及模板历史 `specs/*/quickstart.md` 改动属于模板自身 Spec 产物，本仓库历史 `specs/` 归档保持不变，本次同步独立记录于 `specs/038-sync-template-v005/`。
- Windows Git Bash 下 `git worktree list --porcelain` 与 `pwd` 路径格式存在差异，`finish-worktree.sh` 统一规范化后再比对注册路径。
- `gui-down.sh --clean` 在 `gui.pid` 不存在（GUI 未启动或已停止）时仍执行隔离不变量校验并清理 `$RDT_RUN_ROOT`。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 仓库 MUST 同步 `dsh-plugin-template` 提交 `63a545e` 与 `d2e96d6` 对 `.specify/scripts/create-worktree.sh`、`.specify/scripts/finish-worktree.sh`、`.specify/scripts/wait-pr-checks.sh`、`.specify/scripts/wait-pr-merge.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 的全部逻辑加固与单次 Node 解析优化。
- **FR-002**: 仓库 MUST 同步 `.dsh/skills/real-device-test/` 下 `SKILL.md`、`references/pitfalls.md`、`scripts/browser-test.mjs`、`scripts/setup-env.sh`、`scripts/gui-up.sh` 与 `scripts/gui-down.sh` 的直接调用写法与 CLI 简化（`#!/usr/bin/env bash`、`-h | --help`、缺省仓库路径与 `RDT_PROFILE`、以及 `gui-down.sh --clean` 隔离校验删除）。
- **FR-003**: `.specify/scripts/` 与 `.dsh/skills/*/scripts/` 下全部 `.sh` 文件的 Git 索引 mode MUST 为 `100755`。
- **FR-004**: 本插件定制文件（含 `package.json`、`src/`、`tests/`、`docs/`、`locale/`、`README.md`、`AGENTS.md`、`.specify/constitution.md`、`changelogs/` 与历史 `specs/`）MUST 保持原样，不引入模板自身 `0.0.5` 发版文件与模板 `specs/` 目录。
- **FR-005**: `CHANGELOG.md` MUST 保留既有 `## Unreleased` 条目并追加本次同步记录。
- **FR-006**: 仓库跟踪文件 MUST 遵守 `.specify/constitution.md` 原则 V（不含本机盘符绝对路径）与原则 VII（克制输出）。
- **FR-007**: 变更完成后 MUST 通过 `pnpm format && pnpm run full-check`（退出码 `0`）。

### Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 13 个目标文件（`.dsh/skills/real-device-test/` 6 个、`.dsh/skills/release/scripts/` 2 个、`.specify/scripts/` 5 个）与 `dsh-plugin-template` `v0.0.5` 对应文件字节与权限差异数为 `0`，且 `.specify/scripts/check-spec-number.sh` 与 `spec-number-lib.sh` 同步具备 `100755` 权限。
- **SC-002**: `.dsh/` 与 `.specify/` 下不存在 `bash <script>.sh` 调用示例，代表性工作流与轮询脚本经隔离 Git 仓库与模拟桩脚本验证全部边界通过。
- **SC-003**: 本插件 `package.json`、`src/`、`tests/`、`docs/` 与 `changelogs/` 零误改，`CHANGELOG.md` 保留既有条目并包含本次同步条目。
- **SC-004**: `pnpm format && pnpm run full-check` 退出码为 `0`。

## Assumptions

- 本次同步沿用提交 `4a964ef`（同步模板 `e3f9322`）的方式，仅提取模板在对应范围内的有效工作流、脚本与 skill 变更，不修改插件运行时源码与发布包内容。
- 依据 `.specify/constitution.md` 原则 II，不在 `tests/` 中新增针对 shell 脚本的 Vitest 测试，也不触发前端 UI 或宿主通信变更，无需执行隔离实机浏览器端到端测试。
