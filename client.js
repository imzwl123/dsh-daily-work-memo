window.__ModuleLoader__.load({
  id: '@local/dsh-daily-work-memo',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useId, useRef, useState, useSyncExternalStore } = React

    const SID = 'daily-work-memo'
    const NS = 'dailyWorkMemo'
    const SERVICE = 'dailyWorkMemo'
    const MAX_TASK_LENGTH = 500
    const MAX_NOTE_LENGTH = 20000
    const NOTE_SAVE_DELAY_MS = 700
    const DRAFT_STORAGE_KEY = 'dsh.daily-work-memo.unsaved-drafts.v1'
    const MAX_STORED_DRAFTS = 12
    let draftCache

    function draftStore() {
      if (draftCache !== undefined) return draftCache
      draftCache = new Map()
      try {
        const parsed = JSON.parse(globalThis.sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? '{}')
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [date, entry] of Object.entries(parsed)) {
            if (!isValidDateKey(date) || entry === null || typeof entry !== 'object') continue
            if (typeof entry.text !== 'string' || countCharacters(entry.text) > MAX_NOTE_LENGTH) continue
            const at = Number.isFinite(entry.at) ? entry.at : 0
            const baseNote = typeof entry.baseNote === 'string' ? entry.baseNote : null
            draftCache.set(date, { text: entry.text, at, baseNote })
          }
        }
      } catch {
        // Storage can be unavailable; the in-memory draft still helps this page.
      }
      return draftCache
    }

    function persistDrafts() {
      try {
        if (draftCache === undefined || draftCache.size === 0) {
          globalThis.sessionStorage.removeItem(DRAFT_STORAGE_KEY)
        } else {
          globalThis.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(Object.fromEntries(draftCache)))
        }
      } catch {
        // A blocked or full session store must never break editing.
      }
    }

    function rememberDraft(date, text, baseNote) {
      const drafts = draftStore()
      drafts.set(date, { text, at: Date.now(), baseNote })
      while (drafts.size > MAX_STORED_DRAFTS) {
        let oldest
        for (const [key, entry] of drafts) {
          if (oldest === undefined || entry.at < oldest.entry.at) oldest = { key, entry }
        }
        if (oldest === undefined) break
        drafts.delete(oldest.key)
      }
      persistDrafts()
    }

    function recallDraft(date) {
      return draftStore().get(date)
    }

    function forgetDraft(date) {
      if (draftStore().delete(date)) persistDrafts()
    }

    function newestDraftDate() {
      let newest
      for (const [date, entry] of draftStore()) {
        if (newest === undefined || entry.at > newest.at) newest = { date, at: entry.at }
      }
      return newest?.date
    }

    const ZH = {
      title: '每日工作备忘录',
      navLabel: '工作备忘录',
      eyebrow: '工作备忘录',
      todayButton: '回到今天',
      previousDay: '前一天',
      nextDay: '后一天',
      chooseDate: '选择日期',
      tasksTitle: '待办',
      open: '待办',
      done: '已完成',
      addPlaceholder: '写下一件要做的事…',
      addTask: '添加待办',
      taskInputLabel: '新待办内容',
      emptyTitle: '这一天还没有待办',
      emptyBody: '先记下一件想完成的事，完成后再回来勾选。',
      markDone: '标记为已完成',
      markOpen: '恢复为未完成',
      editTask: '编辑待办',
      deleteTask: '删除待办',
      edit: '编辑',
      delete: '删除',
      cancel: '取消',
      save: '保存',
      confirmDeletePrompt: '删除这条待办？',
      confirmDelete: '确认删除',
      editInputLabel: '待办内容',
      noteTitle: '工作记录',
      noteHint: '记下进展、阻塞或这一天的小结',
      notePlaceholder: '今天做了什么、还卡在哪里……',
      noteAriaLabel: '当天工作记录',
      loading: '正在读取这一天的记录…',
      loadErrorTitle: '读不到这一天的记录',
      loadErrorBody: '没有修改或覆盖任何内容，可以重新加载。',
      retryLoad: '重新加载',
      saved: '已保存',
      saving: '正在保存…',
      unsaved: '有未保存的修改',
      draftRestored: '已恢复上次未保存的草稿',
      saveFailed: '保存失败，文字仍保留在这里。',
      retry: '重试',
      conflictTitle: '这一天的内容已在另一个窗口更新',
      conflictBody: '这次修改没有保存，当前文字仍保留。请复制需要的草稿，再重新载入最新内容；不会自动覆盖另一处修改。',
      conflictReload: '重新载入（丢弃未保存草稿）',
      saveError: '这次修改没有保存成功，请重试。',
      taskMissingTitle: '这条待办已经不在了',
      taskMissingBody: '它可能已在另一个窗口被删除。重新载入这一天的内容后再继续。',
      genericError: '操作没有完成，请稍后再试。',
      localOnly: '记录只保存在这台设备的 DSH 本机存储中。',
    }

    const EN = {
      title: 'Daily work memo',
      navLabel: 'Work memo',
      eyebrow: 'Work memo',
      todayButton: 'Back to today',
      previousDay: 'Previous day',
      nextDay: 'Next day',
      chooseDate: 'Choose a date',
      tasksTitle: 'Tasks',
      open: 'open',
      done: 'done',
      addPlaceholder: 'Add something you want to get done…',
      addTask: 'Add task',
      taskInputLabel: 'New task text',
      emptyTitle: 'No tasks for this day',
      emptyBody: 'Start with one thing you want to finish, then come back to check it off.',
      markDone: 'Mark as done',
      markOpen: 'Mark as not done',
      editTask: 'Edit task',
      deleteTask: 'Delete task',
      edit: 'Edit',
      delete: 'Delete',
      cancel: 'Cancel',
      save: 'Save',
      confirmDeletePrompt: 'Delete this task?',
      confirmDelete: 'Delete',
      editInputLabel: 'Task text',
      noteTitle: 'Work notes',
      noteHint: 'Progress, blockers, or a short summary of the day',
      notePlaceholder: 'What did you work on? What is still blocking you?',
      noteAriaLabel: 'Work notes for this day',
      loading: 'Loading this day’s memo…',
      loadErrorTitle: 'This day’s memo could not be loaded',
      loadErrorBody: 'Nothing was changed or overwritten. You can try loading it again.',
      retryLoad: 'Reload',
      saved: 'Saved',
      saving: 'Saving…',
      unsaved: 'Unsaved changes',
      draftRestored: 'Restored your unsaved draft',
      saveFailed: 'Saving failed. Your text is still here.',
      retry: 'Retry',
      conflictTitle: 'This day was changed in another window',
      conflictBody: 'That change was not saved, and your text is still here. Copy anything you need, then reload the latest content. Nothing was overwritten automatically.',
      conflictReload: 'Reload latest (discard unsaved draft)',
      saveError: 'That change was not saved. Please try again.',
      taskMissingTitle: 'That task is no longer here',
      taskMissingBody: 'It may have been deleted in another window. Reload this day before continuing.',
      genericError: 'The action did not complete. Please try again.',
      localOnly: 'Saved in DSH’s local storage on this device.',
    }

    const CSS = `
      /* Scoped to the work memo panel. */
      .dwm-root {
        --dwm-base: var(--dsw-alias-bg-base);
        --dwm-card: var(--dsw-alias-bg-layer-1);
        --dwm-nested: var(--dsw-alias-bg-layer-2);
        --dwm-border: var(--dsw-alias-border-l1);
        --dwm-border-strong: var(--dsw-alias-border-l2);
        --dwm-text: var(--dsw-alias-label-primary);
        --dwm-muted: var(--dsw-alias-label-secondary);
        --dwm-accent: var(--dsw-alias-brand-primary);
        --dwm-danger: var(--dsw-alias-state-error-primary);
        --dwm-warning: var(--dsw-alias-state-warn-primary);
        --dwm-success: var(--dsw-alias-state-success-primary);
        box-sizing: border-box;
        height: 100%;
        min-height: 0;
        overflow-y: auto;
        background: var(--dwm-base);
        color: var(--dwm-text);
        font-family: inherit;
      }
      .dwm-root *, .dwm-root *::before, .dwm-root *::after { box-sizing: border-box; }
      .dwm-frame {
        width: 100%;
        max-width: 920px;
        min-height: 100%;
        margin: 0 auto;
        padding: clamp(24px, 4vw, 48px) clamp(18px, 4vw, 38px) 34px;
      }
      .dwm-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 22px 28px;
        flex-wrap: wrap;
      }
      .dwm-heading { min-width: 0; }
      .dwm-eyebrow {
        display: flex;
        align-items: center;
        gap: 7px;
        color: var(--dwm-accent);
        font-size: 12px;
        font-weight: 650;
        letter-spacing: 0.035em;
      }
      .dwm-title {
        margin: 7px 0 7px;
        font-size: clamp(26px, 3.4vw, 34px);
        line-height: 1.2;
        font-weight: 680;
        letter-spacing: -0.022em;
      }
      .dwm-date-label {
        margin: 0;
        color: var(--dwm-muted);
        font-size: 13.5px;
        line-height: 1.5;
      }
      .dwm-datebar {
        display: flex;
        align-items: center;
        gap: 2px;
        flex: 0 1 auto;
        padding: 4px;
        border: 1px solid var(--dwm-border);
        border-radius: 12px;
        background: var(--dwm-card);
      }
      .dwm-date-input {
        height: 34px;
        min-width: 132px;
        padding: 0 6px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--dwm-text);
        font: inherit;
        font-size: 13px;
      }
      .dwm-date-input::-webkit-calendar-picker-indicator { cursor: pointer; opacity: 0.65; }
      .dwm-today {
        height: 34px;
        margin-left: 2px;
        padding: 0 11px;
        border: 0;
        border-left: 1px solid var(--dwm-border);
        border-radius: 0 8px 8px 0;
        background: transparent;
        color: var(--dwm-accent);
        font: inherit;
        font-size: 12.5px;
        font-weight: 650;
        cursor: pointer;
        white-space: nowrap;
      }
      .dwm-today:hover:not(:disabled) { background: var(--dwm-nested); }
      .dwm-today:disabled { color: var(--dwm-muted); opacity: 0.55; cursor: default; }
      .dwm-icon-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 34px;
        height: 34px;
        padding: 0;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--dwm-muted);
        cursor: pointer;
      }
      .dwm-icon-button:hover:not(:disabled) { background: var(--dwm-nested); color: var(--dwm-text); }
      .dwm-icon-button.dwm-danger-hover:hover:not(:disabled) { color: var(--dwm-danger); }
      .dwm-icon-button:disabled { opacity: 0.38; cursor: not-allowed; }
      .dwm-root button:focus-visible,
      .dwm-root input:focus-visible,
      .dwm-root textarea:focus-visible {
        outline: 2px solid var(--dwm-accent);
        outline-offset: 2px;
      }
      .dwm-root button:disabled { cursor: not-allowed; }
      .dwm-main { margin-top: 30px; }
      .dwm-banner {
        display: flex;
        align-items: flex-start;
        gap: 11px;
        margin-bottom: 20px;
        padding: 12px 14px;
        border: 1px solid var(--dwm-danger);
        border-radius: 12px;
        background: var(--dwm-card);
      }
      .dwm-banner.dwm-banner-warning { border-color: var(--dwm-warning); }
      .dwm-banner-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 22px;
        height: 22px;
        margin-top: 1px;
        border: 1px solid var(--dwm-danger);
        border-radius: 50%;
        color: var(--dwm-danger);
        font-size: 13px;
        font-weight: 700;
      }
      .dwm-banner-warning .dwm-banner-mark { border-color: var(--dwm-warning); color: var(--dwm-warning); }
      .dwm-banner-copy { flex: 1; min-width: 0; }
      .dwm-banner-title { margin: 0 0 3px; font-size: 13.5px; line-height: 1.5; font-weight: 650; }
      .dwm-banner-body { margin: 0; color: var(--dwm-muted); font-size: 12.5px; line-height: 1.6; }
      .dwm-banner-action { margin-top: 7px; }
      .dwm-section + .dwm-section { margin-top: 30px; }
      .dwm-section-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
        margin-bottom: 11px;
      }
      .dwm-section-title {
        margin: 0;
        font-size: 16px;
        line-height: 1.4;
        font-weight: 660;
        letter-spacing: -0.012em;
      }
      .dwm-section-hint { margin: 3px 0 0; color: var(--dwm-muted); font-size: 12.5px; line-height: 1.5; }
      .dwm-counts {
        display: flex;
        align-items: center;
        gap: 5px;
        padding-top: 2px;
        color: var(--dwm-muted);
        font-size: 12.5px;
        line-height: 1.5;
        white-space: nowrap;
      }
      .dwm-count-number { color: var(--dwm-text); font-weight: 650; font-variant-numeric: tabular-nums; }
      .dwm-dot { opacity: 0.55; padding: 0 2px; }
      .dwm-add {
        display: flex;
        align-items: stretch;
        gap: 8px;
        margin-bottom: 12px;
      }
      .dwm-input {
        width: 100%;
        min-width: 0;
        height: 42px;
        padding: 0 14px;
        border: 1px solid var(--dwm-border);
        border-radius: 10px;
        background: var(--dwm-card);
        color: var(--dwm-text);
        font: inherit;
        font-size: 14.5px;
        transition: border-color 120ms ease;
      }
      .dwm-input:hover:not(:disabled):not(:read-only) { border-color: var(--dwm-border-strong); }
      .dwm-input:focus { border-color: var(--dwm-accent); outline: none; }
      .dwm-input:focus-visible { outline: 2px solid var(--dwm-accent); outline-offset: 1px; }
      .dwm-input::placeholder { color: var(--dwm-muted); opacity: 0.72; }
      .dwm-input:disabled, .dwm-input:read-only { opacity: 0.7; }
      .dwm-add .dwm-input { flex: 1 1 auto; }
      .dwm-primary, .dwm-secondary, .dwm-small {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        border: 1px solid var(--dwm-border-strong);
        border-radius: 10px;
        background: var(--dwm-card);
        color: var(--dwm-text);
        font: inherit;
        font-weight: 640;
        cursor: pointer;
        white-space: nowrap;
      }
      .dwm-primary { height: 42px; padding: 0 17px; border-color: var(--dwm-accent); background: var(--dwm-accent); color: var(--dwm-base); font-size: 13.5px; }
      .dwm-secondary { height: 42px; padding: 0 15px; font-size: 13.5px; }
      .dwm-small { height: 30px; padding: 0 10px; border-radius: 8px; font-size: 12.5px; }
      .dwm-primary:hover:not(:disabled) { filter: brightness(1.06); }
      .dwm-secondary:hover:not(:disabled), .dwm-small:hover:not(:disabled) { background: var(--dwm-nested); }
      .dwm-primary:disabled, .dwm-secondary:disabled, .dwm-small:disabled { opacity: 0.42; }
      .dwm-small.dwm-small-danger { border-color: var(--dwm-danger); background: var(--dwm-danger); color: var(--dwm-base); }
      .dwm-small.dwm-small-danger:hover:not(:disabled) { filter: brightness(1.06); background: var(--dwm-danger); }
      .dwm-link-button {
        padding: 0 2px;
        border: 0;
        background: transparent;
        color: var(--dwm-accent);
        font: inherit;
        font-size: inherit;
        font-weight: 620;
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
      }
      .dwm-link-button:hover:not(:disabled) { text-decoration-thickness: 2px; }
      .dwm-link-button.dwm-link-danger { color: var(--dwm-danger); }
      .dwm-task-list {
        margin: 0;
        padding: 0;
        list-style: none;
        overflow: hidden;
        border: 1px solid var(--dwm-border);
        border-radius: 14px;
        background: var(--dwm-card);
      }
      .dwm-task { display: flex; align-items: flex-start; gap: 12px; padding: 12px 10px 12px 14px; }
      .dwm-task + .dwm-task { border-top: 1px solid var(--dwm-border); }
      .dwm-task:hover { background: color-mix(in srgb, var(--dwm-card) 72%, var(--dwm-nested)); }
      .dwm-task.dwm-task-editing { background: var(--dwm-nested); }
      .dwm-check {
        position: relative;
        appearance: none;
        -webkit-appearance: none;
        flex: 0 0 auto;
        width: 20px;
        height: 20px;
        margin: 1px 0 0;
        border: 1.5px solid var(--dwm-border-strong);
        border-radius: 6px;
        background: var(--dwm-base);
        cursor: pointer;
        transition: border-color 120ms ease, background-color 120ms ease;
      }
      .dwm-check:hover:not(:disabled) { border-color: var(--dwm-accent); }
      .dwm-check:checked { border-color: var(--dwm-accent); background: var(--dwm-accent); }
      .dwm-check:checked::after {
        content: "";
        position: absolute;
        left: 5px;
        top: 2px;
        width: 6px;
        height: 10px;
        border: solid var(--dwm-base);
        border-width: 0 2px 2px 0;
        transform: rotate(42deg);
      }
      .dwm-check:disabled { opacity: 0.55; }
      .dwm-task-body { flex: 1; min-width: 0; padding-top: 1px; }
      .dwm-task-text {
        display: block;
        color: var(--dwm-text);
        font-size: 14.5px;
        line-height: 1.5;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }
      .dwm-task-complete .dwm-task-text { color: var(--dwm-muted); text-decoration: line-through; }
      .dwm-task-actions { display: flex; align-items: center; gap: 1px; flex: 0 0 auto; opacity: 0.68; transition: opacity 120ms ease; }
      .dwm-task:hover .dwm-task-actions, .dwm-task:focus-within .dwm-task-actions { opacity: 1; }
      .dwm-task-action { width: 30px; height: 30px; border-radius: 8px; }
      .dwm-inline-edit { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; flex: 1; min-width: 0; }
      .dwm-inline-edit .dwm-input { flex: 1 1 190px; height: 36px; padding: 0 10px; font-size: 14px; }
      .dwm-inline-actions { display: flex; align-items: center; gap: 2px; flex: 1 1 auto; min-width: 0; flex-wrap: wrap; }
      .dwm-delete-prompt { flex: 1; min-width: 130px; font-size: 13px; line-height: 1.5; font-weight: 560; }
      .dwm-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 34px 20px 32px;
        border: 1px dashed var(--dwm-border-strong);
        border-radius: 14px;
        background: var(--dwm-card);
        text-align: center;
      }
      .dwm-empty-mark { margin-bottom: 10px; color: var(--dwm-muted); opacity: 0.56; }
      .dwm-empty-title { margin: 0 0 5px; font-size: 14px; font-weight: 640; }
      .dwm-empty-body { max-width: 330px; margin: 0; color: var(--dwm-muted); font-size: 12.5px; line-height: 1.6; }
      .dwm-note-card {
        padding: 13px;
        border: 1px solid var(--dwm-border);
        border-radius: 14px;
        background: var(--dwm-card);
      }
      .dwm-note {
        display: block;
        width: 100%;
        min-height: 176px;
        padding: 13px 14px;
        resize: vertical;
        border: 1px solid var(--dwm-border);
        border-radius: 10px;
        background: var(--dwm-base);
        color: var(--dwm-text);
        font: inherit;
        font-size: 14px;
        line-height: 1.7;
        transition: border-color 120ms ease;
      }
      .dwm-note:hover:not(:disabled):not(:read-only) { border-color: var(--dwm-border-strong); }
      .dwm-note:focus { border-color: var(--dwm-accent); outline: none; }
      .dwm-note:focus-visible { outline: 2px solid var(--dwm-accent); outline-offset: 1px; }
      .dwm-note::placeholder { color: var(--dwm-muted); opacity: 0.72; }
      .dwm-note:read-only { opacity: 0.78; }
      .dwm-note-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 9px; }
      .dwm-char-count { color: var(--dwm-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
      .dwm-save-state { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; color: var(--dwm-muted); font-size: 12.5px; line-height: 1.5; }
      .dwm-save-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
      .dwm-save-state.dwm-state-dirty { color: var(--dwm-warning); }
      .dwm-save-state.dwm-state-saving { color: var(--dwm-muted); }
      .dwm-save-state.dwm-state-saved { color: var(--dwm-success); }
      .dwm-save-state.dwm-state-failed { color: var(--dwm-danger); }
      .dwm-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 330px;
        padding: 40px 20px;
        text-align: center;
      }
      .dwm-state-mark { margin-bottom: 13px; color: var(--dwm-muted); opacity: 0.6; }
      .dwm-state-title { margin: 0 0 6px; font-size: 17px; font-weight: 650; }
      .dwm-state-body { max-width: 380px; margin: 0 0 17px; color: var(--dwm-muted); font-size: 13px; line-height: 1.65; }
      .dwm-loading-dots { display: inline-flex; align-items: center; gap: 5px; margin-bottom: 12px; color: var(--dwm-muted); }
      .dwm-loading-dots span { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: dwm-pulse 1.25s ease-in-out infinite; }
      .dwm-loading-dots span:nth-child(2) { animation-delay: 150ms; }
      .dwm-loading-dots span:nth-child(3) { animation-delay: 300ms; }
      @keyframes dwm-pulse { 0%, 80%, 100% { opacity: 0.3; } 40% { opacity: 1; } }
      .dwm-footer {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 30px;
        padding-top: 13px;
        border-top: 1px solid var(--dwm-border);
        color: var(--dwm-muted);
        font-size: 12px;
        line-height: 1.55;
      }
      .dwm-footer svg { flex: 0 0 auto; opacity: 0.75; }
      @media (max-width: 640px) {
        .dwm-datebar { width: 100%; flex-wrap: wrap; }
        .dwm-datebar .dwm-date-input { flex: 1 1 auto; }
        .dwm-today { margin-left: auto; border-left: 0; }
        .dwm-add { flex-wrap: wrap; }
        .dwm-add .dwm-primary { padding: 0 14px; }
        .dwm-task { padding-right: 7px; }
        .dwm-task-actions { opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dwm-root *, .dwm-root *::before, .dwm-root *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
      }
    `

    function pad(value) {
      return String(value).padStart(2, '0')
    }

    function localDateKey(date) {
      return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    function isValidDateKey(value) {
      if (typeof value !== 'string') return false
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
      if (match === null) return false
      const year = Number(match[1])
      const month = Number(match[2])
      const day = Number(match[3])
      if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false
      const date = new Date(0)
      date.setUTCHours(0, 0, 0, 0)
      date.setUTCFullYear(year, month - 1, day)
      return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    }

    function dateFromKey(key) {
      const [year, month, day] = key.split('-').map(Number)
      return new Date(year, month - 1, day, 12, 0, 0, 0)
    }

    function shiftDateKey(key, amount) {
      const date = dateFromKey(key)
      date.setDate(date.getDate() + amount)
      const next = localDateKey(date)
      return isValidDateKey(next) ? next : null
    }

    function formatDate(key, locale) {
      try {
        return new Intl.DateTimeFormat(locale, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'long',
        }).format(dateFromKey(key))
      } catch {
        return key
      }
    }

    function countCharacters(value) {
      return Array.from(value).length
    }

    function clampCharacters(value, maximum) {
      const characters = Array.from(value)
      return characters.length <= maximum ? value : characters.slice(0, maximum).join('')
    }

    function NavMark({ size = 22, active = false }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block', flex: '0 0 auto' },
      },
      h('path', {
        d: 'M11.2 6.3h12a3 3 0 0 1 3 3v17.4a3 3 0 0 1-3 3h-12a2.6 2.6 0 0 1-2.6-2.6V8.9a2.6 2.6 0 0 1 2.6-2.6Z',
        stroke: 'currentColor',
        strokeWidth: active ? 2.15 : 1.85,
        strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M11.2 6.3v23.4M15.2 14.2l2.5 2.5 4.9-5.3M18.1 20.5h5.2M18.1 24.8h5.2',
        stroke: 'currentColor',
        strokeWidth: active ? 2 : 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function Chevron({ direction, size = 17 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      }, h('path', {
        d: direction === 'left' ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6',
        stroke: 'currentColor',
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function PencilIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M4.5 19.5h4l10.1-10.1a2.65 2.65 0 0 0-3.75-3.75L4.75 15.75l-.25 3.75ZM13.7 6.9l3.4 3.4',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }))
    }

    function TrashIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M4.5 7.5h15M9 7.5V5.2h6v2.3M7 7.5l.8 11.1a1.8 1.8 0 0 0 1.8 1.6h4.8a1.8 1.8 0 0 0 1.8-1.6L17 7.5M10 11v5.5M14 11v5.5',
          stroke: 'currentColor',
          strokeWidth: 1.75,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }))
    }

    function LockIcon() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5V12a1.5 1.5 0 0 1 1.5-1.5Z',
          stroke: 'currentColor',
          strokeWidth: 1.85,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }))
    }

    function applyTo(ctx) {
      const slots = ctx.get('slots')
      const locale = ctx.get('locale')
      const connection = ctx.get('connection')
      if (slots === undefined || locale === undefined || connection === undefined)
        throw new Error('daily-work-memo: a required Client service is unavailable')
      const translate = locale.bind(NS)
      const subscribeLocale = listener => locale.subscribe(listener)
      const localeRevision = () => locale.getSnapshot().revision

      async function call(method, request) {
        try {
          const reply = await connection.rpc.call('/api', `${SERVICE}/${method}`, { args: { request } })
          if (!reply || typeof reply !== 'object') return { ok: false, code: 'unavailable' }
          if (!reply.ok) return { ok: false, code: 'unavailable' }
          const value = reply.value
          if (value === null || typeof value !== 'object' || typeof value.ok !== 'boolean')
            return { ok: false, code: 'unavailable' }
          return value
        } catch {
          return { ok: false, code: 'unavailable' }
        }
      }

      function MemoPage() {
        useSyncExternalStore(subscribeLocale, localeRevision, localeRevision)
        const t = key => translate(key)
        const activeLocale = locale.getSnapshot().active
        const localeForDate = activeLocale === 'zh' ? 'zh-CN' : activeLocale === 'en' ? 'en-US' : activeLocale
        const uid = useId()

        const [initialDate] = useState(() => newestDraftDate() ?? localDateKey(new Date()))
        const [today, setToday] = useState(initialDate)
        const [date, setDate] = useState(initialDate)
        const dateRef = useRef(date)
        const [phase, setPhase] = useState('loading')
        const [day, setDay] = useState(null)
        const dayRef = useRef(null)
        const [loadError, setLoadError] = useState(null)
        const [actionError, setActionError] = useState(null)
        const [busy, setBusy] = useState(false)
        const busyRef = useRef(false)
        const mountedRef = useRef(true)
        const queueRef = useRef(Promise.resolve())
        const loadSeqRef = useRef(0)
        const noteTimerRef = useRef(null)
        const noteSavePromiseRef = useRef(null)
        const noteDraftRef = useRef('')
        const savedNoteRef = useRef('')
        const [noteDraft, setNoteDraft] = useState('')
        const [noteStatus, setNoteStatus] = useState('saved')
        const [draftRestored, setDraftRestored] = useState(false)
        const [addText, setAddText] = useState('')
        const addInputRef = useRef(null)
        const rootRef = useRef(null)
        const pendingFocusRef = useRef(null)
        const [editingId, setEditingId] = useState(null)
        const [editText, setEditText] = useState('')
        const [confirmDeleteId, setConfirmDeleteId] = useState(null)
        const conflict = actionError?.code === 'conflict'
        const pageLocked = busy || conflict

        const headingId = `dwm-heading-${uid}`
        const tasksHeadingId = `dwm-tasks-${uid}`
        const noteHeadingId = `dwm-note-heading-${uid}`

        function enqueue(work) {
          const run = queueRef.current.then(work, work)
          queueRef.current = run.then(() => undefined, () => undefined)
          return run
        }

        function setBusySafe(value) {
          busyRef.current = value
          if (mountedRef.current) setBusy(value)
        }

        function setNoteStatusSafe(value) {
          if (mountedRef.current) setNoteStatus(value)
        }

        function cancelNoteTimer() {
          if (noteTimerRef.current !== null) {
            clearTimeout(noteTimerRef.current)
            noteTimerRef.current = null
          }
        }

        function scheduleNoteSave() {
          cancelNoteTimer()
          noteTimerRef.current = setTimeout(() => {
            noteTimerRef.current = null
            void flushNote()
          }, NOTE_SAVE_DELAY_MS)
        }

        function applyServerDay(next) {
          if (dateRef.current !== next.date) return
          dayRef.current = next
          if (mountedRef.current) setDay(next)
        }

        function failureFor(result) {
          return { code: result?.code ?? 'unavailable', source: 'task' }
        }

        function flushNote() {
          cancelNoteTimer()
          if (noteSavePromiseRef.current !== null) return noteSavePromiseRef.current
          if (noteDraftRef.current === savedNoteRef.current) {
            setNoteStatusSafe('saved')
            forgetDraft(dateRef.current)
            return Promise.resolve(true)
          }
          if (dayRef.current === null) return Promise.resolve(false)

          const targetDate = dateRef.current
          const draft = noteDraftRef.current
          setNoteStatusSafe('saving')
          if (mountedRef.current) {
            setActionError(previous => previous?.source === 'note' ? null : previous)
          }

          const pending = enqueue(async () => {
            const current = dayRef.current
            if (current === null || dateRef.current !== targetDate) return false
            const result = await call('setNote', {
              date: targetDate,
              expectedRevision: current.revision,
              note: draft,
            })
            if (dateRef.current !== targetDate) return false
            if (!result.ok) {
              setNoteStatusSafe('failed')
              if (mountedRef.current) setActionError({ code: result.code ?? 'unavailable', source: 'note' })
              return false
            }
            applyServerDay(result.day)
            savedNoteRef.current = result.day.note
            if (noteDraftRef.current === result.day.note) {
              forgetDraft(targetDate)
              setNoteStatusSafe('saved')
              if (mountedRef.current) {
                setDraftRestored(false)
                setActionError(previous => previous?.source === 'note' ? null : previous)
              }
              return true
            }
            rememberDraft(targetDate, noteDraftRef.current, result.day.note)
            if (mountedRef.current) {
              setNoteStatusSafe('dirty')
              scheduleNoteSave()
            }
            return true
          }).finally(() => {
            if (noteSavePromiseRef.current === pending) noteSavePromiseRef.current = null
          })
          noteSavePromiseRef.current = pending
          return pending
        }

        async function ensureNoteSaved() {
          for (let attempt = 0; attempt < 12; attempt += 1) {
            if (noteDraftRef.current === savedNoteRef.current) return true
            const saved = await flushNote()
            if (!saved) return false
          }
          return noteDraftRef.current === savedNoteRef.current
        }

        async function flushLatestNote() {
          for (let attempt = 0; attempt < 12; attempt += 1) {
            if (noteDraftRef.current === savedNoteRef.current) return
            if (!await flushNote()) return
          }
        }

        async function loadDay(target) {
          const seq = ++loadSeqRef.current
          if (mountedRef.current) {
            setPhase('loading')
            setLoadError(null)
          }
          const result = await enqueue(() => call('getDay', { date: target }))
          if (!mountedRef.current || seq !== loadSeqRef.current || dateRef.current !== target) return
          if (!result.ok) {
            dayRef.current = null
            setDay(null)
            setLoadError(result.code ?? 'unavailable')
            setPhase('error')
            return
          }
          const next = result.day
          const recovered = recallDraft(target)
          let recoveredConflict = false
          dayRef.current = next
          savedNoteRef.current = next.note
          setDay(next)
          if (recovered !== undefined && recovered.text !== next.note) {
            noteDraftRef.current = recovered.text
            setNoteDraft(recovered.text)
            setNoteStatus('dirty')
            setDraftRestored(true)
            if (recovered.baseNote === next.note) {
              scheduleNoteSave()
            } else {
              recoveredConflict = true
            }
          } else {
            forgetDraft(target)
            noteDraftRef.current = next.note
            setNoteDraft(next.note)
            setNoteStatus('saved')
            setDraftRestored(false)
          }
          setAddText('')
          setEditingId(null)
          setEditText('')
          setConfirmDeleteId(null)
          setActionError(null)
          if (recoveredConflict) setActionError({ code: 'conflict', source: 'note' })
          setLoadError(null)
          setPhase('ready')
        }

        async function requestReload() {
          if (busyRef.current) return
          setBusySafe(true)
          cancelNoteTimer()
          try {
            await queueRef.current
            if (!mountedRef.current) return
            if (actionError?.code === 'conflict') forgetDraft(dateRef.current)
            noteDraftRef.current = ''
            savedNoteRef.current = ''
            dayRef.current = null
            setDay(null)
            setNoteDraft('')
            setNoteStatus('saved')
            setDraftRestored(false)
            setEditingId(null)
            setEditText('')
            setConfirmDeleteId(null)
            setActionError(null)
            await loadDay(dateRef.current)
          } finally {
            setBusySafe(false)
          }
        }

        async function requestDateChange(target) {
          if (busyRef.current || conflict || phase === 'loading'
            || target === dateRef.current || !isValidDateKey(target)) return
          setBusySafe(true)
          try {
            const saved = await ensureNoteSaved()
            if (!saved) return
            if (!mountedRef.current) return
            cancelNoteTimer()
            dateRef.current = target
            setDate(target)
            dayRef.current = null
            savedNoteRef.current = ''
            noteDraftRef.current = ''
            setDay(null)
            setNoteDraft('')
            setNoteStatus('saved')
            setDraftRestored(false)
            setEditingId(null)
            setEditText('')
            setConfirmDeleteId(null)
            setActionError(null)
            await loadDay(target)
          } finally {
            setBusySafe(false)
          }
        }

        async function runTask(method, extra, onSuccess) {
          if (busyRef.current || dayRef.current === null || actionError?.code === 'conflict') return
          const targetDate = dateRef.current
          setBusySafe(true)
          if (mountedRef.current) {
            setActionError(previous => previous?.source === 'note' ? previous : null)
          }
          try {
            const saved = await ensureNoteSaved()
            if (!saved || !mountedRef.current) return
            const result = await enqueue(() => {
              const current = dayRef.current
              if (current === null || dateRef.current !== targetDate) return { ok: false, code: 'unavailable' }
              return call(method, {
                date: targetDate,
                expectedRevision: current.revision,
                ...extra,
              })
            })
            if (!mountedRef.current || dateRef.current !== targetDate) return
            if (!result.ok) {
              setActionError(failureFor(result))
              return
            }
            applyServerDay(result.day)
            savedNoteRef.current = result.day.note
            if (noteDraftRef.current === result.day.note) {
              setNoteStatusSafe('saved')
            } else {
              setNoteStatusSafe('dirty')
              scheduleNoteSave()
            }
            setActionError(null)
            if (typeof onSuccess === 'function') onSuccess(result.day)
          } finally {
            setBusySafe(false)
          }
        }

        useEffect(() => {
          mountedRef.current = true
          void loadDay(dateRef.current)
          return () => {
            cancelNoteTimer()
            mountedRef.current = false
            void flushLatestNote()
          }
        }, [])

        useEffect(() => {
          const onPageHide = () => { void flushLatestNote() }
          const onVisibility = () => {
            if (document.visibilityState === 'hidden') void flushLatestNote()
          }
          const onBeforeUnload = (event) => {
            if (noteDraftRef.current === savedNoteRef.current) return
            event.preventDefault()
            event.returnValue = ''
          }
          window.addEventListener('pagehide', onPageHide)
          document.addEventListener('visibilitychange', onVisibility)
          window.addEventListener('beforeunload', onBeforeUnload)
          return () => {
            window.removeEventListener('pagehide', onPageHide)
            document.removeEventListener('visibilitychange', onVisibility)
            window.removeEventListener('beforeunload', onBeforeUnload)
          }
        }, [])

        useEffect(() => {
          const refreshToday = () => {
            const next = localDateKey(new Date())
            setToday(previous => previous === next ? previous : next)
          }
          const timer = setInterval(refreshToday, 30000)
          document.addEventListener('visibilitychange', refreshToday)
          return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', refreshToday)
          }
        }, [])

        function onNoteChange(event) {
          const next = clampCharacters(event.target.value, MAX_NOTE_LENGTH)
          setNoteDraft(next)
          noteDraftRef.current = next
          setDraftRestored(false)
          if (next === savedNoteRef.current) {
            cancelNoteTimer()
            forgetDraft(dateRef.current)
            setNoteStatusSafe('saved')
          } else {
            rememberDraft(dateRef.current, next, savedNoteRef.current)
            setNoteStatusSafe('dirty')
            scheduleNoteSave()
          }
        }

        function submitAdd(event) {
          event.preventDefault()
          const text = addText.trim()
          if (text.length === 0 || countCharacters(text) > MAX_TASK_LENGTH) return
          void runTask('addItem', { text }, () => {
            setAddText('')
            window.requestAnimationFrame(() => addInputRef.current?.focus())
          })
        }

        function startEdit(item) {
          pendingFocusRef.current = null
          setEditingId(item.id)
          setEditText(item.text)
          setConfirmDeleteId(null)
        }

        function cancelEdit(item) {
          pendingFocusRef.current = { kind: 'edit', id: item.id }
          setEditingId(null)
          setEditText('')
        }

        function saveEdit(item) {
          const text = editText.trim()
          if (text.length === 0 || countCharacters(text) > MAX_TASK_LENGTH) return
          if (text === item.text) {
            cancelEdit(item)
            return
          }
          void runTask('editItem', { id: item.id, text }, () => {
            pendingFocusRef.current = { kind: 'edit', id: item.id }
            setEditingId(null)
            setEditText('')
          })
        }

        function toggleItem(item) {
          void runTask('setItemDone', { id: item.id, done: !item.done })
        }

        function deleteItem(item) {
          if (confirmDeleteId !== item.id) {
            setConfirmDeleteId(item.id)
            return
          }
          void runTask('removeItem', { id: item.id }, () => {
            setConfirmDeleteId(null)
            window.requestAnimationFrame(() => {
              if (mountedRef.current) addInputRef.current?.focus()
            })
          })
        }

        function cancelDelete(item) {
          pendingFocusRef.current = { kind: 'delete', id: item.id }
          setConfirmDeleteId(null)
        }

        useEffect(() => {
          const pendingFocus = pendingFocusRef.current
          if (pendingFocus === null || !mountedRef.current) return
          pendingFocusRef.current = null
          if (pendingFocus.kind === 'add') {
            addInputRef.current?.focus()
            return
          }
          const selector = pendingFocus.kind === 'edit'
            ? `[data-edit-id="${pendingFocus.id}"]`
            : `[data-delete-id="${pendingFocus.id}"]`
          rootRef.current?.querySelector(selector)?.focus()
        }, [editingId, confirmDeleteId, day])

        const previousDate = shiftDateKey(date, -1)
        const nextDate = shiftDateKey(date, 1)
        const pending = day?.items.filter(item => !item.done).length ?? 0
        const completed = (day?.items.length ?? 0) - pending
        const noteLength = countCharacters(noteDraft)
        const canAdd = addText.trim().length > 0 && !pageLocked && phase === 'ready'
        const errorView = actionError === null ? null : errorContent(actionError)

        function errorContent(error) {
          if (error.code === 'conflict') {
            return {
              tone: 'warning',
              title: t('conflictTitle'),
              body: t('conflictBody'),
              reload: true,
            }
          }
          if (error.code === 'not_found') {
            return {
              tone: 'error',
              title: t('taskMissingTitle'),
              body: t('taskMissingBody'),
              reload: true,
            }
          }
          return {
            tone: 'error',
            title: error.source === 'note' ? t('saveFailed') : t('saveError'),
            body: t('genericError'),
            reload: false,
          }
        }

        function taskRow(item) {
          const editing = editingId === item.id
          const confirming = confirmDeleteId === item.id
          const locked = pageLocked
          const rowClasses = ['dwm-task']
          if (item.done) rowClasses.push('dwm-task-complete')
          if (editing) rowClasses.push('dwm-task-editing')
          const checkboxLabel = `${item.done ? t('markOpen') : t('markDone')}: ${item.text}`

          if (editing) {
            return h('li', { key: item.id, className: rowClasses.join(' ') },
              h('input', {
                type: 'checkbox',
                className: 'dwm-check',
                checked: item.done,
                disabled: true,
                'aria-label': checkboxLabel,
              }),
              h('div', { className: 'dwm-inline-edit' },
                h('input', {
                  className: 'dwm-input',
                  type: 'text',
                  value: editText,
                  autoFocus: true,
                  readOnly: locked,
                  'aria-label': t('editInputLabel'),
                  onChange: event => setEditText(clampCharacters(event.target.value, MAX_TASK_LENGTH)),
                  onKeyDown: (event) => {
                    if (event.nativeEvent.isComposing) return
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      saveEdit(item)
                    } else if (event.key === 'Escape') {
                      event.preventDefault()
                      cancelEdit(item)
                    }
                  },
                }),
                h('div', { className: 'dwm-inline-actions' },
                  h('button', {
                    type: 'button',
                    className: 'dwm-small',
                    disabled: locked || editText.trim().length === 0,
                    onClick: () => saveEdit(item),
                  }, t('save')),
                  h('button', {
                    type: 'button',
                    className: 'dwm-small',
                    disabled: locked,
                    onClick: () => cancelEdit(item),
                  }, t('cancel')))))
          }

          return h('li', {
            key: item.id,
            className: rowClasses.join(' '),
            onKeyDown: confirming ? (event) => {
              if (event.key !== 'Escape' || locked) return
              event.preventDefault()
              cancelDelete(item)
            } : undefined,
          },
            h('input', {
              type: 'checkbox',
              className: 'dwm-check',
              checked: item.done,
              disabled: locked || confirming,
              'aria-label': checkboxLabel,
              onChange: () => toggleItem(item),
            }),
            confirming
              ? h('div', { className: 'dwm-inline-actions' },
                h('span', { className: 'dwm-delete-prompt' }, `${t('confirmDeletePrompt')} “${item.text}”`),
                h('button', {
                  type: 'button',
                  className: 'dwm-small dwm-small-danger',
                  autoFocus: true,
                  disabled: locked,
                  onClick: () => deleteItem(item),
                }, t('confirmDelete')),
                h('button', {
                  type: 'button',
                  className: 'dwm-small',
                  disabled: locked,
                  onClick: () => cancelDelete(item),
                }, t('cancel')))
              : [
                  h('div', { className: 'dwm-task-body', key: 'body' },
                    h('span', { className: 'dwm-task-text' }, item.text)),
                  h('div', { className: 'dwm-task-actions', key: 'actions' },
                    h('button', {
                      type: 'button',
                      className: 'dwm-icon-button dwm-task-action',
                      title: t('editTask'),
                      'aria-label': `${t('editTask')}: ${item.text}`,
                      'data-edit-id': item.id,
                      disabled: locked,
                      onClick: () => startEdit(item),
                    }, h(PencilIcon)),
                    h('button', {
                      type: 'button',
                      className: 'dwm-icon-button dwm-task-action dwm-danger-hover',
                      title: t('deleteTask'),
                      'aria-label': `${t('deleteTask')}: ${item.text}`,
                      'data-delete-id': item.id,
                      disabled: locked,
                      onClick: () => deleteItem(item),
                    }, h(TrashIcon))),
                ])
        }

        function statusLabel() {
          if (noteStatus === 'saving') return t('saving')
          if (noteStatus === 'failed') return t('saveFailed')
          if (noteStatus === 'dirty' && draftRestored) return t('draftRestored')
          if (noteStatus === 'dirty') return t('unsaved')
          return t('saved')
        }

        const header = h('header', { className: 'dwm-header' },
          h('div', { className: 'dwm-heading' },
            h('div', { className: 'dwm-eyebrow' }, h(NavMark, { size: 19 }), h('span', null, t('eyebrow'))),
            h('h1', { id: headingId, className: 'dwm-title' }, t('title')),
            h('p', { className: 'dwm-date-label' }, formatDate(date, localeForDate))),
          h('div', { className: 'dwm-datebar', role: 'group', 'aria-label': t('chooseDate') },
            h('button', {
              type: 'button',
              className: 'dwm-icon-button',
              'aria-label': t('previousDay'),
              title: t('previousDay'),
              disabled: pageLocked || phase === 'loading' || previousDate === null,
              onClick: () => void requestDateChange(previousDate),
            }, h(Chevron, { direction: 'left' })),
            h('input', {
              className: 'dwm-date-input',
              type: 'date',
              value: date,
              min: '0001-01-01',
              max: '9999-12-31',
              disabled: pageLocked,
              'aria-label': t('chooseDate'),
              onChange: event => void requestDateChange(event.target.value),
            }),
            h('button', {
              type: 'button',
              className: 'dwm-icon-button',
              'aria-label': t('nextDay'),
              title: t('nextDay'),
              disabled: pageLocked || phase === 'loading' || nextDate === null,
              onClick: () => void requestDateChange(nextDate),
            }, h(Chevron, { direction: 'right' })),
            h('button', {
              type: 'button',
              className: 'dwm-today',
              disabled: pageLocked || date === today,
              onClick: () => void requestDateChange(today),
            }, t('todayButton'))))

        const banner = errorView === null ? null : h('div', {
          className: `dwm-banner${errorView.tone === 'warning' ? ' dwm-banner-warning' : ''}`,
          role: 'alert',
        },
        h('span', { className: 'dwm-banner-mark', 'aria-hidden': true }, '!'),
        h('div', { className: 'dwm-banner-copy' },
          h('p', { className: 'dwm-banner-title' }, errorView.title),
          h('p', { className: 'dwm-banner-body' }, errorView.body),
          errorView.reload
            ? h('div', { className: 'dwm-banner-action' },
              h('button', {
                type: 'button',
                className: 'dwm-secondary',
                disabled: busy,
                onClick: () => void requestReload(),
              }, errorView.tone === 'warning' ? t('conflictReload') : t('retryLoad')))
            : null))

        let content
        if (phase === 'loading') {
          content = h('div', { className: 'dwm-state', role: 'status', 'aria-live': 'polite', 'aria-busy': 'true' },
            h('div', { className: 'dwm-loading-dots', 'aria-hidden': true }, h('span'), h('span'), h('span')),
            h('p', { className: 'dwm-state-body' }, t('loading')))
        } else if (phase === 'error') {
          content = h('div', { className: 'dwm-state', role: 'alert' },
            h('div', { className: 'dwm-state-mark' }, h(NavMark, { size: 40 })),
            h('h2', { className: 'dwm-state-title' }, t('loadErrorTitle')),
            h('p', { className: 'dwm-state-body' }, t('loadErrorBody')),
            h('button', {
              type: 'button',
              className: 'dwm-primary',
              disabled: busy,
              onClick: () => void requestReload(),
            }, t('retryLoad')))
        } else {
          const taskRows = day?.items.map(taskRow)
          const saveStatus = h('span', {
            className: `dwm-save-state dwm-state-${noteStatus}`,
            role: 'status',
            'aria-live': 'polite',
          },
          h('span', { className: 'dwm-save-dot', 'aria-hidden': true }),
          h('span', null, statusLabel()),
          noteStatus === 'failed'
            ? h('button', {
              type: 'button',
              className: 'dwm-link-button',
              disabled: pageLocked,
              onClick: () => void flushNote(),
            }, t('retry'))
            : null)

          content = h('div', { className: 'dwm-main' },
            banner,
            h('section', { className: 'dwm-section', 'aria-labelledby': tasksHeadingId },
              h('div', { className: 'dwm-section-head' },
                h('h2', { id: tasksHeadingId, className: 'dwm-section-title' }, t('tasksTitle')),
                h('div', { className: 'dwm-counts', 'aria-label': `${pending} ${t('open')}, ${completed} ${t('done')}` },
                  h('span', { className: 'dwm-count-number' }, String(pending)),
                  h('span', null, t('open')),
                  h('span', { className: 'dwm-dot', 'aria-hidden': true }, '·'),
                  h('span', { className: 'dwm-count-number' }, String(completed)),
                  h('span', null, t('done')))),
              h('form', { className: 'dwm-add', onSubmit: submitAdd },
                h('input', {
                  ref: addInputRef,
                  className: 'dwm-input',
                  type: 'text',
                  value: addText,
                  placeholder: t('addPlaceholder'),
                  'aria-label': t('taskInputLabel'),
                  readOnly: pageLocked,
                  onChange: event => setAddText(clampCharacters(event.target.value, MAX_TASK_LENGTH)),
                }),
                h('button', {
                  type: 'submit',
                  className: 'dwm-primary',
                  disabled: !canAdd,
                  title: canAdd ? undefined : t('addTask'),
                }, t('addTask'))),
              taskRows && taskRows.length > 0
                ? h('ul', { className: 'dwm-task-list' }, taskRows)
                : h('div', { className: 'dwm-empty' },
                  h('div', { className: 'dwm-empty-mark' }, h(NavMark, { size: 42 })),
                  h('h3', { className: 'dwm-empty-title' }, t('emptyTitle')),
                  h('p', { className: 'dwm-empty-body' }, t('emptyBody')))),
            h('section', { className: 'dwm-section', 'aria-labelledby': noteHeadingId },
              h('div', { className: 'dwm-section-head' },
                h('div', null,
                  h('h2', { id: noteHeadingId, className: 'dwm-section-title' }, t('noteTitle')),
                  h('p', { className: 'dwm-section-hint' }, t('noteHint'))),
                saveStatus),
              h('div', { className: 'dwm-note-card' },
                h('textarea', {
                  className: 'dwm-note',
                  value: noteDraft,
                  placeholder: t('notePlaceholder'),
                  'aria-label': t('noteAriaLabel'),
                  readOnly: pageLocked,
                  onChange: onNoteChange,
                  onBlur: () => { if (!pageLocked) void flushNote() },
                }),
                h('div', { className: 'dwm-note-meta' },
                  h('span', { className: 'dwm-char-count' }, `${noteLength} / ${MAX_NOTE_LENGTH}`)))))
        }

        return h('section', { ref: rootRef, className: 'dwm-root', 'aria-labelledby': headingId },
          h('style', null, CSS),
          h('div', { className: 'dwm-frame' },
            header,
            content,
            h('footer', { className: 'dwm-footer' }, h(LockIcon), h('span', null, t('localOnly')))))
      }

      function SidebarIcon({ size, active }) {
        useSyncExternalStore(subscribeLocale, localeRevision, localeRevision)
        return h(NavMark, { size, active })
      }

      ctx.effect(() => locale.register(NS, 'zh', ZH), 'daily-work-memo: Chinese dictionary')
      ctx.effect(() => locale.register(NS, 'en', EN), 'daily-work-memo: English dictionary')
      slots.inject('sidebar.panellist', () => slots.register({
        name: 'sidebar.panellist',
        id: SID,
        order: 20,
        label: () => locale.bind(NS)('navLabel'),
      }, SidebarIcon))
      slots.inject('main', () => slots.register({
        name: 'main',
        key: SID,
      }, MemoPage))
    }
    return { apply: applyTo }
  },
})
