import React from 'react'
import { motion } from 'framer-motion'

export default function LoadingScreen() {
    return (
        <motion.div
            className="loading-screen"
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
        >
            {/* Warm glow behind text */}
            <div
                className="absolute w-[400px] h-[400px] rounded-full opacity-20"
                style={{
                    background: 'radial-gradient(circle, rgba(255,140,0,0.3) 0%, transparent 70%)',
                }}
            />

            <motion.p
                className="cinematic-subtitle text-village-gold/40 mb-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 1 }}
            >
                A Cinematic Journey
            </motion.p>

            <motion.h1
                className="cinematic-title text-4xl md:text-6xl gradient-text-warm"
                initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.6, duration: 1.5, ease: 'easeOut' }}
            >
                John Prakash
            </motion.h1>

            <motion.h2
                className="cinematic-title text-2xl md:text-4xl text-white/70 mt-2"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 1.2 }}
            >
                Balireddy
            </motion.h2>

            <motion.div
                className="loading-bar-track mt-12"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.5 }}
            >
                <div className="loading-bar-fill" />
            </motion.div>

            <motion.p
                className="font-mono text-[10px] tracking-[0.4em] uppercase text-white/20 mt-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2 }}
            >
                Loading Universe...
            </motion.p>
        </motion.div>
    )
}
