/** Número em que cada algarismo rola sozinho até o novo valor, como no relógio do iPhone. */
export function Digits({ text, className = '' }: { text: string; className?: string }) {
  const chars = [...text]
  return (
    <span className={`digits ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span className="digits-row" aria-hidden>
        {chars.map((char, i) => {
          // contado da direita: a casa das unidades continua sendo ela mesma quando o número cresce
          const key = chars.length - i
          return /\d/.test(char)
            ? <span key={`d${key}`} className="digit"><span style={{ transform: `translateY(${-10 * Number(char)}%)` }}>{'0123456789'.split('').map((n) => <i key={n}>{n}</i>)}</span></span>
            : <span key={`c${key}`} className="digit-sign">{char === ' ' || char === '\u00a0' ? '\u00a0' : char}</span>
        })}
      </span>
    </span>
  )
}
