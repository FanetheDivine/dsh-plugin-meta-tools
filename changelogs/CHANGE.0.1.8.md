# Changelog

## [0.1.8] - 2026-12-01

## Unreleased

### Added

- 新增 `list_models` 元工具：列出宿主的 provider、模型与每条路由支持的推理等级，读取失败项单独返回
- 新增 `session_model` 元工具：校验路由后切换一个会话的模型，从该会话的下一步生效
- 新增 `list_presets` 元工具：列出宿主预设的 id、名称与不可用原因，供新建会话选择预设
- 配置页“管理会话”分组增加“列出模型”“切换会话模型”与“列出预设”开关；`session_model` 的开关使用 `session_switch_model`，因为 `session_model` 已是新建会话默认模型的配置键
