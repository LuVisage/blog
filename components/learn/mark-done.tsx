'use client'

import { IconCheck, IconCircle } from '@tabler/icons-react'
import type { CourseId } from '@/lib/courses'
import { useLessonProgress } from './use-progress'

/**
 * 标记完成。状态只有两种：未完成（朱红实心按钮）与已完成（描边按钮）。
 * data-js-only：关掉 JS 时整块摘除 —— 一个按下去什么都不做的按钮比没有按钮更糟。
 */
export function MarkDone({ course, slug, label = '标记本课完成' }: { course: CourseId; slug: string; label?: string }) {
  const { progress, toggleDone } = useLessonProgress(course, slug)
  const done = progress.done

  return (
    <button
      type="button"
      aria-pressed={done}
      data-js-only
      onClick={() => toggleDone(slug)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-ds-1 border px-4 text-[14px] font-medium transition-transform duration-200 active:scale-[.98] ${
        done ? 'border-ds-line bg-ds-surface text-ds-ink-2' : 'border-ds-accent bg-ds-accent text-ds-on-accent'
      }`}
    >
      {done ? <IconCheck size={16} strokeWidth={2} /> : <IconCircle size={16} strokeWidth={1.5} />}
      {done ? '已完成' : label}
    </button>
  )
}
