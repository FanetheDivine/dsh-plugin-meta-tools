/**
 * 预设选择器的纯显示与菜单推导逻辑：不依赖 React 或宿主 UI 组件，供浏览器组件与纯函数单测共用。
 * 导出 currentText 与 menuItems。
 */
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client';

import type { NS } from './locales.ts';
import type { PresetDefaultsState } from './preset-defaults.ts';

/** 菜单条目：对应宿主 Menu 组件的单条选项。 */
export interface PresetMenuEntry {
  id: string;
  label: string;
  disabled?: boolean;
}

/** 当前选择的显示文案。 */
export function currentText(state: PresetDefaultsState, t: TranslateNS<typeof NS>): string {
  if (state.status === 'loading') return t('config.sessionPreset.loading');
  if (state.status === 'noService') return t('config.sessionPreset.noService');
  if (state.status === 'error') return t('config.sessionPreset.loadFailed');
  if (state.current === '') return t('config.sessionPreset.followHost');
  const row = state.rows.find((entry) => entry.id === state.current);
  if (row === undefined) return `${state.current} · ${t('config.sessionPreset.unavailable')}`;
  const name = row.name?.trim();
  return name === undefined || name === '' ? row.id : name;
}

/** 菜单项：先“跟随宿主默认”，再列出可用预设，不可用的已存值以禁用项补足。 */
export function menuItems(
  state: PresetDefaultsState,
  t: TranslateNS<typeof NS>,
): PresetMenuEntry[] {
  const items: PresetMenuEntry[] = [
    { id: '', label: t('config.sessionPreset.followHost') },
    ...state.rows.map((row) => ({ id: row.id, label: row.name?.trim() || row.id })),
  ];
  if (
    state.status === 'ready' &&
    state.current !== '' &&
    !state.rows.some((row) => row.id === state.current)
  ) {
    items.push({
      id: state.current,
      label: `${state.current} · ${t('config.sessionPreset.unavailable')}`,
      disabled: true,
    });
  }
  return items;
}
