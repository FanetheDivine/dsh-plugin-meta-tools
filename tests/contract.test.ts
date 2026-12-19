// 工具契约与无损 JSON 声明测试：十四个工具的名称、必填项、参数类型、DSH 归属、禁 profile 边界与宿主可克隆无损 JSON 校验。
import { describe, expect, it } from 'vitest';
import { TOOL_NAMES } from '../src/constants.ts';
import { apply } from '../src/index.ts';
import { buildListModelsTool, buildSessionModelTool } from '../src/model-tools.ts';
import { buildListPresetsTool } from '../src/preset-tools.ts';
import { buildSessionLogTool } from '../src/session-log.ts';
import {
  buildSessionArchiveTool,
  buildSessionCreateTool,
  buildSessionPinTool,
  buildSessionSendTool,
  buildSessionStopTool,
} from '../src/session-ops.ts';
import { buildSessionTool } from '../src/session-tools.ts';
import type {
  SessionControllerLike,
  SessionQueryLike,
  WorkspaceRegistryLike,
} from '../src/types.ts';
import { buildWorkspaceTool } from '../src/workspace-tools.ts';
import { makeCtx } from './helpers.ts';
import { assertLosslessJson } from './support/lossless-json.ts';

/** 每个工具编译后的必填参数。 */
const REQUIRED: Record<string, string[] | undefined> = {
  workspace_list: undefined,
  workspace_create: ['path'],
  workspace_remove: ['workspace_id'],
  workspace_rename: ['workspace_id', 'title'],
  session_list: undefined,
  session_get: ['session_id'],
  session_create: undefined,
  session_stop: ['session_id'],
  session_send: ['session_id', 'text'],
  session_pin: ['session_id'],
  session_archive: ['session_id'],
  list_models: undefined,
  session_model: ['provider', 'model'],
  list_presets: undefined,
};

/** 构造十四个工具定义。 */
function definitions() {
  const ctx = makeCtx();
  const registry = {} as WorkspaceRegistryLike;
  const sessionQuery = {} as SessionQueryLike;
  const sessionController = {} as SessionControllerLike;
  return {
    workspace_list: buildWorkspaceTool('workspace_list', { ctx, registry }),
    workspace_create: buildWorkspaceTool('workspace_create', { ctx, registry }),
    workspace_remove: buildWorkspaceTool('workspace_remove', { ctx, registry }),
    workspace_rename: buildWorkspaceTool('workspace_rename', { ctx, registry }),
    session_list: buildSessionTool('session_list', { ctx, sessionQuery }),
    session_get: buildSessionLogTool({ ctx, sessionQuery }),
    session_create: buildSessionCreateTool({ sessionController }),
    session_stop: buildSessionStopTool({ sessionController }),
    session_send: buildSessionSendTool({ sessionController }),
    session_pin: buildSessionPinTool({ registry }),
    session_archive: buildSessionArchiveTool({ registry }),
    list_models: buildListModelsTool({ ctx }),
    session_model: buildSessionModelTool({ ctx, sessionController }),
    list_presets: buildListPresetsTool({ ctx }),
  };
}

/** 取一个参数的编译结果。 */
function property(tool: { parameters: Record<string, unknown> }, key: string) {
  const properties = (tool.parameters as { properties?: Record<string, Record<string, unknown>> })
    .properties;
  return properties?.[key];
}

describe('工具契约', () => {
  it('覆盖全部十四个工具的名称、非空说明与输出 schema', () => {
    const tools = definitions();
    expect(Object.keys(tools)).toEqual([...TOOL_NAMES]);
    for (const [name, tool] of Object.entries(tools)) {
      expect(tool.name).toBe(name);
      expect(typeof tool.description).toBe('string');
      expect(tool.description.trim()).not.toBe('');
      expect(tool.output.schema).toEqual({});
    }
  });

  it('参数根对象与必填项一致', () => {
    for (const [name, tool] of Object.entries(definitions())) {
      const parameters = tool.parameters as {
        type: string;
        properties: Record<string, unknown>;
        required?: string[];
      };
      expect(parameters.type).toBe('object');
      expect(parameters.required).toEqual(REQUIRED[name]);
      if (name === 'workspace_list' || name === 'list_models' || name === 'list_presets') {
        expect(parameters.properties).toEqual({});
      }
    }
  });

  it('关键参数类型与字段边界一致', () => {
    const tools = definitions();
    expect(property(tools.workspace_create, 'path')).toMatchObject({ type: 'string' });
    expect(property(tools.session_list, 'session_id')).toMatchObject({ type: 'string' });
    expect(property(tools.session_list, 'title')).toMatchObject({ type: 'string' });
    expect(property(tools.session_list, 'limit')).toMatchObject({ type: 'integer' });
    expect(property(tools.session_get, 'session_id')).toMatchObject({ type: 'string' });
    expect(property(tools.session_create, 'cwd')).toMatchObject({ type: 'string' });
    expect(property(tools.session_create, 'agent_preset')).toMatchObject({ type: 'string' });
    expect(property(tools.session_create, 'provider')).toMatchObject({ type: 'string' });
    expect(property(tools.session_create, 'model')).toMatchObject({ type: 'string' });
    expect(property(tools.session_create, 'effort')).toMatchObject({ type: 'string' });
    expect(property(tools.session_send, 'mode')).toBeUndefined();
    expect(
      Object.keys(
        (tools.session_send.parameters as { properties: Record<string, unknown> }).properties,
      ),
    ).toEqual(['session_id', 'text']);
    expect(property(tools.session_send, 'text')).toMatchObject({ type: 'string' });
    expect(property(tools.session_archive, 'stop_activity')).toMatchObject({ type: 'boolean' });
    expect(property(tools.session_pin, 'remove')).toMatchObject({ type: 'boolean' });
  });

  it('描述标明 DSH 归属且不含 profile 泄漏', () => {
    for (const [name, tool] of Object.entries(definitions())) {
      expect(tool.description).toContain('DSH');
      expect(tool.description).toContain('DeepSeek Harness');
      const object = name.startsWith('workspace_') ? 'workspace' : 'session';
      expect(tool.description).toContain(`DSH (DeepSeek Harness) ${object}`);
      expect(tool.description.toLowerCase()).not.toContain('profile');
      const properties = (tool.parameters as { properties?: Record<string, unknown> }).properties;
      for (const parameter of Object.values(properties ?? {})) {
        expect(JSON.stringify(parameter).toLowerCase()).not.toContain('profile');
      }
    }
  });

  it('渲染只返回 text 内容块', () => {
    const tools = definitions();
    const rendered = tools.workspace_list.output.render({}, { count: 0, workspaces: [] });
    expect(rendered).toEqual([{ type: 'text', text: '0 workspaces' }]);
  });
});

describe('已注册工具参数的无损 JSON 校验', () => {
  it('apply 注册的全部十四个工具 parameters 均通过无损 JSON 校验且不含 $schema 与 ~standard', () => {
    const ctx = makeCtx();
    ctx._setService('workspaceRegistry', {});
    ctx._setService('sessionQuery', {});
    ctx._setService('sessionController', {});
    apply(ctx, {});

    expect(ctx._registeredTools).toHaveLength(TOOL_NAMES.length);
    for (const tool of ctx._registeredTools as Array<{
      name?: string;
      parameters?: Record<string, unknown>;
    }>) {
      expect(tool.parameters).toBeDefined();
      const params = tool.parameters as Record<string, unknown>;
      expect(() => assertLosslessJson(params)).not.toThrow();
      expect(Object.hasOwn(params, '$schema')).toBe(false);
      expect(Object.hasOwn(params, '~standard')).toBe(false);
    }
  });
});

describe('assertLosslessJson 边界', () => {
  it('通过时返回深拷贝，修改副本不影响原始对象', () => {
    const source = { type: 'object', properties: { text: { type: 'string' } } };
    const copy = assertLosslessJson(source) as typeof source;
    expect(copy).toEqual(source);
    expect(copy).not.toBe(source);
    copy.properties.text.type = 'number';
    expect(source.properties.text.type).toBe('string');
  });

  it('拒绝不可枚举键、符号键、NaN/-0/Infinity、循环引用、类实例与稀疏数组', () => {
    const nonEnum = { type: 'object' };
    Object.defineProperty(nonEnum, 'hidden', { value: 1, enumerable: false });
    expect(() => assertLosslessJson(nonEnum)).toThrow(/hidden/);
    expect(() => assertLosslessJson({ [Symbol('k')]: 1 })).toThrow(/符号键/);
    expect(() => assertLosslessJson({ v: Number.NaN })).toThrow(/有限数字/);
    expect(() => assertLosslessJson({ v: Number.POSITIVE_INFINITY })).toThrow(/有限数字/);
    expect(() => assertLosslessJson({ v: -0 })).toThrow(/有限数字/);

    const cyclic: Record<string, unknown> = { type: 'object' };
    cyclic.self = cyclic;
    expect(() => assertLosslessJson(cyclic)).toThrow(/循环引用/);

    class Custom {
      type = 'object';
    }
    expect(() => assertLosslessJson(new Custom())).toThrow(/原型/);

    // biome-ignore lint/suspicious/noSparseArray: 测试稀疏数组拒绝边界
    expect(() => assertLosslessJson([1, , 3])).toThrow(/连续下标/);
  });

  it('接受 null、布尔、字符串与有限数字', () => {
    expect(assertLosslessJson(null)).toBeNull();
    expect(assertLosslessJson(true)).toBe(true);
    expect(assertLosslessJson('x')).toBe('x');
    expect(assertLosslessJson(0)).toBe(0);
  });
});
