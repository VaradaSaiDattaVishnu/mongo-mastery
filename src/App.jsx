import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Layout from './components/Layout'
import Home from './components/Home'
import CourseView from './components/CourseView'
import ModuleView from './components/ModuleView'
import LessonView from './components/LessonView'

function App() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="course/:courseId" element={<CourseView />} />
          <Route path="course/:courseId/:moduleId" element={<ModuleView />} />
          <Route path="course/:courseId/:moduleId/:lessonId" element={<LessonView />} />
        </Route>
      </Routes>
    </AnimatePresence>
  )
}

export default App
