# 研究：会话列表按 id 与标题筛选

## 参数命名

**Decision**: 宿主参数名为 `session_id` 与 `title`。

**Rationale**: 现有工具参数统一 snake_case，`session_get`、`session_stop`、`session_send` 已使用 `session_id`。模型按工具说明调用，参数名与同类工具保持一致可减少误用。

**Alternatives considered**: 保留需求里的 camelCase `sessionId`。同一工具内出现两种风格，且与其他会话工具不一致。

## `title` 与 `query`

**Decision**: 移除 `query`，用 `title` 承担同一筛选。

**Rationale**: 两者语义相同。并存的同义参数会让调用方面临二选一，也会让工具说明出现重复条目。

**Alternatives considered**: 保留 `query` 作为兼容别名。增加分支与说明，收益只覆盖旧调用写法；插件仍在 0.x，工具说明即契约，改名随次版本发布。

## 片段匹配

**Decision**: 参数值 `trim()` 后转小写，空串视为未提供；用 `includes` 匹配。

**Rationale**: 与现有标题筛选写法一致，模型可预期；空白参数不改变结果集。

**Alternatives considered**: 逐字符模糊匹配或正则。两者都会让结果不可预测，且需要新的说明与错误处理。

## subagent 命中

**Decision**: `session_id` 过滤前先算出命中的主会话集合：遍历全部记录，id 命中片段的记录沿父链归并到主会话，集合用于过滤候选。

**Rationale**: 结果始终按主会话输出，片段落在任意成员上都能定位到主会话。复用既有 `rootOf`，不改变分组结构。

**Alternatives considered**: 让 `groupByRoot` 记录成员 id。分组结构要新增字段，收益相同。

## 筛选顺序

**Decision**: 工作区 → 目录 → 归档 → `session_id` → 标题扫描 → 取页。

**Rationale**: 标题扫描是唯一读日志的步骤，放在最后可让前面的条件真实缩小扫描范围。排序在扫描前完成，扫描对象仍是最新的候选。

**Alternatives considered**: 先扫标题再按 id 过滤。会读取多余的会话日志。

## 版本与发布

**Decision**: 发布 `0.2.0`，走既有 `pnpm run release` 链路，CI 在 tag 上发布。

**Rationale**: 移除 `query` 属于公开参数改动。发布脚本固定 patch，本次改用 minor 后执行归档与推送。

**Alternatives considered**: `0.1.9`。参数改名会被当作补丁，调用方难以从版本号判断。