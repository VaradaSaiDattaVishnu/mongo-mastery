import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, CheckCircle2, Eye, Keyboard, Compass, ArrowLeft } from 'lucide-react'
import { getCourse, getModule } from '../content/courseData'
import useStore from '../store/useStore'

const practiceIcons = {
  editor: Keyboard,
  visual: Eye,
  compass: Compass,
}

const difficultyColors = {
  beginner: 'badge-green',
  intermediate: 'badge-amber',
  advanced: 'badge-blue',
}

function ModuleView() {
  const { courseId, moduleId } = useParams()
  const course = getCourse(courseId)
  const mod = getModule(courseId, moduleId)
  const progress = useStore(s => s.progress)

  if (!course || !mod) {
    return <div className="text-ink-secondary">Module not found.</div>
  }

  return (
    <div>
      <div className="mb-8">
        <Link
          to={`/course/${courseId}`}
          className="inline-flex items-center gap-1 text-xs text-ink-tertiary hover:text-ink-secondary transition-colors mb-3"
        >
          <ArrowLeft size={12} />
          {course.title}
        </Link>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold text-ink-primary mb-1"
        >
          {mod.title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="text-ink-secondary"
        >
          {mod.description}
        </motion.p>
      </div>

      <div className="space-y-3">
        {mod.lessons.map((lesson, i) => {
          const key = `${courseId}.${moduleId}.${lesson.id}`
          const status = progress[key]?.status
          const PracticeIcon = practiceIcons[lesson.practice] || Eye

          return (
            <motion.div
              key={lesson.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 + 0.1 }}
            >
              <Link
                to={`/course/${courseId}/${moduleId}/${lesson.id}`}
                className="block no-underline"
              >
                <div className="card card-interactive group">
                  <div className="flex items-center gap-4">
                    {/* Status indicator */}
                    <div className="flex-shrink-0">
                      {status === 'completed' ? (
                        <CheckCircle2 size={18} className="text-mongo-neon" />
                      ) : status === 'in-progress' ? (
                        <div className="w-[18px] h-[18px] rounded-full border-2 border-accent-warning" />
                      ) : (
                        <div className="w-[18px] h-[18px] rounded-full border-2 border-forge-border group-hover:border-mongo-bright transition-colors" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <code className="text-sm font-mono text-mongo-bright">{lesson.title}</code>
                      </div>
                      <p className="text-xs text-ink-secondary truncate">{lesson.desc}</p>
                    </div>

                    {/* Meta */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`badge ${difficultyColors[lesson.difficulty]}`}>
                        {lesson.difficulty}
                      </span>
                      <div className="w-7 h-7 rounded-md bg-forge-surface flex items-center justify-center" title={`Practice: ${lesson.practice}`}>
                        <PracticeIcon size={13} className="text-ink-tertiary" />
                      </div>
                      <ChevronRight size={14} className="text-ink-muted group-hover:text-mongo-bright transition-colors" />
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export default ModuleView
