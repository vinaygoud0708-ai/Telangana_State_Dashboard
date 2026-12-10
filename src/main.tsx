import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import 'maplibre-gl/dist/maplibre-gl.css'
import './index.css'
import App from './App'

const Planner = lazy(() => import('./planner/Planner'))
const isPlanner = () => window.location.hash.startsWith('#/planner')

function Root() {
  const [planner, setPlanner] = useState(isPlanner)
  useEffect(() => {
    const f = () => { setPlanner(isPlanner()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return planner ? (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-ink-500">Loading scenario planner…</div>}>
      <Planner />
    </Suspense>
  ) : <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
