import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { RoadmapProvider } from './context/RoadmapContext'
import Layout from './components/Layout'
import RoadmapListPage from './pages/RoadmapListPage'
import RoadmapDetailPage from './pages/RoadmapDetailPage'
import TaskPage from './pages/TaskPage'

export default function App() {
  return (
    <BrowserRouter>
      <RoadmapProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/roadmaps" replace />} />
            <Route path="/roadmaps" element={<RoadmapListPage />} />
            <Route path="/roadmaps/:id" element={<RoadmapDetailPage />} />
            <Route path="/tasks/:id" element={<TaskPage />} />
          </Route>
        </Routes>
      </RoadmapProvider>
    </BrowserRouter>
  )
}