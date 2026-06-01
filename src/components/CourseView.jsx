import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronRight, BookOpen, CheckCircle2, Circle } from 'lucide-react'
import { getCourse } from '../content/courseData'
import useStore from '../store/useStore'

function CourseView() {
  const { courseId } = useParams()
  const course = getCourse(courseId)
  const progress = useStore(s => s.progress)

  if (!course) {
    return <div className="text-ink-secondary">Course not found.</div>
  }

  return (
    <div>
      <div className="mb-8">
        <Link to="/" className="text-xs text-ink-tertiary hover:text-ink-secondary transition-colors mb-2 inline-block">
          Back to courses
        </Link>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold text-ink-primary mb-1"
        >
          {course.title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="text-ink-secondary"
        >
          {course.subtitle}
        </motion.p>
      </div>

      <div className="space-y-4">
        {course.modules.map((mod, i) => {
          const lessonCount = mod.lessons.length
          const completedCount = mod.lessons.filter(l =>
            progress[`${courseId}.${mod.id}.${l.id}`]?.status === 'completed'
          ).length
          const pct = lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0

          return (
            <motion.div
              key={mod.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 + 0.1 }}
            >
              <Link
                to={`/course/${courseId}/${mod.id}`}
                className="block no-underline"
              >
                <div className="card card-interactive group">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-mono text-ink-muted">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-base font-semibold text-ink-primary group-hover:text-mongo-bright transition-colors">
                          {mod.title}
                        </h3>
                        {pct === 100 && (
                          <CheckCircle2 size={15} className="text-mongo-neon" />
                        )}
                      </div>
                      <p className="text-sm text-ink-secondary ml-8">{mod.description}</p>
                      <div className="flex items-center gap-4 mt-3 ml-8">
                        <span className="text-xs text-ink-muted">{lessonCount} lessons</span>
                        {completedCount > 0 && (
                          <span className="text-xs text-mongo-bright">{completedCount}/{lessonCount} done</span>
                        )}
                        <div className="flex gap-0.5">
                          {mod.lessons.slice(0, 20).map((l, li) => {
                            const status = progress[`${courseId}.${mod.id}.${l.id}`]?.status
                            return (
                              <div
                                key={li}
                                className={`w-1.5 h-1.5 rounded-full ${
                                  status === 'completed' ? 'bg-mongo-neon' :
                                  status === 'in-progress' ? 'bg-accent-warning' :
                                  'bg-forge-border'
                                }`}
                              />
                            )
                          })}
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-ink-muted group-hover:text-mongo-bright transition-colors mt-1" />
                  </div>
                  {completedCount > 0 && (
                    <div className="progress-track mt-4">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export default CourseView
