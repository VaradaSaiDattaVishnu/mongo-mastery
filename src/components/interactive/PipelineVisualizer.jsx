import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, Plus, X, Play, ChevronDown, ChevronUp } from 'lucide-react'

const STAGE_TYPES = [
  { id: '$match', color: '#00ED64', label: 'Filter', desc: 'Filter documents' },
  { id: '$project', color: '#82AAFF', label: 'Shape', desc: 'Include/exclude/compute fields' },
  { id: '$group', color: '#C792EA', label: 'Group', desc: 'Group and accumulate' },
  { id: '$sort', color: '#F78C6C', label: 'Sort', desc: 'Order documents' },
  { id: '$limit', color: '#89DDFF', label: 'Limit', desc: 'Cap results' },
  { id: '$skip', color: '#89DDFF', label: 'Skip', desc: 'Skip N documents' },
  { id: '$unwind', color: '#C3E88D', label: 'Unwind', desc: 'Flatten arrays' },
  { id: '$lookup', color: '#FF5370', label: 'Join', desc: 'Left outer join' },
  { id: '$addFields', color: '#82AAFF', label: 'Add Fields', desc: 'Add computed fields' },
  { id: '$count', color: '#F78C6C', label: 'Count', desc: 'Count documents' },
]

function StageBlock({ stage, index, onRemove, isActive }) {
  const [expanded, setExpanded] = useState(false)
  const stageInfo = STAGE_TYPES.find(s => s.id === stage.type) || STAGE_TYPES[0]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`relative border rounded-lg overflow-hidden transition-colors ${
        isActive ? 'border-mongo-bright shadow-glow' : 'border-forge-border'
      }`}
    >
      <div
        className="flex items-center gap-3 px-4 py-2.5 cursor-pointer bg-forge-elevated hover:bg-forge-card transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{ backgroundColor: stageInfo.color }}
        />
        <span className="font-mono text-sm font-medium" style={{ color: stageInfo.color }}>
          {stage.type}
        </span>
        <span className="text-xs text-ink-muted flex-1">{stageInfo.desc}</span>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(index) }}
          className="text-ink-muted hover:text-accent-danger transition-colors p-0.5"
        >
          <X size={12} />
        </button>
        {expanded ? <ChevronUp size={12} className="text-ink-muted" /> : <ChevronDown size={12} className="text-ink-muted" />}
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3 bg-code-bg border-t border-forge-border">
              <pre className="text-xs font-mono text-ink-secondary">
                {JSON.stringify(stage.spec, null, 2)}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function PipelineVisualizer({ initialStages = [], inputDocs = [] }) {
  const [stages, setStages] = useState(initialStages)
  const [activeStage, setActiveStage] = useState(-1)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [animating, setAnimating] = useState(false)

  const addStage = (type) => {
    const defaultSpecs = {
      '$match': { status: 'active' },
      '$project': { name: 1, email: 1, _id: 0 },
      '$group': { _id: '$category', total: { $sum: 1 } },
      '$sort': { createdAt: -1 },
      '$limit': 10,
      '$skip': 0,
      '$unwind': '$tags',
      '$lookup': { from: 'orders', localField: '_id', foreignField: 'userId', as: 'userOrders' },
      '$addFields': { fullName: { $concat: ['$firstName', ' ', '$lastName'] } },
      '$count': 'totalDocs',
    }
    setStages([...stages, { type, spec: { [type]: defaultSpecs[type] || {} } }])
    setShowAddMenu(false)
  }

  const removeStage = (index) => {
    setStages(stages.filter((_, i) => i !== index))
    if (activeStage >= index) setActiveStage(Math.max(-1, activeStage - 1))
  }

  const runAnimation = () => {
    setAnimating(true)
    setActiveStage(0)

    const total = stages.length
    let current = 0
    const interval = setInterval(() => {
      current++
      if (current >= total) {
        clearInterval(interval)
        setTimeout(() => {
          setAnimating(false)
          setActiveStage(-1)
        }, 800)
      } else {
        setActiveStage(current)
      }
    }, 800)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-ink-primary">Pipeline Builder</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={runAnimation}
            disabled={stages.length === 0 || animating}
            className="btn btn-primary text-xs py-1.5 px-3 disabled:opacity-40"
          >
            <Play size={12} />
            Visualize
          </button>
        </div>
      </div>

      {/* Input docs indicator */}
      <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-forge-surface rounded-lg">
        <div className="w-2 h-2 rounded-full bg-accent-info" />
        <span className="text-xs font-mono text-ink-secondary">
          Input: {inputDocs.length || '?'} documents
        </span>
      </div>

      {/* Pipeline stages */}
      <div className="space-y-2">
        <AnimatePresence>
          {stages.map((stage, i) => (
            <div key={`${stage.type}-${i}`}>
              <StageBlock
                stage={stage}
                index={i}
                onRemove={removeStage}
                isActive={activeStage === i}
              />
              {i < stages.length - 1 && (
                <div className="flex justify-center py-1">
                  <ArrowDown size={14} className={`transition-colors ${
                    animating && activeStage === i ? 'text-mongo-neon' : 'text-ink-muted'
                  }`} />
                </div>
              )}
            </div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add stage */}
      <div className="mt-3 relative">
        <button
          onClick={() => setShowAddMenu(!showAddMenu)}
          disabled={animating}
          className="btn btn-secondary text-xs w-full disabled:opacity-40"
        >
          <Plus size={12} />
          Add Stage
        </button>

        <AnimatePresence>
          {showAddMenu && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="absolute bottom-full left-0 right-0 mb-1 bg-forge-elevated border border-forge-border rounded-lg p-2 shadow-elevated z-10"
            >
              <div className="grid grid-cols-2 gap-1">
                {STAGE_TYPES.map(st => (
                  <button
                    key={st.id}
                    onClick={() => addStage(st.id)}
                    className="flex items-center gap-2 px-3 py-2 rounded-md text-xs hover:bg-forge-surface transition-colors text-left"
                  >
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.color }} />
                    <span className="font-mono" style={{ color: st.color }}>{st.id}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Output indicator */}
      {stages.length > 0 && (
        <>
          <div className="flex justify-center py-2">
            <ArrowDown size={14} className={animating && activeStage === stages.length - 1 ? 'text-mongo-neon' : 'text-ink-muted'} />
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-mongo-green/10 border border-mongo-green/20 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-mongo-neon" />
            <span className="text-xs font-mono text-mongo-bright">
              Output: transformed documents
            </span>
          </div>
        </>
      )}
    </div>
  )
}

export default PipelineVisualizer
