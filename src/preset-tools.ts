/**
 * 预设工具：list_presets 列出宿主名册中每个预设的 id、名称与不可用原因。
 * 名册在调用时读取；服务缺失或读取失败时工具返回可理解的错误。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';

import type {
  AgentPresetsLike,
  Context,
  PresetListView,
  ToolDefinition,
  ToolJsonValue,
} from './types.ts';

/** 列预设工具的依赖。 */
export interface PresetToolDeps {
  /** 插件作用域上下文，用于在调用时读取预设服务。 */
  ctx: Context;
}

/** 错误对象的可读消息。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 用 JSON 文本渲染结果。 */
function renderJson(value: unknown): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value) ?? 'null' }];
}

/** 构建 list_presets 工具定义。 */
export function buildListPresetsTool(deps: PresetToolDeps): ToolDefinition {
  const { ctx } = deps;

  return defineTool({
    name: 'list_presets',
    description:
      'List every agent preset available to a DSH (DeepSeek Harness) session, with the id to pass to session_create.agent_preset and the display name. An unavailable preset keeps its id and name and adds the reason. Takes no parameters.',
    parameters: {},
    output: {
      schema: { type: 'json' as const },
      render: (_args, value) => renderJson(value),
    },
    async execute(_args, exec) {
      const presets = ctx.get('agentPresets') as AgentPresetsLike | undefined;
      if (presets === undefined || typeof presets.list !== 'function') {
        throw new Error('Preset roster is unavailable: the agentPresets service is not mounted.');
      }
      let rows: readonly {
        readonly id: string;
        readonly name?: string;
        readonly broken?: string;
      }[];
      try {
        rows = await presets.list();
      } catch (error) {
        throw new Error(`Could not read the preset roster: ${messageOf(error)}`);
      }
      exec.signal.throwIfAborted();
      const view: PresetListView = {
        presets: rows.map((row) => {
          const name = typeof row.name === 'string' ? row.name.trim() : '';
          return {
            id: row.id,
            name: name === '' ? row.id : name,
            ...(row.broken === undefined ? {} : { broken: row.broken }),
          };
        }),
      };
      return view as unknown as ToolJsonValue;
    },
  });
}
