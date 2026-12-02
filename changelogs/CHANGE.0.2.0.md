# Changelog

## [0.2.0] - 2026-12-02

## Unreleased

### Added

- `session_list` 新增 `session_id` 参数：按主会话或其 subagent 的 id 片段筛选，忽略大小写
- `session_list` 新增 `title` 参数：按标题片段筛选，忽略大小写

### Changed

- `session_list` 移除 `query` 参数，标题筛选改用 `title`
