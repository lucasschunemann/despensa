import { animate, useReducedMotion } from 'motion/react'
import { useRef, useState } from 'react'
import { haptic } from '../lib/haptics'
import { formatBRL } from '../lib/money'
import { isCurrentMonth } from '../lib/month'
import { sound } from '../lib/sound'
import type { Expense } from '../lib/types'

/** Quanto vence, sem ter sido pago, do dia 1 até o dia escolhido. */
export const dueUntil = (expenses: Expense[], day: number) =>
  expenses.reduce((sum, e) => (e.status === 'pendente' && e.due_day && e.due_day <= day ? sum + e.amount_cents : sum), 0)

/**
 * O mês inteiro numa régua: um traço por dia, mais alto onde vence conta. Passar o dedo mostra
 * quanto precisa estar na conta até aquele dia, e os dias perto do dedo crescem como no Dock do Mac.
 */
export function MonthStrip({ expenses, month, onScrub, mini = false }: { expenses: Expense[]; month: string; onScrub?: (day: number | null) => void; mini?: boolean }) {
  const [year, m] = month.split('-').map(Number)
  const days = new Date(year, m, 0).getDate()
  const today = isCurrentMonth(month) ? new Date().getDate() : null
  const [active, setActive] = useState<number | null>(null)
  const track = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const lens = useRef({ at: 0, power: 0, goal: 0 })

  /** Cada traço cresce conforme a distância até o dedo. */
  const magnify = () => {
    const { at, power } = lens.current
    track.current?.querySelectorAll<HTMLElement>('.day i').forEach((bar, i) => {
      const near = Math.exp(-((i + 0.5 - at) ** 2) / 5) * power
      bar.style.transform = near > 0.004 ? `scale(${1 + near * 0.75}, ${1 + near * 0.42})` : ''
    })
  }
  const touch = (clientX: number | null) => {
    if (reduced) return
    if (clientX !== null) {
      const box = track.current!.getBoundingClientRect()
      lens.current.at = ((clientX - box.left) / box.width) * days
    }
    const goal = clientX === null ? 0 : 1
    if (goal !== lens.current.goal) {
      lens.current.goal = goal
      animate(lens.current.power, goal, { type: 'spring', stiffness: 380, damping: 26, onUpdate: (v) => { if (lens.current.goal === goal) { lens.current.power = v; magnify() } } })
    } else magnify()
  }

  const byDay = new Map<number, { cents: number; pending: boolean }>()
  for (const e of expenses) {
    if (!e.due_day) continue
    const day = Math.min(e.due_day, days)
    const now = byDay.get(day) ?? { cents: 0, pending: false }
    byDay.set(day, { cents: now.cents + e.amount_cents, pending: now.pending || e.status === 'pendente' })
  }
  const max = Math.max(1, ...[...byDay.values()].map((d) => d.cents))

  const pick = (day: number | null) => {
    if (day === active) return
    if (day !== null) {
      if (byDay.has(day)) { haptic('light'); sound.tick() }
    }
    setActive(day)
    onScrub?.(day)
  }
  const at = (clientX: number) => {
    const box = track.current!.getBoundingClientRect()
    return Math.max(1, Math.min(days, Math.ceil(((clientX - box.left) / box.width) * days)))
  }

  const bars = Array.from({ length: days }, (_, i) => {
    const day = i + 1
    const info = byDay.get(day)
    const state = !info ? '' : !info.pending ? ' is-paid' : today && day < today ? ' is-late' : ' is-due'
    return (
      <span key={day} className={`day${state}${day === today ? ' is-today' : ''}${active !== null && day > active ? ' is-after' : ''}${day === active ? ' is-active' : ''}`}>
        <i style={{ height: info ? `${28 + 72 * Math.sqrt(info.cents / max)}%` : undefined }} />
      </span>
    )
  })

  if (mini) return <div className="strip is-mini" aria-hidden><div className="strip-days">{bars}</div></div>

  const shown = active ?? today ?? days
  return (
    <div className="strip">
      <div
        className="strip-days"
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label="Quanto vence até o dia"
        aria-valuemin={1}
        aria-valuemax={days}
        aria-valuenow={shown}
        aria-valuetext={`até dia ${shown}: ${formatBRL(dueUntil(expenses, shown))}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); touch(e.clientX); pick(at(e.clientX)) }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) { touch(e.clientX); pick(at(e.clientX)) } }}
        onPointerUp={() => { touch(null); pick(null) }}
        onPointerCancel={() => { touch(null); pick(null) }}
        onBlur={() => { touch(null); pick(null) }}
        onKeyDown={(e) => {
          const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
          if (delta) { e.preventDefault(); pick(Math.max(1, Math.min(days, shown + delta))) }
          if (e.key === 'Escape') pick(null)
        }}
      >
        {bars}
      </div>
      <div className="strip-scale" aria-hidden>
        <span style={{ left: `${(0.5 / days) * 100}%` }}>1</span>
        {today && today > 3 && today < days - 2 && <span className="is-today" style={{ left: `${((today - 0.5) / days) * 100}%` }}>hoje</span>}
        <span style={{ left: `${((days - 0.5) / days) * 100}%` }}>{days}</span>
      </div>
    </div>
  )
}
