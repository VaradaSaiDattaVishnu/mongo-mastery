import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, RotateCcw, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import { evaluateQuery, collections } from '../../lib/sampleData'
import { tokenize, getTokenClass } from '../../lib/syntaxHighlight'
import useStore from '../../store/useStore'

function MongoShell({ defaultCode = '', onRun }) {
  const [code, setCode] = useState(defaultCode)
  const [output, setOutput] = useState(null)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [showCollections, setShowCollections] = useState(false)
  const textareaRef = useRef(null)
  const highlightRef = useRef(null)
  const addShellEntry = useStore(s => s.addShellEntry)

  const runQuery = useCallback(() => {
    setError(null)
    setOutput(null)
    onRun?.()

    try {
      // Parse the mongo shell syntax
      const trimmed = code.trim()

      // Handle show collections
      if (trimmed === 'show collections' || trimmed === 'show tables') {
        setOutput({ type: 'list', data: Object.keys(collections) })
        addShellEntry({ code: trimmed, result: Object.keys(collections), time: Date.now() })
        return
      }

      // Parse db.<collection>.<method>(<args>)
      const match = trimmed.match(/^db\.(\w+)\.(\w+)\(([\s\S]*)\)$/)
      if (!match) {
        // Try without parens for db.<collection>.find()
        const simpleMatch = trimmed.match(/^db\.(\w+)\.(\w+)\(\s*\)$/)
        if (simpleMatch) {
          const [, coll, method] = simpleMatch
          const result = executeMethod(coll, method, {})
          setOutput({ type: 'docs', data: result })
          addShellEntry({ code: trimmed, result, time: Date.now() })
          return
        }
        setError('Syntax: db.<collection>.<method>(<query>)\nExample: db.users.find({ age: { $gt: 25 } })')
        return
      }

      const [, collName, method, argsStr] = match

      // Parse JSON args (relaxed -- allow unquoted keys)
      let args = {}
      if (argsStr.trim()) {
        try {
          // Convert relaxed mongo syntax to valid JSON
          const jsonStr = argsStr
            .replace(/(\w+)\s*:/g, '"$1":')  // Unquoted keys
            .replace(/'/g, '"')               // Single to double quotes
            .replace(/,\s*([}\]])/g, '$1')    // Trailing commas
          args = JSON.parse(jsonStr)
        } catch {
          // Try eval as a fallback for simple objects
          try {
            args = new Function('return ' + argsStr)()
          } catch {
            setError(`Could not parse query arguments.\nMake sure your JSON is valid.\n\nReceived: ${argsStr}`)
            return
          }
        }
      }

      const result = executeMethod(collName, method, args)
      setOutput({ type: 'docs', data: result })
      addShellEntry({ code: trimmed, result, time: Date.now() })

    } catch (e) {
      setError(e.message)
    }
  }, [code, onRun, addShellEntry])

  function executeMethod(collName, method, args) {
    switch (method) {
      case 'find': {
        const result = evaluateQuery(collName, args)
        if (result.error) throw new Error(result.error)
        return result.results
      }
      case 'findOne': {
        const result = evaluateQuery(collName, args)
        if (result.error) throw new Error(result.error)
        return result.results[0] || null
      }
      case 'countDocuments': {
        const result = evaluateQuery(collName, args)
        if (result.error) throw new Error(result.error)
        return result.count
      }
      case 'distinct': {
        const field = typeof args === 'string' ? args : Object.keys(args)[0]
        const docs = collections[collName]
        if (!docs) throw new Error(`Collection '${collName}' not found`)
        const values = [...new Set(docs.map(d => d[field]).filter(v => v !== undefined))]
        return values
      }
      default:
        throw new Error(`Method '${method}' is not supported in the simulator.\nSupported: find, findOne, countDocuments, distinct`)
    }
  }

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      runQuery()
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = e.target.selectionStart
      const end = e.target.selectionEnd
      const newCode = code.substring(0, start) + '  ' + code.substring(end)
      setCode(newCode)
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2
      })
    }
  }

  const copyOutput = () => {
    if (output) {
      navigator.clipboard.writeText(JSON.stringify(output.data, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  // Render highlighted code preview
  const highlightedLines = code.split('\n').map((line, i) => {
    const tokens = tokenize(line)
    return (
      <div key={i} className="flex">
        <span className="text-ink-muted select-none w-8 flex-shrink-0 text-right mr-4 text-xs leading-[1.55]">
          {i + 1}
        </span>
        <span className="leading-[1.55]">
          {tokens.map((t, j) => (
            <span key={j} className={getTokenClass(t.type)}>{t.value}</span>
          ))}
        </span>
      </div>
    )
  })

  return (
    <div className="space-y-3">
      {/* Editor */}
      <div className="bg-code-bg border border-forge-border rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-forge-border bg-forge-surface/50">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-mongo-bright">mongo&gt;</span>
            <button
              onClick={() => setShowCollections(!showCollections)}
              className="text-xs text-ink-muted hover:text-ink-secondary flex items-center gap-1 transition-colors"
            >
              Collections {showCollections ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setCode(defaultCode); setOutput(null); setError(null) }}
              className="btn btn-ghost p-1.5 text-xs"
              title="Reset"
            >
              <RotateCcw size={13} />
            </button>
            <button
              onClick={runQuery}
              className="btn btn-primary text-xs py-1.5 px-3"
            >
              <Play size={12} />
              Run
              <span className="text-[10px] opacity-60 ml-1">Cmd+Enter</span>
            </button>
          </div>
        </div>

        {/* Collections dropdown */}
        <AnimatePresence>
          {showCollections && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-forge-border"
            >
              <div className="px-4 py-2 flex gap-4 text-xs">
                {Object.entries(collections).map(([name, docs]) => (
                  <button
                    key={name}
                    onClick={() => setCode(`db.${name}.find({})`)}
                    className="text-mongo-bright hover:text-mongo-neon font-mono transition-colors"
                  >
                    {name} <span className="text-ink-muted">({docs.length})</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Code area with syntax highlighting overlay */}
        <div className="relative">
          {/* Highlighted overlay (scroll kept in sync with the textarea below) */}
          <div ref={highlightRef} className="absolute inset-0 px-4 py-3 pointer-events-none font-mono text-sm overflow-auto whitespace-pre">
            {highlightedLines}
          </div>
          {/* Actual textarea (invisible text, handles input) */}
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            onScroll={(e) => {
              if (highlightRef.current) {
                highlightRef.current.scrollTop = e.currentTarget.scrollTop
                highlightRef.current.scrollLeft = e.currentTarget.scrollLeft
              }
            }}
            wrap="off"
            className="w-full bg-transparent text-transparent caret-mongo-neon font-mono text-sm leading-[1.55] pl-16 pr-4 py-3 resize-none focus:outline-none min-h-[120px] whitespace-pre overflow-auto"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            style={{ caretColor: 'var(--color-mongo-neon)' }}
          />
        </div>
      </div>

      {/* Output */}
      <AnimatePresence>
        {(output || error) && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`border rounded-xl overflow-hidden ${
              error ? 'border-accent-danger/30 bg-accent-danger/5' : 'border-forge-border bg-forge-surface'
            }`}
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-forge-border">
              <span className={`text-xs font-medium ${error ? 'text-accent-danger' : 'text-mongo-bright'}`}>
                {error ? 'Error' : output?.type === 'list' ? 'Collections' : `Result${Array.isArray(output?.data) ? ` (${output.data.length} docs)` : ''}`}
              </span>
              {!error && (
                <button onClick={copyOutput} className="btn btn-ghost p-1">
                  {copied ? <Check size={12} className="text-mongo-neon" /> : <Copy size={12} />}
                </button>
              )}
            </div>
            <div className="px-4 py-3 max-h-96 overflow-auto">
              {error ? (
                <pre className="text-sm font-mono text-accent-danger whitespace-pre-wrap">{error}</pre>
              ) : output?.type === 'list' ? (
                <div className="space-y-1">
                  {output.data.map(name => (
                    <div key={name} className="text-sm font-mono text-mongo-neon">{name}</div>
                  ))}
                </div>
              ) : (
                <pre className="text-sm font-mono text-ink-primary whitespace-pre-wrap">
                  {JSON.stringify(output?.data, null, 2)}
                </pre>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default MongoShell
