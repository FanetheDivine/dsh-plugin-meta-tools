/**
 * 预设选择器：右侧 select 触发器，浮窗使用宿主自带 Menu。
 * 导出 PresetSelect 与 props。
 */
import { IconChevronDownOutlineRegular, Menu } from '@deepseek-ai/dsh-client-ui-primitives/client';
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { NS } from './locales.ts';
import type { PresetDefaultsInjected } from './preset-defaults.ts';
import css from './preset-select.module.css';
import { currentText, menuItems } from './preset-select-model.ts';

export { currentText, menuItems };

/** 预设选择器 props：目录状态、动作、只读开关与字典。 */
export interface PresetSelectProps extends PresetDefaultsInjected {
  /** 配置页不可编辑或保存中时为 true。 */
  locked: boolean;
  /** 本插件前端字典。 */
  t: TranslateNS<typeof NS>;
}

/**
 * 渲染预设行右侧的选择控制。
 * @param props - 名册状态、选择动作、只读开关与字典。
 * @returns 触发器、可选的重试提示与浮窗菜单。
 */
export function PresetSelect({ hooks, load, select, locked, t }: PresetSelectProps) {
  const state = useSyncExternalStore(
    (notify) => hooks.presetDefaults.subscribe(notify),
    () => hooks.presetDefaults.getSnapshot(),
    () => hooks.presetDefaults.getSnapshot(),
  );
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const editable = !locked && state.status === 'ready';

  // 名册需要连接就绪后才能读取，因此在配置页挂载时加载一次。
  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Menu
        open={open}
        anchor={
          <button
            ref={triggerRef}
            type="button"
            className={css.trigger}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={t('config.sessionPreset.menuLabel')}
            disabled={!editable}
            onClick={() => setOpen((value) => !value)}
          >
            <span className={css.label}>{currentText(state, t)}</span>
            <IconChevronDownOutlineRegular className={css.chevron} size={14} aria-hidden="true" />
          </button>
        }
        items={menuItems(state, t)}
        selectedId={state.current}
        onSelect={(id) => {
          select(id);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        returnFocus={() => triggerRef.current}
        portal
        align="start"
        className={css.root}
      />
      {state.status === 'error' && (
        <p className={css.notice} role="alert">
          {state.error ?? t('config.sessionPreset.loadFailed')}
          <button type="button" className={css.retry} onClick={load}>
            {t('config.sessionPreset.retry')}
          </button>
        </p>
      )}
    </>
  );
}
