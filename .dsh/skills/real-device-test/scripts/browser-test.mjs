// 实机测试浏览器驱动：用 Playwright 驱动无头 Chrome 打开隔离 GUI，执行对话、插件页、配置页与控制台零报错检查。
// 用法：在插件仓库运行 node .dsh/skills/real-device-test/scripts/browser-test.mjs
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_PROFILE_DIR、RDT_GUI_URL 必填（由 setup-env.sh 与 gui-up.sh 导出）。
// 结果写入 browser-results.json，全部通过时退出码为 0。

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const url = process.env.RDT_GUI_URL;
if (!url) throw new Error('RDT_GUI_URL 必填：先 eval "$(bash gui-up.sh <profile名>)"');
const REPO = process.env.RDT_REPO;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
const WORKSPACE = process.env.RDT_WORKSPACE;
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
const DSH_HOME = process.env.DSH_HOME;
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

if (overlaps(normalizePath(DSH_HOME), normalizePath(join(homedir(), '.dsh')))) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户 ~/.dsh 重叠`);
}
if (overlaps(normalizePath(WORKSPACE), normalizePath(REPO))) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const PLUGIN = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).name;
/** 插件在界面上的显示名：宿主优先显示元数据标题，缺失时回落包名。 */
const DISPLAY_NAMES = [
  ...new Set([
    ...['zh', 'en'].flatMap((lang) => {
      try {
        const meta = JSON.parse(readFileSync(join(REPO, 'locale', `${lang}.json`), 'utf8')).meta;
        return typeof meta?.title === 'string' ? [meta.title] : [];
      } catch {
        return [];
      }
    }),
    PLUGIN,
  ]),
];
/** 为每个显示名拼出带前缀的按钮标签，如「查看 元工具」。 */
const withNames = (prefixes) =>
  prefixes.flatMap((prefix) => DISPLAY_NAMES.map((name) => `${prefix} ${name}`));
const shots = process.env.RDT_SHOTS ?? join(root, 'shots');
mkdirSync(shots, { recursive: true });

/** GUI 的中英文标签，按顺序尝试，取第一个存在的。 */
const LABELS = {
  welcome: ['继续', 'Continue'],
  workspace: ['选择工作区', 'Choose workspace'],
  send: ['发送消息', 'Send message'],
  newSession: ['新建会话', 'New session'],
  plugins: ['插件', 'Plugins'],
  installed: ['已安装插件', 'Installed plugins'],
  view: ['查看', 'View'],
  configure: ['配置', 'Configure'],
  turn: /已完成|Completed/,
  toolGroup: ['已调用工具', 'Called tools'],
  save: ['保存', 'Save'],
  wsListLabel: ['查看工作区', 'View workspaces'],
};

const results = [];
const consoleErrors = [];
const pageErrors = [];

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

/** 关闭可能出现的欢迎弹窗。 */
async function dismissWelcome(page) {
  for (const name of LABELS.welcome) {
    const btn = page.getByRole('button', { name, exact: true });
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(1200);
      return true;
    }
  }
  return false;
}

/** 输入框。hero 与已打开的会话都只有一个可编辑元素。 */
const composer = (page) => page.locator('textarea, [contenteditable="true"]').first();

/** 按中英文标签依次尝试点击一个按钮。 */
async function clickLabel(page, names, exact = true) {
  for (const name of names) {
    const btn = page.getByRole('button', { name, exact });
    if (await btn.count()) {
      await btn.first().click();
      return true;
    }
  }
  return false;
}

/** 打开插件页。 */
async function openPluginsPage(page) {
  if (!(await clickLabel(page, LABELS.plugins))) throw new Error('找不到插件页入口');
  await page.waitForTimeout(1500);
}

/** 打开被测插件的行配置页：插件页 → 包详情 → 行配置。 */
async function openRowConfig(page) {
  await openPluginsPage(page);
  const card = page.locator(`[data-plugin-package="${PLUGIN}"]`);
  await card.waitFor({ state: 'visible', timeout: 60000 });
  if (!(await clickLabel(page, withNames(LABELS.view)))) {
    throw new Error(`找不到 ${PLUGIN} 的详情入口`);
  }
  if (!(await clickLabel(page, withNames(LABELS.configure)))) {
    throw new Error(`找不到 ${PLUGIN} 行的配置入口`);
  }
  await page.locator('[data-plugin-config]').waitFor({ state: 'visible', timeout: 30000 });
}

/** 在配置页里按标签找控件：`switch` 与 `button` 按角色找，其余按关联标签找。 */
async function configControl(page, names, role = 'label') {
  for (const name of names) {
    const control =
      role === 'switch'
        ? page.getByRole('switch', { name, exact: true })
        : role === 'button'
          ? page.getByRole('button', { name, exact: true })
          : page.getByLabel(name, { exact: true });
    if (await control.count()) return control.first();
  }
  throw new Error(`找不到控件：${names.join(' / ')}`);
}

/** 新建会话，发送消息并等待包含期望前缀的回复。 */
async function sendMetaCase(page, marker, expectedFragment, timeout = 60000) {
  if (!(await clickLabel(page, LABELS.newSession))) throw new Error('找不到新建会话入口');
  await page.waitForTimeout(2000);
  const box = composer(page);
  await box.waitFor({ state: 'visible' });
  await box.click();
  await box.fill(`META_CASE:${marker}`);
  await clickLabel(page, LABELS.send, false);
  await page.getByText(expectedFragment, { exact: false }).first().waitFor({ timeout });
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.RDT_HEADLESS !== '0',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => {
  pageErrors.push(err?.stack ?? String(err));
});

try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (resp?.status() !== 200) throw new Error(`打开 GUI 失败：HTTP ${resp?.status()}`);
  await page.waitForTimeout(5000);
  const dismissed = await dismissWelcome(page);
  console.log('GUI 已加载', JSON.stringify({ welcome: dismissed }));

  await check('C1 对话冒烟：workspace_list 工具卡片与回复', async () => {
    const placeholder = await composer(page).getAttribute('placeholder');
    if (placeholder && /选择.*工作区|Choose a workspace/.test(placeholder)) {
      await clickLabel(page, LABELS.workspace, false);
      await page.waitForTimeout(1500);
      await page.getByRole('treeitem').first().click();
      await page.waitForTimeout(2000);
    }
    const box = composer(page);
    await box.click();
    await box.fill('META_CASE:gui');
    await clickLabel(page, LABELS.send, false);
    await page.getByText('mock：工具返回', { exact: false }).first().waitFor({ timeout: 60000 });
    await page.screenshot({ path: join(shots, 'c1-reply.png'), fullPage: true });

    const turn = page.getByText(LABELS.turn).last();
    if (await turn.count()) {
      await turn.click();
      await page.waitForTimeout(1200);
    }
    for (const name of LABELS.toolGroup) {
      const btn = page.getByRole('button', { name });
      if (await btn.count()) {
        await btn.first().click();
        await page.waitForTimeout(1200);
        break;
      }
    }
    const text = await page.locator('body').innerText();
    if (!/workspace_list/.test(text)) throw new Error('对话中没有 workspace_list 工具卡片');
    await page.screenshot({ path: join(shots, 'c1-toolcard.png'), fullPage: true });
    return { reply: true, toolCard: 'workspace_list' };
  });

  await check('C2 插件页：元工具插件已安装且启用', async () => {
    await openPluginsPage(page);
    await page.getByText(LABELS.installed[0], { exact: false }).first().waitFor({ timeout: 60000 });
    const card = page.locator(`[data-plugin-package="${PLUGIN}"]`);
    await card.waitFor({ state: 'visible', timeout: 60000 });
    const toggle = card.getByRole('switch');
    if (!(await toggle.count())) throw new Error(`${PLUGIN} 没有启用开关`);
    const enabled = (await toggle.first().getAttribute('aria-checked')) === 'true';
    await page.screenshot({ path: join(shots, 'c2-plugins.png'), fullPage: true });
    if (!enabled) throw new Error(`${PLUGIN} 的启用开关为关闭状态`);
    return { plugin: PLUGIN, listed: true, enabled };
  });

  await check('C3 配置页：渲染 14 个开关、保存关闭并热重载恢复', async () => {
    await openRowConfig(page);
    const panel = page.locator('[data-plugin-config]');
    await panel.locator('[data-dsh-meta-tools-group="sessionModel"]').waitFor({ state: 'visible' });
    await panel.locator('[data-dsh-meta-tools-preset="default"]').waitFor({ state: 'visible' });
    const switches = panel.getByRole('switch');
    const switchCount = await switches.count();
    if (switchCount !== 14) {
      throw new Error(`期望 14 个工具开关，实际 ${switchCount}`);
    }

    const wsToggle = await configControl(page, LABELS.wsListLabel, 'switch');
    if ((await wsToggle.getAttribute('aria-checked')) !== 'true') {
      throw new Error('workspace_list 开关初始应为开');
    }
    await wsToggle.click();
    const save = await configControl(page, LABELS.save, 'button');
    if (await save.isDisabled()) throw new Error('修改开关后保存按钮应可用');
    await save.click();

    let patch = '';
    for (let waited = 0; waited < 15000; waited += 500) {
      await page.waitForTimeout(500);
      patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
      if (patch.includes('workspace_list: false')) break;
    }
    if (!patch.includes('workspace_list: false')) {
      throw new Error('cordis.patch.yml 未写入 workspace_list: false');
    }
    await page.screenshot({ path: join(shots, 'c3-config-off.png'), fullPage: true });

    await sendMetaCase(page, 'off', 'mock：工具不可用');

    await openRowConfig(page);
    const restoreToggle = await configControl(page, LABELS.wsListLabel, 'switch');
    await restoreToggle.click();
    const restoreSave = await configControl(page, LABELS.save, 'button');
    await restoreSave.click();
    for (let waited = 0; waited < 15000; waited += 500) {
      await page.waitForTimeout(500);
      patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
      if (!patch.includes('workspace_list: false')) break;
    }
    if (patch.includes('workspace_list: false')) {
      throw new Error('cordis.patch.yml 未恢复 workspace_list');
    }
    await page.screenshot({ path: join(shots, 'c3-config-restored.png'), fullPage: true });

    await sendMetaCase(page, 'restored', 'mock：工具返回');
    return { switchCount, savedOff: true, restoredAndReloaded: true };
  });

  await check('C4 浏览器控制台与未捕获页面异常为零', async () => {
    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `控制台存在报错：consoleErrors=${JSON.stringify(consoleErrors)} pageErrors=${JSON.stringify(pageErrors)}`,
      );
    }
    return { consoleErrors: 0, pageErrors: 0 };
  });
} catch (e) {
  console.error(e);
  results.push({ label: 'FATAL', status: 'FAIL', error: e?.stack ?? String(e) });
} finally {
  writeFileSync(join(root, 'browser-results.json'), JSON.stringify(results, null, 2));
  await context.close();
  await browser.close();
}

const fail = results.filter((r) => r.status === 'FAIL').length;
console.log('RDT_BROWSER_DONE', JSON.stringify({ pass: results.length - fail, fail }));
process.exit(fail ? 1 : 0);
