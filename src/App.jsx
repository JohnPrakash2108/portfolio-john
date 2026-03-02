import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from '@studio-freight/lenis'
import CinematicCanvas from './components/CinematicCanvas'
import LoadingScreen from './components/LoadingScreen'
import Overlays from './components/Overlays'
import { scrollState } from './scrollStore'

gsap.registerPlugin(ScrollTrigger)

function App() {
    const [isLoaded, setIsLoaded] = useState(false)
    const scrollContainerRef = useRef(null)
    const vignetteRef = useRef(null)
    const chromaticRef = useRef(null)

    useEffect(() => {
        const timer = setTimeout(() => setIsLoaded(true), 4000)
        return () => clearTimeout(timer)
    }, [])

    useEffect(() => {
        if (!isLoaded) return

        // Lenis smooth scroll
        const lenis = new Lenis({
            duration: 1.8,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smooth: true,
        })

        lenis.on('scroll', ScrollTrigger.update)
        gsap.ticker.add((time) => lenis.raf(time * 1000))
        gsap.ticker.lagSmoothing(0)

        // Master scroll progress
        ScrollTrigger.create({
            trigger: scrollContainerRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.5,
            onUpdate: (self) => {
                scrollState.speed = Math.abs(self.getVelocity()) / 3000
                scrollState.progress = self.progress

                // Update phase
                if (self.progress < 0.35) {
                    scrollState.phase = 'village'
                } else if (self.progress < 0.6) {
                    scrollState.phase = 'town'
                } else {
                    scrollState.phase = 'city'
                }
            },
        })

        // Mouse parallax tracking
        const handleMouseMove = (e) => {
            scrollState.mouse.x = (e.clientX / window.innerWidth) * 2 - 1
            scrollState.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
        }
        window.addEventListener('mousemove', handleMouseMove)

        // CSS effects driven by scroll — runs on rAF
        const updateCSSEffects = () => {
            const t = scrollState.progress
            const speed = scrollState.speed

            // Vignette intensity: stronger in city
            if (vignetteRef.current) {
                const intensity = 0.2 + t * 0.5
                vignetteRef.current.style.background = `radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,${intensity}) 100%)`
            }

            // Chromatic aberration on fast scroll
            if (chromaticRef.current) {
                const chromaticOpacity = Math.min(1, Math.max(0, speed * 4 - 0.4))
                chromaticRef.current.style.opacity = chromaticOpacity
            }

            requestAnimationFrame(updateCSSEffects)
        }
        const rafId = requestAnimationFrame(updateCSSEffects)

        ScrollTrigger.refresh()

        return () => {
            lenis.destroy()
            window.removeEventListener('mousemove', handleMouseMove)
            cancelAnimationFrame(rafId)
            ScrollTrigger.getAll().forEach((t) => t.kill())
        }
    }, [isLoaded])

    return (
        <>
            <AnimatePresence mode="wait">
                {!isLoaded && <LoadingScreen key="loader" />}
            </AnimatePresence>

            {isLoaded && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 2 }}
                >
                    <CinematicCanvas />
                    <div ref={scrollContainerRef} className="scroll-container">
                        <Overlays />
                    </div>

                    {/* Post-processing CSS overlays */}
                    <div ref={vignetteRef} className="vignette-overlay" />
                    <div ref={chromaticRef} className="chromatic-overlay" />
                    <div className="letterbox-bars">
                        <div className="letterbox-bar letterbox-bar--top" />
                        <div className="letterbox-bar letterbox-bar--bottom" />
                    </div>

                    {/* Scroll indicator */}
                    <div className="scroll-indicator">
                        <span className="text-[10px] tracking-[0.3em] uppercase text-white/30 font-mono">
                            Scroll to explore
                        </span>
                        <div className="scroll-arrow">
                            <svg width="16" height="24" viewBox="0 0 16 24" fill="none">
                                <path d="M8 0v20M1 14l7 7 7-7" stroke="rgba(255,140,0,0.5)" strokeWidth="1.5" />
                            </svg>
                        </div>
                    </div>
                </motion.div>
            )}
        </>
    )
}

export default App

