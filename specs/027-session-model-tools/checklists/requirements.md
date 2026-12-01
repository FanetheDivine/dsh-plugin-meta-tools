# 需求质量检查表：迁移会话模型工具

**Purpose**: 检查规格的完整性、可测试性与范围边界
**Created**: 2026-12-01
**Feature**: [spec.md](../spec.md)

**Note**: 本检查表审查需求质量，不记录实现进度。
**Review Ownership**: 由审查者判断每条标准是否满足。
**Marker Semantics**: `[x]` 表示该需求质量条目已审查通过。

## 范围与来源

- [x] CHK001 规格写明了迁移来源：lark-bridge 的 `sa-dispatch` 子行。 [Completeness, Spec §Assumptions]
- [x] CHK002 迁移范围限定为 `list_models` 与 `session_model`，`session_create` 保持不变。 [Scope, Spec §Clarifications]
- [x] CHK003 规格注明了跨仓库边界：lark-bridge 删除覆盖实现不在本次交付。 [Boundary, Spec §Assumptions]

## 用户场景

- [x] CHK004 每个用户故事都有独立测试方式。 [Testability, Spec §User Scenarios]
- [x] CHK005 切换模型故事覆盖了生效时机：下一步生效、进行中回合不变。 [Completeness, Spec §US2]
- [x] CHK006 省略会话 id 时作用于调用方会话，行为已写明。 [Clarity, Spec §US2 AS2]
- [x] CHK007 已归档会话的切换行为已写明。 [Edge Case, Spec §US2 AS5]

## 功能需求

- [x] CHK008 每个工具都有注册与注销需求。 [Completeness, Spec §FR-001, FR-005]
- [x] CHK009 列表结果包含 provider、model 与推理等级。 [Completeness, Spec §FR-002]
- [x] CHK010 部分失败时继续返回其余条目，并记录跳过原因。 [Error Handling, Spec §FR-003]
- [x] CHK011 路由校验发生在写入前，失败不改变会话。 [Safety, Spec §FR-006]
- [x] CHK012 结果字段包含切换前路由与归档标记。 [Observability, Spec §FR-008]
- [x] CHK013 工具名、参数名与字段名沿用来源，并已逐项列出。 [Consistency, Spec §FR-011]

## 边界与错误

- [x] CHK014 空白值与半组 provider/model 的处理已写明。 [Edge Case, Spec §Edge Cases]
- [x] CHK015 宿主缺少模型目录服务时的错误已写明。 [Error Handling, Spec §FR-004]
- [x] CHK016 取消操作的行为已写明。 [Edge Case, Spec §Edge Cases]

## 成功标准

- [x] CHK017 成功标准可度量，且不依赖实现细节。 [Measurability, Spec §Success Criteria]
- [x] CHK018 关闭工具后的可见性变化有验收口径。 [Testability, Spec §SC-003]

## 列预设

- [x] CHK021 列预设返回 `id` 与 `name`，顺序与名册一致。 [Completeness, Spec §FR-015]
- [x] CHK022 不可用预设照常返回并附带 `broken` 原因。 [Completeness, Spec §FR-017]
- [x] CHK023 缺少名称时回退为 id。 [Edge Case, Spec §FR-016]
- [x] CHK024 预设服务缺失与名册读取失败均有错误口径。 [Error Handling, Spec §FR-018]
- [x] CHK025 列预设开关默认开启并放入“管理会话”。 [Consistency, Spec §FR-019]

## 待确认项

- [x] CHK019 D-001 至 D-008 已全部确认，规格无待决项。 [Open Decision, Spec §Clarifications]
- [x] CHK020 配置页分组、默认开关与交付边界均已记录。 [Traceability, Spec §FR-012, §Assumptions]

## Notes

- 全部 25 项通过，规格进入完整审查。