import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Terminal, Server, Database, BookOpen, ChevronRight, Lock } from 'lucide-react'
import { courses, getTotalLessons } from '../content/courseData'
import useStore from '../store/useStore'

const iconMap = {
  Terminal,
  Server,
  Database,
}

function CourseCard({ course, index }) {
  const Icon = iconMap[course.icon] || Database
  const totalLessons = getTotalLessons(course.id)
  const progress = useStore(s => s.progress)
  const completedLessons = Object.entries(progress)
    .filter(([k, v]) => k.startsWith(course.id) && v.status === 'completed')
    .length
  const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  if (course.comingSoon) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 + 0.2 }}
        className="card relative overflow-hidden opacity-60"
      >
        <div className="absolute top-4 right-4">
          <Lock size={16} className="text-ink-muted" />
        </div>
        <div className="w-12 h-12 rounded-xl bg-forge-surface flex items-center justify-center mb-4">
          <Icon size={22} className="text-ink-muted" />
        </div>
        <h3 className="text-lg font-semibold text-ink-secondary mb-1">{course.title}</h3>
        <p className="text-sm text-ink-tertiary mb-4">{course.subtitle}</p>
        <span className="badge">Coming Soon</span>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 + 0.2 }}
    >
      <Link to={`/course/${course.id}`} className="block no-underline">
        <div className="card card-interactive group">
          <div className="w-12 h-12 rounded-xl bg-mongo-green/10 border border-mongo-green/20 flex items-center justify-center mb-4 group-hover:bg-mongo-green/20 transition-colors">
            <Icon size={22} className="text-mongo-bright" />
          </div>
          <h3 className="text-lg font-semibold text-ink-primary mb-1">{course.title}</h3>
          <p className="text-sm text-ink-secondary mb-4">{course.subtitle}</p>
          <div className="flex items-center justify-between text-xs text-ink-tertiary mb-3">
            <span>{course.modules.length} modules</span>
            <span>{totalLessons} lessons</span>
            {completedLessons > 0 && <span className="text-mongo-bright">{pct}% done</span>}
          </div>
          {completedLessons > 0 && (
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          )}
          {completedLessons === 0 && (
            <div className="flex items-center gap-1 text-xs text-mongo-bright group-hover:gap-2 transition-all">
              Start learning <ChevronRight size={12} />
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  )
}

function Home() {
  const progress = useStore(s => s.progress)
  const totalCompleted = Object.values(progress).filter(v => v.status === 'completed').length

  return (
    <div>
      {/* Hero */}
      <div className="mb-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-2"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-mongo-green to-mongo-neon flex items-center justify-center">
            <Database size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">Mongo Mastery</h1>
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-ink-secondary max-w-xl"
        >
          Master every MongoDB expression, operator, and architectural pattern.
          Visual learning, real-world scale, hands-on practice.
        </motion.p>
        {totalCompleted > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="text-sm text-mongo-bright mt-2"
          >
            {totalCompleted} lesson{totalCompleted !== 1 ? 's' : ''} completed
          </motion.p>
        )}
      </div>

      {/* Stats bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-4 gap-4 mb-8"
      >
        {[
          { label: 'Operators', value: '60+', desc: 'Query & update' },
          { label: 'Agg Stages', value: '25+', desc: 'Pipeline stages' },
          { label: 'Expressions', value: '100+', desc: 'Agg expressions' },
          { label: 'Patterns', value: '14', desc: 'Schema design' },
        ].map((stat, i) => (
          <div key={i} className="bg-forge-surface border border-forge-border rounded-lg p-4 text-center">
            <div className="text-xl font-bold text-gradient">{stat.value}</div>
            <div className="text-xs text-ink-secondary mt-1">{stat.label}</div>
            <div className="text-xs text-ink-muted">{stat.desc}</div>
          </div>
        ))}
      </motion.div>

      {/* Course cards */}
      <h2 className="text-sm font-semibold text-ink-tertiary uppercase tracking-wider mb-4">Courses</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map((course, i) => (
          <CourseCard key={course.id} course={course} index={i} />
        ))}
      </div>

      {/* Available datasets */}
      <div className="mt-12">
        <h2 className="text-sm font-semibold text-ink-tertiary uppercase tracking-wider mb-4">Practice Datasets</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { name: 'users', docs: 8, desc: 'User profiles with nested address, tags, scores' },
            { name: 'products', docs: 8, desc: 'E-commerce products with specs, ratings, vendors' },
            { name: 'orders', docs: 6, desc: 'Orders with items array, status, dates' },
            { name: 'logs', docs: 6, desc: 'Server logs with levels, services, metadata' },
          ].map(ds => (
            <div key={ds.name} className="bg-forge-surface border border-forge-border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <code className="text-xs text-mongo-neon">db.{ds.name}</code>
                <span className="badge badge-green text-[10px]">{ds.docs} docs</span>
              </div>
              <p className="text-xs text-ink-muted">{ds.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Home
