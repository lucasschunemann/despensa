import { formatBRL } from '../lib/money'
import { Digits } from './Digits'

/** Valor em reais; os algarismos rolam até o número novo. */
export function Money({ cents, className }: { cents: number; className?: string }) {
  return <Digits className={className} text={formatBRL(cents)} />
}
