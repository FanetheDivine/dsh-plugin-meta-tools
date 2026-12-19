// 配置页草稿模型测试：十四个开关的草稿、保存写操作、恢复默认、放弃与卸载。
import { describe, expect, it } from 'vitest';

import {
  type ConfigFields,
  type ConfigFormState,
  PluginConfigForm,
  ROW_ID,
  ROW_KEY,
} from '../src/client/config-form.ts';
import { TOOL_CONFIG_KEY_NAMES } from '../src/constants.ts';
import { makeConfigFormScope } from './helpers.ts';

/** 十四个开关全开。 */
const ALL_ON: ConfigFields = {
  workspace_list: true,
  workspace_create: true,
  workspace_remove: true,
  workspace_rename: true,
  session_list: true,
  session_get: true,
  session_create: true,
  session_stop: true,
  session_send: true,
  session_pin: true,
  session_archive: true,
  list_models: true,
  session_switch_model: true,
  list_presets: true,
  session_provider: '',
  session_model: '',
  session_effort: '',
  session_preset: '',
};

/** 构造表单与它读取的状态。 */
function setup(initial: { value?: Partial<ConfigFields>; user?: unknown } = {}) {
  const fake = makeConfigFormScope<ConfigFields>({
    value: { ...ALL_ON, ...initial.value },
    base: ALL_ON,
    user: initial.user,
  });
  const form = new PluginConfigForm(fake.scope);
  return { fake, form, state: () => form.inject().hooks.configForm.getSnapshot() };
}

describe('配置页常量', () => {
  it('行键与命名空间与宿主配置一致', () => {
    expect(ROW_KEY).toBe('dsh-plugin-meta-tools#dsh-plugin-meta-tools');
    expect(ROW_ID).toBe('dsh-plugin-meta-tools');
  });
});

describe('配置页草稿', () => {
  it('十四个开关默认开启，起初不脏', () => {
    const current = setup().state();
    for (const field of TOOL_CONFIG_KEY_NAMES) expect(current[field].text).toBe('true');
    expect(current.dirty).toBe(false);
    expect(current.invalid).toBe(false);
    expect(current.available).toBe(true);
  });

  it('命名空间未下发时不可用', () => {
    const fake = makeConfigFormScope<ConfigFields>({ status: 'unavailable' });
    const form = new PluginConfigForm(fake.scope);
    const current: ConfigFormState = form.inject().hooks.configForm.getSnapshot();
    expect(current.available).toBe(false);
  });

  it('关闭一个开关后草稿变脏', () => {
    const { form, state } = setup();
    form.inject().edit('session_get', 'false');
    expect(state().session_get.text).toBe('false');
    expect(state().dirty).toBe(true);
    expect(state().invalid).toBe(false);
  });

  it('模型工具开关使用独立配置键', () => {
    const { form, state } = setup();
    form.inject().edit('session_switch_model', 'false');
    expect(state().session_switch_model.text).toBe('false');
    expect(state().session_model.text).toBe('');
  });

  it('默认模型的三个字段随草稿保存与放弃', async () => {
    const { fake, form, state } = setup();
    const actions = form.inject();
    actions.edit('session_provider', 'deepseek');
    actions.edit('session_model', 'deepseek-chat');
    actions.edit('session_effort', 'high');
    expect(state().session_provider.text).toBe('deepseek');
    expect(state().session_model.text).toBe('deepseek-chat');
    expect(state().session_effort.text).toBe('high');

    await actions.save();
    expect(fake.writes[0]).toEqual(
      expect.arrayContaining([
        { op: 'set', path: ['session_provider'], value: 'deepseek' },
        { op: 'set', path: ['session_model'], value: 'deepseek-chat' },
        { op: 'set', path: ['session_effort'], value: 'high' },
      ]),
    );
    fake.publish({
      value: {
        ...ALL_ON,
        session_provider: 'deepseek',
        session_model: 'deepseek-chat',
        session_effort: 'high',
      },
    });
    actions.edit('session_model', 'other');
    actions.discard();
    expect(state().session_model.text).toBe('deepseek-chat');
  });

  it('默认预设随草稿保存与放弃', async () => {
    const { fake, form, state } = setup();
    const actions = form.inject();
    actions.edit('session_preset', 'cordis');
    expect(state().session_preset.text).toBe('cordis');

    await actions.save();
    expect(fake.writes[0]).toEqual(
      expect.arrayContaining([{ op: 'set', path: ['session_preset'], value: 'cordis' }]),
    );
    fake.publish({ value: { ...ALL_ON, session_preset: 'cordis' } });
    actions.edit('session_preset', 'ptc');
    actions.discard();
    expect(state().session_preset.text).toBe('cordis');
  });
});

describe('配置页保存', () => {
  it('保存两个开关，一次写入两个 set 操作', async () => {
    const { fake, form, state } = setup();
    const actions = form.inject();
    actions.edit('session_get', 'false');
    actions.edit('workspace_list', 'false');

    await actions.save();
    expect(fake.writes).toHaveLength(1);
    expect(fake.writes[0]).toEqual(
      expect.arrayContaining([
        { op: 'set', path: ['workspace_list'], value: false },
        { op: 'set', path: ['session_get'], value: false },
      ]),
    );
    expect(state().dirty).toBe(false);
    expect(state().failed).toBe(false);
  });

  it('恢复默认提交清除操作', async () => {
    const { fake, form, state } = setup({ user: { session_get: false } });
    const actions = form.inject();
    expect(state().session_get.overridden).toBe(true);

    actions.resetField('session_get');
    expect(state().session_get.text).toBe('true');
    expect(state().session_get.overridden).toBe(false);

    await actions.save();
    expect(fake.writes).toEqual([[{ op: 'unset', path: ['session_get'] }]]);
  });

  it('放弃草稿回到宿主值', () => {
    const { form, state } = setup();
    const actions = form.inject();
    actions.edit('session_get', 'false');
    expect(state().dirty).toBe(true);

    actions.discard();
    expect(state().dirty).toBe(false);
    expect(state().session_get.text).toBe('true');
  });

  it('只读部署不写入', async () => {
    const fake = makeConfigFormScope<ConfigFields>({ value: ALL_ON, writable: false });
    const form = new PluginConfigForm(fake.scope);
    const actions = form.inject();
    actions.edit('session_get', 'false');

    await actions.save();
    expect(fake.writes).toEqual([]);
  });

  it('宿主拒绝写入时保留草稿并标记 failed', async () => {
    const fake = makeConfigFormScope<ConfigFields>({
      value: ALL_ON,
      base: ALL_ON,
      mutateResult: false,
    });
    const form = new PluginConfigForm(fake.scope);
    const actions = form.inject();
    actions.edit('session_get', 'false');

    await actions.save();
    expect(fake.writes).toEqual([[{ op: 'set', path: ['session_get'], value: false }]]);
    const current = actions.hooks.configForm.getSnapshot();
    expect(current.failed).toBe(true);
    expect(current.dirty).toBe(true);
    expect(current.session_get.text).toBe('false');
  });
});

describe('配置页卸载', () => {
  it('卸载后宿主快照变化不再更新状态', () => {
    const { fake, form, state } = setup();
    const before = state();
    form.dispose();

    fake.publish({ value: { ...ALL_ON, session_get: false } });
    expect(state()).toBe(before);
  });
});
