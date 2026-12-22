import { useId } from 'react'
import { ART, squircle } from '../lib/brand'
// Os avatares são os dois gatos: Bela joga o tomate, Lucas desvia.
// Trocar as imagens: substitua os arquivos e rode `node scripts/avatars.mjs <bela> <lucas>`.
const FILES: Record<string, { full: string; face: string }> = {
  Bela: { full: '/avatars/bela.webp', face: '/avatars/bela-face.webp' },
  Lucas: { full: '/avatars/lucas.webp', face: '/avatars/lucas-face.webp' },
}

interface Props {
  person: string
  size?: number
  variant?: 'face' | 'full'
}

export function Avatar({ person, size = 24, variant = 'face' }: Props) {
  const src = FILES[person]?.[variant]

  if (!src) {
    return (
      <span className="avatar avatar-letter" style={{ width: size, height: size }} aria-label={person}>
        {person.charAt(0)}
      </span>
    )
  }

  // a versão inteira não é recortada em círculo: o meme precisa do quadro todo
  return (
    <img
      className={variant === 'full' ? 'avatar avatar-full' : 'avatar'}
      src={src}
      width={size}
      height={size}
      alt={person}
      draggable={false}
    />
  )
}

/** O desenho do ícone, na cor do texto, com o ponto na cor de ação. Para a marca dentro do app. */
export function Mark({ size = 20 }: { size?: number }) {
  const { jar, dot } = ART
  const top = jar.y - jar.stroke / 2
  const side = jar.h + jar.stroke
  return (
    <svg className="brand-mark" width={size} height={size} viewBox={`${280 - side / 2} ${top} ${side} ${side}`} aria-hidden>
      <rect x={jar.x} y={jar.y} width={jar.w} height={jar.h} rx={jar.r} fill="none" stroke="currentColor" strokeWidth={jar.stroke} />
      <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill="var(--mark-dot)" />
    </svg>
  )
}

const ICON_SHAPE = squircle(560)

/** O ícone do app como aparece na Tela de Início, no formato contínuo da Apple. */
export function AppIcon({ size = 84 }: { size?: number }) {
  const id = useId()
  const { jar, dot } = ART
  return (
    <svg className="app-icon" width={size} height={size} viewBox="0 0 560 560" aria-hidden>
      <defs><clipPath id={id}><path d={ICON_SHAPE} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect width="560" height="560" fill={ART.paper} />
        <rect x={jar.x} y={jar.y} width={jar.w} height={jar.h} rx={jar.r} fill="none" stroke={ART.ink} strokeWidth={jar.stroke} />
        <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={ART.green} />
      </g>
      <path d={ICON_SHAPE} fill="none" stroke="#000" strokeOpacity="0.08" strokeWidth="3" />
    </svg>
  )
}

// Tomate do easter egg (quem diria que ia ter um tomate no design system).
export function Tomato({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="23" r="14.5" fill="#E33B2E" />
      <g fill="#3F8F4A">
        <path d="M20 12.5 8.8 7.2c-.7-.3-1.4.5-1 1.2l4.6 6.6c.5.7 1.5.4 1.7-.4l.6-2.1Z" />
        <path d="M20 12.5 31.2 7.2c.7-.3 1.4.5 1 1.2l-4.6 6.6c-.5.7-1.5.4-1.7-.4l-.6-2.1Z" />
        <path d="M20 13.5c-1.9 0-3.4-1-4.2-2.6-.3-.7.4-1.4 1.1-1.1 1 .4 2 .6 3.1.6s2.1-.2 3.1-.6c.7-.3 1.4.4 1.1 1.1-.8 1.6-2.3 2.6-4.2 2.6Z" />
        <rect x="18.8" y="5.6" width="2.4" height="6" rx="1.2" />
      </g>
      <ellipse cx="14.6" cy="18.5" rx="3.1" ry="2.1" fill="#fff" opacity=".28" transform="rotate(-24 14.6 18.5)" />
    </svg>
  )
}
