// The composer remains in ConversationRoot so switching out of the blank-draft
// phase does not remount its textarea.

import type { ReactNode, RefObject } from 'react'
import {
  IconChevronDownOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { workspaceTitleOf } from '@deepseek-ai/dsh-util-workspace-path'
import type { ConversationContentProps } from '../contract/slots.ts'
import css from './HeroShell.module.css'

/** The owner's locale seat type, passed to hero chrome as a plain prop. */
type HeroTranslate = ConversationContentProps['t']

/**
 * Basename label for the workspace chip (the shared derivation);
 * separator-only paths echo the raw cwd.
 * @param cwd - workspace directory path (non-empty).
 * @returns chip label.
 */
export function workspaceLabel(cwd: string): string {
  const base = workspaceTitleOf(cwd)
  return base !== '' ? base : cwd
}

/**
 * The workspace chip (folder + label + chevron), always interactive: before
 * the first message the workspace stays switchable — picking another one
 * moves the New Session flow to that workspace's blank session. Without a
 * label the chip renders its placeholder state: closed folder + the
 * "Choose workspace" call to action.
 * @param props.label - chip label (see {@link workspaceLabel}); omitted → placeholder.
 * @param props.menuOpen - menu expansion echo.
 * @param props.onClick - menu toggle.
 * @returns the chip button element.
 */
export function WorkspaceChip({ buttonRef, label, menuOpen = false, onClick, t }: {
  buttonRef?: RefObject<HTMLButtonElement>
  label?: string | undefined
  menuOpen?: boolean
  onClick?: () => void
  t: HeroTranslate
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={css.workspace}
      aria-label={t('hero.chooseWorkspace')}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={onClick}
    >
      {label === undefined
        ? <IconFolderCloseRegular className={css.folder} size={16} />
        : <IconFolderOpenRegular className={css.folder} size={16} />}
      <span className={css.workspaceLabel}>{label ?? t('hero.chooseWorkspace')}</span>
      <IconChevronDownOutlineRegular className={css.chevron} size={12} />
    </button>
  )
}

/** Hero chrome props. The workspace row rides the InputBar accessory hole, not here. */
export interface HeroShellProps {
  /** The owner's locale seat, passed down as a plain prop. */
  t: HeroTranslate
  /** Authorized renderer for the hero brand-mark slot. */
  renderSlot: ConversationContentProps['renderSlot']
  /** Overlay content after the stack (modals). */
  children?: ReactNode
}

/**
 * Render the hero chrome (headline, cyber logo, tagline, and 4 starter action cards).
 * @param props - see {@link HeroShellProps}.
 * @returns the centered hero element tree.
 */
export function HeroShell({ t, renderSlot, children }: HeroShellProps) {
  void t
  void renderSlot
  const handleStartChat = () => {
    const el = document.querySelector<HTMLElement>('[data-composer-card] [contenteditable]')
    el?.focus()
  }

  const handleReadAndEdit = () => {
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]')
    if (fileInput) {
      fileInput.click()
    } else {
      document.querySelector<HTMLElement>('[data-composer-card] [contenteditable]')?.focus()
    }
  }

  const handleExecuteCommand = () => {
    const addBtn = document.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')
    if (addBtn) {
      addBtn.click()
    } else {
      document.querySelector<HTMLElement>('[data-composer-card] [contenteditable]')?.focus()
    }
  }

  const handleCodeSearch = () => {
    const filesTab = document.querySelector<HTMLButtonElement>('[aria-label*="文件"], [aria-label*="Files"]')
    if (filesTab) {
      filesTab.click()
    } else {
      document.querySelector<HTMLElement>('[data-composer-card] [contenteditable]')?.focus()
    }
  }

  return (
    <div className={css.root}>
      <div className={css.stack}>
        <div className={css.headlineCyber}>
          <div className={css.cyberLogoTitle}>
            简涛 CLI
          </div>
          <div className={css.cyberTaglineMain}>你的代码智能体</div>
          <div className={css.cyberTaglineSub}>专注代码理解、文件修改与任务执行</div>
        </div>

        <div className={css.starterCards}>
          <button type="button" className={css.starterCard} onClick={handleStartChat}>
            <span className={css.cardIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" fill="#00d0ff" fillOpacity="0.2" />
                <circle cx="9" cy="12" r="1.2" fill="#00f0ff" />
                <circle cx="12" cy="12" r="1.2" fill="#00f0ff" />
                <circle cx="15" cy="12" r="1.2" fill="#00f0ff" />
              </svg>
            </span>
            <span className={css.cardTextGroup}>
              <span className={css.cardTitle}>开始对话</span>
              <span className={css.cardSubtitle}>描述你的需求</span>
            </span>
          </button>

          <button type="button" className={css.starterCard} onClick={handleReadAndEdit}>
            <span className={css.cardIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#00d0ff" fillOpacity="0.15" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
            </span>
            <span className={css.cardTextGroup}>
              <span className={css.cardTitle}>阅读与修改</span>
              <span className={css.cardSubtitle}>分析、编辑项目文件</span>
            </span>
          </button>

          <button type="button" className={css.starterCard} onClick={handleExecuteCommand}>
            <span className={css.cardIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="2">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
            </span>
            <span className={css.cardTextGroup}>
              <span className={css.cardTitle}><span style={{ color: '#00f0ff' }}>⚡</span> 执行命令</span>
              <span className={css.cardSubtitle}>在项目中运行命令</span>
            </span>
          </button>

          <button type="button" className={css.starterCard} onClick={handleCodeSearch}>
            <span className={css.cardIcon}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="2">
                <circle cx="11" cy="11" r="8" fill="#00d0ff" fillOpacity="0.15" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <span className={css.cardTextGroup}>
              <span className={css.cardTitle}>代码搜索</span>
              <span className={css.cardSubtitle}>搜索代码、分析项目</span>
            </span>
          </button>
        </div>

        <div className={css.body}>
          {/* The composer remains mounted outside this component. */}
        </div>
      </div>
      {children}
    </div>
  )
}
