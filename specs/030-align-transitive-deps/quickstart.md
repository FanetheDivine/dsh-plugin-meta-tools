# Quickstart: 对齐传递依赖并完善升级规范

## 前置条件

- 已安装 Node.js（本地 `v24.9.0`，CI 使用 Node 24 最新版）与 `pnpm@11.7.0`。
- 位于特性 worktree 根目录（`chore/030-align-transitive-deps`）。

## 核验步骤

### 1. 锁文件与 peer 依赖一致性校验

```sh
pnpm install --frozen-lockfile
pnpm peers check
pnpm dedupe --check
```

预期结果：
- `pnpm install --frozen-lockfile` 退出码为 `0`，无未列入 `minimumReleaseAgeExclude` 的 `@deepseek-ai/*` 失败。
- `pnpm peers check` 退出码为 `0`，无 unmet 或 missing peer 报错。
- 审计 `pnpm-lock.yaml`：`@deepseek-ai/cordis-plugin-include` 为 `1.2.0`，`@deepseek-ai/cordis-plugin-group` 为 `1.2.0`，`@deepseek-ai/cosmokit` 仅存在 `1.10.0`，无 `@deepseek-ai/*` 多版本并存。

### 2. 质量门禁与产物构建

```sh
pnpm format && pnpm check
pnpm full-check
```

预期结果：
- 类型检查、biome lint、源码单元测试（`test:code`）、tsdown 构建、产物单元测试（`test:dist`）与 `package-pack` 回归全部通过，退出码为 `0`。

### 3. 宪章与文档规范核对

1. 检查 `.specify/memory/constitution.md` 原则 I 已明确写入传递依赖与传递 `peerDependencies` 升级校验硬约束，版本为 `2.1.0`。
2. 检查 `docs/known-risks.md` 与 `docs/development.md` 无宪章条款复述，仅写各自归属的风险说明与检查操作并链接至宪章原则 I。
3. 检查全部跟踪文件不含有本机绝对路径或仓外路径（原则 V）。
