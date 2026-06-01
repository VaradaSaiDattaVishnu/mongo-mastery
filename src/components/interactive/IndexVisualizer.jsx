import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Zap, AlertTriangle } from 'lucide-react'

function BTreeNode({ value, level = 0, highlighted = false, searched = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        backgroundColor: searched ? '#00ED64' : highlighted ? '#13AA52' : '#243442',
        borderColor: searched ? '#00ED64' : highlighted ? '#13AA52' : '#344E5E',
      }}
      transition={{ duration: 0.3 }}
      className="inline-flex items-center justify-center w-10 h-8 rounded-md border text-xs font-mono font-medium"
      style={{ color: searched || highlighted ? '#0F1C24' : '#E8EDDF' }}
    >
      {value}
    </motion.div>
  )
}

function IndexVisualizer({ type = 'btree' }) {
  const [searchValue, setSearchValue] = useState('')
  const [searching, setSearching] = useState(false)
  const [highlightedPath, setHighlightedPath] = useState([])
  const [foundNode, setFoundNode] = useState(null)
  const [scanType, setScanType] = useState(null) // 'IXSCAN' or 'COLLSCAN'
  const [docsExamined, setDocsExamined] = useState(0)

  // Sample B-tree structure
  const tree = {
    keys: [30],
    children: [
      { keys: [10, 20], children: [
        { keys: [5, 8] },
        { keys: [12, 15, 18] },
        { keys: [22, 25, 28] },
      ]},
      { keys: [40, 50], children: [
        { keys: [32, 35, 38] },
        { keys: [42, 45, 48] },
        { keys: [55, 60, 65, 70] },
      ]},
    ]
  }

  // All values in order (for COLLSCAN simulation)
  const allValues = [5, 8, 10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 42, 45, 48, 50, 55, 60, 65, 70]

  const simulateSearch = (target) => {
    const num = parseInt(target)
    if (isNaN(num)) return

    setSearching(true)
    setHighlightedPath([])
    setFoundNode(null)
    setScanType('IXSCAN')
    setDocsExamined(0)

    // Simulate B-tree traversal path
    const path = []
    let examined = 0

    // Level 0: root
    path.push({ level: 0, keys: tree.keys, index: num <= 30 ? 0 : 1 })
    examined++

    // Level 1
    const child1 = num <= 30 ? tree.children[0] : tree.children[1]
    let childIdx = child1.keys.length
    for (let i = 0; i < child1.keys.length; i++) {
      if (num <= child1.keys[i]) { childIdx = i; break }
    }
    path.push({ level: 1, keys: child1.keys, index: childIdx })
    examined++

    // Level 2 (leaf)
    const leaf = child1.children?.[childIdx]
    if (leaf) {
      path.push({ level: 2, keys: leaf.keys, found: leaf.keys.includes(num) })
      examined++
    }

    // Animate path reveal
    let step = 0
    const interval = setInterval(() => {
      if (step < path.length) {
        setHighlightedPath(prev => [...prev, path[step]])
        setDocsExamined(step + 1)
        step++
      } else {
        clearInterval(interval)
        // "Found" reflects whether the value lies on the traversed path (root -> internal -> leaf),
        // matching the highlighted nodes -- not merely whether it exists somewhere in the tree.
        setFoundNode(path.some(p => p.keys.includes(num)) ? num : null)
        setSearching(false)
      }
    }, 500)
  }

  const simulateCollScan = (target) => {
    const num = parseInt(target)
    if (isNaN(num)) return

    setSearching(true)
    setHighlightedPath([])
    setFoundNode(null)
    setScanType('COLLSCAN')
    setDocsExamined(0)

    let step = 0
    const interval = setInterval(() => {
      if (step < allValues.length) {
        setDocsExamined(step + 1)
        if (allValues[step] === num) {
          setFoundNode(num)
          clearInterval(interval)
          setSearching(false)
        }
        step++
      } else {
        clearInterval(interval)
        setSearching(false)
      }
    }, 100)
  }

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-ink-primary mb-4">Index Scan vs Collection Scan</h3>

      {/* Search controls */}
      <div className="flex gap-3 mb-6">
        <input
          type="number"
          value={searchValue}
          onChange={e => setSearchValue(e.target.value)}
          placeholder="Search for a value..."
          className="mongo-input flex-1 font-mono"
          min={1}
          max={100}
        />
        <button
          onClick={() => simulateSearch(searchValue)}
          disabled={searching || !searchValue}
          className="btn btn-primary text-xs disabled:opacity-40"
        >
          <Search size={12} />
          IXSCAN
        </button>
        <button
          onClick={() => simulateCollScan(searchValue)}
          disabled={searching || !searchValue}
          className="btn btn-secondary text-xs disabled:opacity-40"
        >
          <AlertTriangle size={12} />
          COLLSCAN
        </button>
      </div>

      {/* B-tree visualization */}
      <div className="bg-code-bg border border-forge-border rounded-lg p-6 mb-4">
        <div className="flex flex-col items-center gap-4">
          {/* Root */}
          <div className="flex gap-2">
            {tree.keys.map(k => (
              <BTreeNode
                key={k}
                value={k}
                highlighted={highlightedPath.some(p => p.level === 0)}
                searched={foundNode === k}
              />
            ))}
          </div>

          {/* Level 1 */}
          <div className="flex gap-8">
            {tree.children.map((child, ci) => {
              const onPath = highlightedPath.some(p => p.level === 1) && highlightedPath[0]?.index === ci
              return (
                <div key={ci} className="flex gap-2">
                  {child.keys.map(k => (
                    <BTreeNode
                      key={k}
                      value={k}
                      level={1}
                      highlighted={onPath}
                      searched={foundNode === k}
                    />
                  ))}
                </div>
              )
            })}
          </div>

          {/* Level 2 (leaves) */}
          <div className="flex gap-4">
            {tree.children.flatMap((child, ci) =>
              child.children?.map((leaf, li) => {
                const onPath = highlightedPath.some(p => p.level === 2) &&
                  highlightedPath[0]?.index === ci && highlightedPath[1]?.index === li
                return (
                  <div key={`leaf-${ci}-${li}`} className="flex gap-1">
                    {leaf.keys.map(k => (
                      <BTreeNode
                        key={k}
                        value={k}
                        level={2}
                        highlighted={onPath}
                        searched={foundNode === k}
                      />
                    ))}
                  </div>
                )
              }) || []
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      {scanType && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-3"
        >
          <div className={`p-3 rounded-lg border ${scanType === 'IXSCAN' ? 'bg-mongo-green/10 border-mongo-green/20' : 'bg-accent-danger/10 border-accent-danger/20'}`}>
            <div className="text-xs text-ink-muted mb-1">Scan Type</div>
            <div className={`text-sm font-mono font-semibold ${scanType === 'IXSCAN' ? 'text-mongo-neon' : 'text-accent-danger'}`}>
              {scanType}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-forge-border bg-forge-surface">
            <div className="text-xs text-ink-muted mb-1">Docs Examined</div>
            <div className="text-sm font-mono font-semibold text-ink-primary">{docsExamined}</div>
          </div>
          <div className="p-3 rounded-lg border border-forge-border bg-forge-surface">
            <div className="text-xs text-ink-muted mb-1">Result</div>
            <div className={`text-sm font-mono font-semibold ${foundNode !== null ? 'text-mongo-neon' : 'text-accent-warning'}`}>
              {foundNode !== null ? `Found: ${foundNode}` : searching ? 'Searching...' : 'Not found'}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export default IndexVisualizer
