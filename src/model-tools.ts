/**
 * 模型工具：list_models 列出宿主的 provider、模型与推理等级。
 * 后续的 session_model 在切换会话模型时复用同一模块。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';

import type {
  Context,
  LlmCatalogLike,
  ModelCatalogView,
  ProviderCatalogView,
  SkippedModelView,
  ToolDefinition,
  ToolJsonValue,
} from './types.ts';

/** 模型目录工具的依赖。 */
export interface ModelCatalogDeps {
  /** 插件作用域上下文。 */
  ctx: Context;
  /** 模型目录服务；缺失时工具执行报错。 */
  llm?: LlmCatalogLike | undefined;
}

/** 错误对象的可读消息。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 用 JSON 文本渲染结果。 */
function renderJson(value: unknown): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value) ?? 'null' }];
}

/** 构建 list_models 工具定义。 */
export function buildListModelsTool(deps: ModelCatalogDeps): ToolDefinition {
  const { llm } = deps;

  return defineTool({
    name: 'list_models',
    description:
      'List every provider and model currently available to a DSH (DeepSeek Harness) session, with the reasoning efforts each route supports. Use the result to pick provider, model, and effort for session_create or session_model. Takes no parameters.',
    parameters: {},
    output: {
      schema: { type: 'json' as const },
      render: (_args, value) => renderJson(value),
    },
    async execute(_args, exec) {
      if (llm === undefined || typeof llm.listProviders !== 'function') {
        throw new Error('Model catalog is unavailable: the llm service is not mounted.');
      }
      const providers: ProviderCatalogView[] = [];
      const skipped: SkippedModelView[] = [];
      for (const provider of llm.listProviders()) {
        exec.signal.throwIfAborted();
        let models: readonly { readonly id: string }[];
        try {
          models = await llm.listModels(provider.id);
        } catch (error) {
          skipped.push({ provider: provider.id, error: messageOf(error) });
          continue;
        }
        const entries: ProviderCatalogView['models'] = [];
        for (const model of models) {
          exec.signal.throwIfAborted();
          try {
            const info = await llm.resolveModelInfo(provider.id, model.id, exec.signal);
            entries.push({
              model: model.id,
              efforts: (info.reasoning?.efforts ?? []).map((effort) => effort.id),
            });
          } catch (error) {
            skipped.push({
              provider: provider.id,
              model: model.id,
              error: messageOf(error),
            });
          }
        }
        providers.push({ provider: provider.id, models: entries });
      }
      return { providers, skipped } satisfies ModelCatalogView as unknown as ToolJsonValue;
    },
  });
}