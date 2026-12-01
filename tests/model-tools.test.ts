// 模型工具测试：list_models 的目录遍历与跳过，session_model 的路由校验与切换。
import { describe, expect, it, vi } from 'vitest';

import { buildListModelsTool, buildSessionModelTool } from '../src/model-tools.ts';
import type {
  Agent,
  LlmCatalogLike,
  LlmLike,
  ModelCatalogView,
  ModelSelection,
  ModelSwitchView,
  SessionAgentResultLike,
  SessionControllerLike,
} from '../src/types.ts';
import { makeCtx } from './helpers.ts';

/** 假模型目录。 */
function makeLlm() {
  const listProviders = vi.fn(() => [{ id: 'deepseek' }, { id: 'acme' }]);
  const listModels = vi.fn(async (provider: string) =>
    provider === 'deepseek'
      ? [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }]
      : [{ id: 'alpha' }],
  );
  const resolveModelInfo = vi.fn(async (provider: string, model: string) => ({
    provider,
    id: model,
    reasoning: {
      efforts:
        model === 'deepseek-chat'
          ? [{ id: 'low' }, { id: 'high' }]
          : model === 'alpha'
            ? [{ id: 'medium' }]
            : [],
    },
  }));
  const llm: LlmCatalogLike = { listProviders, listModels, resolveModelInfo };
  return { llm, listProviders, listModels, resolveModelInfo };
}

/** 执行上下文桩。 */
function exec(signal = new AbortController().signal) {
  return { signal } as never;
}

describe('list_models', () => {
  it('按 provider 列出模型与推理等级', async () => {
    const { llm } = makeLlm();
    const tool = buildListModelsTool({ ctx: makeCtx(), llm });
    const value = (await tool.execute({}, exec())) as unknown as ModelCatalogView;
    expect(value).toEqual({
      providers: [
        {
          provider: 'deepseek',
          models: [
            { model: 'deepseek-chat', efforts: ['low', 'high'] },
            { model: 'deepseek-reasoner', efforts: [] },
          ],
        },
        { provider: 'acme', models: [{ model: 'alpha', efforts: ['medium'] }] },
      ],
      skipped: [],
    });
  });

  it('provider 目录失败时跳过并保留其余 provider', async () => {
    const { llm, listModels } = makeLlm();
    listModels.mockImplementation(async (provider: string) => {
      if (provider === 'acme') throw new Error('catalog offline');
      return [{ id: 'deepseek-chat' }];
    });
    const tool = buildListModelsTool({ ctx: makeCtx(), llm });
    const value = (await tool.execute({}, exec())) as unknown as ModelCatalogView;
    expect(value.providers).toEqual([
      { provider: 'deepseek', models: [{ model: 'deepseek-chat', efforts: ['low', 'high'] }] },
    ]);
    expect(value.skipped).toEqual([{ provider: 'acme', error: 'catalog offline' }]);
  });

  it('单条路由元数据失败时跳过该模型', async () => {
    const { llm, resolveModelInfo } = makeLlm();
    resolveModelInfo.mockImplementation(async (provider: string, model: string) => {
      if (model === 'deepseek-reasoner') throw new Error('metadata missing');
      return { provider, id: model, reasoning: { efforts: [{ id: 'high' }] } };
    });
    const tool = buildListModelsTool({ ctx: makeCtx(), llm });
    const value = (await tool.execute({}, exec())) as unknown as ModelCatalogView;
    expect(value.providers).toEqual([
      { provider: 'deepseek', models: [{ model: 'deepseek-chat', efforts: ['high'] }] },
      { provider: 'acme', models: [{ model: 'alpha', efforts: ['high'] }] },
    ]);
    expect(value.skipped).toEqual([
      { provider: 'deepseek', model: 'deepseek-reasoner', error: 'metadata missing' },
    ]);
  });

  it('缺少 llm 服务时返回可理解的错误', async () => {
    const tool = buildListModelsTool({ ctx: makeCtx() });
    await expect(tool.execute({}, exec())).rejects.toThrow(
      'Model catalog is unavailable: the llm service is not mounted.',
    );
  });

  it('操作取消时抛出取消结果', async () => {
    const controller = new AbortController();
    controller.abort();
    const { llm } = makeLlm();
    const tool = buildListModelsTool({ ctx: makeCtx(), llm });
    await expect(tool.execute({}, exec(controller.signal))).rejects.toThrow();
  });

  it('渲染为 JSON 文本', () => {
    const tool = buildListModelsTool({ ctx: makeCtx() });
    const rendered = tool.output.render(
      {},
      { providers: [{ provider: 'deepseek', models: [] }], skipped: [] } as never,
      {} as never,
    );
    expect(rendered).toEqual([
      {
        type: 'text',
        text: '{"providers":[{"provider":"deepseek","models":[]}],"skipped":[]}',
      },
    ]);
  });
});
/** 假会话控制与模型服务。 */
function makeSwitch(previous?: ModelSelection) {
  const select = vi.fn();
  const current = vi.fn(() => previous);
  const agent = { model: { select, current } } as unknown as Agent;
  const resolveAgent = vi.fn(async (): Promise<SessionAgentResultLike> => ({ agent }));
  const sessionController = { resolveAgent } as unknown as SessionControllerLike;
  const resolveCallConfig = vi.fn(async (config: Readonly<ModelSelection>) => config);
  const llm: LlmLike = { resolveCallConfig };
  return { select, current, agent, resolveAgent, sessionController, llm, resolveCallConfig };
}

/** 带调用方会话的执行上下文。 */
function execCaller(signal = new AbortController().signal, caller = 'caller') {
  return { signal, agent: { session: { id: caller } } } as never;
}

describe('session_model', () => {
  it('切换指定会话并返回新旧路由', async () => {
    const deps = makeSwitch({ provider: 'deepseek', model: 'deepseek-chat' });
    const ctx = makeCtx();
    const tool = buildSessionModelTool({
      ctx,
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    const value = (await tool.execute(
      { session_id: 's1', provider: 'acme', model: 'alpha', effort: 'high' },
      execCaller(),
    )) as unknown as ModelSwitchView;
    expect(deps.resolveCallConfig).toHaveBeenCalledWith(
      { provider: 'acme', model: 'alpha', reasoningEffort: 'high' },
      expect.anything(),
    );
    expect(deps.select).toHaveBeenCalledWith({
      provider: 'acme',
      model: 'alpha',
      reasoningEffort: 'high',
    });
    expect(value).toEqual({
      sessionId: 's1',
      provider: 'acme',
      model: 'alpha',
      effort: 'high',
      previous: { provider: 'deepseek', model: 'deepseek-chat' },
      archived: false,
    });
  });

  it('省略会话 id 时切换调用方会话', async () => {
    const deps = makeSwitch();
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    const value = (await tool.execute(
      { provider: 'acme', model: 'alpha' },
      execCaller(new AbortController().signal, 'caller'),
    )) as unknown as ModelSwitchView;
    expect(value.sessionId).toBe('caller');
    expect(value.previous).toBeUndefined();
    expect(value.effort).toBeUndefined();
  });

  it('空白 provider 或 model 返回参数错误', async () => {
    const deps = makeSwitch();
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    await expect(tool.execute({ provider: ' ', model: 'alpha' }, execCaller())).rejects.toThrow(
      'provider and model must both be non-empty',
    );
    expect(deps.select).not.toHaveBeenCalled();
  });

  it('缺少目标会话时返回参数错误', async () => {
    const deps = makeSwitch();
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    await expect(
      tool.execute({ provider: 'acme', model: 'alpha' }, {
        signal: new AbortController().signal,
      } as never),
    ).rejects.toThrow('session_id must name a session, or be omitted for the calling session');
  });

  it('无效路由不改变会话', async () => {
    const deps = makeSwitch();
    deps.resolveCallConfig.mockRejectedValueOnce(new Error('unknown route'));
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    await expect(
      tool.execute({ session_id: 's1', provider: 'acme', model: 'missing' }, execCaller()),
    ).rejects.toThrow('Invalid model selection: unknown route');
    expect(deps.select).not.toHaveBeenCalled();
  });

  it('缺少 llm 服务时返回可理解的错误', async () => {
    const deps = makeSwitch();
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
    });
    await expect(
      tool.execute({ session_id: 's1', provider: 'acme', model: 'alpha' }, execCaller()),
    ).rejects.toThrow('Model selection is unavailable: the llm service is not mounted.');
  });

  it('会话解析失败时返回宿主错误', async () => {
    const deps = makeSwitch();
    deps.resolveAgent.mockResolvedValueOnce({ error: new Error('session gone') });
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    await expect(
      tool.execute({ session_id: 'missing', provider: 'acme', model: 'alpha' }, execCaller()),
    ).rejects.toThrow('session gone');
  });

  it('归档会话随结果返回 archived: true', async () => {
    const deps = makeSwitch();
    const ctx = makeCtx();
    ctx._setService('workspaceRegistry', { archivedSessionIds: ['archived-1'] });
    const tool = buildSessionModelTool({
      ctx,
      sessionController: deps.sessionController,
      llm: deps.llm,
    });
    const value = (await tool.execute(
      { session_id: 'archived-1', provider: 'acme', model: 'alpha' },
      execCaller(),
    )) as unknown as ModelSwitchView;
    expect(value.archived).toBe(true);
  });

  it('渲染新路由文案', () => {
    const deps = makeSwitch();
    const tool = buildSessionModelTool({
      ctx: makeCtx(),
      sessionController: deps.sessionController,
    });
    expect(
      tool.output.render(
        {},
        { sessionId: 's1', provider: 'acme', model: 'alpha', effort: 'high' } as never,
        {} as never,
      ),
    ).toEqual([{ type: 'text', text: 'session s1 now uses acme/alpha (high)' }]);
  });
});
