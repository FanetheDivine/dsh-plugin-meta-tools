# Research: 迁移插件模板 Spec 流程与全部 Skill

## Repository Findings

- `.dsh/skills/`：本项目当前有 14 个目录（包含模板已删除的 `speckit-checklist`），其中 `speckit-*` 11 个、`release` 与 `real-device-test` 共 13 个目录与插件模板 `dsh-plugin-template` 存在差异。
- `.specify/templates/`：`spec-template.md` 与 `plan-template.md` 仍包含旧流程的 `Open Decisions`、`Clarifications`、`Review Record`；项目缺少 `research-template.md`，且留存模板已删除的 `checklist-template.md`。
- `.specify/scripts/`、`.specify/worktree-config.yml`、`tasks-template.md`、`constitution-template.md`：已与插件模板完全一致。
- `.specify/constitution.md`：v3.0.0 与模板一致（原则 II、IV、V、VI、VII 与 Governance 门禁表已对齐），仅保留插件专属包名与原则 I/II/III 中的 `dsh-plugin-meta-tools` 定制内容。
- `AGENTS.md` 与 `docs/development.md`：「开发流程」「提交规则」「Spec Kit 流程」「维护 Spec Kit 流程」及文件地图仍描述旧的 8 步流程与门禁提交规则。

## Technical Decisions

### Decision 1: `.dsh/skills/` 采用整目录镜像覆盖策略

- **Decision**: 删除 `.dsh/skills/speckit-checklist/`，并将模板 `.dsh/skills/` 下全部 13 个技能目录（含 `speckit-*`、`release`、`real-device-test`）完整覆盖到本项目 `.dsh/skills/`。
- **Rationale**: 直接满足用户「把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）」的明确要求，避免残留差异或旧脚本碎片。
- **Alternatives considered**: 仅迁移 `speckit-*` 并保留本地 `real-device-test` 与 `release`；因与用户显式指示冲突而否决。

### Decision 2: 保留插件专属非流程文件与 `.specify/constitution.md` 插件条款

- **Decision**: 保持 `.github/workflows/ci.yml`（已启用 tag 发布）、`.specify/constitution.md` 的插件定制条款、`src/` 与 `tests/` 不变，不引入模板的 `docs/template-conversion.md` 与 `.agents/`。
- **Rationale**: 本次需求聚焦 Spec 流程与 `.dsh/skills/` 迁移，保持真实插件发布流水线与现有源码测试不受影响。
- **Alternatives considered**: 同步 `.github/workflows/ci.yml` 或 `docs/template-conversion.md`；会导致插件发布被 `if: false` 禁用或引入模板转化冗余文档，故否决。

### Decision 3: `AGENTS.md` 与 `docs/development.md` 定向融合模板流程段落

- **Decision**: 只把模板的 7 步主流程、精简提交规则、`Spec Kit 流程`、`维护 Spec Kit 流程` 与文件地图的 `.dsh/skills/`、`.specify/` 段落合入本项目文档，保留本项目的包名、安装方式、测试清单与 `src/` 文件地图。
- **Rationale**: 兼顾流程文档与新迁移技能一致，以及开发者文档准确反映 `dsh-plugin-meta-tools` 自身结构。
- **Alternatives considered**: 整文件替换 `AGENTS.md` 或 `docs/development.md`；会丢失 `dsh-plugin-meta-tools` 专属说明与测试地图，故否决。
