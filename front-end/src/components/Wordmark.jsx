import { useEffect, useRef } from 'react'

const TEXT = 'vinnyporkchop.com'

// Centered wordmark with a soft pointer-following glow and per-letter hover lift.
// Pointer moves only update two CSS variables once per animation frame, so React never re-renders.
export default function Wordmark() {
  const stageRef = useRef(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    let frame = 0
    let x = 50
    let y = 50

    const onMove = (e) => {
      x = (e.clientX / window.innerWidth) * 100
      y = (e.clientY / window.innerHeight) * 100
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        stage.style.setProperty('--x', `${x}%`)
        stage.style.setProperty('--y', `${y}%`)
      })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <main ref={stageRef} className="stage">
      <h1 className="wordmark" aria-label={TEXT}>
        {[...TEXT].map((ch, i) => (
          <span
            key={i}
            className={ch === '.' ? 'ch dot' : 'ch'}
            style={{ '--i': i }}
            aria-hidden="true"
          >
            {ch}
          </span>
        ))}
      </h1>
    </main>
  )
}
