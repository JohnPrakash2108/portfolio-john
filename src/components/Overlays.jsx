import React, { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* ══════════════════════════════════════════
   Cinematic text overlays — appear/fade with scroll
   ══════════════════════════════════════════ */

function OverlaySection({ children, className = '', triggerStart, triggerEnd, letterbox = false }) {
    const ref = useRef(null)

    useEffect(() => {
        if (!ref.current) return
        const ctx = gsap.context(() => {
            gsap.fromTo(
                ref.current,
                { opacity: 0, y: 60, filter: 'blur(8px)' },
                {
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    duration: 1,
                    scrollTrigger: {
                        trigger: ref.current,
                        start: triggerStart || 'top 80%',
                        end: triggerEnd || 'top 20%',
                        scrub: 1,
                        onEnter: () => {
                            if (letterbox) document.body.classList.add('letterbox-active')
                        },
                        onLeave: () => {
                            if (letterbox) document.body.classList.remove('letterbox-active')
                        },
                        onEnterBack: () => {
                            if (letterbox) document.body.classList.add('letterbox-active')
                        },
                        onLeaveBack: () => {
                            if (letterbox) document.body.classList.remove('letterbox-active')
                        },
                    },
                }
            )
            // Fade out
            gsap.to(ref.current, {
                opacity: 0,
                y: -40,
                filter: 'blur(6px)',
                scrollTrigger: {
                    trigger: ref.current,
                    start: 'bottom 60%',
                    end: 'bottom 20%',
                    scrub: 1,
                },
            })
        }, ref)

        return () => ctx.revert()
    }, [triggerStart, triggerEnd, letterbox])

    return (
        <div ref={ref} className={`overlay-section ${className}`}>
            <div className="overlay-content">{children}</div>
        </div>
    )
}

/* ══════════════════════════════════════════
   GLITCH TEXT — Scrambles through characters on reveal
   ══════════════════════════════════════════ */
function GlitchText({ children, as: Tag = 'h1', className = '' }) {
    const ref = useRef(null)
    const [isActive, setIsActive] = useState(false)

    useEffect(() => {
        if (!ref.current) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsActive(true)
                    // Auto-remove glitch after animation
                    setTimeout(() => setIsActive(false), 500)
                }
            },
            { threshold: 0.5 }
        )
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [])

    return (
        <Tag
            ref={ref}
            className={`glitch-text ${isActive ? 'glitch-active' : ''} ${className}`}
            data-text={typeof children === 'string' ? children : ''}
        >
            {children}
        </Tag>
    )
}

/* ══════════════════════════════════════════
   ANIMATED COUNTER — Counts up from 0 on scroll reveal
   ══════════════════════════════════════════ */
function AnimatedCounter({ target, suffix = '', className = '' }) {
    const ref = useRef(null)
    const [value, setValue] = useState(0)
    const [isActive, setIsActive] = useState(false)

    const animateCount = useCallback(() => {
        const num = parseInt(target, 10)
        if (isNaN(num)) return
        const duration = 1200
        const start = performance.now()

        const tick = (now) => {
            const elapsed = now - start
            const progress = Math.min(elapsed / duration, 1)
            // Ease out cubic
            const eased = 1 - Math.pow(1 - progress, 3)
            setValue(Math.round(eased * num))
            if (progress < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
    }, [target])

    useEffect(() => {
        if (!ref.current) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !isActive) {
                    setIsActive(true)
                    animateCount()
                }
            },
            { threshold: 0.5 }
        )
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [animateCount, isActive])

    return (
        <span
            ref={ref}
            className={`counter-number ${isActive ? 'counter-active' : ''} ${className}`}
        >
            {value}{suffix}
        </span>
    )
}

export default function Overlays() {
    return (
        <>
            {/* ═══ SCENE 1: VILLAGE — HERO INTRO ═══ */}
            <OverlaySection letterbox>
                <p className="cinematic-subtitle text-village-gold/50 mb-6">
                    ◆ The Journey Begins ◆
                </p>
                <GlitchText
                    as="h1"
                    className="cinematic-title text-4xl md:text-7xl gradient-text-warm mb-6"
                >
                    John Prakash
                </GlitchText>
                <GlitchText
                    as="h1"
                    className="cinematic-title text-4xl md:text-7xl gradient-text-warm mb-6"
                >
                    Balireddy
                </GlitchText>
                <p className="text-white/40 font-light text-lg md:text-xl max-w-xl mx-auto leading-relaxed">
                    From the warm sunrise of a humble village,
                    <br />a journey of code and dreams began.
                </p>
            </OverlaySection>

            {/* ═══ ABOUT — ROOTS ═══ */}
            <OverlaySection>
                <p className="cinematic-subtitle text-village-dust/60 mb-4">
                    Origins
                </p>
                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-5xl text-white/90 mb-6 glow-warm"
                >
                    Village Roots
                </GlitchText>
                <p className="text-white/50 font-light leading-relaxed max-w-lg mx-auto">
                    Born in a small Indian village where the sky stretched endlessly
                    and every sunset whispered possibility. These humble beginnings
                    forged a spirit of resilience and boundless curiosity.
                </p>
            </OverlaySection>

            {/* ═══ SCENE 2: TOWN — EDUCATION & SKILLS ═══ */}
            <OverlaySection>
                <p className="cinematic-subtitle text-white/40 mb-4">
                    Evolution
                </p>
                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-5xl text-white/90 mb-8"
                >
                    Engineering Mind
                </GlitchText>
                <div className="flex flex-wrap justify-center gap-3 max-w-lg mx-auto">
                    {[
                        'React',
                        'Three.js',
                        'Python',
                        'TensorFlow',
                        'Node.js',
                        'TypeScript',
                        'WebGL',
                        'GSAP',
                        'AWS',
                        'Docker',
                        'MongoDB',
                        'Next.js',
                    ].map((skill) => (
                        <span key={skill} className="skill-tag text-white/60">
                            {skill}
                        </span>
                    ))}
                </div>
            </OverlaySection>

            {/* ═══ EXPERIENCE ═══ */}
            <OverlaySection letterbox>
                <p className="cinematic-subtitle text-white/40 mb-4">
                    The Path Forward
                </p>
                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-5xl text-white/90 mb-8"
                >
                    Building the Future
                </GlitchText>
                <div className="space-y-6 text-left max-w-md mx-auto">
                    <div className="glass-card">
                        <h3 className="text-neon-cyan/80 font-display text-sm tracking-wider mb-1">
                            Full-Stack Developer
                        </h3>
                        <p className="text-white/40 text-sm">
                            Building scalable web applications with modern frameworks
                            and cloud-native architecture.
                        </p>
                    </div>
                    <div className="glass-card">
                        <h3 className="text-neon-violet/80 font-display text-sm tracking-wider mb-1">
                            AI & ML Engineer
                        </h3>
                        <p className="text-white/40 text-sm">
                            Crafting intelligent systems — from deep learning models
                            to real-time inference pipelines.
                        </p>
                    </div>
                </div>
            </OverlaySection>

            {/* ═══ SCENE 3: CITY — PROJECTS ═══ */}
            <OverlaySection>
                <p className="cinematic-subtitle text-neon-cyan/50 mb-4">
                    Creations
                </p>
                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-5xl mb-8 glow-neon"
                >
                    Digital Universes
                </GlitchText>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto text-left">
                    <div className="glass-card border-neon-cyan/20">
                        <h3 className="text-neon-cyan text-sm font-display tracking-wider mb-2">
                            AI Vision System
                        </h3>
                        <p className="text-white/35 text-xs leading-relaxed">
                            Deep learning-powered computer vision pipeline processing
                            real-time video streams.
                        </p>
                    </div>
                    <div className="glass-card border-neon-violet/20">
                        <h3 className="text-neon-violet text-sm font-display tracking-wider mb-2">
                            Smart Platform
                        </h3>
                        <p className="text-white/35 text-xs leading-relaxed">
                            Full-stack application with AI-driven recommendations
                            and predictive analytics.
                        </p>
                    </div>
                    <div className="glass-card border-neon-magenta/20">
                        <h3 className="text-neon-magenta text-sm font-display tracking-wider mb-2">
                            3D Experience
                        </h3>
                        <p className="text-white/35 text-xs leading-relaxed">
                            Immersive WebGL experiences with custom shaders
                            and scroll-driven narratives.
                        </p>
                    </div>
                    <div className="glass-card border-neon-orange/20">
                        <h3 className="text-neon-orange text-sm font-display tracking-wider mb-2">
                            Cloud Architecture
                        </h3>
                        <p className="text-white/35 text-xs leading-relaxed">
                            Microservices ecosystem on AWS with real-time
                            data processing at scale.
                        </p>
                    </div>
                </div>
            </OverlaySection>

            {/* ═══ ACHIEVEMENTS ═══ */}
            <OverlaySection>
                <p className="cinematic-subtitle text-neon-violet/50 mb-4">
                    Milestones
                </p>
                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-5xl text-white/90 mb-8 glow-neon"
                >
                    Achievements
                </GlitchText>
                <div className="flex flex-wrap justify-center gap-8">
                    {[
                        { number: '10', suffix: '+', label: 'Projects Built' },
                        { number: '5', suffix: '+', label: 'AI Models Deployed' },
                        { number: '3', suffix: '+', label: 'Years of Code' },
                    ].map((a) => (
                        <div key={a.label} className="text-center">
                            <p className="text-4xl font-display gradient-text-neon font-bold">
                                <AnimatedCounter target={a.number} suffix={a.suffix} />
                            </p>
                            <p className="text-white/30 text-xs font-mono tracking-wider mt-1">
                                {a.label}
                            </p>
                        </div>
                    ))}
                </div>
            </OverlaySection>

            {/* ═══ END SCREEN ═══ */}
            <div className="end-screen">
                <p className="cinematic-subtitle text-white/30 mb-8 tracking-[0.4em]">
                    The Destination
                </p>

                {/* Profile Image */}
                <div className="profile-image-container mb-8">
                    <div className="profile-image-glow" />
                    <img
                        src="https://assets.leetcode.com/users/johnprakash/avatar_1737570735.png"
                        alt="John Prakash Balireddy"
                        className="profile-image"
                        loading="lazy"
                    />
                </div>

                <GlitchText
                    as="h2"
                    className="cinematic-title text-3xl md:text-6xl lg:text-7xl gradient-text-journey mb-8 leading-tight px-4"
                >
                    From Village Roots to Digital Universes.
                </GlitchText>

                <div className="flex flex-col items-center gap-4 mt-8">
                    {/* Contact Buttons */}
                    <div className="flex flex-wrap justify-center gap-4">
                        <a
                            href="mailto:balireddyjohnprakash01@gmail.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-card px-8 py-3 rounded-full border-neon-cyan/30 
                                     hover:border-neon-cyan/60 transition-all duration-500 cursor-pointer"
                        >
                            <span className="text-neon-cyan font-display text-sm tracking-widest uppercase flex items-center gap-2">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect width="20" height="16" x="2" y="4" rx="2" />
                                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                </svg>
                                Email Me
                            </span>
                        </a>
                        <a
                            href="tel:+919502419692"
                            className="glass-card px-8 py-3 rounded-full border-neon-violet/30 
                                     hover:border-neon-violet/60 transition-all duration-500 cursor-pointer"
                        >
                            <span className="text-neon-violet font-display text-sm tracking-widest uppercase flex items-center gap-2">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                </svg>
                                +91 9502419692
                            </span>
                        </a>
                    </div>

                    {/* Social Links */}
                    <div className="flex gap-6 mt-6">
                        <a
                            href="https://github.com/johnprakash2108"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="social-link text-white/30 hover:text-neon-cyan transition-all duration-300 text-sm font-mono flex items-center gap-2"
                            aria-label="GitHub Profile"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                            </svg>
                            GitHub
                        </a>
                        <a
                            href="https://www.linkedin.com/in/john-prakash-balireddy-0172a62b8/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="social-link text-white/30 hover:text-neon-violet transition-all duration-300 text-sm font-mono flex items-center gap-2"
                            aria-label="LinkedIn Profile"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                            </svg>
                            LinkedIn
                        </a>
                        <a
                            href="https://leetcode.com/u/johnprakash/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="social-link text-white/30 hover:text-neon-orange transition-all duration-300 text-sm font-mono flex items-center gap-2"
                            aria-label="LeetCode Profile"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955-.536-.54-1.41-.54-1.95.004l-2.396 2.392a3.327 3.327 0 0 1-4.644.073L5.1 16.652a3.27 3.27 0 0 1-.67-.938 3.149 3.149 0 0 1-.16-2.21c.074-.306.213-.598.407-.858L8.67 8.61l5.406-5.788a1.398 1.398 0 0 0-.042-1.96 1.374 1.374 0 0 0-.55-.36zm-.317 5.14c-.35.017-.676.165-.93.427l-3.59 3.687a.986.986 0 0 0 .004 1.38.986.986 0 0 0 1.38.006l3.59-3.688a1.37 1.37 0 0 0-.454-2.132zm4.674 6.139a1.374 1.374 0 0 0-.967.443 1.373 1.373 0 0 0 .007 1.953l3.61 3.54a1.373 1.373 0 0 0 1.947-.003 1.373 1.373 0 0 0-.007-1.953l-3.61-3.54a1.373 1.373 0 0 0-.98-.44zm-1.897 2.282H8.043a1.373 1.373 0 0 0-.003 2.746h7.9a1.373 1.373 0 0 0 .003-2.746z" />
                            </svg>
                            LeetCode
                        </a>
                    </div>
                </div>
                <p className="font-mono text-[10px] text-white/15 mt-16 tracking-wider">
                    © 2026 John Prakash Balireddy — Engineered with React, Three.js & GSAP
                </p>
            </div>
        </>
    )
}

