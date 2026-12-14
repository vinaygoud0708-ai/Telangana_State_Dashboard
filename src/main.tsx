import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import '@fontsource-variable/noto-sans-telugu'
import './theme/prefs'
import 'maplibre-gl/dist/maplibre-gl.css'
import './index.css'
import { SiteBar } from './shell/SiteBar'
import { usePrefs } from './theme/prefs'

// each page loads on its own: the dashboard's 9 MB village data is not fetched for Mapping models
const App = lazy(() => import('./App'))
const Planner = lazy(() => import('./planner/Planner'))
const Models = lazy(() => import('./models/ModelsPage'))
type Route = 'app' | 'planner' | 'models'
const routeOf = (): Route => (window.location.hash.startsWith('#/planner') ? 'planner' : window.location.hash.startsWith('#/models') ? 'models' : 'app')

function Root() {
  const [route, setRoute] = useState(routeOf)
  useEffect(() => {
    const f = () => { setRoute((r) => { const n = routeOf(); if (n !== r) window.scrollTo(0, 0); return n }) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  // maps read colours and label language when they are built, so a switch rebuilds the page
  const { theme, lang } = usePrefs()
  return (
    <>
      <SiteBar page={route} />
      <div key={`${theme}-${lang}`}>
        <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-ink-500">{route === 'planner' ? 'Loading scenario planner…' : route === 'models' ? 'Loading mapping models…' : 'Loading dashboard…'}</div>}>
          {route === 'app' ? <App /> : route === 'planner' ? <Planner /> : <Models />}
        </Suspense>
      </div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
