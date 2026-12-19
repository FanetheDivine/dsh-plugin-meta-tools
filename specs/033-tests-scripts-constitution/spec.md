# Feature Specification: 迁移模板测试优化、四重隔离实机脚本、轮询脚本与宪章 v3.0.0

**Feature Branch**: `refactor/033-tests-scripts-constitution`

**Created**: 2026-12-20

**Status**: Waived

**Input**: User description: "将插件模板 <dsh-plugin-template> 的优化（commit 3658e9f：模板测试优化、隔离实机测试脚本、轮询脚本与宪章 v3.0.0）迁移到本项目，并照此优化项目自身的测试、宪章与脚本等。过往的 spec 不用管；本次任务暂时沿用旧 spec 流程。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

*None — all material decisions resolved per `dsh-plugin-template` commit `3658e9f` alignment and user autonomous-execution instruction.*

## Clarifications

### Session 2026-12-20

- [D-001] Q: `tests/client.test.ts` 与 `tests/contract.test.ts` 中静态文案与 `renderToStaticMarkup` 断言的处理边界? -> A: 完整删除 `tests/client.test.ts` 与 `makeClientCtx`，前端入口与渲染交由四重隔离 DSH 实机验证；`tests/contract.test.ts` 移除静态 `DESCRIPTIONS` 与参数说明逐字复述断言，保留结构化 schema 校验、DSH 归属/禁 `profile` 边界与全量工具 `assertLosslessJson` 校验。
- [D-002] Q: `tests/model-defaults.test.ts` 与 `tests/preset-defaults.test.ts` 在移除 `makeClientCtx` 后的测试替身方式? -> A: 在各测试文件内使用最小显式依赖对象替代 `makeClientCtx`（仅提供 `on` 与对应 `remote` 方法），同时将 `currentText`/`menuItems` 拆出至 `src/client/preset-select-model.ts` 供 `tests/preset-select.test.ts` 纯函数单测，使 `tests/support/primitives.ts` 仅保留 `SettingsFormModel` 导出。
- [D-003] Q: 实机测试脚本（`mock-provider.mjs`、`run-test.mjs`、`browser-test.mjs`）如何适配 `dsh-plugin-meta-tools` 自身工具与配置页? -> A: 在全面迁移模板四重隔离架构的基础上，将驱动脚本从已废弃的 `demo_echo`/`prefix` 适配为测试 `dsh-plugin-meta-tools` 真实工具（`workspace_list` 对话调用、开关热重载、错误恢复、`session_create`/`session_get`/`session_archive`、`list_models`/`list_presets`）与配置页 14 个开关交互及控制台零报错断言。

## Review Record

- 2026-12-20 | Decision: Waived | Scope: current full document | Open items: none | Risks: 用户明确指令「自行推进到合并 PR」，按模板 `3658e9f` 对齐并适配 `dsh-plugin-meta-tools` 实机脚本后直接推进。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 清理低价值测试并优化项目单测与发布防线 (Priority: P1)

维护者运行 `pnpm test:code` 与 `pnpm run full-check` 时，单元测试仅验证 `dsh-plugin-meta-tools` 自身的后端工具逻辑、前端纯逻辑模型与依赖版本锁定，最小发布防线从单一事实源派生全部构建产物，套件在纯 Node 环境下快速且确定地运行。

**Why this priority**: 仓库当前保留 shell 脚本子进程测试、静态元数据文案测试、`renderToStaticMarkup` 伪渲染与 `makeClientCtx` 假上下文，且产物新鲜度与打包校验清单存在硬编码双写。

**Independent Test**: 运行 `pnpm format && pnpm run full-check`，确认废弃测试与前端伪造设施已移除，纯逻辑边界单测与单一事实源产物防线全部通过。

**Acceptance Scenarios**:

1. **Given** 仓库内的非插件脚本、静态元数据、前端伪渲染与产物模拟测试（`tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/metadata.test.ts`、`tests/client-bundle.test.ts`、`tests/client.test.ts`），**When** 完成测试清理，**Then** 这些文件及 `tests/helpers.ts` 中的 `makeClientCtx`、`makeMessage`、`textBlock` 全部移除，且 `tests/contract.test.ts` 不再逐字复述工具与参数提示词原文。 `[Unit: Function I/O]`
2. **Given** `dsh-plugin-meta-tools` 的后端、前端纯逻辑与测试支持函数（`src/utils.ts`、`src/client/config-form.ts`、`src/client/model-defaults.ts`、`src/client/preset-defaults.ts`、`src/client/preset-select-model.ts`、`tests/support/lossless-json.ts`、`tests/support/pack-report.ts`、`tests/support/dist-freshness.ts`），**When** 输入正常值、空值、非法值、极值与错误分支，**Then** 单元测试精确验证函数输出、状态变化与异常处理，且 `vitest.config.ts` 开启 `clearMocks: true` 与 `restoreMocks: true`。 `[Unit: Function I/O]`
3. **Given** 构建产物与发布包校验（`tsdown.config.ts`、`tests/support/dist-freshness.ts`、`tests/package-pack.test.ts`、`tests/dependency-versions.test.ts`），**When** 运行 `pnpm run full-check`，**Then** `dist-freshness.ts` 与 `package-pack.test.ts` 从 `tsdown.config.ts` 与 `package.json` `exports` 派生全量产物清单并校验 tarball 进出包边界（含 `icon.svg`、`locale/*.json`、`cordis.patch.yml`、`README.md`），`dependency-versions.test.ts` 使用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 校验依赖版本锁定。 `[Unit: Function I/O]`

---

### User Story 2 - 迁移克制输出轮询脚本并修复发版脚本顺序 (Priority: P1)

开发者与 Agent 在 `/speckit-worktree-finish` 等待 PR CI 与合并、在 `/release` 跟踪 CI 运行时，轮询脚本在非 TTY 管道下仅在启动、状态变化与终态输出清晰单行信息，等待期间零重复刷屏；运行 `pnpm run release` 时先完成格式化与全量质量门禁再递增版本号。

**Why this priority**: `gh pr checks --watch` 与 `gh run watch` 在非 TTY 环境下持续刷屏污染上下文与日志；`package.json` 的 `release` 脚本顺序存在脏工作区失败与跳过 `full-check` 的风险。

**Independent Test**: 在非 TTY 管道下以模拟 `WORKTREE_GH` 桩脚本验证 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh` 的输出行数、状态变化摘要与退出码；核对 `package.json` `release` 脚本顺序。

**Acceptance Scenarios**:

1. **Given** 包含等待中 CI 检查的 PR，**When** 在非 TTY 环境运行 `.specify/scripts/wait-pr-checks.sh "<PR>"`，**Then** 启动时输出 1 行等待提示，仅在检查状态签名变化时输出 1 行摘要，重复周期输出 0 行；全部通过或跳过时输出摘要并退出 `0`，任一失败或取消时立即输出失败项与链接并退出非 `0`。
2. **Given** PR 刚创建尚无检查的初始空窗，**When** 运行 `.specify/scripts/wait-pr-checks.sh "<PR>"`，**Then** 输出 1 次等待检查注册状态后继续轮询，待检查出现后进入判定；瞬时查询错误按阈值重试后退出非 `0`。
3. **Given** 等待合并与评审的 PR，**When** 运行 `.specify/scripts/wait-pr-merge.sh "<PR>"`，**Then** 启动与状态变化各输出 1 行到 stderr，未变化周期输出 0 行，到达 `MERGED`、`CLOSED`、`CONFLICTING` 或 `FEEDBACK` 时输出终态令牌到 stdout 并退出 `0`。
4. **Given** 运行中的 GitHub Actions workflow run，**When** 运行 `.specify/scripts/wait-ci-run.sh "<run-id>"`，**Then** 启动、状态变化与终态各输出 1 行简洁信息，成功退出 `0`，失败退出非 `1`。
5. **Given** 执行 `pnpm run release`，**When** 触发发版脚本，**Then** 先执行 `pnpm format && pnpm run full-check`，再依次执行 `npm version patch`、`node scripts/release-archive.mjs`、`git push` 与 `git push --tags`。

---

### User Story 3 - 迁移四重隔离实机测试并适配元工具全链路验证 (Priority: P1)

维护者在真实 DSH 宿主上执行 `.dsh/skills/real-device-test/` 验证 `dsh-plugin-meta-tools` 时，全程与本机 `~/.dsh` 及项目仓库严格四重隔离，驱动脚本真实覆盖元工具后端调用、配置热更新与前端配置页交互，并支持跨平台端口探测与精确停止 GUI 进程。

**Why this priority**: 现有实机脚本读写 `~/.dsh`、复用全局 `dsh`、把项目仓库当测试工作区、依赖 `netstat` 且缺少 `gui-down.sh`，同时内部 `mock-provider.mjs`、`run-test.mjs` 与 `browser-test.mjs` 仍停留在模板的 `demo_echo` 与 `prefix` 逻辑，无法实测本插件。

**Independent Test**: 按 `.dsh/skills/real-device-test/SKILL.md` 执行 `setup-env.sh --export`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh`，验证四项隔离约束全部强制生效，元工具前后端用例全通、控制台 0 报错且本机 `~/.dsh` 与项目仓库零改动。

**Acceptance Scenarios**:

1. **Given** 运行 `.dsh/skills/real-device-test/scripts/setup-env.sh --export`，**When** 初始化实机环境，**Then** 自动从 `package.json` 读取锁定的 `@deepseek-ai/dsh-*` 确切版本并独立安装同版本 `@deepseek-ai/dsh`，创建独立临时 `DSH_HOME`、独立 profile 与独立 `test-workspace`，硬校验拒绝任何与 `~/.dsh`、当前仓库或主仓库重叠的路径，并克制输出子命令日志。 `[Real-Device: DSH]`
2. **Given** 隔离环境已就绪，**When** 运行 `run-test.mjs`，**Then** 强制使用隔离 `RDT_DSH_PKG` 与独立 `RDT_WORKSPACE`，验证 14 个元工具在真实宿主中的装载、`workspace_list` 对话调用、配置开关热重载、未知配置键错误恢复与 `session_create`/`session_get`/`session_archive` 真实宿主服务链路，且异常路径不重复执行用例。 `[Real-Device: DSH]`
3. **Given** 隔离环境已就绪，**When** 运行 `gui-up.sh`、`browser-test.mjs` 与 `gui-down.sh`，**Then** `gui-up.sh` 通过 Node 直接启动隔离 `dsh` 并写入真实 OS PID 到 `gui.pid`、跨平台检测端口、剥离 ANSI 提取 URL/token 且失败时自动清理；`browser-test.mjs` 验证元工具对话工具卡片、插件页启用状态、配置页开关保存与热重载及浏览器控制台零报错；`gui-down.sh` 精确停止进程树并删除 `gui.pid`。 `[Real-Device: DSH]`

---

### User Story 4 - 升级宪章至 v3.0.0 并同步模板、技能与文档 (Priority: P2)

维护者与 Agent 执行 Spec Kit 流程、开发或发版时，`.specify/constitution.md` v3.0.0、Spec 模板、技能与 `docs/` 口径一致、单一归属且零失效引用。

**Why this priority**: 现行宪章 v2.2.0 原则 II 仍强制模拟 `ctx`，原则 IV 仍为 `pnpm check`，`tasks-template.md` 与 `speckit-tasks` 保留 `Tests are OPTIONAL` 冲突表述，`release` 技能残留包名与旧命令，`docs/` 引用已删测试文件与旧实机路径。

**Independent Test**: 逐文件核查 `.specify/constitution.md`、`.specify/templates/tasks-template.md`、`.dsh/skills/speckit-*`、`.dsh/skills/release/SKILL.md`、`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 与 `.dsh/skills/real-device-test/references/`，确认无冲突、无跨文档复述、无失效路径与包名引用。

**Acceptance Scenarios**:

1. **Given** `.specify/constitution.md`，**When** 升级至 v3.0.0，**Then** 原则 II 重构为五项测试原则，原则 IV 升级交付门禁为 `pnpm format && pnpm run full-check`，新增原则 VII「脚本输出克制」，Governance 增加「Spec 阶段门禁」对照表，且全文符合 `AGENTS.md` 写作规范。
2. **Given** `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/release/SKILL.md`，**When** 完成同步，**Then** 清除 `Tests are OPTIONAL` 冲突表述，门禁引用宪章原则 II 与原则 IV，等待步骤改调 `.specify/scripts/wait-*.sh`，`release` 技能中的包名修正为 `dsh-plugin-meta-tools`。
3. **Given** `docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 与 `.dsh/skills/real-device-test/references/`，**When** 完成同步，**Then** 清除已删测试文件与 `~/.dsh-local` 失效引用，更新测试清单、命令与脚本清单、文件地图与实机排障说明。

---

### Edge Cases

- 在嵌套 git worktree（`worktrees/<NNN>-<name>`）内运行 `setup-env.sh` 时，隔离校验必须同时拒绝与当前 worktree 及主仓库根目录重叠的路径。
- `gui-up.sh` 启动隔离 GUI 失败或超时时，必须自动调用 `gui-down.sh` 回收后台进程，避免占用端口或残留孤儿进程。
- PR CI 或合并轮询遇到瞬时 `gh` 网络错误时，等待脚本应容忍有限次失败并在下轮重试，连续超限后报错退出。
- `tests/preset-select.test.ts` 调用 `currentText` 与 `menuItems` 时，不得因 `tests/support/primitives.ts` 精简 JSX 组件桩而出现模块导出缺失。
- `package.json` 尚未声明 `peerDependencies` 时，`tests/dependency-versions.test.ts` 仅校验已声明的依赖字段，不误报失败。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 测试套件 MUST 移除 `tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/metadata.test.ts`、`tests/client-bundle.test.ts` 与 `tests/client.test.ts`。
- **FR-002**: `tests/helpers.ts` MUST 移除 `makeClientCtx`、`ClientLocaleRegistration`、`ClientSlotRegistration`、`ClientServiceName`、`ClientMockState`、`makeMessage`、`textBlock`，保留最小后端 `makeCtx`、`volatile` 与 `makeConfigFormScope`（支持 `mutateResult`）；`tests/support/primitives.ts` 仅保留 `SettingsFormModel` 及表单纯模型类型导出。
- **FR-003**: `tests/model-defaults.test.ts`、`tests/preset-defaults.test.ts` 与 `tests/preset-select.test.ts` MUST 脱离 `makeClientCtx` 与假 JSX 组件导出，纯函数逻辑抽离至 `.ts` 模块直接单测；`tests/contract.test.ts` MUST 移除静态 `DESCRIPTIONS` 与参数说明逐字复述断言，引入 `tests/support/lossless-json.ts` 校验全部 14 个工具的无损 JSON 参数声明与 schema 结构边界；`tests/plugin.test.ts`、`tests/config-form.test.ts`、`tests/utils` 等核心纯函数 MUST 覆盖空值、非法值、极值与错误分支，且 `vitest.config.ts` 启用 `clearMocks: true` 与 `restoreMocks: true`。
- **FR-004**: `tsdown.config.ts` MUST 导出 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES`；`tests/support/dist-freshness.ts` 与 `tests/package-pack.test.ts` MUST 从 `tsdown.config.ts` 与 `package.json` `exports` 派生全量构建产物并校验 tarball 进出包边界（含 `icon.svg`、`locale/*.json`、`cordis.patch.yml`、`README.md`，禁止 `src/`、`tests/`、`scripts/`、`specs/`、`.specify/`、`.dsh/`），移除 `dist/client.js` 源码字符串断言；新增 `tests/support/pack-report.ts` 与 `tests/pack-report.test.ts`、`tests/dist-freshness.test.ts` 边界覆盖。
- **FR-005**: `package.json` MUST 在 `devDependencies` 添加 `yaml`；`tests/dependency-versions.test.ts` MUST 使用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，校验 `@deepseek-ai/dsh-*` 直接依赖锁定同一确切版本、`minimumReleaseAgeExclude` 无缺失与陈旧条目，并在存在 `peerDependencies` 时校验 `>=<锁定版本>`。
- **FR-006**: `.specify/scripts/` MUST 新增 `wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh` 轮询脚本，替代 `gh pr checks --watch`、`gh run watch` 与内联循环，满足启动提示、状态变化单行输出、未变周期 0 行输出、瞬时错误重试与终态摘要要求。
- **FR-007**: `package.json` 的 `release` 脚本与 `.dsh/skills/release/SKILL.md` MUST 在 `npm version patch` 前运行 `pnpm format && pnpm run full-check`，并将 `release` 技能中的包名与命令修正为 `dsh-plugin-meta-tools`。
- **FR-008**: `.dsh/skills/real-device-test/` MUST 迁移四重隔离架构（新增 `gui-down.sh`，重构 `setup-env.sh`、`register-workspace.mjs`、`gui-up.sh`），并适配 `mock-provider.mjs`、`run-test.mjs`、`browser-test.mjs`、`SKILL.md`、`cases.md`、`pitfalls.md` 以端到端验证 `dsh-plugin-meta-tools` 自身工具、热重载与配置页，修复 `run-test.mjs` 异常重复执行缺陷，增加 `console.error`/`pageerror` 零报错断言。
- **FR-009**: `.specify/constitution.md` MUST 升级至 v3.0.0（重构原则 II 为五项测试原则、升级原则 IV 交付门禁为 `pnpm format && pnpm run full-check`、新增原则 VII「脚本输出克制」、补充 Governance「Spec 阶段门禁」表），并按 `AGENTS.md` 写作规范润色。
- **FR-010**: `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md`、`.dsh/skills/release/SKILL.md`、`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` MUST 同步更新，消除冲突表述与失效引用，遵守单一文档归属。

### Key Entities

- **函数边界单元测试（`test:code`）**: 纯 Node 环境下确定性验证插件后端工具、前端纯状态模型、工具参数无损 JSON、测试支持工具与依赖版本锁定。
- **最小发布防线（`test:dist`）**: 基于 `tsdown.config.ts` 与 `package.json` 单一事实源的产物新鲜度与 `npm pack` 进出包回归校验。
- **克制输出轮询脚本（`.specify/scripts/wait-*.sh`）**: 无刷屏且具备启动/状态变化/终态单行反馈的 PR 检查、PR 合并与 Actions run 等待脚本。
- **四重隔离实机测试套件（`real-device-test`）**: 独立同版本宿主缓存、独立 `DSH_HOME`、独立 profile 与非仓库 `test-workspace` 下的 `dsh-plugin-meta-tools` 端到端验证。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 测试套件中非插件 shell 脚本测试、静态元数据/文案测试、`renderToStaticMarkup` 静态 HTML 断言、`makeClientCtx` 前端假上下文、`DESCRIPTIONS` 逐字复述断言与 `dist/client.js` 源码字符串断言数量均为 `0`。
- **SC-002**: 构建产物新鲜度与 `package-pack` 校验对 `tsdown.config.ts` 与 `package.json` `exports` 声明产物的覆盖率为 `100%`。
- **SC-003**: 非 TTY 管道下运行 `wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh` 时，`Refreshing ...` 刷屏行数为 `0`，状态未变周期输出为 `0` 行，启动、每次状态变化与终态各有 `1` 行清晰输出，退出码准确反映结果。
- **SC-004**: 四重隔离实机测试在独立 `DSH_HOME`、独立同版本 `@deepseek-ai/dsh@0.3.0-rc.1` 与独立非仓库 `test-workspace` 下完整通过 `dsh-plugin-meta-tools` 后端与浏览器用例（控制台 `0` error），本机 `~/.dsh` 与项目仓库零改动，`gui-down.sh` 停止后无残留测试 GUI 进程。
- **SC-005**: 宪章 v3.0.0、Spec 模板、技能与 `docs/` 零冲突、零失效引用，且 `pnpm format && pnpm run full-check` 以退出码 `0` 通过。

## Assumptions

- 本次不升级 `package.json` 中 `@deepseek-ai/dsh-*` 的锁定版本（保持当前 `0.3.0-rc.1`）。
- 不修改过往已提交的 `specs/` 目录。
- 单元测试保持纯 Node 环境，不引入任何 DOM 模拟依赖。
