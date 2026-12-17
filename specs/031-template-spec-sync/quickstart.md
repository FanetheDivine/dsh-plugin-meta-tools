# Quickstart: 同步模板的 Spec 工作流变更验收

在 worktree 根目录运行。

1. 布局：`git ls-files .specify` 列出 13 个文件：`constitution.md`、`worktree-config.yml`、`templates/` 下 5 个、`scripts/` 下 6 个。
2. 旧路径引用：以下命令无输出。

   ```sh
   git grep -n -E '\.specify/(memory|extensions|integrations|workflows|scripts/bash|init-options|integration\.json|feature\.json)|extensions\.yml' -- . ':!specs' ':!changelogs'
   ```

3. hook 文本：以下命令无输出。

   ```sh
   git grep -n -E 'extensions\.yml|hooks\.|before_specify|after_implement' -- .dsh/skills
   ```

4. 宪章：`.specify/constitution.md` 含 `VI. 前端 UI 风格`，版本为 `2.2.0`；`docs/development.md` 的「前端构建」链接指向 `../.specify/constitution.md` 原则 VI。
5. 源码未改：`git diff main -- src/` 无输出。
6. 质量门禁：`pnpm format && pnpm full-check` 退出码为 0。
7. 主流程：`AGENTS.md` 的 `## 主流程` 表第 1 步为 `speckit-worktree-create`，步骤 2–8 依次为 specify、clarify、plan、tasks、analyze、implement、worktree-finish，末行为 `speckit-intake`。
8. 定位：按 `speckit-plan` 的步骤定位，得到 `specs/031-template-spec-sync/`。
