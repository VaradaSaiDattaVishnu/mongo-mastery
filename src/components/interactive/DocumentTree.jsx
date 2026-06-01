import { useState } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'

function getBsonType(value) {
  if (value === null) return 'null'
  if (value === undefined) return 'undefined'
  if (Array.isArray(value)) return 'array'
  if (value instanceof Date) return 'date'
  if (typeof value === 'object') return 'object'
  return typeof value
}

const typeColors = {
  string: 'text-[#C3E88D]',
  number: 'text-[#F78C6C]',
  boolean: 'text-[#FF5370]',
  null: 'text-ink-muted',
  undefined: 'text-ink-muted',
  date: 'text-[#C792EA]',
  object: 'text-ink-primary',
  array: 'text-ink-primary',
}

const typeBadgeColors = {
  string: 'bg-[#C3E88D]/10 text-[#C3E88D]',
  number: 'bg-[#F78C6C]/10 text-[#F78C6C]',
  boolean: 'bg-[#FF5370]/10 text-[#FF5370]',
  null: 'bg-ink-muted/10 text-ink-muted',
  date: 'bg-[#C792EA]/10 text-[#C792EA]',
  object: 'bg-[#82AAFF]/10 text-[#82AAFF]',
  array: 'bg-[#89DDFF]/10 text-[#89DDFF]',
}

function TreeNode({ keyName, value, depth = 0, defaultOpen = true }) {
  const type = getBsonType(value)
  const isExpandable = type === 'object' || type === 'array'
  const [open, setOpen] = useState(defaultOpen && depth < 2)

  const renderValue = () => {
    if (value === null) return <span className="text-ink-muted italic">null</span>
    if (value === undefined) return <span className="text-ink-muted italic">undefined</span>
    if (value instanceof Date) return <span className="text-[#C792EA]">ISODate("{value.toISOString()}")</span>
    if (typeof value === 'string') return <span className="text-[#C3E88D]">"{value}"</span>
    if (typeof value === 'number') return <span className="text-[#F78C6C]">{value}</span>
    if (typeof value === 'boolean') return <span className="text-[#FF5370]">{value.toString()}</span>
    return null
  }

  if (!isExpandable) {
    return (
      <div className="flex items-center gap-1 py-0.5 font-mono text-xs" style={{ paddingLeft: depth * 16 }}>
        <span className="w-4" />
        {keyName !== undefined && (
          <span className="text-[#82AAFF]">"{keyName}"</span>
        )}
        {keyName !== undefined && <span className="text-ink-muted">: </span>}
        {renderValue()}
        <span className={`ml-2 text-[9px] px-1 py-0.5 rounded ${typeBadgeColors[type]}`}>
          {type}
        </span>
      </div>
    )
  }

  const entries = type === 'array'
    ? value.map((v, i) => [i, v])
    : Object.entries(value)

  return (
    <div>
      <div
        className="flex items-center gap-1 py-0.5 font-mono text-xs cursor-pointer hover:bg-forge-surface/50 rounded"
        style={{ paddingLeft: depth * 16 }}
        onClick={() => setOpen(!open)}
      >
        <span className="w-4 flex-shrink-0">
          {open ? (
            <ChevronDown size={12} className="text-ink-muted" />
          ) : (
            <ChevronRight size={12} className="text-ink-muted" />
          )}
        </span>
        {keyName !== undefined && (
          <>
            <span className="text-[#82AAFF]">
              {typeof keyName === 'string' ? `"${keyName}"` : keyName}
            </span>
            <span className="text-ink-muted">: </span>
          </>
        )}
        <span className="text-ink-muted">
          {type === 'array' ? `Array(${entries.length})` : `Object(${entries.length})`}
        </span>
        <span className={`ml-2 text-[9px] px-1 py-0.5 rounded ${typeBadgeColors[type]}`}>
          {type}
        </span>
      </div>
      {open && entries.map(([k, v]) => (
        <TreeNode key={k} keyName={k} value={v} depth={depth + 1} defaultOpen={depth < 1} />
      ))}
    </div>
  )
}

function DocumentTree({ data, title }) {
  return (
    <div className="bg-code-bg border border-forge-border rounded-lg p-3 overflow-auto max-h-[500px]">
      {title && <div className="text-xs text-ink-muted mb-2 font-mono">{title}</div>}
      <TreeNode value={data} defaultOpen={true} />
    </div>
  )
}

export default DocumentTree
