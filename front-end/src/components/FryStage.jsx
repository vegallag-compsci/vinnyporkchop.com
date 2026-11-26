import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import deepfried from '../assets/deepfried.jpg'
import original from '../assets/original.webp'
import { useReducedMotion } from '../hooks/useReducedMotion.js'

const SCENES = [
  { src: original, alt: 'The original photo' },
  { src: deepfried, alt: 'The same photo, deep fried' },
]

// Flash tint per destination: frying heats up, going back cools down.
const HEAT = [
  { core: '#e8fbff', glow: 'rgba(80, 200, 255, 0.85)' },
  { core: '#fff6d6', glow: 'rgba(255, 120, 20, 0.9)' },
]

const EASE_BURST = 'cubic-bezier(0.16, 1, 0.3, 1)'
const HEAT_MS = 420 // outgoing image cooks before the new one bursts through
const REVEAL_MS = 950
const TOTAL_MS = HEAT_MS + REVEAL_MS

function FryStage() {
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState(0)
  const sceneRefs = useRef([])
  const shockRef = useRef(null)
  const flashRef = useRef(null)
  const turbulenceRef = useRef(null)
  const displaceRef = useRef(null)
  const running = useRef([])
  const busy = useRef(false)

  // Decode both images up front so the swap never shows a half-loaded frame.
  useEffect(() => {
    sceneRefs.current.forEach((scene) => {
      scene?.querySelectorAll('img').forEach((img) => img.decode?.().catch(() => {}))
    })
  }, [])

  // Once React has committed the new active scene, drop the animation scaffolding before paint.
  useLayoutEffect(() => {
    running.current.forEach((animation) => animation.cancel())
    running.current = []
    sceneRefs.current.forEach((scene) => {
      if (!scene) return
      scene.style.removeProperty('visibility')
      scene.style.removeProperty('z-index')
      scene.classList.remove('is-frying')
    })
    busy.current = false
  }, [active])

  function animateDisplacement() {
    const turbulence = turbulenceRef.current
    const displace = displaceRef.current
    if (!turbulence || !displace) return
    const start = performance.now()
    let lastSeed = 0

    function frame(now) {
      const t = now - start
      // Ramp the warp up while cooking, then let it settle as the new image lands.
      const strength =
        t < HEAT_MS ? (t / HEAT_MS) ** 2 : Math.max(0, 1 - (t - HEAT_MS) / (REVEAL_MS * 0.8))
      displace.setAttribute('scale', (strength * 70).toFixed(2))
      if (now - lastSeed > 45) {
        // Re-seeding the noise makes the warp crackle like hot oil.
        turbulence.setAttribute('seed', String(Math.floor(Math.random() * 1000)))
        lastSeed = now
      }
      if (t < TOTAL_MS) requestAnimationFrame(frame)
      else displace.setAttribute('scale', '0')
    }
    requestAnimationFrame(frame)
  }

  async function swap(x, y) {
    if (busy.current) return
    busy.current = true

    const target = active === 0 ? 1 : 0
    const outgoing = sceneRefs.current[active]
    const incoming = sceneRefs.current[target]
    await Promise.all(
      [...incoming.querySelectorAll('img')].map((img) => img.decode?.().catch(() => {})),
    )

    incoming.style.visibility = 'visible'
    incoming.style.zIndex = '2'
    const finish = () => setActive(target)

    if (reducedMotion) {
      const fade = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 400,
        easing: 'ease',
        fill: 'both',
      })
      running.current = [fade]
      fade.finished.then(finish, finish)
      return
    }

    const { innerWidth: w, innerHeight: h } = window
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
    const at = `at ${x}px ${y}px`
    const heat = HEAT[target]

    outgoing.classList.add('is-frying')
    incoming.classList.add('is-frying')
    animateDisplacement()

    const outFrame = outgoing.querySelector('.scene__frame')
    const outImg = outgoing.querySelector('.scene__img')
    const inImg = incoming.querySelector('.scene__img')
    const inBg = incoming.querySelector('.scene__bg')
    const shock = shockRef.current
    const flash = flashRef.current

    shock.style.setProperty('--x', `${x}px`)
    shock.style.setProperty('--y', `${y}px`)
    shock.style.setProperty('--size', `${radius * 2}px`)
    shock.style.setProperty('--core', heat.core)
    shock.style.setProperty('--glow', heat.glow)
    flash.style.setProperty('--x', `${x}px`)
    flash.style.setProperty('--y', `${y}px`)
    flash.style.setProperty('--core', heat.core)
    flash.style.setProperty('--glow', heat.glow)

    const reveal = { delay: HEAT_MS, duration: REVEAL_MS, easing: EASE_BURST, fill: 'both' }

    const animations = [
      // 1. The current image cooks: colour blows out, it swells and starts to shake.
      outImg.animate(
        [
          { filter: 'contrast(1) saturate(1) brightness(1)', transform: 'scale(1)' },
          {
            filter: 'contrast(2.4) saturate(3.2) brightness(1.3) hue-rotate(-12deg)',
            transform: 'scale(1.05)',
          },
        ],
        { duration: HEAT_MS + 200, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)', fill: 'both' },
      ),
      outFrame.animate(
        [
          { transform: 'translate(0, 0)' },
          { transform: 'translate(-2px, 1px)' },
          { transform: 'translate(3px, -2px)' },
          { transform: 'translate(-5px, -3px)' },
          { transform: 'translate(6px, 4px)' },
          { transform: 'translate(-8px, 5px) rotate(-0.6deg)' },
          { transform: 'translate(9px, -6px) rotate(0.8deg)' },
        ],
        { duration: HEAT_MS + 200, easing: 'steps(14)', fill: 'both' },
      ),

      // 2. The new image bursts open from the click point.
      incoming.animate(
        [{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${radius}px ${at})` }],
        reveal,
      ),
      inImg.animate(
        [
          {
            filter: 'brightness(3) contrast(1.8) saturate(2.5) blur(6px)',
            transform: 'scale(1.22) rotate(-3deg)',
          },
          { filter: 'brightness(1) contrast(1) saturate(1) blur(0px)', transform: 'none' },
        ],
        { ...reveal, duration: REVEAL_MS + 150 },
      ),
      inBg.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1.2)' }], reveal),

      // 3. A glowing shockwave rides the edge of the reveal, with a flash at the impact.
      shock.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
          { transform: 'translate(-50%, -50%) scale(0.7)', opacity: 1, offset: 0.6 },
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
        ],
        reveal,
      ),
      flash.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { opacity: 0 },
        ],
        { delay: HEAT_MS - 120, duration: 620, easing: 'ease-out', fill: 'both' },
      ),
    ]

    running.current = animations
    const done = new Promise((resolve) => setTimeout(resolve, TOTAL_MS + 150))
    Promise.all([done, ...animations.map((a) => a.finished)]).then(finish, finish)
  }

  function handleClick(event) {
    swap(event.clientX, event.clientY)
  }

  function handleKeyDown(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    swap(window.innerWidth / 2, window.innerHeight / 2)
  }

  return (
    <main
      className="stage"
      role="button"
      tabIndex={0}
      aria-pressed={active === 1}
      aria-label={active === 0 ? 'Deep fry the photo' : 'Restore the original photo'}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <svg className="fx-defs" aria-hidden="true" focusable="false">
        <filter id="fry" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            ref={turbulenceRef}
            type="fractalNoise"
            baseFrequency="0.008 0.035"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            ref={displaceRef}
            in="SourceGraphic"
            in2="noise"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      {SCENES.map((scene, index) => (
        <div
          key={scene.src}
          ref={(node) => {
            sceneRefs.current[index] = node
          }}
          className="scene"
          data-active={index === active ? '' : undefined}
          aria-hidden={index !== active}
        >
          <img className="scene__bg" src={scene.src} alt="" draggable="false" />
          <div className="scene__frame">
            <img
              className="scene__img"
              src={scene.src}
              alt={scene.alt}
              draggable="false"
              fetchPriority={index === 0 ? 'high' : 'auto'}
            />
          </div>
        </div>
      ))}

      <div ref={shockRef} className="shock" aria-hidden="true" />
      <div ref={flashRef} className="flash" aria-hidden="true" />
    </main>
  )
}

export default FryStage
