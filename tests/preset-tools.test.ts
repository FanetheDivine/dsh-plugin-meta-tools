// 列预设测试：名册顺序、名称回退、损坏项、空名册、服务缺失、读取失败、取消与渲染。
import { describe, expect, it, vi } from 'vitest';

import { buildListPresetsTool } from '../src/preset-tools.ts';
import type { AgentPresetsLike, PresetListView } from '../src/types.ts';
import { makeCtx } from './helpers.ts';

/** 假预设名册。 */
function makePresets(
  rows: Array<{ id: string; name?: string; broken?: string }> = [
    { id: 'sa-dispatch', name: 'SA-调度会话' },
    { id: 'standard' },
    { id: 'broken-preset', name: '坏预设', broken: 'missing persona' },
  ],
) {
  const list = vi.fn(async () => rows);
  return { presets: { list } as AgentPresetsLike, list };
}

/** 执行上下文桩。 */
function exec(signal = new AbortController().signal) {
  return { signal } as never;
}

describe('list_presets', () => {
  it('按名册顺序返回 id 与名称', async () => {
    const { presets } = makePresets();
    const ctx = makeCtx();
    ctx._setService('agentPresets', presets);
    const tool = buildListPresetsTool({ ctx });
    const value = (await tool.execute({}, exec())) as unknown as PresetListView;
    expect(value).toEqual({
      presets: [
        { id: 'sa-dispatch', name: 'SA-调度会话' },
        { id: 'standard', name: 'standard' },
        { id: 'broken-preset', name: '坏预设', broken: 'missing persona' },
      ],
    });
    expect(tool.name).toBe('list_presets');
  });

  it('名称为空白时回退为 id', async () => {
    const { presets } = makePresets([{ id: 'blank', name: '   ' }]);
    const ctx = makeCtx();
    ctx._setService('agentPresets', presets);
    const value = (await buildListPresetsTool({ ctx }).execute(
      {},
      exec(),
    )) as unknown as PresetListView;
    expect(value.presets).toEqual([{ id: 'blank', name: 'blank' }]);
  });

  it('空名册返回空列表', async () => {
    const { presets } = makePresets([]);
    const ctx = makeCtx();
    ctx._setService('agentPresets', presets);
    const value = (await buildListPresetsTool({ ctx }).execute(
      {},
      exec(),
    )) as unknown as PresetListView;
    expect(value).toEqual({ presets: [] });
  });

  it('缺少预设服务时返回可理解的错误', async () => {
    const tool = buildListPresetsTool({ ctx: makeCtx() });
    await expect(tool.execute({}, exec())).rejects.toThrow(
      'Preset roster is unavailable: the agentPresets service is not mounted.',
    );
  });

  it('名册读取失败时返回可理解的错误', async () => {
    const { presets, list } = makePresets();
    list.mockRejectedValueOnce(new Error('roster offline'));
    const ctx = makeCtx();
    ctx._setService('agentPresets', presets);
    await expect(buildListPresetsTool({ ctx }).execute({}, exec())).rejects.toThrow(
      'Could not read the preset roster: roster offline',
    );
  });

  it('操作取消时抛出取消结果', async () => {
    const { presets } = makePresets();
    const ctx = makeCtx();
    ctx._setService('agentPresets', presets);
    const controller = new AbortController();
    controller.abort();
    await expect(
      buildListPresetsTool({ ctx }).execute({}, exec(controller.signal)),
    ).rejects.toThrow();
  });

  it('渲染为 JSON 文本', () => {
    const tool = buildListPresetsTool({ ctx: makeCtx() });
    expect(
      tool.output.render(
        {},
        { presets: [{ id: 'standard', name: 'Standard' }] } as never,
        {} as never,
      ),
    ).toEqual([{ type: 'text', text: '{"presets":[{"id":"standard","name":"Standard"}]}' }]);
  });
});
