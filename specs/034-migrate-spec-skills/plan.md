# Implementation Plan: 迁移插件模板 Spec 流程与全部 Skill

**Branch**: `chore/034-migrate-spec-skills` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/034-migrate-spec-skills/spec.md`

**Status**: Waived

## Open Decisions

- 无

## Clarifications

### Session 2026-12-21

- [P-D-001] Q: 迁移范围、技能覆盖策略及规划审查是否按用户指令直接以 `Waived` 推进？ -> A: 是。`.dsh/skills/` 与 `.specify/templates/` 完全对齐模板，`AGENTS.md` 与 `docs/development.md` 定向更新流程章节；按用户「自行推进到合并 PR」授权将本计划记为 `Waived`。

## Review Record

- 2026-12-21 | Decision: Waived | Scope: current full plan | Open items: none | Risks: 纯流程/文档/技能迁移不新增测试文件，依赖现有全量 `pnpm format && pnpm run full-check` 与模板目录 diff 验证；`.dsh/skills/real-device-test/` 与 `release/SKILL.md` 将按用户指令对齐为模板内容。

## Summary

将插件模板 `dsh-plugin-template` 的精简 7 步 Spec Kit 流程、产物模板（含 `research-template.md`、移除 `checklist-template.md`）以及 `.dsh/skills/` 下全部 13 个技能完整迁移到本项目（删除 `speckit-checklist`），并同步更新 `AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md`，随后通过 `pnpm format && pnpm run full-check` 交付门禁并推进 PR 合并与收尾。

## Technical Context

**Language/Version**: Markdown / Bash / JavaScript（技能脚本）；Node.js `^24.22.3 || >=26.13.1`、pnpm 11
**Primary Dependencies**: 无新增 npm 依赖；复用现有 tsdown、biome、vitest 工具链
**Storage**: N/A（仓库内文件迁移）
**Testing**: 目录差异比对 + `pnpm format && pnpm run full-check`（vitest `code` 与 `dist` 项目全量回归）
**Target Platform**: Git Bash (Windows MSYS2) 与 Linux CI (Node 24)
**Project Type**: DSH 插件仓库（本次为流程、技能与文档迁移）
**Performance Goals**: N/A
**Constraints**: 遵守宪章原则 V（禁止提交本机盘符绝对路径）与原则 VII（脚本输出克制，模板自带脚本已满足）
**Scale/Scope**: 删除 2 个旧文件/目录（`speckit-checklist/`、`checklist-template.md`），新增 1 个模板（`research-template.md`），同步 13 个 skill 目录、2 个 `.specify/templates/` 模板及 3 个文档（`AGENTS.md`、`docs/development.md`、`CHANGELOG.md`）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **原则 I（宿主依赖版本）**: 通过。不修改 `package.json` 或 `pnpm-lock.yaml`。
- **原则 II（测试原则）**: 通过。纯流程、模板、技能与文档迁移不新增函数逻辑，不新增伪单元测试；交付前运行 `pnpm format && pnpm run full-check` 覆盖既有全量源码单测与产物打包防线，不改动前端或宿主运行时通信代码，无需实机端到端测试。
- **原则 III（文档结构）**: 通过。`AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md` 按各自职责与分支规则同步更新，`README.md` 面向用户功能不变。
- **原则 IV（质量门禁）**: 通过。实施收口与交付前执行 `pnpm format && pnpm run full-check`。
- **原则 V（公开引用）**: 通过。所有跟踪文件仅使用仓库内相对路径或公开名称，不写入本机盘符绝对路径。
- **原则 VI（前端 UI 风格）**: 通过（不涉及前端 UI 变更）。
- **原则 VII（脚本输出克制）**: 通过。直接采用模板 `.dsh/skills/` 与 `.specify/scripts/`，保持非 TTY 克制输出。

Phase 1 设计复核：全部原则均通过，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/034-migrate-spec-skills/
├── spec.md
├── research.md
├── plan.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Target Files (repository root)

```text
.dsh/
└── skills/                  # 与模板 .dsh/skills/ 完全一致的 13 个目录（移除 speckit-checklist）
.specify/
└── templates/
    ├── plan-template.md     # 与模板一致
    ├── research-template.md # 从模板新增
    └── spec-template.md     # 与模板一致（并删除 checklist-template.md）
AGENTS.md                    # 同步主流程（7 步）与提交规则
docs/development.md          # 同步 Spec Kit 流程、维护说明与文件地图
CHANGELOG.md                 # Unreleased 追加迁移记录
```

**Structure Decision**: 仅变更 `.dsh/skills/`、`.specify/templates/`、`AGENTS.md`、`docs/development.md` 与 `CHANGELOG.md`，保持 `src/`、`tests/`、`.specify/scripts/` 与 `.specify/constitution.md` 现有状态不变。

## Complexity Tracking

无宪章偏离。
