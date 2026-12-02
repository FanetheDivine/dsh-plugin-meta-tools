# 需求质量检查表：会话列表按 id 与标题筛选

**Purpose**: 检查规格的完整性、可测试性与范围边界
**Created**: 2026-12-02
**Feature**: [spec.md](../spec.md)

**Note**: 本检查表审查需求质量，不记录实现进度。
**Review Ownership**: 由审查者判断每条标准是否满足。
**Marker Semantics**: `[x]` 表示该需求质量条目已审查通过。

## 范围与来源

- [x] CHK001 规格写明两个筛选参数与来源需求。 [Completeness, Spec §Input]
- [x] CHK002 参数命名与既有工具保持一致，并记录了理由。 [Consistency, Spec §Clarifications D-001]
- [x] CHK003 移除 `query` 的范围已写明，包含工具说明与文档。 [Scope, Spec §FR-009, §FR-011]

## 用户场景

- [x] CHK004 每个用户故事都有独立测试方式。 [Testability, Spec §User Scenarios]
- [x] CHK005 id 片段命中 subagent 时的行为已写明。 [Clarity, Spec §US1 AS3, §FR-006]
- [x] CHK006 两项筛选的组合规则已写明。 [Completeness, Spec §US3, §FR-004]

## 功能需求

- [x] CHK007 两项筛选的大小写不敏感子串口径已写明。 [Clarity, Spec §FR-001, §FR-002]
- [x] CHK008 空白值与空串的处理已写明。 [Edge Case, Spec §FR-003]
- [x] CHK009 筛选顺序与扫描上限的计算口径已写明。 [Completeness, Spec §FR-005]
- [x] CHK010 扫描上限说明文案的收窄提示已写明。 [Observability, Spec §FR-007]
- [x] CHK011 标题读取与 `titles` 的既有行为保持不变。 [Consistency, Spec §FR-008]
- [x] CHK012 结果结构保持不变。 [Stability, Spec §FR-010]

## 边界与错误

- [x] CHK013 调用方会话与已归档会话的处理沿用既有规则。 [Edge Case, Spec §Edge Cases]
- [x] CHK014 标题读取失败时的结果与说明已写明。 [Error Handling, Spec §Edge Cases]

## 成功标准

- [x] CHK015 成功标准可度量，且不依赖实现细节。 [Measurability, Spec §Success Criteria]
- [x] CHK016 发布口径包含 registry 校验与文档一致性。 [Testability, Spec §SC-004, §SC-005]