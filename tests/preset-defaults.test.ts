// 预设目录测试：名册过滤、草稿回显、选择写入、失败与降级状态。
import type { Context } from '@deepseek-ai/cordis';
import { describe, expect, it, vi } from 'vitest';

import { type ConfigFields, PluginConfigForm } from '../src/client/config-form.ts';
import { PresetDefaults, type PresetRemoteLike } from '../src/client/preset-defaults.ts';
import { DEFAULT_CONFIG } from '../src/config.ts';
import { makeConfigFormScope } from './helpers.ts';

/** 构造最小预设目录上下文（仅含 connection/reset 事件订阅）。 */
function makePresetHost() {
  const listeners: Array<() => void> = [];
  const ctx = {
    on: (_event: string, listener: () => void) => {
      listeners.push(listener);
      return () => {
        const idx = listeners.indexOf(listener);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    },
  } as unknown as Context;
  return {
    ctx,
    emitReset: () => {
      for (const fn of [...listeners]) fn();
    },
    listenerCount: () => listeners.length,
  };
}

/** 构造配置页表单与预设目录。 */
function setup() {
  const host = makePresetHost();
  const list = vi.fn<PresetRemoteLike['list']>(async () => ({
    ok: true,
    value: {
      presets: [
        { id: 'standard', name: 'Standard', isDefault: true },
        { id: 'cordis', name: 'Creator' },
      ],
    },
  }));
  const scope = makeConfigFormScope<ConfigFields>({ value: { ...DEFAULT_CONFIG } });
  const form = new PluginConfigForm(scope.scope);
  const actions = form.inject();
  const defaults = new PresetDefaults(host.ctx, actions.hooks.configForm, actions.edit, { list });
  return { host, scope, form, actions, defaults, presets: list };
}

describe('预设目录', () => {
  it('读取名册并过滤损坏的预设', async () => {
    const { defaults, presets } = setup();
    presets.mockResolvedValue({
      ok: true,
      value: {
        presets: [
          { id: 'standard', name: 'Standard', isDefault: true },
          { id: 'broken', name: 'Broken', broken: 'missing plugin' },
        ],
      },
    });
    await defaults.load();

    const state = defaults.inject().hooks.presetDefaults.getSnapshot();
    expect(state.status).toBe('ready');
    expect(state.rows).toEqual([{ id: 'standard', name: 'Standard', isDefault: true }]);
  });

  it('没有预设服务时进入 noService，晚到 attach 后读取名册', async () => {
    const host = makePresetHost();
    const scope = makeConfigFormScope<ConfigFields>({ value: { ...DEFAULT_CONFIG } });
    const form = new PluginConfigForm(scope.scope);
    const actions = form.inject();
    const defaults = new PresetDefaults(host.ctx, actions.hooks.configForm, actions.edit);
    await defaults.load();
    expect(defaults.inject().hooks.presetDefaults.getSnapshot().status).toBe('noService');

    defaults.attach({
      list: async () => ({ ok: true, value: { presets: [{ id: 'standard', name: 'Standard' }] } }),
    });
    await vi.waitFor(() => {
      expect(defaults.inject().hooks.presetDefaults.getSnapshot().status).toBe('ready');
    });
  });

  it('调用不可用时按无服务处理', async () => {
    const { defaults, presets } = setup();
    presets.mockResolvedValue({
      ok: false,
      error: { code: 'gateway/invocation-unavailable', message: 'not mounted' },
    });
    await defaults.load();

    expect(defaults.inject().hooks.presetDefaults.getSnapshot().status).toBe('noService');
  });

  it('读取失败时保留错误信息', async () => {
    const { defaults, presets } = setup();
    presets.mockRejectedValue(new Error('roster offline'));
    await defaults.load();

    const state = defaults.inject().hooks.presetDefaults.getSnapshot();
    expect(state.status).toBe('error');
    expect(state.error).toBe('roster offline');
  });

  it('读取失败后可重试成功', async () => {
    const { defaults, presets } = setup();
    presets.mockRejectedValueOnce(new Error('offline'));
    await defaults.load();
    expect(defaults.inject().hooks.presetDefaults.getSnapshot().status).toBe('error');

    presets.mockResolvedValue({ ok: true, value: { presets: [{ id: 'standard' }] } });
    await defaults.load();

    const state = defaults.inject().hooks.presetDefaults.getSnapshot();
    expect(state.status).toBe('ready');
    expect(state.rows).toHaveLength(1);
  });

  it('选择空值回到跟随宿主默认', async () => {
    const { actions, defaults } = setup();
    await defaults.load();
    defaults.inject().select('standard');
    defaults.inject().select('');

    expect(actions.hooks.configForm.getSnapshot().session_preset.text).toBe('');
  });

  it('选择写入配置草稿并去除首尾空白', async () => {
    const { actions, defaults } = setup();
    await defaults.load();
    defaults.inject().select('cordis');
    expect(actions.hooks.configForm.getSnapshot().session_preset.text).toBe('cordis');

    actions.edit('session_preset', '  cordis  ');
    expect(defaults.inject().hooks.presetDefaults.getSnapshot().current).toBe('cordis');
  });

  it('连接重置时强制刷新名册，卸载后释放事件订阅', async () => {
    const { host, defaults, presets } = setup();
    await defaults.load();
    expect(presets).toHaveBeenCalledTimes(1);

    host.emitReset();
    await vi.waitFor(() => {
      expect(presets).toHaveBeenCalledTimes(2);
    });

    defaults.dispose();
    expect(host.listenerCount()).toBe(0);
  });
});
