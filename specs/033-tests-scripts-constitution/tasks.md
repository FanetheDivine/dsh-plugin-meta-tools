# Tasks: 迁移模板测试优化、四重隔离实机脚本、轮询脚本与宪章 v3.0.0

**Input**: Design documents from `specs/033-tests-scripts-constitution/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Organization**: 按实施阶段与用户故事组织，每阶段独立可验证并对应一次 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（涉及不同文件，前置依赖已满足）
- **[Story]**: 所属用户故事（`US1`–`US4`）

## Phase 1: Setup & Foundational（依赖与构建单一事实源）

**Purpose**: 安装 `yaml` 开发依赖、导出 `tsdown.config.ts` 单一事实源并调整 `vitest.config.ts` 与 `package.json` 发版脚本。

- [X] T001 更新 `package.json`：在 `devDependencies` 添加 `"yaml": "^2.9.1"`，将 `scripts.release` 调整为 `pnpm format && pnpm run full-check && npm version patch && node scripts/release-archive.mjs && git push && git push --tags`，运行 `pnpm install` 同步 `pnpm-lock.yaml`
- [X] T002 [P] 更新 `tsdown.config.ts`：导出 `HOST_ENTRIES`（`{ index: 'src/index.ts' }`）与 `CLIENT_BUNDLE_FILES`（`['client.js']`）作为构建产物单一事实源
- [X] T003 [P] 更新 `vitest.config.ts`：`DIST_TESTS` 仅保留 `['tests/package-pack.test.ts']`，在 `test` 中启用 `clearMocks: true` 与 `restoreMocks: true`

**Checkpoint**: 依赖与构建/测试配置就绪。

---

## Phase 2: User Story 1 - 清理低价值测试并优化项目单测与发布防线 (Priority: P1)

**Goal**: 移除 7 个废弃测试，精简测试辅助设施与前端纯逻辑依赖，重构产物新鲜度与最小发布防线，引入 `yaml` 依赖版本校验与全量工具无损 JSON 契约校验，并补强核心纯函数边界单测。

**Independent Test**: 运行 `pnpm format && pnpm run full-check`，退出码为 `0`。

- [ ] T004 [P] [US1] 删除 7 个废弃测试文件：`tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/metadata.test.ts`、`tests/client-bundle.test.ts`、`tests/client.test.ts`
- [ ] T005 [P] [US1] 精简 `tests/helpers.ts`：删除 `makeClientCtx`、`ClientLocaleRegistration`、`ClientSlotRegistration`、`ClientMockState`、`makeMessage`、`textBlock`，保留最小后端 `makeCtx`（支持逆序 `_dispose` 与真注销）、`volatile` 与 `makeConfigFormScope`（支持 `mutateResult`）
- [ ] T006 [P] [US1] 精简 `tests/support/primitives.ts` 仅保留 `SettingsFormModel` 及 `form-model.ts` 类型导出；新增 `src/client/preset-select-model.ts` 承载纯函数 `currentText` 与 `menuItems` 并在 `src/client/preset-select.tsx` 复用再导出，更新 `tests/preset-select.test.ts` 引用纯模块
- [ ] T007 [P] [US1] 重构 `tests/model-defaults.test.ts` 与 `tests/preset-defaults.test.ts`：移除 `makeClientCtx` 导入，改为局部最小显式依赖对象（`on`、`remote.$on`、`remote.models.catalog`）驱动纯状态模型并保留全部分支验证
- [ ] T008 [US1] 新增 `tests/support/pack-report.ts` 与 `tests/support/lossless-json.ts`；重构 `tests/support/dist-freshness.ts` 从 `tsdown.config.ts`（`HOST_ENTRIES`/`CLIENT_BUNDLE_FILES`）与 `package.json` `exports` 派生 `expectedBuildProducts(root)` 并导出 `BUILD_INPUT_FILES`、`exportDistTargets()`
- [ ] T009 [P] [US1] 重构 `tests/package-pack.test.ts`：消费 `expectedBuildProducts(ROOT)`、`declaredStaticExportPaths()` 与 `packedFilePaths` 校验 tarball 进出包边界（含 `icon.svg`、`locale/*.json`、`cordis.patch.yml`、`README.md`，禁止 `src/`、`tests/`、`scripts/`、`specs/`、`.specify/`、`.dsh/`），移除 `dist/client.js` 源码字符串断言与重复 `collectPackedPaths` 逻辑
- [ ] T010 [P] [US1] 新增 `tests/dependency-versions.test.ts` 与 `tests/pack-report.test.ts`：`dependency-versions.test.ts` 用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 校验 `@deepseek-ai/dsh-*` 锁定版本、`minimumReleaseAgeExclude` 与可选 `peerDependencies`；`pack-report.test.ts` 覆盖 npm 11/12 多包合并与非法输入边界
- [ ] T011 [P] [US1] 重构 `tests/dist-freshness.test.ts`（复用 `expectedBuildProducts`、`exportDistTargets` 并补强嵌套源码与配置过期用例）；优化 `tests/contract.test.ts`（移除 `DESCRIPTIONS` 与参数文案逐字复述断言，引入 `assertLosslessJson` 校验全部 14 个工具参数及 `assertLosslessJson` 边界）；补强 `tests/config-form.test.ts`（保存失败状态 `mutateResult: false`、多字段并发写入与只读边界）与 `tests/plugin.test.ts`（`src/utils.ts` 纯函数 `isRecord`、`iso`、`clamp`、`textOf` 边界单测）

**Checkpoint**: `pnpm format && pnpm run full-check` 退出码为 `0`。

---

## Phase 3: User Story 2 - 迁移克制输出轮询脚本 (Priority: P1)

**Goal**: 在 `.specify/scripts/` 新增克制输出轮询脚本，替代 `gh pr checks --watch`、`gh run watch` 与内联循环。

**Independent Test**: 非 TTY 管道下以模拟 `WORKTREE_GH` 验证 3 个脚本在无检查、重复 pending、状态变化、通过、失败与错误超限分支的输出与退出码。

- [ ] T012 [P] [US2] 新建 `.specify/scripts/wait-pr-checks.sh`：遵循 `data-model.md` 的 `PollingScriptConfig.interval`（`>= 1`，默认 `15`）、`PollingScriptConfig.maxErrors`（默认 `5`）、`PollingScriptConfig.ghBin`（`WORKTREE_GH:-gh`）与 `PollingScriptConfig.signature` 约束；使用 `gh pr checks --json` 与 `node` 解析，支持 `no checks reported` 初始窗口、fail-fast 与三点克制输出
- [ ] T013 [P] [US2] 新建 `.specify/scripts/wait-pr-merge.sh`：遵循 `data-model.md` 的 `PollingScriptConfig.interval`（前 300s 为 `10`，之后为 `30`）、`PollingScriptConfig.maxErrors`（默认 `5`）、`PollingScriptConfig.ghBin` 与 `PollingScriptConfig.signature` 约束；stderr 输出进度，stdout 仅输出终态令牌
- [ ] T014 [P] [US2] 新建 `.specify/scripts/wait-ci-run.sh`：遵循 `data-model.md` 的 `PollingScriptConfig.interval`（默认 `15`）、`PollingScriptConfig.maxErrors`（默认 `5`）、`PollingScriptConfig.ghBin` 与 `PollingScriptConfig.signature` 约束；使用 `gh run view --json` 与 `node` 解析并输出终态结论与链接

**Checkpoint**: 3 个轮询脚本在非 TTY 模拟测试中零刷屏且退出码准确。

---

## Phase 4: User Story 3 - 迁移四重隔离实机测试并适配元工具全链路验证 (Priority: P1)

**Goal**: 重构 `.dsh/skills/real-device-test/scripts/` 强制四重隔离，新增 `gui-down.sh`，并将 `mock-provider.mjs`、`run-test.mjs` 与 `browser-test.mjs` 适配为真实端到端验证 `dsh-plugin-meta-tools`。

**Independent Test**: 按 `quickstart.md` 第 3 节运行完整隔离实机端到端测试，确认元工具后端与浏览器用例全通、控制台 0 error、GUI 进程干净退出且 `~/.dsh` 与项目仓库零改动。

- [ ] T015 [US3] 重构 `.dsh/skills/real-device-test/scripts/setup-env.sh`：支持 `--export`，按 `data-model.md` 强制校验 `IsolatedHostCache.root`、`IsolatedRun.dshHome` 与 `IsolatedRun.workspace` 不与 `~/.dsh`、当前仓库或主仓库重叠；从 `package.json` 读取锁定的 `@deepseek-ai/dsh-*` 版本安装隔离宿主；移除模板专用 `prefix: rdt` 补丁键，保留 `dsh-plugin-meta-tools` 默认配置与 HMR；克制输出安装与插件添加日志
- [ ] T016 [P] [US3] 重构 `.dsh/skills/real-device-test/scripts/register-workspace.mjs`：强制校验 `IsolatedRun.dshHome`（profile 目录）与 `IsolatedRun.workspace` 不与 `~/.dsh` 及插件仓库/主仓库重叠，支持跨平台路径格式
- [ ] T017 [P] [US3] 新建 `.dsh/skills/real-device-test/scripts/gui-down.sh`：校验 `IsolatedRun.dshHome` 隔离性，读取 `IsolatedRun.guiPid` 并在 Windows/POSIX 精确停止进程树、校验 `process.kill(pid, 0)` 退出并删除 `gui.pid`
- [ ] T018 [US3] 重构 `.dsh/skills/real-device-test/scripts/gui-up.sh`：校验 `IsolatedRun.dshHome` 与 `RDT_DSH_PKG` 隔离性，以 Node `spawn(..., { detached: true })` 直接启动隔离 `@deepseek-ai/dsh` 入口并写入 `IsolatedRun.guiPid`，使用 `net.createServer()` 跨平台检测端口，剥离 ANSI 提取 URL/token，失败或超时自动调用 `gui-down.sh`
- [ ] T019 [P] [US3] 重构 `.dsh/skills/real-device-test/scripts/mock-provider.mjs`：强制 `RDT_DSH_PKG` 禁止回退全局 `dsh`，适配 `META_CASE:<text>` 标记触发 `workspace_list` 工具调用并回显工具结果
- [ ] T020 [P] [US3] 重构 `.dsh/skills/real-device-test/scripts/run-test.mjs`：强制 `RDT_DSH_PKG` 与 `RDT_WORKSPACE` 隔离校验、在 `IsolatedRun.workspace` 创建会话并移除 `catch` 重复执行缺陷；重写用例验证 `dsh-plugin-meta-tools` 14 个元工具装载、`workspace_list` 对话调用、开关热重载（`fiber.uid` 不变）、未知配置键错误恢复与 `session_create`/`session_get`/`session_archive`/`list_models`/`list_presets` 真实宿主服务链路
- [ ] T021 [P] [US3] 重构 `.dsh/skills/real-device-test/scripts/browser-test.mjs`：增加隔离路径校验与 `console.error`/`pageerror` 零报错断言；重写浏览器用例验证隔离工作区 `workspace_list` 对话工具卡片、插件页「元工具 / Meta tools」启用状态、配置页 14 个开关渲染及开关保存热重载

**Checkpoint**: 四重隔离实机测试在真实 DSH `0.3.0-rc.1` 宿主上全量通过且无残留进程。

---

## Phase 5: User Story 4 - 升级宪章至 v3.0.0 并同步模板、技能与文档 (Priority: P2)

**Goal**: 升级 `.specify/constitution.md` 至 v3.0.0，同步 `.specify/templates/tasks-template.md`、`.dsh/skills/`、`docs/` 与实机参考文档。

**Independent Test**: 逐文件核查宪章、模板、技能与文档无冲突、无失效路径/包名引用且遵守单一文档归属。

- [ ] T022 [US4] 升级 `.specify/constitution.md` 至 v3.0.0：重构原则 II 为五项测试原则；升级原则 IV 交付门禁为 `pnpm format && pnpm run full-check`；新增原则 VII「脚本输出克制」；在 Governance 增加「Spec 阶段门禁」表；按 `AGENTS.md` 写作规范润色并保留本项目名称 `dsh-plugin-meta-tools`
- [ ] T023 [P] [US4] 更新 `.specify/templates/tasks-template.md` 与 `.dsh/skills/speckit-tasks/SKILL.md`：移除 `Tests are OPTIONAL` 与按需写测试冲突表述
- [ ] T024 [P] [US4] 更新 `.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/release/SKILL.md`：交付门禁引用宪章原则 II 与 IV（`pnpm format && pnpm run full-check`），CI/合并/发版等待改调 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`，将 `release/SKILL.md` 包名修正为 `dsh-plugin-meta-tools`
- [ ] T025 [P] [US4] 更新 `.dsh/skills/real-device-test/SKILL.md`、`.dsh/skills/real-device-test/references/cases.md` 与 `.dsh/skills/real-device-test/references/pitfalls.md`：同步四重隔离约束、`--export`、`gui-down.sh` 与元工具实机用例/排障说明
- [ ] T026 [P] [US4] 更新 `docs/development.md`、`docs/i18n.md` 与 `docs/known-risks.md`：清除已删测试文件与旧实机路径引用，同步当前测试文件清单、命令与轮询脚本清单、文件地图与隔离实机风险说明

**Checkpoint**: 治理文档、技能与开发文档口径一致、零失效引用。

---

## Phase 6: Polish & Final Verification（收尾验收）

**Purpose**: 补充 `CHANGELOG.md`，执行全量门禁、非 TTY 轮询脚本验证与四重隔离 DSH 实机端到端验证。

- [ ] T027 更新 `CHANGELOG.md` 补充本次变更条目
- [ ] T028 运行 `pnpm format && pnpm run full-check`，确认退出码 `0` 且无公开引用违规
- [ ] T029 按 `specs/033-tests-scripts-constitution/quickstart.md` 第 2 节执行非 TTY 轮询脚本模拟验证，并按第 3 节执行四重隔离 DSH `0.3.0-rc.1` 实机端到端验证，确认全部通过、零残留进程且本机 `~/.dsh` 与仓库零污染

---

## Dependencies & Execution Order

- **Phase 1（Setup & Foundational）** → 阻塞 Phase 2；Phase 3、Phase 4、Phase 5 可按 Phase 1 → 2 → 3 → 4 → 5 → 6 顺序逐阶段实施与提交。
- **MVP Scope**: Phase 1 + Phase 2 + Phase 3 即可交付重构后的纯逻辑单测/发布防线与无刷屏轮询脚本；完整交付包含 Phase 4（四重隔离元工具实机）与 Phase 5–6（宪章与文档收口及实机验证）。
