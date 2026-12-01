/**
 * 模型工具：list_models 列出宿主的 provider、模型与推理等级；
 * session_model 校验路由后切换一个会话的模型。
 */
import { ReasoningEffortId } from '@deepseek-ai/dsh-llm';
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';

import type {
  Context,
  LlmCatalogLike,
  LlmLike,
  ModelCatalogView,
  ModelSelection,
  ModelSwitchView,
  ProviderCatalogView,
  SessionControllerLike,
  SkippedModelView,
  ToolDefinition,
  ToolJsonValue,
  WorkspaceRegistryLike,
} from './types.ts';

/** 模型目录工具的依赖。 */
export interface ModelCatalogDeps {
  /** 插件作用域上下文。 */
  ctx: Context;
  /** 模型目录服务；缺失时工具执行报错。 */
  llm?: LlmCatalogLike | undefined;
}

/** 模型切换工具的依赖。 */
export interface SessionModelDeps {
  /** 插件作用域上下文，用于在调用时读取归档集合。 */
  ctx: Context;
  /** 会话控制服务。 */
  sessionController: SessionControllerLike;
  /** 模型校验服务；缺失时工具执行报错。 */
  llm?: LlmLike | undefined;
}

/** 错误对象的可读消息。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 用 JSON 文本渲染结果。 */
function renderJson(value: unknown): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value) ?? 'null' }];
}

/** 读取去空白后的字符串参数；其他类型按空串处理。 */
function textOf(input: unknown): string {
  return typeof input === 'string' ? input.trim() : '';
}

/** 读取当前归档会话集合；注册表缺失时为空集合。 */
function archivedIds(ctx: Context): readonly string[] {
  const registry = ctx.get('workspaceRegistry') as WorkspaceRegistryLike | undefined;
  return registry?.archivedSessionIds ?? [];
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

/** 构建 session_model 工具定义。 */
export function buildSessionModelTool(deps: SessionModelDeps): ToolDefinition {
  const { ctx, sessionController, llm } = deps;

  return defineTool({
    name: 'session_model',
    description:
      "Switch the model of one DSH (DeepSeek Harness) session, including a task session or this session. The new route applies from the session's next step; the request already in flight keeps its model. Validate the route with list_models first unless the user named provider and model.",
    parameters: {
      session_id: {
        type: 'string',
        description: 'Session whose model changes. Omit it to change the calling session.',
      },
      provider: {
        type: 'string',
        required: true,
        description: 'Provider id from list_models.',
      },
      model: {
        type: 'string',
        required: true,
        description: 'Model id under that provider.',
      },
      effort: {
        type: 'string',
        description:
          'Reasoning effort id the route supports from list_models. Omit or pass an empty string for the route default.',
      },
    },
    output: {
      schema: { type: 'json' as const },
      render: (_args, value) => {
        const view = value as unknown as ModelSwitchView;
        const route = `${view.provider}/${view.model}${view.effort === undefined ? '' : ` (${view.effort})`}`;
        return [{ type: 'text', text: `session ${view.sessionId} now uses ${route}` }];
      },
    },
    async execute(args, exec) {
      const provider = textOf(args.provider);
      const model = textOf(args.model);
      const effort = textOf(args.effort);
      if (provider === '' || model === '') {
        throw new ToolArgsError(['provider and model must both be non-empty']);
      }
      const requested = textOf(args.session_id);
      const sessionId = requested === '' ? (exec.agent?.session.id ?? '') : requested;
      if (sessionId === '') {
        throw new ToolArgsError([
          'session_id must name a session, or be omitted for the calling session',
        ]);
      }
      const selection: ModelSelection = {
        provider,
        model,
        ...(effort === '' ? {} : { reasoningEffort: ReasoningEffortId(effort) }),
      };
      if (llm === undefined || typeof llm.resolveCallConfig !== 'function') {
        throw new Error('Model selection is unavailable: the llm service is not mounted.');
      }
      try {
        await llm.resolveCallConfig(selection, exec.signal);
      } catch (error) {
        throw new Error(`Invalid model selection: ${messageOf(error)}`);
      }
      exec.signal.throwIfAborted();
      const resolved = await sessionController.resolveAgent(sessionId);
      if ('error' in resolved) throw resolved.error;
      const agent = resolved.agent;
      const previous = agent.model.current();
      agent.model.select(selection);
      return {
        sessionId,
        provider,
        model,
        ...(effort === '' ? {} : { effort }),
        ...(previous === undefined ? {} : { previous: { ...previous } }),
        archived: archivedIds(ctx).includes(sessionId),
      } satisfies ModelSwitchView as unknown as ToolJsonValue;
    },
  });
}
