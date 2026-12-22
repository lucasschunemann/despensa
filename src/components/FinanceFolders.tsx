import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { haptic } from '../lib/haptics'
import type { ExpenseFolder } from '../lib/types'
import { Row, Sheet } from './ui'

export type FolderFilter = 'all' | 'unfiled' | string

/** Filtro por pasta: palavras numa faixa, com um traço que desliza até a escolhida. */
export function FolderChips({ folders, active, onChange }: { folders: ExpenseFolder[]; active: FolderFilter; onChange: (id: FolderFilter) => void }) {
  const reduced = useReducedMotion()
  const options = [{ id: 'all', name: 'todas' }, ...folders, { id: 'unfiled', name: 'sem pasta' }]
  return (
    <nav className="chips" aria-label="Pastas das contas" data-rise>
      {options.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          className="chip"
          aria-pressed={active === id}
          onClick={(event) => {
            haptic('light')
            onChange(id)
            event.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
          }}
        >
          {name}
          {active === id && <motion.i layoutId="pasta-ativa" transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 30 }} />}
        </button>
      ))}
    </nav>
  )
}

/** Criar ou editar uma pasta. `folder` nulo = nova. */
export function FolderSheet({ open, folder, onClose, onSave, onDelete }: {
  open: boolean
  folder: ExpenseFolder | null
  onClose: () => void
  onSave: (name: string) => void
  onDelete: (folder: ExpenseFolder) => void
}) {
  const [name, setName] = useState('')
  useEffect(() => {
    if (!open) return
    setName(folder?.name ?? '')
  }, [open, folder])
  return (
    <Sheet open={open} onClose={onClose} title={folder ? 'editar pasta' : 'nova pasta'}>
      <form className="sheet-form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave(name.trim()) }}>
        <input className="field" data-autofocus value={name} onChange={(e) => setName(e.target.value)} placeholder="ex.: casa" maxLength={36} aria-label="Nome da pasta" enterKeyHint="done" />
        <button type="submit" className="btn btn-primary" disabled={!name.trim()}>{folder ? 'salvar' : 'criar pasta'}</button>
        {folder && <button type="button" className="btn btn-plain is-danger" onClick={() => onDelete(folder)}>apagar pasta</button>}
      </form>
    </Sheet>
  )
}

/** Para onde levar as contas selecionadas. */
export function MoveSheet({ open, count, folders, onMove, onClose }: {
  open: boolean
  count: number
  folders: ExpenseFolder[]
  onMove: (folderId: string | null) => void
  onClose: () => void
}) {
  return (
    <Sheet open={open} onClose={onClose} title={`mover ${count} ${count === 1 ? 'conta' : 'contas'}`}>
      <div className="group-body">
        {folders.map((folder) => (
          <Row key={folder.id} title={folder.name} chevron onClick={() => onMove(folder.id)} />
        ))}
        <Row title="sem pasta" chevron onClick={() => onMove(null)} />
      </div>
    </Sheet>
  )
}
