// 模型工具测试：list_models 的目录遍历、跳过、取消与服务缺失。
import { describe, expect, it, vi } from 'vitest';

import { buildListModelsTool } from '../src/model-tools.ts';
import type { LlmCatalogLike, ModelCatalogView } from '../src/types.ts';
import { makeCtx } from './helpers.ts';

/** 假模型目录。 */
function makeLlm() {
  const listProviders = vi.fn(() => [{ id: 'deepseek' }, { id: 'acme' }]);
  const listModels = vi.fn(async (provider: string) =>
    provider === 'deepseek'
      ? [
          { id: 'deepseek-chat' },
          { id: 'deepseek-reasoner' },
        ]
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