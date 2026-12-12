# Research: 对齐传递依赖并完善升级规范

## 1. 传递依赖残留原因分析

### Decision

通过 `pnpm-lock.yaml` 审计与 `pnpm peers check` 定位问题根因，在不修改 `package.json` 直接依赖清单的前提下重新锁定受影响的传递依赖。

### Findings

1. `pnpm peers check` 报告四项未满足的 peer 依赖，全部源于 `@deepseek-ai/cordis-plugin-include@1.1.0` 与 `@deepseek-ai/cordis-plugin-group@1.1.0`：
   - `@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/dsh-agent-preset-registry@0.3.0-rc.1`、`@deepseek-ai/dsh-app-boot@0.3.0-rc.1`、`@deepseek-ai/dsh-config-editor@0.3.0-rc.1` 均要求 `@deepseek-ai/cordis-plugin-include` 为 `~1.2.0`。
   - `@deepseek-ai/dsh-app-boot@0.3.0-rc.1` 要求 `@deepseek-ai/cordis-plugin-group` 为 `~1.2.0`。
   - `@deepseek-ai/cordis-plugin-include@1.1.0` 与 `@deepseek-ai/cordis-plugin-group@1.1.0` 仍要求 `@deepseek-ai/cordis@~4.1.0` 与 `@deepseek-ai/cordis-plugin-loader@~1.1.0`。
2. `@deepseek-ai/cordis-plugin-include@1.1.0` 的 `dependencies` 声明 `@deepseek-ai/cosmokit@~1.9.0`，导致 `pnpm-lock.yaml` 同时保留 `@deepseek-ai/cosmokit@1.9.0` 与 `@deepseek-ai/cosmokit@1.10.0`。
3. npm 上已发布 `@deepseek-ai/cordis-plugin-include@1.2.0`（依赖 `@deepseek-ai/cosmokit@~1.10.0`，peer 要求 `cordis@~4.2.0` 与 `cordis-plugin-loader@~1.2.0`）与 `@deepseek-ai/cordis-plugin-group@1.2.0`（peer 要求 `cordis@~4.2.0` 与 `cordis-plugin-loader@~1.2.0`）。
4. `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 已包含 `@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0` 与 `@deepseek-ai/cosmokit@1.10.0`。
5. 全量审计 `pnpm-lock.yaml` 中的全部 `@deepseek-ai/*` 条目，确认除上述三项外，所有 `@deepseek-ai/dsh-*` 均为 `0.3.0-rc.1`，`cordis` 为 `4.2.0`，`cordis-plugin-loader` 为 `1.2.0`，`schemastery` 为 `3.20.0`。

### Rationale

上一轮升级仅更新了 `package.json` 的直接依赖并执行 `pnpm install`。`cordis-plugin-include` 与 `cordis-plugin-group` 作为 `autoInstallPeers` 引入的传递 peer 依赖未写入 `package.json`，pnpm 在已有锁文件时沿用了旧的 `1.1.0` 锁定条目，仅输出警告而不中止安装。

### Alternatives Considered

- **直接删改 `pnpm-lock.yaml` 重生成全量锁文件**：会顺带升级与本次无关的其他第三方包，增加不必要的 diff 与回归面，故优先采用定向更新与校验。
- **把 `cordis-plugin-include` 与 `cordis-plugin-group` 加入 `package.json`**：两者属于宿主与 `cordis` 的传递 peer 依赖，插件代码不直接导入，加入 `devDependencies` 会污染直接依赖边界，不采用。

## 2. 传递依赖更新与校验方式

### Decision

优先使用 pnpm 定向更新或定向重解析机制将 `cordis-plugin-include` 与 `cordis-plugin-group` 锁定到 `1.2.0` 并清理 `cosmokit@1.9.0`；若 pnpm 对非直接依赖的 `update` 不触发重解析，则结合 `pnpm install` 仅移除受影响的旧锁条目后重解析，确保 `package.json` 保持不变且无关包版本不漂移。随后使用 `pnpm peers check`、`pnpm dedupe --check`、`pnpm install --frozen-lockfile` 与 `pnpm full-check` 校验。

### Rationale

`pnpm peers check` 是 pnpm 11 原生提供的锁文件 peer 一致性校验命令，出现任何未满足 peer 约束时返回非零退出码，可直接作为升级后的客观门禁。

## 3. 宪章与文档归属设计

### Decision

遵循宪章原则 III（单点归属、链接引用、禁止复述）：

1. **`.specify/memory/constitution.md`（原则 I，升至 `2.1.0`）**：新增传递依赖与传递 `peerDependencies` 升级校验的硬约束，要求升级 DSH 依赖时一并更新并校验 `pnpm-lock.yaml`，确保全部 `@deepseek-ai/*` 满足目标版本范围、无旧版本残留或多版本并存，且列入 `minimumReleaseAgeExclude`。
2. **`docs/known-risks.md`（`## 宿主版本`）**：补充 `pnpm install` 保留旧锁传递 `peerDependencies` 的风险成因，并链接至宪章原则 I。
3. **`docs/development.md`**：在开发说明中补充升级宿主依赖后执行 `pnpm peers check` 与锁文件检查的操作指引，并链接至宪章原则 I。
4. **`CHANGELOG.md`**：追加本分支的简要变更条目。

### Alternatives Considered

- **只写进 `docs/` 不改宪章**：Spec Kit 流程中 `Constitution Check` 直接核对宪章原则，仅写在 `docs/` 无法在后续 `/speckit-plan` 与 `/speckit-analyze` 阶段形成强制门禁。
- **在 `docs/` 中完整重写原则 I 条款**：违反宪章原则 III 的「每条信息 MUST 只有一个归属文档」与「禁止相互复述」规定。
