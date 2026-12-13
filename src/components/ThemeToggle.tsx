import { useEffect, useState } from 'react'

// Keep the key and values in sync with the theme script in index.html.
const STORAGE_KEY = 'theme'
const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)'

type Theme = 'light' | 'dark'

// The saved choice, or null if there is none or the storage is not available.
function readSavedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function systemTheme(): Theme {
  return window.matchMedia(SYSTEM_DARK_QUERY).matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function ThemeToggle() {
  // The script in index.html has already set the class, so read it instead of deciding again.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )
  const isDark = theme === 'dark'

  useEffect(() => {
    const show = (next: Theme) => {
      applyTheme(next)
      setTheme(next)
    }

    // Without a saved choice, follow the system theme while the page is open.
    const media = window.matchMedia(SYSTEM_DARK_QUERY)
    const handleSystemChange = () => {
      if (readSavedTheme() === null) show(systemTheme())
    }

    // A choice made in another tab. A null key means that tab cleared the storage.
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      show(readSavedTheme() ?? systemTheme())
    }

    media.addEventListener('change', handleSystemChange)
    window.addEventListener('storage', handleStorage)
    return () => {
      media.removeEventListener('change', handleSystemChange)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const toggle = () => {
    const next: Theme = isDark ? 'light' : 'dark'
    applyTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch (error) {
      console.warn('Failed to save the theme:', error)
    }
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
    >
      <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      {isDark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
    </button>
  )
}
