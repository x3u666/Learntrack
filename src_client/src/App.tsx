import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { RoadmapProvider } from './context/RoadmapContext'
import { SessionProvider } from './context/SessionContext'
import Layout from './components/Layout'
import RoadmapListPage from './pages/RoadmapListPage'
import RoadmapDetailPage from './pages/RoadmapDetailPage'
import TaskPage from './pages/TaskPage'
import AchievementsPage from './pages/AchievementsPage'
import DashboardPage from './pages/DashboardPage'
import StatsPage from './pages/StatsPage'
import RoadmapEditorPage from './pages/RoadmapEditorPage'

export default function App() {
  return (
    <BrowserRouter>
      <RoadmapProvider>
        <SessionProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<DashboardPage />} />
              <Route path="/roadmaps" element={<RoadmapListPage />} />
              <Route path="/roadmaps/:id" element={<RoadmapDetailPage />} />
              <Route path="/tasks/:id" element={<TaskPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/roadmaps/new" element={<RoadmapEditorPage />} />
              <Route path="/roadmaps/:id/edit" element={<RoadmapEditorPage />} />
            </Route>
          </Routes>
        </SessionProvider>
      </RoadmapProvider>
    </BrowserRouter>
  )
}