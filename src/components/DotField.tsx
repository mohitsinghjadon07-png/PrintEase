
import { useEffect, useRef } from 'react'

type Ripple = {
  x: number
  y: number
  start: number
}

export default function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    const spacing = 19
    const ripples: Ripple[] = []

    let width = 0
    let height = 0
    let dpr = 1
    let frame = 0
    let animationId = 0
    let lastFrame = 0

    let pointer = {
      x: -1000,
      y: -1000,
      active: false
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()

      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(performance.now())
    }

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height)

      const time = now * 0.00025
      const columns = Math.ceil(width / spacing) + 1
      const rows = Math.ceil(height / spacing) + 1

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const x = col * spacing
          const y = row * spacing

          const wave =
            Math.sin(x * 0.009 + time) *
            Math.cos(y * 0.008 - time * 0.7)

          let radius = 0.8 + (wave + 1) * 0.65
          let opacity = 0.12 + (wave + 1) * 0.055

          // Gentle movement around the pointer.
          if (pointer.active && !reduceMotion) {
            const dx = x - pointer.x
            const dy = y - pointer.y
            const distance = Math.hypot(dx, dy)
            const influence = Math.max(0, 1 - distance / 115)

            radius += influence * 1.25
            opacity += influence * 0.12
          }

          // Expanding click ripples.
          for (const ripple of ripples) {
            const age = (now - ripple.start) / 1000
            const ringRadius = age * 250
            const distance = Math.hypot(
              x - ripple.x,
              y - ripple.y
            )

            const difference = Math.abs(distance - ringRadius)

            if (age < 1.4 && difference < 24) {
              const strength = (1 - age / 1.4) *
                (1 - difference / 24)

              radius += strength * 2.2
              opacity += strength * 0.2
            }
          }

          ctx.beginPath()
          ctx.arc(x, y, radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(76, 105, 126, ${Math.min(opacity, 0.42)})`
          ctx.fill()
        }
      }

      // Remove expired ripples.
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].start > 1400) {
          ripples.splice(i, 1)
        }
      }
    }

    const animate = (now: number) => {
      animationId = requestAnimationFrame(animate)

      // Limit rendering to approximately 30 FPS.
      if (now - lastFrame < 33) return

      lastFrame = now
      draw(now)
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.active = true
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return

      const target = event.target as HTMLElement

      if (
        target.closest(
          'a, button, input, textarea, select, label, [role="button"]'
        )
      ) {
        return
      }

      ripples.push({
        x: event.clientX,
        y: event.clientY,
        start: performance.now()
      })

      if (ripples.length > 4) {
        ripples.shift()
      }
    }

    const observer = new ResizeObserver(resize)
    observer.observe(document.body)

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('blur', onPointerLeave)

    resize()

    if (!reduceMotion) {
      animationId = requestAnimationFrame(animate)
    }

    return () => {
      cancelAnimationFrame(animationId)
      observer.disconnect()

      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('blur', onPointerLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="dot-field-canvas"
      aria-hidden="true"
    />
  )
}
