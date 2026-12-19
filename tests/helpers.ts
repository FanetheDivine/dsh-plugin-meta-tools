// 单元测试公共设施：最小可编程后端 ctx 桩、热重载引用与配置表单 scope 桩。
import type {
  SettingsFormPathOp,
  SettingsFormScope,
  SettingsFormScopeSnapshot,
} from '@deepseek-ai/dsh-client-ui-primitives/client';

import type { Context } from '../src/types.ts';

/**
 * 可编程后端 ctx 模拟：记录 tools.register / ctx.on / logger 调用与可选服务注册，
 * 供后端纯逻辑与 apply 接线测试断言。
 */
export function makeCtx() {
  const onCallbacks = new Map<string, ((...args: unknown[]) => unknown)[]>();
  const registeredTools: unknown[] = [];
  const activeTools = new Set<unknown>();
  const effectDisposers: Array<() => void> = [];
  /** 宿主服务注册表：`get` 与 `inject` 从它读取。 */
  const services = new Map<string, unknown>();
  /** 已登记或已激活的 inject 回调。 */
  const injectRequests: Array<{
    names: string[];
    callback: (scoped: Context) => unknown;
    active: boolean;
  }> = [];
  const loggerCalls: Array<{ level: 'debug' | 'info' | 'warn'; args: unknown[] }> = [];
  const logger = {
    debug: (...args: unknown[]) => {
      loggerCalls.push({ level: 'debug', args });
    },
    info: (...args: unknown[]) => {
      loggerCalls.push({ level: 'info', args });
    },
    warn: (...args: unknown[]) => {
      loggerCalls.push({ level: 'warn', args });
    },
  };
  /** 激活一个等待服务的回调。 */
  const activate = (request: {
    names: string[];
    callback: (scoped: Context) => unknown;
    active: boolean;
  }): void => {
    if (request.active) return;
    if (!request.names.every((name) => services.has(name))) return;
    request.active = true;
    request.callback(ctx as unknown as Context);
  };

  const ctx = {
    logger,
    tools: {
      register: (def: unknown) => {
        registeredTools.push(def);
        activeTools.add(def);
        return () => {
          activeTools.delete(def);
        };
      },
    },
    effect(fn: () => unknown) {
      const disposer = fn();
      if (typeof disposer === 'function') {
        const clean = disposer as () => void;
        effectDisposers.push(clean);
        return () => {
          const index = effectDisposers.indexOf(clean);
          if (index >= 0) {
            effectDisposers.splice(index, 1);
            clean();
          }
          return true;
        };
      }
      return () => true;
    },
    on(type: string, fn: (...args: unknown[]) => unknown) {
      let list = onCallbacks.get(type);
      if (!list) {
        list = [];
        onCallbacks.set(type, list);
      }
      list.push(fn);
      return () => {
        const current = onCallbacks.get(type);
        if (!current) return false;
        const index = current.indexOf(fn);
        if (index < 0) return false;
        current.splice(index, 1);
        return true;
      };
    },
    /** 读取宿主服务，未提供时返回 undefined。 */
    get(name: string) {
      return services.get(name);
    },
    /** 登记一个等待服务的回调：所需服务全部可用时立即执行。 */
    inject(names: string[], callback: (scoped: Context) => unknown) {
      const request = { names, callback, active: false };
      injectRequests.push(request);
      activate(request);
      return () => {
        request.active = false;
      };
    },
    _onCallbacks: onCallbacks,
    _registeredTools: registeredTools,
    _activeTools: activeTools,
    _services: services,
    _injectRequests: injectRequests,
    /** 提供一个宿主服务；等待该服务的 inject 回调随后激活。 */
    _setService: (name: string, value: unknown) => {
      services.set(name, value);
      for (const request of injectRequests) {
        if (request.names.includes(name)) activate(request);
      }
    },
    /** 移除一个宿主服务。 */
    _unsetService: (name: string) => {
      services.delete(name);
    },
    /** 当前注册且未释放的工具名。 */
    _activeToolNames: () => [...activeTools].map((tool) => (tool as { name: string }).name),
    /** 触发某事件的全部监听。 */
    _emit: (type: string, ...args: unknown[]) => {
      for (const fn of [...(onCallbacks.get(type) ?? [])]) fn(...args);
    },
    /** 模拟插件卸载：按逆序执行全部 effect 清理函数。 */
    _dispose: () => {
      for (const fn of effectDisposers.splice(0).reverse()) fn();
    },
    _loggerCalls: loggerCalls,
  };
  return ctx as unknown as Context & {
    _onCallbacks: Map<string, ((...args: unknown[]) => unknown)[]>;
    _registeredTools: Array<{ name?: string; description?: string }>;
    _activeTools: Set<{ name?: string; description?: string }>;
    _services: Map<string, unknown>;
    _injectRequests: Array<{ names: string[]; active: boolean }>;
    _setService: (name: string, value: unknown) => void;
    _unsetService: (name: string) => void;
    _activeToolNames: () => string[];
    _emit: (type: string, ...args: unknown[]) => void;
    _dispose: () => void;
    _loggerCalls: Array<{ level: 'debug' | 'info' | 'warn'; args: unknown[] }>;
  };
}

/** 热重载引用：`.get()` 读取实时值，`set` 模拟宿主写入新值。 */
export interface FakeVolatile<T> {
  get(): T;
  set(value: T): void;
}

/** 构造一个热重载引用。 */
export function volatile<T>(initial: T): FakeVolatile<T> {
  let value = initial;
  return {
    get: () => value,
    set: (next) => {
      value = next;
    },
  };
}

/** 宿主配置表单的假实现：可写入快照、记录写操作并控制提交结果。 */
export interface FakeConfigFormScope<T> {
  scope: SettingsFormScope<T>;
  /** 每次 `mutate` 提交的写操作。 */
  writes: SettingsFormPathOp[][];
  /** 替换宿主快照并通知订阅者。 */
  publish(next?: Partial<SettingsFormScopeSnapshot<T>>): void;
  /** 当前的订阅者数量。 */
  subscriberCount(): number;
}

/**
 * 构造一个宿主配置表单。
 * @param initial - 初始快照字段，`status` 默认 `ready`、`writable` 默认 `true`、`mutateResult` 默认 `true`。
 */
export function makeConfigFormScope<T>(initial: {
  value?: T | undefined;
  base?: unknown;
  user?: unknown;
  status?: 'loading' | 'ready' | 'unavailable';
  writable?: boolean;
  revision?: number | undefined;
  mutateResult?: boolean;
}): FakeConfigFormScope<T> {
  let snapshot: SettingsFormScopeSnapshot<T> = {
    status: initial.status ?? 'ready',
    value: initial.value,
    base: initial.base,
    user: initial.user,
    writable: initial.writable ?? true,
    revision: initial.revision ?? 1,
  };
  const listeners = new Set<() => void>();
  const writes: SettingsFormPathOp[][] = [];
  const mutateResult = initial.mutateResult ?? true;
  return {
    scope: {
      getSnapshot: () => snapshot,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      mutate: async (ops) => {
        writes.push([...ops]);
        return mutateResult;
      },
    },
    writes,
    publish: (next) => {
      snapshot = { ...snapshot, ...next };
      for (const listener of listeners) listener();
    },
    subscriberCount: () => listeners.size,
  };
}
