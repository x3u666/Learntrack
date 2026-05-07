import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useRoadmaps } from '../context/RoadmapContext'

export default function Layout() {
  const { fetchRoadmaps } = useRoadmaps()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Загружаем список роадмапов один раз при монтировании
  useEffect(() => {
    fetchRoadmaps()
  }, [fetchRoadmaps])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />

      {/* Основной контент */}
      <main
        className="flex-1 overflow-y-auto transition-all duration-200"
      >
        <Outlet />
      </main>
    </div>
  )
}