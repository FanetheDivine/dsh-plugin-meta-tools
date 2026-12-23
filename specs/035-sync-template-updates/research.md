# Research: 同步模板发布轮询脚本与构建日志级别更新

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| `dsh-plugin-template` commit `e139547` (PR #37) | https://github.com/FanetheDivine/dsh-plugin-template/commit/e139547efb23ec1e0b23e627c587b6a9492e9d06 | — |
| `dsh-plugin-template` commit `f6e419f` (PR #38) | https://github.com/FanetheDivine/dsh-plugin-template/commit/f6e419f265b0712a38b973215f207518f33d41fc | — |

## Repository Findings

- **`.specify/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/`**：
  - 当前仓库 `.specify/scripts/wait-ci-run.sh` 与模板 `e139547` 移入 `.dsh/skills/release/scripts/wait-ci-run.sh` 的脚本逐字节一致。
  - `.dsh/skills/release/scripts/` 在当前仓库尚不存在，缺少 `wait-npm-version.sh`。
  - `.dsh/skills/release/SKILL.md` 当前步骤 4 调用 `.specify/scripts/wait-ci-run.sh <run-id>`，步骤 5 仍写为 `npm view dsh-plugin-template version`（模板包名未替换），失败处理表第 4 行为「npm 版本未更新 | npm 同步有延迟，等待一分钟后重查」。
  - `wait-npm-version.sh` 默认从脚本上四级目录（仓库根目录）读取 `package.json` 的 `name` 与 `version`，在本仓库会自动解析为 `dsh-plugin-meta-tools` 与当前版本号，同时遵循宪章原则 VII（启动 1 行、状态变化 1 行、未变化 0 行、终态/超限 1 行）。
- **`docs/development.md`**：
  - 「维护 worktree 与轮询脚本」节当前仍列有 `- wait-ci-run.sh：克制输出等待 GitHub Actions workflow run 完成。`。
  - 该文件其余差异为本仓库固有项目内容（`安装`、`环境要求`、`升级依赖校验`、`CI` 启用 `publish`、`测试` 表格与 `文件地图` 源码列表），不应被模板原文覆盖。
- **`package.json`**：
  - 当前 `scripts.dev` 为 `tsdown --watch`，`scripts.build` 为 `tsdown && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`。
  - 仓库安装的 `tsdown`（`^0.22.14`）支持 `-l, --logLevel <level>`（可选 `info`、`warn`、`error`、`silent`）。
  - `package.json` 的其余字段（包名、版本、描述、`exports`、`files`、`dsh`、`engines`、`release`、`devDependencies`）为本仓库项目配置，必须保留。
- **`CHANGELOG.md` 与历史 spec**：
  - 本仓库 `CHANGELOG.md` 在 `## Unreleased` 下采用平铺无序列表格式（不使用 `### Changed` 子标题）。
  - 模板 `f6e419f` 中的 `specs/038-quiet-build-dev/` 为模板仓库自身的 spec 产物，不迁移到本仓库；本仓库按自身 `AGENTS.md` 流程在 `specs/035-sync-template-updates/` 维护产物。
  - `specs/033-tests-scripts-constitution/` 为已完成的历史归档记录，保持原样不改。
- **发布包边界与测试门禁**：
  - `tests/package-pack.test.ts` 将 `.dsh/` 列为禁止进包前缀，`dist` 与 `package-pack` 不受 `.dsh/skills/release/scripts/` 变更影响。
  - 宪章原则 II 禁止编写测试仓库 shell 脚本或静态文案的单元测试，脚本行为通过 CLI 模拟验证，整体交付通过 `pnpm format && pnpm run full-check` 验证。

## Technical Decisions

### Decision 1: 脚本归位与差异化最小增量同步

- **Decision**: 仅将 `.specify/scripts/wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/wait-ci-run.sh`、新增 `.dsh/skills/release/scripts/wait-npm-version.sh`、完整同步 `.dsh/skills/release/SKILL.md`、精准移除 `docs/development.md` 的 `- wait-ci-run.sh：...` 行，并在 `package.json` 的 `scripts.dev` 与 `scripts.build` 增加 `--logLevel warn`。
- **Rationale**: 本仓库已由模板实例化为 `dsh-plugin-meta-tools`，在 `package.json`、`docs/development.md`、`CHANGELOG.md` 存在大量项目定制内容；最小增量同步能完整引入两个模板 commit 的有效改进，同时零风险保留项目专属配置与文档。
- **Alternatives considered**: 整文件覆盖 `docs/development.md` 或 `package.json`；会破坏包名、React 19 / `dsh-*@0.3.0-rc.1` 依赖、测试清单与发布流程，故否决。

### Decision 2: `CHANGELOG.md` 格式对齐与模板 Spec 排除

- **Decision**: 在 `CHANGELOG.md` 的 `## Unreleased` 下按本仓库平铺列表格式追加 1–2 条变更说明（不引入 `### Changed` 子标题）；不复制模板 `f6e419f` 中的 `specs/038-quiet-build-dev/`，也不修改历史归档 `specs/033-tests-scripts-constitution/`。
- **Rationale**: 遵循本仓库既有 `CHANGELOG.md` 结构，确保 `scripts/release-archive.mjs` 归档与人类阅读一致性；各仓库独立维护自身 `specs/` 编号与流程。
- **Alternatives considered**: 引入 `### Changed` 小节或同步模板 `specs/038-*`；会割裂本仓库 `CHANGELOG.md` 与 spec 编号序列，故否决。

### Decision 3: 脚本与构建验证方式

- **Decision**: 不新增测试 `.sh` 或静态文案的 Vitest 测试文件（遵守宪章原则 II 禁止条款）；改用临时 `NPM_BIN` 桩脚本在非 TTY 下实测 `wait-npm-version.sh` 与 `wait-ci-run.sh`（`WORKTREE_GH`），并运行 `pnpm format && pnpm run full-check` 覆盖全量源码测试、安静级别 `tsdown` 构建、`tsc` 类型声明生成与 `test:dist` 包内容防线。
- **Rationale**: 既满足宪章原则 II 对脚本/文案测试的禁令，又能实证 Windows Git Bash 下 `wait-npm-version.sh` 的路径解析、`--logLevel warn` 的 CLI 兼容性与整体构建产物正确性。
- **Alternatives considered**: 新增 `tests/*.test.ts` 调用 shell 脚本或正则匹配 `package.json`；违反宪章原则 II「禁止测试仓库或工作流 shell 脚本、静态文案」，故否决。
