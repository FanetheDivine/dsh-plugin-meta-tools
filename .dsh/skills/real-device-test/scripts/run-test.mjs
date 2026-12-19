// 实机测试后端驱动：在隔离真实宿主中加载已安装的元工具插件与 mock provider，逐条运行用例。
// 用法：在隔离 profile 目录运行 node run-test.mjs；RDT_KEEPALIVE=1 时结束后保留运行时。
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_DSH_PKG 必填（由 setup-env.sh --export 导出）。
// 结果写入 results.json，全部通过时退出码为 0。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { plain, TOOL_NAME } from './mock-provider.mjs';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const REPO = process.env.RDT_REPO;
const WORKSPACE = process.env.RDT_WORKSPACE;
const DSH_HOME = process.env.DSH_HOME;
const dshPkg = process.env.RDT_DSH_PKG;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径（禁止使用用户 ~/.dsh）');
if (!dshPkg) throw new Error('RDT_DSH_PKG 必填：隔离宿主 package.json 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

const userDsh = normalizePath(join(homedir(), '.dsh'));
const repoNorm = normalizePath(REPO);
const wsNorm = normalizePath(WORKSPACE);
const homeNorm = normalizePath(DSH_HOME);
if (overlaps(homeNorm, userDsh)) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户目录 (${userDsh}) 重叠`);
}
if (overlaps(wsNorm, repoNorm)) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const repoManifest = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
const PLUGIN = repoManifest.name;
const lockedDshVersions = new Set();
for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
  for (const [dep, ver] of Object.entries(repoManifest[field] ?? {})) {
    if (dep.startsWith('@deepseek-ai/dsh-')) lockedDshVersions.add(String(ver));
  }
}
const expectedDshVersion = [...lockedDshVersions][0];
const actualDshVersion = JSON.parse(readFileSync(dshPkg, 'utf8')).version;

// 清理上一轮残留，固定的 sessionId 会与落盘会话冲突
for (const f of ['test-sessions', 'requests.jsonl', 'results.json', 'fatal.txt'])
  rmSync(join(root, f), { recursive: true, force: true });

const require = createRequire(dshPkg);
const { createUserMessage } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-llm')));
const { createLaunchEnvironmentSnapshot } = await import(
  pathToFileURL(require.resolve('@deepseek-ai/dsh-launch-environment'))
);
const { runProfile } = await loadRunProfile(join(dirname(dshPkg), 'lib'));

/** 加载宿主的 runProfile。新版宿主提供 lib/profile-boot.js，旧版只有带 hash 的 profile-boot-*.js。 */
async function loadRunProfile(libDir) {
  const files = readdirSync(libDir)
    .filter((f) => /^profile-boot.*\.js$/.test(f))
    .sort((a, b) => a.length - b.length);
  for (const f of files) {
    const mod = await import(pathToFileURL(join(libDir, f)));
    if (typeof mod.runProfile === 'function') return mod;
  }
  throw new Error(`${libDir} 中找不到 runProfile`);
}

process.env.DSH_PROFILE = process.env.RDT_PROFILE ?? basename(root);
process.env.DSH_PROFILE_DIR = root;
process.env.DSH_TELEMETRY_DISABLED = '1';
const runtime = await runProfile({
  profile: process.env.DSH_PROFILE,
  environment: createLaunchEnvironmentSnapshot([{ source: 'process', values: process.env }]),
  patchFiles: [],
  args: ['--no-open', '--port', '0'],
});
const app = runtime.ctx;
const adapter = app.get('rdtMock');
const entry = [...app.loader.entries()].find((e) => e.options.name === PLUGIN);
const results = [];
const handles = [];

/** cordis fiber 状态：2 为已激活，3 为 apply 抛错。 */
const FIBER_ACTIVE = 2;
const FIBER_FAILED = 3;

/** 全部 14 个元工具名称。 */
const ALL_META_TOOLS = [
  'workspace_list',
  'workspace_create',
  'workspace_remove',
  'workspace_rename',
  'session_list',
  'session_get',
  'session_create',
  'session_stop',
  'session_send',
  'session_pin',
  'session_archive',
  'list_models',
  'session_model',
  'list_presets',
];

/** 热更新插件配置并等待插件重新激活。 */
async function config(patch = {}) {
  await entry.update({ config: patch });
  await app.loader.await();
}

/** 用 mock 模型在独立隔离工作区创建会话。 */
async function create(id) {
  const h = await app.agents.create({
    sessionId: id,
    meta: { cwd: WORKSPACE },
    agentOptions: { provider: 'mock', model: 'mock-model' },
  });
  handles.push(h);
  return h.agent;
}

/** 发送一条用户消息并等待本轮结束，返回本轮的模型请求。 */
async function turn(agent, text, timeout = 20000) {
  const n = adapter.calls.length;
  agent.followup(
    createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }),
  );
  let timer;
  try {
    await Promise.race([
      agent.whenIdle(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`TEST_TIMEOUT ${agent.session.id}`)), timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  const calls = adapter.calls.slice(n);
  assert(
    calls.every((c) => c.provider === 'mock'),
    '出现了发往真实模型的请求',
  );
  return calls;
}

/** 会话事件列表。新版宿主提供 snapshotEvents()，旧版只有 events 属性。 */
const events = (agent) =>
  typeof agent.session.snapshotEvents === 'function'
    ? agent.session.snapshotEvents()
    : agent.session.events;

/** 会话事件中指定类型的事件。 */
const typed = (agent, type) => events(agent).filter((e) => e.type === type);
/** 工具结果的文本。 */
const toolResults = (agent) => typed(agent, 'tool/result').map((e) => plain([e.data.message]));
/** 请求中是否携带目标工具。 */
const hasTool = (call, name = TOOL_NAME) => (call.tools ?? []).some((t) => t.name === name);

/** 运行一条用例并记录结果。 */
async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, status: 'PASS', detail });
    console.log('PASS', label, JSON.stringify(detail ?? {}));
  } catch (e) {
    results.push({ label, status: 'FAIL', error: e?.stack ?? String(e) });
    console.error('FAIL', label, e?.stack ?? e);
  }
}

try {
  await check('A1 隔离环境、版本对齐、14 个元工具装载与仓库 dist 一致', async () => {
    assert.equal(lockedDshVersions.size, 1, 'package.json 中 @deepseek-ai/dsh-* 版本必须唯一');
    assert.equal(actualDshVersion, expectedDshVersion, '隔离宿主版本与插件锁定版本不一致');
    assert(adapter, 'mock provider 未加载');
    assert(entry, `loader 中找不到 ${PLUGIN}`);
    assert.equal(entry.fiber.state, FIBER_ACTIVE, '插件未激活');
    const providers = await app.llm.listProviders();
    assert(
      providers.some((p) => p.id === 'mock'),
      'provider 列表缺少 mock',
    );
    const installed = join(root, 'node_modules', PLUGIN);
    const version = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
    assert.equal(version(installed), version(REPO), '加载的版本与仓库不一致');
    const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 12);
    const sha = hash(join(installed, 'dist', 'index.mjs'));
    assert.equal(sha, hash(join(REPO, 'dist', 'index.mjs')), '加载产物与仓库 dist 不一致');
    for (const toolName of ALL_META_TOOLS) {
      assert(app.tools.get(toolName), `工具未在宿主注册：${toolName}`);
    }
    return {
      dshVersion: actualDshVersion,
      version: version(installed),
      sha,
      tools: ALL_META_TOOLS.length,
    };
  });
  if (results.at(-1)?.status !== 'PASS') throw new Error('装载失败，中止后续用例');

  await check('B1 模型调用 workspace_list 并返回隔离测试工作区', async () => {
    await config({});
    const a = await create('rdt-ws-list');
    const calls = await turn(a, 'META_CASE:list');
    assert(hasTool(calls[0], 'workspace_list'), '首个请求未携带 workspace_list');
    assert.equal(calls.length, 2, '应为工具调用与最终回复两次请求');
    const out = toolResults(a);
    assert.equal(out.length, 1);
    assert(out[0].includes(basename(WORKSPACE)), `工作区结果未包含隔离工作区：${out[0]}`);
    return { toolResult: out[0] };
  });

  await check('B2 开关热重载不重启：关闭与恢复 workspace_list', async () => {
    const uid = entry.fiber?.uid;
    assert(uid, '插件未激活');

    await config({ workspace_list: false });
    assert.equal(entry.fiber.state, FIBER_ACTIVE);
    assert.equal(entry.fiber?.uid, uid, 'volatile 开关更新不应重新挂载插件');
    assert.equal(app.tools.get('workspace_list'), undefined, '关闭后 workspace_list 仍注册');

    const offSession = await create('rdt-ws-off');
    const offCalls = await turn(offSession, 'META_CASE:off');
    assert(!offCalls.some((c) => hasTool(c, 'workspace_list')), '停用后请求仍携带 workspace_list');

    await config({ workspace_list: true });
    assert.equal(entry.fiber?.uid, uid, '重新开启工具时插件被重新挂载');
    assert(app.tools.get('workspace_list'), '恢复后 workspace_list 未重新注册');

    const onSession = await create('rdt-ws-on');
    await turn(onSession, 'META_CASE:back');
    assert.equal(toolResults(onSession).length, 1);
    return { uid, restored: true };
  });

  await check('B3 未知配置键使插件加载失败，恢复后重新激活', async () => {
    let rejected = false;
    try {
      await config({ unknownKey: 1 });
    } catch (e) {
      rejected = true;
      assert.match(String(e), /unknown config key/, `错误信息应指出未知键：${e}`);
    }
    if (!rejected) assert.equal(entry.fiber.state, FIBER_FAILED, '未知键时插件应处于加载失败状态');
    const a = await create('rdt-bad-config');
    const calls = await turn(a, 'META_CASE:bad');
    assert(!calls.some((c) => hasTool(c, 'workspace_list')), '加载失败时请求仍携带 workspace_list');
    await config({});
    assert.equal(entry.fiber.state, FIBER_ACTIVE, '恢复配置后插件应重新激活');
    return { rejectedAtUpdate: rejected, recovered: true };
  });

  await check(
    'B4 真实宿主服务链路：list_models、list_presets、session_create、session_get 与 session_archive',
    async () => {
      const caller = await create('rdt-host-caller');
      const exec = {
        signal: new AbortController().signal,
        agent: caller,
      };
      const modelsResult = await app.tools.get('list_models').execute({}, exec);
      assert(
        modelsResult.providers.some((p) => p.provider === 'mock'),
        'list_models 应返回 mock provider',
      );

      const presetsResult = await app.tools.get('list_presets').execute({}, exec);
      assert(Array.isArray(presetsResult.presets), 'list_presets 应返回 presets 数组');

      const created = await app.tools
        .get('session_create')
        .execute({ cwd: WORKSPACE, title: 'rdt-created' }, exec);
      assert(created.sessionId, 'session_create 应返回 sessionId');

      const listed = await app.tools
        .get('session_list')
        .execute({ session_id: created.sessionId }, exec);
      assert.equal(listed.sessions.length, 1, 'session_list 应能查到新建会话');

      const exported = await app.tools
        .get('session_get')
        .execute({ session_id: created.sessionId }, exec);
      assert(existsSync(exported.main), `导出的主会话日志不存在：${exported.main}`);
      rmSync(exported.directory, { recursive: true, force: true });

      const archived = await app.tools
        .get('session_archive')
        .execute({ session_id: created.sessionId }, exec);
      assert.equal(archived.archived, true, 'session_archive 应成功归档会话');

      return { createdSessionId: created.sessionId, providers: modelsResult.providers.length };
    },
  );

  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  const fail = results.filter((r) => r.status === 'FAIL').length;
  console.log('RDT_DONE', JSON.stringify({ pass: results.length - fail, fail }));
  if (process.env.RDT_KEEPALIVE === '1') {
    console.log('RDT_KEEPALIVE');
  } else {
    for (const h of handles.reverse()) await h.dispose();
    await runtime.shutdown.shutdown(fail ? 1 : 0);
  }
} catch (e) {
  console.error(e);
  writeFileSync(join(root, 'fatal.txt'), e?.stack ?? String(e));
  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  for (const h of handles.reverse()) {
    try {
      await h.dispose();
    } catch {
      // 忽略清理异常
    }
  }
  await runtime.shutdown.shutdown(1);
}
