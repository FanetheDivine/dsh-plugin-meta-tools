// 工作区工具测试：环境主目录读取、真实目录状态检查、幂等创建、重命名、移除顺序与错误文案。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import type { WorkspaceLike, WorkspaceRegistryLike } from '../src/types.ts';
import { buildWorkspaceTool, checkDirectoryStatus } from '../src/workspace-tools.ts';
import { makeCtx } from './helpers.ts';

/** 平台无关的绝对路径：Windows 为当前盘符下的 projects，POSIX 为 /projects。 */
const ROOT = resolve('projects');
const PATH_A = resolve(ROOT, 'a');
const PATH_B = resolve(ROOT, 'b');
const PATH_NEW = resolve(ROOT, 'new');
const PATH_X = resolve(ROOT, 'x');

/** 构造一个工作区；setTitle 会同步更新 title。 */
function makeWorkspace(overrides: Partial<WorkspaceLike> = {}): WorkspaceLike {
  const id = overrides.id ?? 'w1';
  const workspace = {
    id,
    title: '项目 A',
    defaultEnvironmentId: `env-${id}`,
    sessionIds: [] as string[],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    setTitle: vi.fn(async (title: string) => {
      workspace.title = title;
    }),
    ...overrides,
  };
  return workspace as unknown as WorkspaceLike;
}

/** 假注册表：维护工作区顺序、默认环境主目录映射与归档/固定集合。 */
function makeRegistry(workspaces: WorkspaceLike[], initialDirs: Record<string, string> = {}) {
  const envDirs = new Map<string, string>();
  for (const ws of workspaces) {
    envDirs.set(ws.defaultEnvironmentId, initialDirs[ws.defaultEnvironmentId] ?? PATH_A);
  }
  const state = {
    workspaces,
    archived: [] as string[],
    pinned: [] as string[],
    envDirs,
  };
  const mainDirectory = vi.fn((envId: string) => {
    const dir = state.envDirs.get(envId);
    if (dir === undefined) throw new Error(`Unknown environment '${envId}'`);
    return dir;
  });
  const create = vi.fn(async (path: string, title?: string) => {
    const id = `w${state.workspaces.length + 1}`;
    const envId = `env-${id}`;
    state.envDirs.set(envId, path);
    const created = makeWorkspace({
      id,
      title: title ?? basename(path),
      defaultEnvironmentId: envId,
    });
    state.workspaces.push(created);
    return created;
  });
  const remove = vi.fn(async (id: string) => {
    const index = state.workspaces.findIndex((workspace) => workspace.id === id);
    if (index < 0) return false;
    const [removed] = state.workspaces.splice(index, 1);
    if (removed !== undefined) state.envDirs.delete(removed.defaultEnvironmentId);
    return true;
  });
  const registry: WorkspaceRegistryLike = {
    list: () => state.workspaces,
    get: (id) => state.workspaces.find((workspace) => workspace.id === id),
    resolveByPath: vi.fn(async (path) =>
      state.workspaces.find(
        (workspace) => state.envDirs.get(workspace.defaultEnvironmentId) === path,
      ),
    ),
    create,
    delete: remove,
    environments: {
      mainDirectory,
    },
    get archivedSessionIds() {
      return state.archived;
    },
    get pinnedSessionIds() {
      return state.pinned;
    },
  };
  return { registry, state, create, remove, mainDirectory };
}

/** 带注册表服务的 ctx 与工具。 */
function setup(
  workspaces: WorkspaceLike[],
  initialDirs: Record<string, string> = {},
  checkDir: (dir: string) => Promise<'ok' | 'missing-dir'> = async () => 'ok',
) {
  const ctx = makeCtx();
  const { registry, state, create, remove, mainDirectory } = makeRegistry(workspaces, initialDirs);
  ctx._setService('workspaceRegistry', registry);
  const build = (name: Parameters<typeof buildWorkspaceTool>[0]) =>
    buildWorkspaceTool(name, { ctx, registry, checkDirectoryStatus: checkDir });
  return { ctx, registry, state, create, remove, mainDirectory, build };
}

/** 工具执行上下文桩。 */
const exec = { signal: new AbortController().signal } as never;

describe('checkDirectoryStatus', () => {
  it('真实目录返回 ok，删除后与普通文件返回 missing-dir', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'meta-tools-ws-'));
    const file = join(dir, 'plain.txt');
    try {
      expect(await checkDirectoryStatus(dir)).toBe('ok');
      writeFileSync(file, 'x');
      expect(await checkDirectoryStatus(file)).toBe('missing-dir');
      expect(await checkDirectoryStatus(join(dir, 'absent'))).toBe('missing-dir');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    expect(await checkDirectoryStatus(dir)).toBe('missing-dir');
  });
});

describe('workspace_list', () => {
  it('通过环境主目录返回全部工作区与会话计数', async () => {
    const first = makeWorkspace({ sessionIds: ['s1', 's2', 's3'] });
    const second = makeWorkspace({
      id: 'w2',
      title: '项目 B',
      defaultEnvironmentId: 'env-w2',
      sessionIds: ['s4'],
    });
    const { build, state } = setup(
      [first, second],
      { 'env-w1': PATH_A, 'env-w2': PATH_B },
      async (dir) => (dir === PATH_B ? 'missing-dir' : 'ok'),
    );
    state.archived = ['s1'];
    state.pinned = ['s2'];

    const value = (await build('workspace_list').execute({}, exec)) as {
      count: number;
      workspaces: Array<Record<string, unknown>>;
    };
    expect(value.count).toBe(2);
    expect(value.workspaces[0]).toMatchObject({
      id: 'w1',
      title: '项目 A',
      path: PATH_A,
      sessionCount: 3,
      archivedSessionCount: 1,
      pinnedSessionCount: 1,
      status: 'ok',
    });
    expect(value.workspaces[1]).toMatchObject({
      id: 'w2',
      path: PATH_B,
      status: 'missing-dir',
      sessionCount: 1,
    });
  });

  it('渲染数量、明细与目录缺失', async () => {
    const { build } = setup(
      [makeWorkspace({ sessionIds: ['s1', 's2'] })],
      { 'env-w1': PATH_A },
      async () => 'missing-dir',
    );
    const tool = build('workspace_list');
    const value = await tool.execute({}, exec);
    const [block] = tool.output.render({}, value as never);
    const text = (block as { text: string }).text;
    expect(text).toContain('1 workspace');
    expect(text).toContain(`项目 A — ${PATH_A}`);
    expect(text).toContain('2 session(s)');
    expect(text).toContain('directory missing');
  });
});

describe('workspace_create', () => {
  it('目录已注册时返回 created=false 且不调用 create', async () => {
    const { build, create } = setup([makeWorkspace()], { 'env-w1': PATH_A });
    const tool = build('workspace_create');
    const value = (await tool.execute({ path: PATH_A }, exec)) as Record<string, unknown>;
    expect(value.created).toBe(false);
    expect(value.note).toContain('already registered');
    expect(create).not.toHaveBeenCalled();
    const [block] = tool.output.render({}, value as never);
    expect((block as { text: string }).text).toContain('workspace already registered');
  });

  it('新目录注册并返回 created=true', async () => {
    const { build, create, state } = setup([]);
    const tool = build('workspace_create');
    const value = (await tool.execute({ path: PATH_NEW, title: 'New' }, exec)) as Record<
      string,
      unknown
    >;
    expect(value.created).toBe(true);
    expect(create).toHaveBeenCalledWith(PATH_NEW, 'New');
    expect(state.workspaces).toHaveLength(1);
    expect((value.workspace as { path: string }).path).toBe(PATH_NEW);
    const [block] = tool.output.render({}, value as never);
    expect((block as { text: string }).text).toContain('workspace created: New');
  });

  it('相对路径与空路径报参数错误', async () => {
    const { build } = setup([]);
    const tool = build('workspace_create');
    await expect(tool.execute({ path: 'relative' }, exec)).rejects.toThrow(
      'path must be an absolute path of an existing directory',
    );
    await expect(tool.execute({ path: '   ' }, exec)).rejects.toThrow(
      'path must be an absolute path of an existing directory',
    );
  });

  it('注册失败时带路径与原因', async () => {
    const { ctx, registry, build } = setup([]);
    registry.resolveByPath = vi.fn(async () => {
      throw new Error('disk offline');
    });
    const tool = build('workspace_create');
    await expect(tool.execute({ path: PATH_X }, exec)).rejects.toThrow(
      `Could not register '${PATH_X}' as a workspace: disk offline`,
    );
    expect(ctx).toBeDefined();
  });
});

describe('workspace_rename', () => {
  it('修改标题并返回新视图', async () => {
    const workspace = makeWorkspace();
    const { build } = setup([workspace], { 'env-w1': PATH_A });
    const value = (await build('workspace_rename').execute(
      { workspace_id: 'w1', title: '新标题' },
      exec,
    )) as { workspace: { title: string; path: string } };
    expect(workspace.setTitle).toHaveBeenCalledWith('新标题');
    expect(value.workspace.title).toBe('新标题');
    expect(value.workspace.path).toBe(PATH_A);
  });

  it('未知 id 与空标题报错', async () => {
    const { build } = setup([makeWorkspace()], { 'env-w1': PATH_A });
    await expect(
      build('workspace_rename').execute({ workspace_id: 'nope', title: 'x' }, exec),
    ).rejects.toThrow("No workspace with id 'nope'");
    await expect(
      build('workspace_rename').execute({ workspace_id: 'w1', title: '  ' }, exec),
    ).rejects.toThrow('title must not be empty');
  });
});

describe('workspace_remove', () => {
  it('在删除环境前读取主目录并移除注册', async () => {
    const { build, remove, mainDirectory, state } = setup([makeWorkspace()], { 'env-w1': PATH_A });
    const tool = build('workspace_remove');
    const value = (await tool.execute({ workspace_id: 'w1' }, exec)) as Record<string, unknown>;
    expect(mainDirectory).toHaveBeenCalledWith('env-w1');
    expect(remove).toHaveBeenCalledWith('w1');
    expect(mainDirectory.mock.invocationCallOrder[0]).toBeLessThan(
      remove.mock.invocationCallOrder[0],
    );
    expect(state.workspaces).toHaveLength(0);
    expect(value).toEqual({ removed: true, removedId: 'w1', path: PATH_A });
    const [block] = tool.output.render({}, value as never);
    expect((block as { text: string }).text).toContain('removed workspace w1');
  });

  it('未知 id 报错', async () => {
    const { build } = setup([]);
    await expect(build('workspace_remove').execute({ workspace_id: 'nope' }, exec)).rejects.toThrow(
      "No workspace with id 'nope'",
    );
  });
});
