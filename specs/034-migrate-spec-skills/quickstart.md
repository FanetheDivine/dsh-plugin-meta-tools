# Quickstart: 迁移插件模板 Spec 流程与全部 Skill

## Prerequisites

- 当前位于特性分支 `chore/034-migrate-spec-skills` 的 worktree 目录。
- 已安装依赖且可运行 `pnpm`、git 与 Git Bash `diff`。

## Validation Steps

1. **校验 `.dsh/skills/` 与 `.specify/templates/` 与插件模板完全一致**

   ```sh
   diff -qr "<template-repo>/.dsh/skills" ".dsh/skills"
   diff -qr "<template-repo>/.specify/templates" ".specify/templates"
   ```

   预期：两条命令均退出码为 0 且无差异输出；`.dsh/skills/speckit-checklist` 与 `.specify/templates/checklist-template.md` 不存在，`.specify/templates/research-template.md` 存在。

2. **校验流程文档与公开引用约束**

   - 检查 `AGENTS.md` 与 `docs/development.md` 不含 `speckit-checklist`、`checklist-template.md` 与已废弃的 `Approved`/`Waived` 审查门禁描述。
   - 检查本分支全部变更文件不包含本机绝对盘符路径（符合宪章原则 V）。

3. **执行质量门禁**

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期：格式化、类型检查、biome lint、`test:code`、tsdown 构建与 `test:dist` 全部通过（退出码 0）。
