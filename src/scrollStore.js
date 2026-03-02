// Shared scroll state — read by Three.js useFrame, written by GSAP ScrollTrigger
export const scrollState = {
    progress: 0,
    speed: 0,
    phase: 'village', // 'village' | 'town' | 'city'
    mouse: { x: 0, y: 0 },
}
