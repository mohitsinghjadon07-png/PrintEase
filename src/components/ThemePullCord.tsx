
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent
} from 'react'
import { Moon, Sun } from 'lucide-react'

type Theme = 'dark' | 'light'

export default function ThemePullCord() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  )
  const [pullY, setPullY] = useState(0)

  const dragStart = useRef<number | null>(null)
  const pullDistance = useRef(0)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    localStorage.setItem('printease-theme', theme)

    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    )

    if (themeColor) {
      themeColor.content = theme === 'dark' ? '#11161d' : '#f6f9fd'
    }
  }, [theme])

  const changeTheme = () => {
    setTheme(current => current === 'dark' ? 'light' : 'dark')
  }

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>
  ) => {
    dragStart.current = event.clientY
    pullDistance.current = 0
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (dragStart.current === null) return

    const distance = Math.max(
      0,
      Math.min(58, event.clientY - dragStart.current)
    )

    pullDistance.current = distance
    setPullY(distance)
  }

  const finishPull = () => {
    if (dragStart.current === null) return

    const shouldToggle = pullDistance.current > 24

    dragStart.current = null
    pullDistance.current = 0
    setPullY(0)

    if (shouldToggle) changeTheme()
  }

  const cancelPull = () => {
    dragStart.current = null
    pullDistance.current = 0
    setPullY(0)
  }

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) changeTheme()
  }

  const isDark = theme === 'dark'
  const endY = 91 + pullY

  return (
    <div className="theme-cord-control">
      <span className="theme-cord-label">
        {isDark ? 'DARK MODE' : 'LIGHT MODE'}
      </span>

      <button
        type="button"
        className="theme-cord-button"
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode. Pull down.`}
        aria-pressed={isDark}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPull}
        onPointerCancel={cancelPull}
        onClick={handleClick}
      >
        <svg
          viewBox="0 0 80 125"
          className="theme-cord-svg"
          aria-hidden="true"
        >
          <path
            className="cord-mount"
            d="M28 0 H52 Q56 0 56 5 V9 H24 V5 Q24 0 28 0Z"
          />

          <path
            className="cord-line"
            d={`M40 9 C40 30 ${40 + pullY * 0.08} 48 40 ${endY}`}
          />

          <circle
            className="cord-joint"
            cx="40"
            cy={endY - 8}
            r="3"
          />

          <rect
            className="cord-handle"
            x="33"
            y={endY - 2}
            width="14"
            height="22"
            rx="7"
          />

          <circle
            className="cord-handle-detail"
            cx="40"
            cy={endY + 5}
            r="2"
          />
        </svg>

        <span className="theme-cord-icon">
          {isDark ? <Moon size={13} /> : <Sun size={13} />}
        </span>
      </button>
    </div>
  )
}
