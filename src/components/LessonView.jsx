import { useParams, Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Bookmark, BookmarkCheck, Eye, Keyboard, Compass } from 'lucide-react'
import { getCourse, getModule, getLesson, getAdjacentLessons, getLessonIndex } from '../content/courseData'
import useStore from '../store/useStore'
import MongoShell from './interactive/MongoShell'
import DocumentTree from './interactive/DocumentTree'
import PipelineVisualizer from './interactive/PipelineVisualizer'
import IndexVisualizer from './interactive/IndexVisualizer'
import ScaleSimulator from './interactive/ScaleSimulator'
import { collections } from '../lib/sampleData'
import lessonContent from '../content/lessonContent'

// Lessons that get a dedicated interactive visualizer rendered in the Learn tab.
const LESSON_VISUALIZERS = {
  'query-language.agg-core-stages.pipeline-mental-model': () => (
    <PipelineVisualizer
      initialStages={[
        { type: '$match', spec: { $match: { category: 'electronics' } } },
        { type: '$group', spec: { $group: { _id: '$vendor', total: { $sum: 1 } } } },
        { type: '$sort', spec: { $sort: { total: -1 } } },
      ]}
      inputDocs={collections.products}
    />
  ),
  'query-language.indexes.btree-internals': () => <IndexVisualizer />,
  'query-language.indexes.single-field': () => <IndexVisualizer />,
  'query-language.indexes.explain-mastery': () => <IndexVisualizer />,
  'query-language.indexes.index-intersection': () => <IndexVisualizer />,
  'at-scale.sharding.why-shard': () => <ScaleSimulator />,
  'at-scale.performance.capacity-planning': () => <ScaleSimulator />,
}

function LessonView() {
  const { courseId, moduleId, lessonId } = useParams()
  const navigate = useNavigate()
  const course = getCourse(courseId)
  const mod = getModule(courseId, moduleId)
  const lesson = getLesson(courseId, moduleId, lessonId)
  const { prev, next } = getAdjacentLessons(courseId, moduleId, lessonId)
  const lessonIdx = getLessonIndex(courseId, moduleId, lessonId)

  const markLessonStatus = useStore(s => s.markLessonStatus)
  const getLessonProgress = useStore(s => s.getLessonProgress)
  const toggleBookmark = useStore(s => s.toggleBookmark)
  const isBookmarked = useStore(s => s.isBookmarked)

  const key = `${courseId}.${moduleId}.${lessonId}`
  const progress = getLessonProgress(courseId, moduleId, lessonId)
  const bookmarked = isBookmarked(key)

  const [activeTab, setActiveTab] = useState('learn')

  if (!course || !mod || !lesson) {
    return <div className="text-ink-secondary">Lesson not found.</div>
  }

  const content = lessonContent[key] || lessonContent['default']

  const handleComplete = () => {
    markLessonStatus(courseId, moduleId, lessonId, 'completed')
    if (next) {
      navigate(`/course/${courseId}/${moduleId}/${next.id}`)
    }
  }

  const handleStarted = () => {
    if (!progress || progress.status !== 'completed') {
      markLessonStatus(courseId, moduleId, lessonId, 'in-progress')
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <Link
          to={`/course/${courseId}/${moduleId}`}
          className="inline-flex items-center gap-1 text-xs text-ink-tertiary hover:text-ink-secondary transition-colors mb-3"
        >
          <ArrowLeft size={12} />
          {mod.title}
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-xs font-mono text-ink-muted">
                {String(lessonIdx + 1).padStart(2, '0')}/{mod.lessons.length}
              </span>
              <motion.h1
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xl font-bold text-ink-primary"
              >
                {lesson.title}
              </motion.h1>
              {progress?.status === 'completed' && (
                <CheckCircle2 size={18} className="text-mongo-neon" />
              )}
            </div>
            <p className="text-sm text-ink-secondary">{lesson.desc}</p>
          </div>

          <button
            onClick={() => toggleBookmark(key)}
            className="btn btn-ghost p-2"
            title={bookmarked ? 'Remove bookmark' : 'Bookmark'}
          >
            {bookmarked ? (
              <BookmarkCheck size={16} className="text-mongo-bright" />
            ) : (
              <Bookmark size={16} />
            )}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-forge-border">
        {[
          { id: 'learn', label: 'Learn', icon: Eye },
          { id: 'practice', label: 'Practice', icon: Keyboard },
          ...(lesson.practice === 'compass' ? [{ id: 'compass', label: 'Compass', icon: Compass }] : []),
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); handleStarted() }}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === tab.id
                ? 'border-mongo-bright text-mongo-bright'
                : 'border-transparent text-ink-tertiary hover:text-ink-secondary'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
      >
        {activeTab === 'learn' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Lesson explanation */}
              <div className="card">
                <div className="prose-mongo" dangerouslySetInnerHTML={{ __html: content.explanation }} />
              </div>

              {/* Interactive visualizer (only for lessons that have one) */}
              {LESSON_VISUALIZERS[key] && LESSON_VISUALIZERS[key]()}

              {/* Syntax reference */}
              {content.syntax && (
                <div className="card">
                  <h3 className="text-sm font-semibold text-ink-primary mb-3">Syntax</h3>
                  <pre className="bg-code-bg border border-forge-border rounded-lg p-4 overflow-x-auto">
                    <code className="text-sm font-mono">{content.syntax}</code>
                  </pre>
                </div>
              )}

              {/* Examples */}
              {content.examples?.map((ex, i) => (
                <div key={i} className="card">
                  <h3 className="text-sm font-semibold text-ink-primary mb-1">{ex.title}</h3>
                  {ex.description && <p className="text-xs text-ink-secondary mb-3">{ex.description}</p>}
                  <pre className="bg-code-bg border border-forge-border rounded-lg p-4 overflow-x-auto mb-3">
                    <code className="text-sm font-mono text-ink-primary">{ex.code}</code>
                  </pre>
                  {ex.result && (
                    <div className="bg-forge-surface border border-forge-border rounded-lg p-3">
                      <span className="text-xs text-ink-muted block mb-1">Result:</span>
                      <pre className="text-xs font-mono text-mongo-neon whitespace-pre-wrap">{ex.result}</pre>
                    </div>
                  )}
                </div>
              ))}

              {/* Gotchas */}
              {content.gotchas?.length > 0 && (
                <div className="card border-accent-warning/30 bg-accent-warning/5">
                  <h3 className="text-sm font-semibold text-accent-warning mb-3">Edge Cases & Gotchas</h3>
                  <ul className="space-y-2">
                    {content.gotchas.map((g, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-ink-secondary">
                        <span className="text-accent-warning mt-0.5">!</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Sidebar: Document viewer */}
            <div className="space-y-4">
              <div className="card sticky top-20">
                <h3 className="text-sm font-semibold text-ink-primary mb-3">Sample Document</h3>
                <DocumentTree data={content.sampleDoc || collections.users[0]} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'practice' && (
          <div>
            {content.challenges?.length > 0 && (
              <div className="mb-4 space-y-3">
                {content.challenges.map((ch, i) => (
                  <div key={i} className="card bg-forge-surface border-forge-border">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="badge badge-green">{i + 1}</span>
                      <span className="text-sm font-medium text-ink-primary">{ch.prompt}</span>
                    </div>
                    {ch.hint && <p className="text-xs text-ink-muted ml-7">Hint: {ch.hint}</p>}
                  </div>
                ))}
              </div>
            )}
            <MongoShell
              defaultCode={content.starterCode || `// Try your queries here\ndb.users.find({})`}
              onRun={handleStarted}
            />
          </div>
        )}

        {activeTab === 'compass' && (
          <div className="card">
            <h3 className="text-sm font-semibold text-ink-primary mb-3">Practice in MongoDB Compass</h3>
            <p className="text-sm text-ink-secondary mb-4">
              This exercise is best done in MongoDB Compass with a real database connection.
            </p>
            <div className="space-y-3">
              <div className="bg-code-bg border border-forge-border rounded-lg p-4">
                <span className="text-xs text-ink-muted block mb-1">Connection String:</span>
                <code className="text-sm text-mongo-neon font-mono">mongodb://localhost:27017</code>
              </div>
              <div className="bg-code-bg border border-forge-border rounded-lg p-4">
                <span className="text-xs text-ink-muted block mb-1">Database:</span>
                <code className="text-sm text-mongo-neon font-mono">mongo_mastery</code>
              </div>
              {content.compassSteps?.map((step, i) => (
                <div key={i} className="flex gap-3 text-sm text-ink-secondary">
                  <span className="text-mongo-bright font-mono text-xs mt-0.5">{i + 1}.</span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8 pt-6 border-t border-forge-border">
        {prev ? (
          <Link
            to={`/course/${courseId}/${moduleId}/${prev.id}`}
            className="btn btn-secondary text-sm"
          >
            <ArrowLeft size={14} />
            {prev.title}
          </Link>
        ) : <div />}

        <button
          onClick={handleComplete}
          className={`btn ${progress?.status === 'completed' ? 'btn-secondary' : 'btn-primary'} text-sm`}
        >
          {progress?.status === 'completed' ? (
            <>Completed <CheckCircle2 size={14} /></>
          ) : next ? (
            <>Complete & Next <ArrowRight size={14} /></>
          ) : (
            <>Complete <CheckCircle2 size={14} /></>
          )}
        </button>

        {next ? (
          <Link
            to={`/course/${courseId}/${moduleId}/${next.id}`}
            className="btn btn-ghost text-sm"
          >
            Skip
            <ArrowRight size={14} />
          </Link>
        ) : <div />}
      </div>
    </div>
  )
}

export default LessonView
