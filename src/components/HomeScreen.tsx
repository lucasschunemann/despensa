import { motion, useReducedMotion } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'
import type { ExpensesStore } from '../hooks/useExpenses'
import type { ItemsStore } from '../hooks/useItems'
import type { WishesStore } from '../hooks/useWishes'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useViewportFit } from '../hooks/useViewportFit'
import { summarize } from '../lib/balance'
import { haptic } from '../lib/haptics'
import { formatBRL, parseExpenseEntry } from '../lib/money'
import { parseEntry } from '../lib/parse'
import { sound } from '../lib/sound'
import { PEOPLE } from '../lib/types'
import { forecast, sortWishes, whenLabel } from '../lib/wishes'
import { Avatar } from './Avatar'
import { WishArt } from './Covers'
import { Digits } from './Digits'
import { pulse } from './Ground'
import { Jar } from './Jar'
import { jarItem } from './ListScreen'
import { Money } from './Money'
import { MonthStrip } from './MonthStrip'
import type { View } from './TabBar'
import { Composer, Dock, Icon, Screen, Segmented } from './ui'

type CaptureMode = 'lista' | 'contas' | 'desejos'

interface Props {
  me: string
  items: ItemsStore
  expenses: ExpensesStore
  wishes: WishesStore
  /** mês que está carregado em `expenses` */
  month: string
  onOpen: (view: View) => void
}

const TODAY = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5) return 'boa madrugada'
  if (hour < 12) return 'bom dia'
  if (hour < 18) return 'boa tarde'
  return 'boa noite'
}

const CAPTURE: Record<CaptureMode, { aria: string; placeholder: string; action: string; where: string }> = {
  lista: { aria: 'Adicionar ao mercado', placeholder: '2 leites', action: 'Adicionar à lista', where: 'na lista' },
  contas: { aria: 'Adicionar conta', placeholder: 'internet 129,90 dia 15', action: 'Adicionar conta', where: 'nas contas' },
  desejos: { aria: 'Adicionar desejo', placeholder: 'poltrona 1.490', action: 'Adicionar desejo', where: 'nos desejos' },
}

export function HomeScreen({ me, items, expenses, wishes, month: currentMonth, onOpen }: Props) {
  useViewportFit()
  const tall = useMediaQuery('(min-height: 740px)')
  const input = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<CaptureMode>('lista')
  const [entry, setEntry] = useState('')
  const [feedback, setFeedback] = useState('')

  const pendingItems = items.items.filter((item) => item.status === 'pendente')
  const cartItems = items.items.filter((item) => item.status === 'pegado')
  const pendingBills = expenses.expenses.filter((expense) => expense.status === 'pendente')
  const month = summarize(expenses.expenses, PEOPLE)
  const nextBill = [...pendingBills].sort((a, b) => (a.due_day ?? 99) - (b.due_day ?? 99))[0]
  const overdue = pendingBills.filter((bill) => bill.due_day && bill.due_day < new Date().getDate()).length
  const queue = sortWishes(wishes.wishes.filter((wish) => wish.status === 'querendo'))
  const nextWish = queue[0]
  const plan = forecast(queue, wishes.savingsCents)
  const nextWhen = nextWish ? whenLabel(plan.get(nextWish.id)?.monthsAway ?? null) : null
  const ready = items.ready && expenses.ready && wishes.ready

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
    if (mode === 'lista' && parsedMarket) {
      items.add(parsedMarket.name, parsedMarket.quantity)
      setFeedback(`${parsedMarket.name} ${CAPTURE.lista.where}`)
    } else if (mode === 'contas' && parsedMoney) {
      expenses.add(parsedMoney, {})
      setFeedback(`${parsedMoney.title} ${CAPTURE.contas.where}`)
    } else if (mode === 'desejos' && parsedMoney) {
      wishes.add(parsedMoney.title, parsedMoney.amountCents)
      setFeedback(`${parsedMoney.title} ${CAPTURE.desejos.where}`)
    }
    sound.unlock()
    sound.add()
    haptic('success')
    pulse(input.current, 0.5)
    setEntry('')
  }

  // o campo devolve o que o app entendeu do que está escrito
  const understood = parsedMoney
    ? `${parsedMoney.title}${parsedMoney.amountCents ? ` · ${formatBRL(parsedMoney.amountCents)}` : ''}${parsedMoney.dueDay ? ` · dia ${parsedMoney.dueDay}` : ''}`
    : parsedMarket
      ? `${parsedMarket.name}${parsedMarket.quantity ? ` · ${parsedMarket.quantity}` : ''}`
      : ''
  const hint = entry ? understood : feedback

  const open = (view: View) => {
    haptic('light')
    onOpen(view)
  }

  const names = pendingItems.slice(0, 4).map((item) => item.name.toLowerCase())
  const rest = pendingItems.length - names.length
  const missing = names.length ? `${names.join(', ')}${rest > 0 ? ` e mais ${rest}` : ''}` : cartItems.length ? 'tudo no carrinho' : ''

  return (
    <Screen
      title={`${greeting()}, ${me}`}
      subtitle={TODAY.format(new Date())}
      className="home on-ground"
      bare
      footer={
        <Dock>
          <div className="capture-top">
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
            <p className="capture-hint" role="status">{hint}</p>
          </div>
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
        </Dock>
      }
    >
      <Panel view="lista" onOpen={open} className="basket">
        <span className="basket-text" data-rise>
          <span className="tile-name">mercado</span>
          <span className="basket-count">{ready && <Digits text={String(pendingItems.length)} />}</span>
          <span className="basket-unit">{!ready ? '' : pendingItems.length === 1 ? 'item para pegar' : 'itens para pegar'}</span>
          <span className="tile-note">{ready ? missing : ''}</span>
        </span>
        {ready && (
          <span className="jar-slot" data-shared="lista">
            <Jar size={tall ? 164 : 128} progress={items.items.length ? cartItems.length / items.items.length : 0} items={cartItems.map(jarItem)} />
          </span>
        )}
      </Panel>

      <div className="tiles">
        <Panel view="contas" onOpen={open} className="tile">
          <span className="tile-name">contas</span>
          <span className="tile-value">{!ready ? '' : month.pendingCents ? <Money cents={month.pendingCents} /> : 'tudo pago'}</span>
          <span className={`tile-note${overdue ? ' is-late' : ''}`}>
            {overdue > 0 ? `${overdue} ${overdue === 1 ? 'atrasada' : 'atrasadas'}` : nextBill ? `${nextBill.title.toLowerCase()}${nextBill.due_day ? `, dia ${nextBill.due_day}` : ''}` : ''}
          </span>
          <span className="tile-object" data-shared="contas"><MonthStrip mini expenses={expenses.expenses} month={currentMonth} /></span>
        </Panel>

        <Panel view="desejos" onOpen={open} className="tile">
          <span className="tile-name">desejos</span>
          <span className="tile-value is-title">{!ready ? '' : nextWish ? nextWish.title.toLowerCase() : 'nenhum ainda'}</span>
          <span className="tile-note">{nextWish ? (nextWhen ? (nextWhen === 'já dá' ? 'já dá para comprar' : `dá em ${nextWhen}`) : formatBRL(nextWish.price_cents)) : ''}</span>
          <span className="tile-object tile-photos" data-shared="desejos" aria-hidden>
            {queue.slice(0, 3).map((wish) => <span key={wish.id} className="wish-photo"><WishArt wish={wish} /></span>)}
          </span>
        </Panel>
      </div>

      {month.debt && (
        <button type="button" className="home-debt" data-rise onClick={() => open('contas')}>
          <Avatar person={month.debt.from} size={32} />
          <span>{month.debt.from === me ? <>você deve <strong>{formatBRL(month.debt.cents)}</strong> para {month.debt.to}</> : <>{month.debt.from} te deve <strong>{formatBRL(month.debt.cents)}</strong></>}</span>
          <Icon name="right" size={16} className="row-chevron" />
        </button>
      )}
    </Screen>
  )
}

/** Painel do início. O objeto dentro dele (data-shared) voa até a tela do módulo (Stage). */
function Panel({ view, onOpen, className, children }: { view: View; onOpen: (view: View) => void; className: string; children: ReactNode }) {
  const reduced = useReducedMotion()
  return (
    <div data-rise className={`${className}-slot`}>
      <motion.button
        type="button"
        className={className}
        data-tile={view}
        whileTap={reduced ? undefined : { scale: 0.965 }}
        transition={{ type: 'spring', stiffness: 520, damping: 30 }}
        onClick={() => { sound.open(); onOpen(view) }}
      >
        {children}
      </motion.button>
    </div>
  )
}
