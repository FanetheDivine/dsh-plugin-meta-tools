# Feature Specification: 同步模板发布轮询脚本与构建日志级别更新

**Feature Branch**: `chore/035-sync-template-updates`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "将插件模板仓库 dsh-plugin-template 最近两个 commit 的有效更新同步到当前工作区仓库（dsh-plugin-meta-tools）：1. e139547（PR #37）：将 wait-ci-run.sh 从 .specify/scripts/ 移入 .dsh/skills/release/scripts/，新增 wait-npm-version.sh 轮询 npm 版本，更新 release/SKILL.md 与 docs/development.md。2. f6e419f（PR #38）：package.json 的 dev 与 build 脚本为 tsdown 增加 --logLevel warn。对照当前仓库与模板的差异完成同步，说明同步了什么、有哪些差异及处理方式。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 同步发布轮询脚本与 `release` Skill (Priority: P1)

发布者或 Agent 执行 `/release` 发版流程时，从 `.dsh/skills/release/scripts/` 调用相对路径脚本 `./scripts/wait-ci-run.sh` 等待 CI 完成，再调用 `./scripts/wait-npm-version.sh` 克制输出轮询 npm 上 `dsh-plugin-meta-tools` 的版本号直到与 `package.json` 一致，避免手动重查或暴露模板旧包名。

**Why this priority**: 该变更修复了当前 `.dsh/skills/release/SKILL.md` 中残留的 `npm view dsh-plugin-template version` 错误包名，并将发布专用脚本归位到 `release` skill 目录，直接影响发版流程可用性。

**Independent Test**: 核对 `.specify/scripts/wait-ci-run.sh` 已移除且 `.dsh/skills/release/scripts/` 下存在 `wait-ci-run.sh` 与 `wait-npm-version.sh`；在非 TTY 环境下以模拟 `NPM_BIN` 桩脚本验证 `wait-npm-version.sh` 的默认包名/版本读取、输出行数与超时/匹配退出码；核对 `.dsh/skills/release/SKILL.md` 与 `docs/development.md` 的描述一致。

**Acceptance Scenarios**:

1. **Given** 当前仓库 `.specify/scripts/wait-ci-run.sh` 存在且 `.dsh/skills/release/scripts/` 尚不存在，**When** 同步模板 commit `e139547`，**Then** `.specify/scripts/wait-ci-run.sh` 被移入 `.dsh/skills/release/scripts/wait-ci-run.sh`（内容与可执行权限保留），且新增 `.dsh/skills/release/scripts/wait-npm-version.sh`。 `[Unit: Function I/O]`
2. **Given** `package.json` 的 `name` 为 `dsh-plugin-meta-tools`、`version` 为当前版本号，**When** 不传 `--package` 与 `--version` 运行 `.dsh/skills/release/scripts/wait-npm-version.sh`（通过 `NPM_BIN` 注入模拟 `npm`），**Then** 脚本解析出 `dsh-plugin-meta-tools@<version>`，启动、观测版本变化与匹配终态各输出 1 行，未变化周期输出 0 行，版本匹配时退出码 `0`，超时或连续查询失败时退出码 `1`。 `[Unit: Function I/O]`
3. **Given** `.dsh/skills/release/SKILL.md` 与 `docs/development.md`，**When** 完成同步，**Then** `release/SKILL.md` 步骤 4 改用 `./scripts/wait-ci-run.sh <run-id>`、步骤 5 改用 `./scripts/wait-npm-version.sh`、失败处理表更新为「npm 版本轮询超时」，不再包含 `dsh-plugin-template` 包名；`docs/development.md` 从 `.specify/scripts/` 列表移除 `wait-ci-run.sh`，并完整保留本仓库专属文档章节。 `[Unit: Function I/O]`

---

### User Story 2 - 同步 `tsdown` 安静输出配置 (Priority: P2)

开发者或 CI 运行 `pnpm dev` 与 `pnpm build` 时，`tsdown` 仅输出警告与错误级别的日志，抑制常规构建与热重建的 info 级冗余输出。

**Why this priority**: 减少本地开发监听与交付/CI 构建输出噪声，同时保留全部警告与错误反馈，符合克制输出原则。

**Independent Test**: 核对 `package.json` 的 `scripts.dev` 与 `scripts.build` 均为 `tsdown` 传入 `--logLevel warn`，且不改动本仓库其他脚本与包元数据；运行 `pnpm format && pnpm run full-check` 验证构建与测试全部通过。

**Acceptance Scenarios**:

1. **Given** `package.json` 当前 `dev` 为 `tsdown --watch`、`build` 为 `tsdown && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`，**When** 同步模板 commit `f6e419f`，**Then** `dev` 更新为 `tsdown --watch --logLevel warn`，`build` 更新为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`，本仓库其余 `package.json` 字段与脚本保持不变。 `[Unit: Function I/O]`
2. **Given** 更新后的 `package.json`，**When** 运行 `pnpm format && pnpm run full-check`，**Then** 类型检查、lint、`test:code`、`tsdown` 构建、`tsc -p tsconfig.build.json` 与 `test:dist` 全部通过（退出码 `0`），且正常构建过程不刷屏输出 `tsdown` 的 `info` 级日志。 `[Unit: Function I/O]`

---

### Edge Cases

- 本仓库与模板在 `docs/development.md`、`package.json`、`CHANGELOG.md` 存在项目专属差异（如包名 `dsh-plugin-meta-tools`、启用发布的 `ci.yml`、React 19 与 `dsh-*@0.3.0-rc.1` 依赖、测试文件地图、`CHANGELOG.md` 扁平列表格式），同步时 MUST 仅合并本次两个 commit 的有效增量，不得覆盖项目专属内容。
- 模板 `f6e419f` 包含的 `specs/038-quiet-build-dev/` 为模板仓库自身的 spec 产物，不迁移到本仓库。
- `specs/033-tests-scripts-constitution/` 中记录的历史路径 `.specify/scripts/wait-ci-run.sh` 属于历史需求归档，保持不变。
- `wait-npm-version.sh` 在 Windows Git Bash（MSYS2）下通过 `ROOT_DIR` 计算 `package.json` 路径并传给 `node -e` 读取，须验证该路径解析在当前工作区环境可正常执行。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 仓库 MUST 将 `.specify/scripts/wait-ci-run.sh` 移动至 `.dsh/skills/release/scripts/wait-ci-run.sh`，保持脚本逻辑与可执行权限不变。
- **FR-002**: 仓库 MUST 在 `.dsh/skills/release/scripts/wait-npm-version.sh` 新增 npm 版本轮询脚本，与模板 `e139547` 一致：默认读取仓库根目录 `package.json` 的 `name` 与 `version`，支持 `--package`、`--version`、`--interval`、`--timeout`、`--max-errors` 与 `NPM_BIN` 覆盖，并遵循宪章原则 VII 单行克制输出规则。
- **FR-003**: `.dsh/skills/release/SKILL.md` MUST 更新为通过 `./scripts/wait-ci-run.sh <run-id>` 跟踪 CI、通过 `./scripts/wait-npm-version.sh` 等待 npm 版本上线，并更新失败处理表为「npm 版本轮询超时」。
- **FR-004**: `docs/development.md` MUST 从「维护 worktree 与轮询脚本」的 `.specify/scripts/` 清单中移除 `wait-ci-run.sh` 条目，同时保留 `dsh-plugin-meta-tools` 专属的全部其余文档章节与文件地图。
- **FR-005**: `package.json` 的 `scripts.dev` 与 `scripts.build` MUST 分别为 `tsdown` 增加 `--logLevel warn`，同时保留本仓库其余脚本、依赖、`dsh` 配置与包元数据。
- **FR-006**: `CHANGELOG.md` MUST 在 `## Unreleased` 节按本仓库现有平铺列表风格记录上述更新，不得引入模板的 `### Changed` 子标题破坏既有格式，且所有新增/修改的跟踪文件 MUST 遵守宪章原则 V（不含本机绝对路径）。
- **FR-007**: 变更完成后 MUST 通过 `pnpm format && pnpm run full-check` 交付门禁（退出码 `0`）。

### Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.specify/scripts/wait-ci-run.sh` 不再存在，`.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 均存在且与模板 `e139547` 内容一致（差异数为 `0`）。
- **SC-002**: `.dsh/skills/release/SKILL.md` 与 `dsh-plugin-template` 对应文件差异数为 `0`（不含残留 `dsh-plugin-template` 包名）。
- **SC-003**: 以模拟 `NPM_BIN` 桩脚本在非 TTY 下验证 `wait-npm-version.sh`，默认读取出 `dsh-plugin-meta-tools` 及当前 `package.json` 版本，匹配退出码 `0`、超时退出码 `1`，未变化周期输出 `0` 行。
- **SC-004**: `package.json` 仅 `scripts.dev` 与 `scripts.build` 增加 `--logLevel warn`，`pnpm format && pnpm run full-check` 以退出码 `0` 通过。
- **SC-005**: 全部变更文件不包含本机盘符绝对路径。

## Assumptions

- 本次同步不涉及插件后端工具、前端 UI 或宿主运行时通信代码改动，无需新增 Vitest 单元测试文件，也无需执行隔离实机测试。
- 模板 `dsh-plugin-template` 在 GitHub 公开仓库可见，可在 `research.md` 中记录其公开 commit URL。
