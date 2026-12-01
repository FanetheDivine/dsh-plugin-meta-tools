// 实机测试浏览器驱动：验证元工具的对话工具卡片、插件页与配置页开关热更新。
// 用法：在插件仓库运行 RDT_GUI_URL=... RDT_PROFILE_DIR=... node specs/027-session-model-tools/real-device/browser-test.mjs
// 结果写入 $RDT_PROFILE_DIR/browser-results.json，截图写入 $RDT_PROFILE_DIR/shots。
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { chromium } from 'playwright';

const root = process.env.RDT_PROFILE_DIR;
if (!root) throw new Error('RDT_PROFILE_DIR 必填');
const url = process.env.RDT_GUI_URL;
if (!url) throw new Error('RDT_GUI_URL 必填');
const REPO = process.env.RDT_REPO;
if (!REPO) throw new Error('RDT_REPO 必填');
const PLUGIN = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).name;
const DISPLAY =
  JSON.parse(readFileSync(join(REPO, 'locale', 'zh.json'), 'utf8')).meta?.title ?? PLUGIN;
const shots = process.env.RDT_SHOTS ?? join(root, 'shots');
mkdirSync(shots, { recursive: true });

const LABELS = {
  welcome: ['继续', 'Continue'],
  workspace: ['选择工作区', 'Choose workspace'],
  send: ['发送消息', 'Send message'],
  plugins: ['插件', 'Plugins'],
  installed: ['已安装插件', 'Installed plugins'],
  view: ['查看', 'View'],
  configure: ['配置', 'Configure'],
  turn: /已完成|Completed/,
  toolGroup: ['已调用工具', 'Called tools'],
  save: ['保存', 'Save'],
  listPresets: ['列出预设', 'List presets'],
  listModels: ['列出模型', 'List models'],
  switchModel: ['切换会话模型', 'Switch session model'],
};

const results = [];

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

const composer = (page) => page.locator('textarea, [contenteditable="true"]').first();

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

/** GUI 端口上的进程号，用于确认热更新没有重启。 */
function guiPid() {
  const port = process.env.RDT_GUI_PORT ?? '3210';
  const line = execSync('netstat -ano').toString().split(/\r?\n/);
  const row = line.find((l) => l.includes(`:${port} `) && l.includes('LISTENING'));
  return row?.trim().split(/\s+/).at(-1) ?? '';
}

async function openPluginsPage(page) {
  if (!(await clickLabel(page, LABELS.plugins))) throw new Error('找不到插件页入口');
  await page.waitForTimeout(1500);
}

async function openRowConfig(page) {
  await openPluginsPage(page);
  const card = page.locator(`[data-plugin-package="${PLUGIN}"]`);
  await card.waitFor({ state: 'visible', timeout: 60000 });
  if (
    !(await clickLabel(
      page,
      LABELS.view.map((p) => `${p} ${DISPLAY}`),
    ))
  ) {
    throw new Error(`找不到 ${DISPLAY} 的详情入口`);
  }
  if (
    !(await clickLabel(
      page,
      LABELS.configure.map((p) => `${p} ${DISPLAY}`),
    ))
  ) {
    throw new Error(`找不到 ${DISPLAY} 的行的配置入口`);
  }
  await page.locator('[data-plugin-config]').waitFor({ state: 'visible', timeout: 30000 });
}

/** 回到会话输入区。 */
async function goChat(page) {
  if (!(await clickLabel(page, ['新建会话', '新会话', 'New session'])))
    throw new Error('找不到会话入口');
  await page.waitForTimeout(2500);
}

async function ensureWorkspace(page) {
  const placeholder = await composer(page).getAttribute('placeholder');
  if (placeholder && /选择.*工作区|Choose a workspace/.test(placeholder)) {
    await page.getByRole('button', { name: LABELS.workspace[0] }).first().click();
    await page.waitForTimeout(1500);
    await page.getByRole('treeitem').first().click();
    await page.waitForTimeout(2000);
  }
}

/** 发送一条消息并等待固定回复前缀。 */
async function send(page, marker, expected, timeout = 60000) {
  const box = composer(page);
  await box.click();
  await box.fill(marker);
  await clickLabel(page, LABELS.send, false);
  await page.getByText(expected, { exact: false }).first().waitFor({ timeout });
}

async function switchValue(page, names) {
  for (const name of names) {
    const control = page.getByRole('switch', { name, exact: true }).first();
    if (await control.count()) return control;
  }
  throw new Error(`找不到开关：${names.join(' / ')}`);
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.RDT_HEADLESS !== '0',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);

try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (resp?.status() !== 200) throw new Error(`打开 GUI 失败：HTTP ${resp?.status()}`);
  await page.waitForTimeout(5000);
  const dismissed = await dismissWelcome(page);
  console.log('GUI 已加载', JSON.stringify({ welcome: dismissed }));

  await check('C1 对话冒烟：list_models 工具卡片与回复', async () => {
    await ensureWorkspace(page);
    await send(page, 'MODELS_CASE', /mock：工具返回/);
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
    if (!text.includes('list_models')) throw new Error('对话中没有 list_models 工具卡片');
    await page.screenshot({ path: join(shots, 'c1-toolcard.png'), fullPage: true });
    return { toolCard: 'list_models' };
  });

  await check('C2 插件页：被测插件已安装且启用', async () => {
    await openPluginsPage(page);
    await page.getByText(LABELS.installed[0], { exact: false }).first().waitFor({ timeout: 60000 });
    await page.getByText(DISPLAY, { exact: false }).first().waitFor({ timeout: 60000 });
    const toggle = page.getByRole('switch', { name: `启用 ${DISPLAY}`, exact: true });
    if (!(await toggle.count())) throw new Error(`${DISPLAY} 没有启用开关`);
    const enabled = (await toggle.first().getAttribute('aria-checked')) === 'true';
    await page.screenshot({ path: join(shots, 'c2-plugins.png'), fullPage: true });
    if (!enabled) throw new Error(`${DISPLAY} 的启用开关为关闭状态`);
    return { plugin: PLUGIN, display: DISPLAY, enabled };
  });

  await check('C3 配置页：14 个开关与三个模型工具标签', async () => {
    await openRowConfig(page);
    const pane = page.locator('[data-plugin-config]');
    const switches = pane.getByRole('switch');
    await switches.first().waitFor({ state: 'visible', timeout: 30000 });
    const count = await switches.count();
    if (count !== 14) throw new Error(`开关数量为 ${count}，期望 14`);
    const text = await pane.innerText();
    for (const names of [LABELS.listModels, LABELS.switchModel, LABELS.listPresets]) {
      if (!names.some((name) => text.includes(name))) {
        throw new Error(`配置页缺少“${names.join(' / ')}”`);
      }
    }
    await page.screenshot({ path: join(shots, 'c3-config.png'), fullPage: true });
    return { switches: count };
  });

  await check('C4 关闭“列出预设”后工具消失，重新开启后恢复', async () => {
    const pid = guiPid();
    const toggle = await switchValue(page, LABELS.listPresets);
    if ((await toggle.getAttribute('aria-checked')) === 'true') {
      await toggle.click();
      const save = page.getByRole('button', { name: LABELS.save[0], exact: true });
      if (await save.isDisabled()) throw new Error('改开关后保存按钮应可用');
      await save.click();
      await page.waitForTimeout(2500);
    }
    const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
    if (!/list_presets:\s*false/.test(patch))
      throw new Error('cordis.patch.yml 未写入 list_presets: false');
    await page.screenshot({ path: join(shots, 'c4-off.png'), fullPage: true });

    await goChat(page);
    await ensureWorkspace(page);
    await send(page, 'PRESETS_CASE', /工具不可用 PRESETS/);

    await openRowConfig(page);
    const back = await switchValue(page, LABELS.listPresets);
    if ((await back.getAttribute('aria-checked')) !== 'true') {
      await back.click();
      const save2 = page.getByRole('button', { name: LABELS.save[0], exact: true });
      await save2.click();
      await page.waitForTimeout(2500);
    }
    await goChat(page);
    await ensureWorkspace(page);
    await send(page, 'PRESETS_CASE', /mock：工具返回/);
    const finalPatch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
    if (/list_presets:\s*false/.test(finalPatch))
      throw new Error('恢复后仍写着 list_presets: false');
    await page.screenshot({ path: join(shots, 'c4-on.png'), fullPage: true });
    if (guiPid() !== pid) throw new Error('开关保存后 GUI 进程发生变化');
    return { hotReload: true, pid };
  });

  writeFileSync(join(root, 'browser-results.json'), JSON.stringify(results, null, 2));
  const fail = results.filter((r) => r.status === 'FAIL').length;
  console.log('RDT_BROWSER_DONE', JSON.stringify({ pass: results.length - fail, fail }));
  await browser.close();
  process.exitCode = fail ? 1 : 0;
} catch (e) {
  console.error(e);
  writeFileSync(join(root, 'browser-results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  process.exitCode = 1;
}
