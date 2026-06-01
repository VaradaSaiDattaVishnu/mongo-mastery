import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Gauge, HardDrive, Clock, Cpu } from 'lucide-react'

const SCALE_POINTS = [
  { label: '1K', value: 1000 },
  { label: '10K', value: 10000 },
  { label: '100K', value: 100000 },
  { label: '1M', value: 1000000 },
  { label: '10M', value: 10000000 },
  { label: '100M', value: 100000000 },
  { label: '1B', value: 1000000000 },
]

function formatNum(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`
  return n.toString()
}

function ScaleSimulator({ hasIndex: initialHasIndex = false }) {
  const [scaleIdx, setScaleIdx] = useState(2) // default 100K
  const [hasIndex, setHasIndex] = useState(initialHasIndex)
  const docCount = SCALE_POINTS[scaleIdx].value

  const metrics = useMemo(() => {
    const avgDocSize = 0.5 // KB
    const diskSize = (docCount * avgDocSize) / 1024 // MB then GB
    const diskLabel = diskSize >= 1024 ? `${(diskSize / 1024).toFixed(1)} GB` : `${diskSize.toFixed(0)} MB`

    // Simulated query time
    let queryTimeMs
    if (hasIndex) {
      queryTimeMs = Math.log2(docCount) * 0.5 // O(log n)
    } else {
      queryTimeMs = docCount * 0.001 // O(n) linear scan
    }
    queryTimeMs = Math.max(1, queryTimeMs)
    const queryLabel = queryTimeMs >= 1000 ? `${(queryTimeMs / 1000).toFixed(1)}s` : `${queryTimeMs.toFixed(0)}ms`

    // Docs examined
    const docsExamined = hasIndex ? Math.min(Math.ceil(Math.log2(docCount) + 1), 30) : docCount
    const docsExaminedLabel = formatNum(docsExamined)

    // Working set
    const workingSet = hasIndex ? Math.min(docCount * 0.05 * avgDocSize / 1024, 2048) : docCount * avgDocSize / 1024
    const wsLabel = workingSet >= 1024 ? `${(workingSet / 1024).toFixed(1)} GB` : `${workingSet.toFixed(0)} MB`

    // Warning threshold
    const danger = !hasIndex && docCount >= 1000000
    const warn = !hasIndex && docCount >= 100000

    return { diskLabel, queryLabel, docsExaminedLabel, wsLabel, danger, warn, queryTimeMs, docsExamined }
  }, [docCount, hasIndex])

  const barWidth = (val, max) => `${Math.min(100, (val / max) * 100)}%`

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-ink-primary mb-4">Scale Simulator</h3>

      {/* Scale slider */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-ink-secondary">Document Count</span>
          <span className="text-sm font-mono font-bold text-mongo-neon">{formatNum(docCount)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={SCALE_POINTS.length - 1}
          value={scaleIdx}
          onChange={e => setScaleIdx(parseInt(e.target.value))}
          className="w-full accent-mongo-bright"
        />
        <div className="flex justify-between mt-1">
          {SCALE_POINTS.map((p, i) => (
            <span key={i} className={`text-[10px] ${i === scaleIdx ? 'text-mongo-bright' : 'text-ink-muted'}`}>
              {p.label}
            </span>
          ))}
        </div>
      </div>

      {/* Index toggle */}
      <div className="flex items-center gap-3 mb-6 p-3 bg-forge-surface rounded-lg">
        <span className="text-xs text-ink-secondary">Index:</span>
        <button
          onClick={() => setHasIndex(h => !h)}
          role="switch"
          aria-checked={hasIndex}
          className={`text-xs font-mono font-medium px-2.5 py-1 rounded-md border transition-colors ${hasIndex ? 'text-mongo-neon border-mongo-green/30 bg-mongo-green/10' : 'text-accent-danger border-accent-danger/30 bg-accent-danger/10'}`}
        >
          {hasIndex ? 'IXSCAN (B-tree)' : 'COLLSCAN (full scan)'}
        </button>
        <span className="text-[10px] text-ink-muted ml-auto">tap to toggle the index</span>
      </div>

      {/* Metrics */}
      <div className="space-y-4">
        {/* Query time */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Clock size={13} className="text-ink-muted" />
              <span className="text-xs text-ink-secondary">Query Time</span>
            </div>
            <span className={`text-xs font-mono font-medium ${metrics.danger ? 'text-accent-danger' : metrics.warn ? 'text-accent-warning' : 'text-mongo-neon'}`}>
              {metrics.queryLabel}
            </span>
          </div>
          <div className="h-2 bg-forge-surface rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${metrics.danger ? 'bg-accent-danger' : metrics.warn ? 'bg-accent-warning' : 'bg-mongo-neon'}`}
              animate={{ width: barWidth(Math.min(metrics.queryTimeMs, 10000), 10000) }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* Docs examined */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Gauge size={13} className="text-ink-muted" />
              <span className="text-xs text-ink-secondary">Docs Examined</span>
            </div>
            <span className="text-xs font-mono font-medium text-ink-primary">{metrics.docsExaminedLabel}</span>
          </div>
          <div className="h-2 bg-forge-surface rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-accent-info"
              animate={{ width: barWidth(metrics.docsExamined, docCount) }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* Disk usage */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <HardDrive size={13} className="text-ink-muted" />
              <span className="text-xs text-ink-secondary">Disk Usage</span>
            </div>
            <span className="text-xs font-mono font-medium text-ink-primary">{metrics.diskLabel}</span>
          </div>
        </div>

        {/* Working set */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Cpu size={13} className="text-ink-muted" />
              <span className="text-xs text-ink-secondary">Working Set (RAM)</span>
            </div>
            <span className="text-xs font-mono font-medium text-ink-primary">{metrics.wsLabel}</span>
          </div>
        </div>
      </div>

      {/* Warning */}
      {metrics.danger && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 p-3 bg-accent-danger/10 border border-accent-danger/20 rounded-lg text-xs text-accent-danger"
        >
          COLLSCAN on {formatNum(docCount)} documents will be extremely slow. You need an index.
        </motion.div>
      )}
    </div>
  )
}

export default ScaleSimulator
