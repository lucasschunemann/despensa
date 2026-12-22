import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ExpensesStore } from '../hooks/useExpenses'
import type { ItemsStore } from '../hooks/useItems'
import { useViewportFit } from '../hooks/useViewportFit'
import type { WishesStore } from '../hooks/useWishes'
import { summarize } from '../lib/balance'
import { haptic } from '../lib/haptics'
import { formatAmount, formatBRL, parseExpenseEntry } from '../lib/money'
import { parseEntry } from '../lib/parse'
import { sound } from '../lib/sound'
import { PEOPLE } from '../lib/types'
import { forecast, sortWishes, whenLabel } from '../lib/wishes'
import { Digits } from './Digits'
import { launch } from './launch'
import type { View } from './TabBar'
import { Composer, Dock, Screen, Segmented } from './ui'

type CaptureMode = 'lista' | 'contas' | 'desejos'

interface Props {
  me: string
  items: ItemsStore
  expenses: ExpensesStore
  wishes: WishesStore
  onOpen: (view: View) => void
}

function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5) return 'boa madrugada'
  if (hour < 12) return 'bom dia'
  if (hour < 18) return 'boa tarde'
  return 'boa noite'
}

const CAPTURE: Record<CaptureMode, { aria: string; placeholder: string; action: string; where: string }> = {
  lista: { aria: 'Adicionar ao mercado', placeholder: 'adicionar', action: 'Adicionar à lista', where: 'na lista' },
  contas: { aria: 'Adicionar conta', placeholder: 'internet 129,90 dia 15', action: 'Adicionar conta', where: 'nas contas' },
  desejos: { aria: 'Adicionar desejo', placeholder: 'poltrona 1.490', action: 'Adicionar desejo', where: 'nos desejos' },
}

export function HomeScreen({ me, items, expenses, wishes, onOpen }: Props) {
  useViewportFit()
  const reduced = useReducedMotion()
  const input = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<CaptureMode>('lista')
  const [entry, setEntry] = useState('')
  const [feedback, setFeedback] = useState('')
  const [writing, setWriting] = useState(false)
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(leave.current), [])

  const pendingItems = items.items.filter((item) => item.status === 'pendente')
  const pendingBills = expenses.expenses.filter((expense) => expense.status === 'pendente')
  const month = summarize(expenses.expenses, PEOPLE)
  const nextBill = [...pendingBills].sort((a, b) => (a.due_day ?? 99) - (b.due_day ?? 99))[0]
  const overdue = pendingBills.filter((bill) => bill.due_day && bill.due_day < new Date().getDate()).length
  const queue = sortWishes(wishes.wishes.filter((wish) => wish.status === 'querendo'))
  const nextWish = queue[0]
  const nextWhen = nextWish ? whenLabel(forecast(queue, wishes.savingsCents).get(nextWish.id)?.monthsAway ?? null) : null

  const parsedMarket = mode === 'lista' ? parseEntry(entry) : null
  const parsedMoney = mode !== 'lista' ? parseExpenseEntry(entry) : null
  const canSubmit = mode === 'lista' ? Boolean(parsedMarket && items.ready) : Boolean(parsedMoney && (mode === 'contas' ? expenses.ready : wishes.ready))

  const selectMode = (next: CaptureMode) => {
    setMode(next)
    setFeedback('')
    requestAnimationFrame(() => input.current?.focus())
  }

  const submit = () => {
    if (!canSubmit) return
    const name = (parsedMarket?.name ?? parsedMoney?.title)!
    launch(name, `[data-tile="${mode}"] .headline-figure`)
    if (parsedMarket) items.add(parsedMarket.name, parsedMarket.quantity)
    else if (parsedMoney && mode === 'contas') expenses.add(parsedMoney, {})
    else if (parsedMoney) wishes.add(parsedMoney.title, parsedMoney.amountCents)
    setFeedback(`${name} ${CAPTURE[mode].where}`)
    sound.unlock()
    sound.add()
    haptic('success')
    setEntry('')
  }

  // o campo devolve o que o app entendeu do que está escrito
  const understood = parsedMoney
    ? `${parsedMoney.title}${parsedMoney.amountCents ? ` · ${formatBRL(parsedMoney.amountCents)}` : ''}${parsedMoney.dueDay ? ` · dia ${parsedMoney.dueDay}` : ''}`
    : parsedMarket
      ? `${parsedMarket.name}${parsedMarket.quantity ? ` · ${parsedMarket.quantity}` : ''}`
      : ''

  const rows: Array<{ view: CaptureMode; name: string; ready: boolean; figure: string; note: string }> = [
    {
      view: 'lista', name: 'mercado', ready: items.ready, figure: String(pendingItems.length),
      note: pendingItems.length ? pendingItems.map((item) => item.name.toLowerCase()).join(', ') : items.items.length ? 'tudo no carrinho' : 'nada faltando',
    },
    {
      view: 'contas', name: 'contas', ready: expenses.ready, figure: formatAmount(month.pendingCents),
      note: overdue ? `${overdue} ${overdue === 1 ? 'atrasada' : 'atrasadas'}` : nextBill ? `${nextBill.title.toLowerCase()}${nextBill.due_day ? `, dia ${nextBill.due_day}` : ''}` : month.totalCents ? 'tudo pago' : 'nada lançado',
    },
    {
      view: 'desejos', name: 'desejos', ready: wishes.ready, figure: String(queue.length),
      note: nextWish ? `${nextWish.title.toLowerCase()}${nextWhen ? (nextWhen === 'já dá' ? ', já dá para comprar' : `, em ${nextWhen}`) : ''}` : 'nenhum ainda',
    },
  ]

  return (
    <Screen
      title={`${greeting()}, ${me}`}
      className="home"
      footer={
        <Dock>
          <div
            onFocus={() => { clearTimeout(leave.current); setWriting(true) }}
            // no iPhone o campo perde o foco antes do toque na opção: espera um instante para sumir
            onBlur={() => { leave.current = setTimeout(() => { setWriting(false); setFeedback('') }, 250) }}
          >
            <AnimatePresence initial={false}>
              {(writing || entry) && (
                <motion.div className="capture-top" initial={{ opacity: 0, y: reduced ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : 14 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
                  <Segmented
                    label="Onde adicionar"
                    value={mode}
                    onChange={selectMode}
                    options={[
                      { value: 'lista', label: 'mercado' },
                      { value: 'contas', label: 'conta' },
                      { value: 'desejos', label: 'desejo' },
                    ]}
                  />
                  <p className="capture-hint" role="status">{entry ? understood : feedback}</p>
                </motion.div>
              )}
            </AnimatePresence>
            <Composer
              inputRef={input}
              value={entry}
              onChange={(value) => { setEntry(value); setFeedback('') }}
              onSubmit={submit}
              canSubmit={canSubmit}
              placeholder={CAPTURE[mode].placeholder}
              label={CAPTURE[mode].aria}
              sendLabel={CAPTURE[mode].action}
            />
          </div>
        </Dock>
      }
    >
      <div className="index">
        {rows.map((row) => (
          <motion.button
            key={row.view}
            type="button"
            className="index-row"
            data-tile={row.view}
            whileTap={reduced ? undefined : { scale: 0.975 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            onClick={() => { haptic('light'); sound.open(); onOpen(row.view) }}
          >
            <span className="headline" data-shared={row.view} data-rise>
              <span className="headline-in">
                <strong>{row.name}</strong>
                <span className="headline-figure">{row.ready && <Digits text={row.figure} />}</span>
              </span>
            </span>
            <span className="index-note" data-rise>{row.ready ? row.note : '\u00a0'}</span>
          </motion.button>
        ))}
      </div>
    </Screen>
  )
}
