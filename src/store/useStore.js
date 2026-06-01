import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useStore = create(
  persist(
    (set, get) => ({
      // Progress tracking
      progress: {},

      markLessonStatus(courseId, moduleId, lessonId, status) {
        set(state => ({
          progress: {
            ...state.progress,
            [`${courseId}.${moduleId}.${lessonId}`]: {
              ...state.progress[`${courseId}.${moduleId}.${lessonId}`],
              status,
              updatedAt: Date.now(),
            }
          }
        }))
      },

      savePracticeScore(courseId, moduleId, lessonId, score) {
        set(state => ({
          progress: {
            ...state.progress,
            [`${courseId}.${moduleId}.${lessonId}`]: {
              ...state.progress[`${courseId}.${moduleId}.${lessonId}`],
              practiceScore: score,
              updatedAt: Date.now(),
            }
          }
        }))
      },

      getLessonProgress(courseId, moduleId, lessonId) {
        return get().progress[`${courseId}.${moduleId}.${lessonId}`] || null
      },

      getModuleProgress(courseId, moduleId) {
        const prefix = `${courseId}.${moduleId}.`
        const entries = Object.entries(get().progress).filter(([k]) => k.startsWith(prefix))
        const total = entries.length
        const completed = entries.filter(([, v]) => v.status === 'completed').length
        return { total, completed, percent: total > 0 ? Math.round((completed / total) * 100) : 0 }
      },

      // Bookmarks
      bookmarks: [],

      toggleBookmark(lessonKey) {
        set(state => ({
          bookmarks: state.bookmarks.includes(lessonKey)
            ? state.bookmarks.filter(k => k !== lessonKey)
            : [...state.bookmarks, lessonKey]
        }))
      },

      isBookmarked(lessonKey) {
        return get().bookmarks.includes(lessonKey)
      },

      // Preferences
      preferences: {
        editorFontSize: 14,
        showLineNumbers: true,
        sidebarCollapsed: false,
      },

      setPreference(key, value) {
        set(state => ({
          preferences: { ...state.preferences, [key]: value }
        }))
      },

      // Shell history
      shellHistory: [],

      addShellEntry(entry) {
        set(state => ({
          shellHistory: [...state.shellHistory.slice(-99), entry]
        }))
      },
    }),
    {
      name: 'mongo-mastery-storage',
    }
  )
)

export default useStore
