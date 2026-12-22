import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ART } from '../lib/brand'

const EASE = [0.32, 0.72, 0, 1] as const
const loop = { duration: 3.6, repeat: Infinity, repeatDelay: 0.4, ease: EASE }

/** As quatro cenas da apresentação: o gesto acontecendo, sem mais nada em volta. */
export function Demo({ step }: { step: number }) {
  return (
    <div className="demo" aria-hidden>
      {step === 0 && <Drawn />}
      {step === 1 && <Typed text="luz 180 dia 10" />}
      {step === 2 && <Swiped />}
      {step === 3 && <Shared />}
    </div>
  )
}

/** A marca se desenha e o ponto cai dentro. */
function Drawn() {
  const reduced = useReducedMotion()
  const { jar, dot } = ART
  const top = jar.y - jar.stroke / 2
  const side = jar.h + jar.stroke
  return (
    <svg width="132" height="132" viewBox={`${280 - side / 2} ${top} ${side} ${side}`} overflow="visible">
      <motion.rect x={jar.x} y={jar.y} width={jar.w} height={jar.h} rx={jar.r} fill="none" stroke="currentColor" strokeWidth={jar.stroke} initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: EASE }} />
      <motion.circle cx={dot.cx} cy={dot.cy} r={dot.r} fill="currentColor" initial={reduced ? false : { y: -150, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 13, delay: 0.75 }} />
    </svg>
  )
}

function Typed({ text }: { text: string }) {
  const reduced = useReducedMotion()
  const [length, setLength] = useState(reduced ? text.length : 0)
  useEffect(() => {
    if (reduced) return
    const timer = setInterval(() => setLength((n) => (n > text.length + 14 ? 0 : n + 1)), 110)
    return () => clearInterval(timer)
  }, [reduced, text])
  return <div className="demo-field">{text.slice(0, length)}<i /></div>
}

function Swiped() {
  const reduced = useReducedMotion()
  const run = (values: Record<string, Array<number | string>>, times: number[]) => (reduced ? {} : { animate: values, transition: { ...loop, times } })
  return (
    <motion.div className="demo-row" {...run({ x: [0, 0, 72, 0, 0] }, [0, 0.12, 0.32, 0.46, 1])}>
      <span className="demo-check"><motion.i {...run({ scale: [0, 0, 1, 1, 0] }, [0, 0.4, 0.5, 0.94, 1])} /></span>
      <motion.span className="demo-name" {...run({ backgroundSize: ['0% 1.5px', '0% 1.5px', '100% 1.5px', '100% 1.5px', '0% 1.5px'] }, [0, 0.44, 0.6, 0.94, 1])}>leite integral</motion.span>
    </motion.div>
  )
}

function Shared() {
  const reduced = useReducedMotion()
  return (
    <div className="demo-pair">
      {[0, 1].map((side) => (
        <span key={side} className="demo-phone">
          <motion.i {...(reduced ? {} : { animate: { opacity: [0, 0, 1, 1, 0], y: [14, 14, 0, 0, 0] }, transition: { ...loop, times: [0, 0.1 + side * 0.18, 0.26 + side * 0.18, 0.92, 1] } })} />
        </span>
      ))}
    </div>
  )
}
