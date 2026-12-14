import { useRef, useState } from 'react'
import { Check, Languages, Map as MapIcon, Moon, Palette, PenTool, Layers, RotateCcw, Sun, Upload, X } from 'lucide-react'
import { cx } from '../lib/format'
import { DEFAULT_BRAND, setPrefs, usePrefs } from '../theme/prefs'
import { useT } from '../theme/i18n'

export type Page = 'app' | 'planner' | 'models'

/** The brand mark: the uploaded logo, or a built-in seat-grid mark. */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  const { brand } = usePrefs()
  if (brand.logo) return <img src={brand.logo} alt="" width={size} height={size} className={cx('shrink-0 rounded-md object-contain', className)} style={{ width: size, height: size }} />
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className={cx('shrink-0', className)}>
      <rect width="32" height="32" rx="8" fill="#f2b632" />
      <path d="M7 9h8v6H7zM17 9h8v10h-8zM7 17h8v6H7zM17 21h8v2h-8z" fill="#0a1324" />
      <path d="M15 9v14M7 15h8M17 19h8" stroke="#f2b632" strokeWidth="1.2" />
    </svg>
  )
}

/**
 * Slim bar at the top of every page: the brand, links between the three pages, dark or light
 * colours, English or Telugu labels, and the branding used on PDFs.
 */
export function SiteBar({ page }: { page: Page }) {
  const prefs = usePrefs()
  const t = useT()
  const [brandOpen, setBrandOpen] = useState(false)
  const links: Array<[Page, string, string, typeof MapIcon]> = [
    ['app', '#/', 'Dashboard', MapIcon],
    ['planner', '#/planner', 'Scenario planner', PenTool],
    ['models', '#/models', 'Mapping models', Layers],
  ]
  const chip = 'flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold transition'
  return (
    <div className="relative z-[70] border-b border-glass/10 bg-[#050a17] text-white" data-testid="site-bar">
      <div className="mx-auto flex max-w-[1760px] items-center gap-2 px-3 py-1.5 sm:px-6">
        <a href="#/" className="flex min-w-0 items-center gap-2" title={prefs.brand.name}>
          <BrandMark size={26} />
          <span className="hidden min-w-0 leading-tight md:block">
            <span className="block truncate font-display text-[13px] font-extrabold tracking-tight">{prefs.brand.name}</span>
            {prefs.brand.tagline ? <span className="block truncate text-[10.5px] text-[#9babc8]">{prefs.brand.tagline}</span> : null}
          </span>
        </a>
        <nav className="mx-auto flex min-w-0 gap-0.5 overflow-x-auto rounded-xl bg-glass/5 p-0.5 ring-1 ring-glass/10" aria-label="Pages">
          {links.map(([id, href, label, Icon]) => (
            <a key={id} href={href} aria-current={page === id ? 'page' : undefined}
              className={cx(chip, 'whitespace-nowrap', page === id ? 'bg-[#f2b632] text-[#1a1204] shadow' : 'text-[#cdd6e8] hover:bg-glass/10 hover:text-white')}>
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className={cx(page === id ? '' : 'hidden sm:inline')}>{t(label)}</span>
            </a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <button onClick={() => setPrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })} className={cx(chip, 'text-[#cdd6e8] ring-1 ring-glass/15 hover:bg-glass/10')}
            title={prefs.theme === 'dark' ? 'Switch to light colours' : 'Switch to dark colours'} aria-label={`${t(prefs.theme === 'dark' ? 'Dark' : 'Light')}: dark or light colours`} data-testid="theme-toggle">
            {prefs.theme === 'dark' ? <Moon className="h-4 w-4 text-[#f2b632]" /> : <Sun className="h-4 w-4 text-[#f2b632]" />}
            <span className="hidden lg:inline">{t(prefs.theme === 'dark' ? 'Dark' : 'Light')}</span>
          </button>
          <button onClick={() => setPrefs({ lang: prefs.lang === 'te' ? 'en' : 'te' })} className={cx(chip, 'text-[#cdd6e8] ring-1 ring-glass/15 hover:bg-glass/10')}
            title="Labels and seat names in English or Telugu" aria-label={prefs.lang === 'te' ? 'తెలుగు: language, English or Telugu' : 'EN: language, English or Telugu'} data-testid="lang-toggle">
            <Languages className="h-4 w-4 text-[#7aa2ff]" />
            <span>{prefs.lang === 'te' ? 'తెలుగు' : 'EN'}</span>
          </button>
          <button onClick={() => setBrandOpen((v) => !v)} aria-expanded={brandOpen} className={cx(chip, 'text-[#cdd6e8] ring-1 ring-glass/15 hover:bg-glass/10')} title="Name and logo on PDFs and the presentation title" data-testid="brand-button">
            <Palette className="h-4 w-4 text-[#f472b6]" />
            <span className="hidden lg:inline">{t('Branding')}</span>
          </button>
        </div>
      </div>
      {brandOpen ? <BrandPanel onClose={() => setBrandOpen(false)} /> : null}
    </div>
  )
}

function BrandPanel({ onClose }: { onClose: () => void }) {
  const { brand } = usePrefs()
  const [name, setName] = useState(brand.name)
  const [tagline, setTagline] = useState(brand.tagline)
  const [logo, setLogo] = useState(brand.logo)
  const [err, setErr] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const pick = (f: File) => {
    setErr('')
    if (!/^image\/(png|jpeg)$/.test(f.type)) { setErr('Use a PNG or JPG picture.'); return }
    const img = new Image()
    const url = URL.createObjectURL(f)
    img.onload = () => {
      // shrink to at most 256 px so it fits in browser storage and PDFs stay small
      const k = Math.min(1, 256 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      setLogo(c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9))
      URL.revokeObjectURL(url)
    }
    img.onerror = () => setErr('That picture could not be read.')
    img.src = url
  }
  const save = () => { setPrefs({ brand: { name: name.trim() || DEFAULT_BRAND.name, tagline: tagline.trim(), logo } }); onClose() }
  const field = 'mt-1 w-full rounded-lg bg-[#0a1324] px-2.5 py-2 text-[13px] text-white ring-1 ring-glass/15 focus:outline-none focus:ring-[#f2b632]'
  return (
    <div className="absolute right-3 top-full mt-2 w-[min(340px,calc(100vw-24px))] rounded-2xl bg-[#111d36] p-4 text-[12.5px] text-[#dfe6f3] shadow-2xl ring-1 ring-glass/15" data-testid="brand-panel">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-display text-[15px] font-extrabold text-white">Branding</p>
        <button onClick={onClose} aria-label="Close" className="rounded-md p-1 hover:bg-glass/10"><X className="h-4 w-4" /></button>
      </div>
      <p className="mb-3 text-[11.5px] text-[#9babc8]">Shown on the cover of every PDF and in the presentation title bar. Saved in this browser.</p>
      <label className="block">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={70} className={field} data-testid="brand-name" /></label>
      <label className="mt-2 block">Line under the name<input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={90} className={field} /></label>
      <div className="mt-3 flex items-center gap-3">
        {logo ? <img src={logo} alt="Logo" className="h-12 w-12 rounded-lg bg-white object-contain p-1" /> : <BrandMark size={48} />}
        <div className="flex flex-col gap-1">
          <button onClick={() => file.current?.click()} className="flex items-center gap-1.5 rounded-lg bg-glass/10 px-2.5 py-1.5 font-bold hover:bg-glass/15"><Upload className="h-3.5 w-3.5" />Upload logo</button>
          {logo ? <button onClick={() => setLogo('')} className="text-left text-[11px] text-[#9babc8] underline">Use the built-in mark</button> : null}
        </div>
        <input ref={file} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = '' }} />
      </div>
      {err ? <p className="mt-2 text-[11.5px] text-[#fda4af]">{err}</p> : null}
      <div className="mt-4 flex items-center justify-between gap-2">
        <button onClick={() => { setName(DEFAULT_BRAND.name); setTagline(DEFAULT_BRAND.tagline); setLogo('') }} className="flex items-center gap-1 text-[11.5px] text-[#9babc8] hover:text-white"><RotateCcw className="h-3.5 w-3.5" />Default</button>
        <button onClick={save} className="flex items-center gap-1.5 rounded-lg bg-[#f2b632] px-3 py-2 font-bold text-[#1a1204] hover:bg-[#f6c654]" data-testid="brand-save"><Check className="h-4 w-4" />Save branding</button>
      </div>
    </div>
  )
}
