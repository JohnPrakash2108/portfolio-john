import React, { useRef, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollState } from '../scrollStore'

/* ══════════════════════════════════════════
   SKY DOME — Gradient sky that transitions
   sunrise golden → neutral daylight → cyberpunk night
   ══════════════════════════════════════════ */
const skyVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const skyFragmentShader = `
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;

  vec3 sunriseTop = vec3(0.15, 0.05, 0.2);
  vec3 sunriseBot = vec3(0.95, 0.45, 0.1);
  vec3 dayTop = vec3(0.35, 0.5, 0.75);
  vec3 dayBot = vec3(0.6, 0.65, 0.7);
  vec3 nightTop = vec3(0.02, 0.02, 0.08);
  vec3 nightBot = vec3(0.03, 0.02, 0.06);

  void main() {
    float y = pow(vUv.y, 0.7);

    vec3 topColor, botColor;
    if (uProgress < 0.35) {
      float s = uProgress / 0.35;
      topColor = mix(sunriseTop, dayTop, s);
      botColor = mix(sunriseBot, dayBot, s);
    } else if (uProgress < 0.6) {
      float s = (uProgress - 0.35) / 0.25;
      topColor = mix(dayTop, nightTop, s);
      botColor = mix(dayBot, nightBot, s);
    } else {
      topColor = nightTop;
      botColor = nightBot;
    }

    vec3 color = mix(botColor, topColor, y);

    // Subtle stars in night sky
    if (uProgress > 0.5) {
      float starIntensity = (uProgress - 0.5) * 2.0;
      float star = step(0.998, fract(sin(dot(vUv * 400.0, vec2(12.9898, 78.233))) * 43758.5453));
      color += vec3(star * starIntensity * 0.8);
    }

    gl_FragColor = vec4(color, 1.0);
  }
`

function SkyDome() {
    const matRef = useRef()

    const uniforms = useMemo(() => ({
        uProgress: { value: 0 },
        uTime: { value: 0 },
    }), [])

    useFrame((state) => {
        if (matRef.current) {
            matRef.current.uniforms.uProgress.value = scrollState.progress
            matRef.current.uniforms.uTime.value = state.clock.elapsedTime
        }
    })

    return (
        <mesh scale={[-1, 1, 1]}>
            <sphereGeometry args={[80, 32, 32]} />
            <shaderMaterial
                ref={matRef}
                vertexShader={skyVertexShader}
                fragmentShader={skyFragmentShader}
                uniforms={uniforms}
                side={THREE.BackSide}
                depthWrite={false}
            />
        </mesh>
    )
}

/* ══════════════════════════════════════════
   SUN — Rises during village, sets by town
   ══════════════════════════════════════════ */
function Sun() {
    const sunRef = useRef()
    const glowRef = useRef()
    const raysRef = useRef()

    useFrame((state) => {
        const t = scrollState.progress
        const time = state.clock.elapsedTime

        // Sun arc: rises from right horizon → peaks → sets by 50% scroll
        const sunAngle = t * Math.PI * 1.3
        const sunRadius = 45
        const sunX = Math.cos(sunAngle) * sunRadius * 0.6 + 15
        const sunY = Math.sin(sunAngle) * sunRadius - 5
        const sunZ = -30

        if (sunRef.current) {
            sunRef.current.position.set(sunX, Math.max(sunY, -10), sunZ)

            // Fade out as it sets
            const sunOpacity = t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) * 4)
            sunRef.current.material.opacity = sunOpacity
            sunRef.current.visible = sunOpacity > 0.01

            // Sun color shifts from orange to yellow-white at peak
            const sunColor = new THREE.Color()
            sunColor.lerpColors(
                new THREE.Color('#FF6A00'),
                new THREE.Color('#FFEE88'),
                Math.min(t * 3, 1)
            )
            sunRef.current.material.color.copy(sunColor)
        }

        if (glowRef.current) {
            glowRef.current.position.set(sunX, Math.max(sunY, -10), sunZ)
            const glowOpacity = t < 0.45 ? 0.15 : Math.max(0, 0.15 - (t - 0.45) * 1)
            glowRef.current.material.opacity = glowOpacity
            glowRef.current.visible = glowOpacity > 0.01
            glowRef.current.scale.setScalar(1 + Math.sin(time * 0.5) * 0.08)
        }

        // Sun rays rotation
        if (raysRef.current) {
            raysRef.current.position.set(sunX, Math.max(sunY, -10), sunZ)
            raysRef.current.rotation.z = time * 0.1
            const rayOpacity = t < 0.4 ? 0.12 : Math.max(0, 0.12 - (t - 0.4) * 0.6)
            raysRef.current.children.forEach(child => {
                if (child.material) child.material.opacity = rayOpacity
            })
            raysRef.current.visible = rayOpacity > 0.01
        }
    })

    return (
        <>
            {/* Sun disc */}
            <mesh ref={sunRef}>
                <sphereGeometry args={[3, 32, 32]} />
                <meshBasicMaterial
                    color="#FF8C00"
                    transparent
                    opacity={1}
                />
            </mesh>

            {/* Sun glow halo */}
            <mesh ref={glowRef}>
                <sphereGeometry args={[8, 32, 32]} />
                <meshBasicMaterial
                    color="#FFAA33"
                    transparent
                    opacity={0.15}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    side={THREE.BackSide}
                />
            </mesh>

            {/* Sun rays */}
            <group ref={raysRef}>
                {Array.from({ length: 12 }, (_, i) => {
                    const angle = (i / 12) * Math.PI * 2
                    return (
                        <mesh key={i} rotation={[0, 0, angle]}>
                            <planeGeometry args={[0.3, 14]} />
                            <meshBasicMaterial
                                color="#FFD700"
                                transparent
                                opacity={0.12}
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                                side={THREE.DoubleSide}
                            />
                        </mesh>
                    )
                })}
            </group>
        </>
    )
}

/* ══════════════════════════════════════════
   MOON — Appears during city/night phase
   ══════════════════════════════════════════ */
function Moon() {
    const moonRef = useRef()
    const moonGlowRef = useRef()

    useFrame((state) => {
        const t = scrollState.progress
        const time = state.clock.elapsedTime

        // Moon rises as night falls (after 55% scroll)
        const moonProgress = Math.max(0, (t - 0.55) / 0.45)
        const moonAngle = moonProgress * Math.PI * 0.4
        const moonX = -20 + Math.cos(moonAngle) * 10
        const moonY = -5 + Math.sin(moonAngle) * 35
        const moonZ = -80

        if (moonRef.current) {
            moonRef.current.position.set(moonX, moonY, moonZ)
            moonRef.current.material.opacity = Math.min(moonProgress * 2, 1)
            moonRef.current.visible = moonProgress > 0.01
        }

        if (moonGlowRef.current) {
            moonGlowRef.current.position.set(moonX, moonY, moonZ)
            moonGlowRef.current.material.opacity = Math.min(moonProgress * 0.8, 0.1)
            moonGlowRef.current.visible = moonProgress > 0.01
            moonGlowRef.current.scale.setScalar(1 + Math.sin(time * 0.3) * 0.05)
        }
    })

    return (
        <>
            {/* Moon disc */}
            <mesh ref={moonRef}>
                <sphereGeometry args={[2.5, 32, 32]} />
                <meshBasicMaterial
                    color="#E8E8F0"
                    transparent
                    opacity={0}
                />
            </mesh>
            {/* Moon glow */}
            <mesh ref={moonGlowRef}>
                <sphereGeometry args={[7, 32, 32]} />
                <meshBasicMaterial
                    color="#8888FF"
                    transparent
                    opacity={0}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                    side={THREE.BackSide}
                />
            </mesh>
        </>
    )
}

/* ══════════════════════════════════════════
   STARS — Twinkle in the night sky
   ══════════════════════════════════════════ */
function Stars({ count = 500 }) {
    const pointsRef = useRef()

    const { positions, sizes } = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const sizes = new Float32Array(count)
        for (let i = 0; i < count; i++) {
            // Distribute on a large hemisphere above
            const theta = Math.random() * Math.PI * 2
            const phi = Math.random() * Math.PI * 0.5
            const r = 60 + Math.random() * 15
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
            positions[i * 3 + 1] = r * Math.cos(phi) + 5
            positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 50
            sizes[i] = 0.05 + Math.random() * 0.15
        }
        return { positions, sizes }
    }, [count])

    useFrame((state) => {
        if (!pointsRef.current) return
        const t = scrollState.progress
        // Stars fade in after 50% scroll
        const starAlpha = Math.max(0, (t - 0.45) / 0.3)
        pointsRef.current.material.opacity = Math.min(starAlpha, 0.9)
        pointsRef.current.material.size =
            0.15 + Math.sin(state.clock.elapsedTime * 0.5) * 0.03
    })

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                color="#FFFFFF"
                size={0.15}
                transparent
                opacity={0}
                sizeAttenuation
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    )
}

/* ══════════════════════════════════════════
   FIREFLIES — Warm particles in village zone
   ══════════════════════════════════════════ */
function Fireflies({ count = 40 }) {
    const pointsRef = useRef()
    const basePositions = useMemo(() => {
        const arr = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            arr[i * 3] = (Math.random() - 0.5) * 25
            arr[i * 3 + 1] = 0.5 + Math.random() * 4
            arr[i * 3 + 2] = 12 - Math.random() * 35
        }
        return arr
    }, [count])

    const positions = useMemo(() => new Float32Array(basePositions), [basePositions])

    useFrame((state) => {
        if (!pointsRef.current) return
        const time = state.clock.elapsedTime
        const t = scrollState.progress
        const posArr = pointsRef.current.geometry.attributes.position.array

        for (let i = 0; i < count; i++) {
            const idx = i * 3
            posArr[idx] = basePositions[idx] + Math.sin(time * 0.4 + i * 1.7) * 0.8
            posArr[idx + 1] = basePositions[idx + 1] + Math.sin(time * 0.6 + i * 2.3) * 0.5
            posArr[idx + 2] = basePositions[idx + 2] + Math.cos(time * 0.3 + i * 1.1) * 0.4
        }
        pointsRef.current.geometry.attributes.position.needsUpdate = true

        // Fireflies fade out as we leave village
        const fireflyAlpha = t < 0.25 ? 0.9 : Math.max(0, 0.9 - (t - 0.25) * 4)
        pointsRef.current.material.opacity = fireflyAlpha
        pointsRef.current.material.size =
            0.2 + Math.sin(time * 2) * 0.05
    })

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                color="#FFD700"
                size={0.2}
                transparent
                opacity={0.9}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
                depthWrite={false}
            />
        </points>
    )
}

/* ══════════════════════════════════════════
   VOLUMETRIC LIGHT SHAFTS — God rays from sun
   ══════════════════════════════════════════ */
function LightShafts() {
    const groupRef = useRef()

    useFrame((state) => {
        if (!groupRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime

        // Light shafts only visible during sunrise (0-30% scroll)
        const shaftAlpha = t < 0.25 ? 0.08 : Math.max(0, 0.08 - (t - 0.25) * 0.4)
        groupRef.current.children.forEach((child, i) => {
            if (child.material) {
                child.material.opacity = shaftAlpha * (0.5 + Math.sin(time * 0.3 + i) * 0.5)
            }
        })
        groupRef.current.visible = shaftAlpha > 0.005
    })

    return (
        <group ref={groupRef} position={[12, 8, -15]}>
            {Array.from({ length: 5 }, (_, i) => {
                const angle = (i - 2) * 0.15
                return (
                    <mesh key={i} rotation={[0, 0, angle - 0.3]} position={[i * 2 - 4, -4, 0]}>
                        <planeGeometry args={[1.5, 20]} />
                        <meshBasicMaterial
                            color="#FFAA44"
                            transparent
                            opacity={0.08}
                            blending={THREE.AdditiveBlending}
                            depthWrite={false}
                            side={THREE.DoubleSide}
                        />
                    </mesh>
                )
            })}
        </group>
    )
}

/* ══════════════════════════════════════════
   CAMERA RIG — Follows spline path on scroll
   ══════════════════════════════════════════ */
function CameraRig() {
    const { camera } = useThree()

    const path = useMemo(
        () =>
            new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 2.5, 15),
                new THREE.Vector3(1.5, 2.5, 0),
                new THREE.Vector3(-0.5, 3, -20),
                new THREE.Vector3(0.5, 3.5, -45),
                new THREE.Vector3(0, 4.5, -70),
                new THREE.Vector3(0, 7, -90),
                new THREE.Vector3(0, 18, -100),
            ]),
        []
    )

    const smoothPos = useRef(new THREE.Vector3(0, 2.5, 15))
    const smoothLook = useRef(new THREE.Vector3(0, 2.5, 10))
    const smoothRoll = useRef(0)
    const smoothFov = useRef(55)

    useFrame((state) => {
        const t = Math.max(0, Math.min(scrollState.progress, 0.998))
        const point = path.getPointAt(t)
        const lookAhead = path.getPointAt(Math.min(t + 0.015, 1))
        const time = state.clock.elapsedTime

        // Mouse parallax
        const mx = scrollState.mouse.x * 0.4
        const my = scrollState.mouse.y * 0.25

        smoothPos.current.lerp(
            new THREE.Vector3(point.x + mx, point.y + my, point.z),
            0.06
        )
        smoothLook.current.lerp(lookAhead, 0.06)

        camera.position.copy(smoothPos.current)
        camera.lookAt(smoothLook.current)

        // Cinematic camera roll — subtle tilt on curves
        const tangent = path.getTangentAt(t)
        const targetRoll = tangent.x * 0.08
        smoothRoll.current += (targetRoll - smoothRoll.current) * 0.03
        camera.rotation.z = smoothRoll.current

        // FOV breathing — widens during fast scroll, narrows in village
        const baseFov = t < 0.3 ? 50 : t > 0.8 ? 65 : 55
        const speedFov = Math.min(scrollState.speed * 8, 10)
        const breathFov = Math.sin(time * 0.3) * 0.5
        const targetFov = baseFov + speedFov + breathFov
        smoothFov.current += (targetFov - smoothFov.current) * 0.04
        camera.fov = smoothFov.current
        camera.updateProjectionMatrix()

        // Subtle handheld shake based on scroll speed
        const shake = Math.min(scrollState.speed * 0.3, 0.02)
        camera.position.x += Math.sin(time * 15) * shake
        camera.position.y += Math.cos(time * 12) * shake
    })

    return null
}

/* ══════════════════════════════════════════
   DYNAMIC ENVIRONMENT — Fog + Lighting transitions
   ══════════════════════════════════════════ */
function DynamicEnvironment() {
    const { scene } = useThree()
    const ambientRef = useRef()
    const sunRef = useRef()
    const neonLight1 = useRef()
    const neonLight2 = useRef()

    const colorA = useRef(new THREE.Color())
    const colorB = useRef(new THREE.Color())
    const lerpColor = useRef(new THREE.Color())

    useFrame(() => {
        const t = scrollState.progress

        // Background + fog color transition
        if (scene.fog) {
            if (t < 0.35) {
                const s = t / 0.35
                lerpColor.current.lerpColors(
                    colorA.current.set('#1a0e00'),
                    colorB.current.set('#1a1520'),
                    s
                )
            } else if (t < 0.65) {
                const s = (t - 0.35) / 0.3
                lerpColor.current.lerpColors(
                    colorA.current.set('#1a1520'),
                    colorB.current.set('#06060f'),
                    s
                )
            } else {
                const s = (t - 0.65) / 0.35
                lerpColor.current.lerpColors(
                    colorA.current.set('#06060f'),
                    colorB.current.set('#020208'),
                    s
                )
            }
            scene.fog.color.copy(lerpColor.current)
            scene.fog.near = THREE.MathUtils.lerp(3, 5, t)
            scene.fog.far = THREE.MathUtils.lerp(45, 35, t)
            scene.background.copy(lerpColor.current)
        }

        // Ambient light
        if (ambientRef.current) {
            const ambColor = new THREE.Color()
            ambColor.lerpColors(
                colorA.current.set('#FFD699'),
                colorB.current.set('#1a1a3a'),
                t
            )
            ambientRef.current.color.copy(ambColor)
            ambientRef.current.intensity = THREE.MathUtils.lerp(0.5, 0.12, t)
        }

        // Sun / directional light
        if (sunRef.current) {
            const sunColor = new THREE.Color()
            if (t < 0.4) {
                sunColor.set('#FF8C00')
                sunRef.current.intensity = THREE.MathUtils.lerp(1.8, 0.6, t / 0.4)
                sunRef.current.position.set(
                    THREE.MathUtils.lerp(15, 5, t / 0.4),
                    THREE.MathUtils.lerp(4, 10, t / 0.4),
                    -20
                )
            } else {
                sunColor.lerpColors(
                    colorA.current.set('#DDDDEE'),
                    colorB.current.set('#2200AA'),
                    (t - 0.4) / 0.6
                )
                sunRef.current.intensity = THREE.MathUtils.lerp(0.6, 0.2, (t - 0.4) / 0.6)
            }
            sunRef.current.color.copy(sunColor)
        }

        // Neon point lights (city only)
        const cityFade = Math.max(0, (t - 0.55) / 0.45)
        if (neonLight1.current) {
            neonLight1.current.intensity = cityFade * 3
        }
        if (neonLight2.current) {
            neonLight2.current.intensity = cityFade * 2
        }
    })

    return (
        <>
            <color attach="background" args={['#1a0e00']} />
            <fog attach="fog" args={['#1a0e00', 3, 45]} />
            <ambientLight ref={ambientRef} />
            <directionalLight ref={sunRef} castShadow />
            <pointLight
                ref={neonLight1}
                position={[5, 10, -85]}
                color="#00f0ff"
                intensity={0}
                distance={40}
            />
            <pointLight
                ref={neonLight2}
                position={[-5, 8, -75]}
                color="#8b5cf6"
                intensity={0}
                distance={40}
            />
        </>
    )
}

/* ══════════════════════════════════════════
   GROUND + ROAD
   ══════════════════════════════════════════ */
function Ground() {
    const meshRef = useRef()
    const colorA = useRef(new THREE.Color())
    const colorB = useRef(new THREE.Color())

    useFrame(() => {
        if (!meshRef.current) return
        const t = scrollState.progress
        const groundColor = new THREE.Color()
        groundColor.lerpColors(
            colorA.current.set('#1a1508'),
            colorB.current.set('#08080f'),
            t
        )
        meshRef.current.material.color.copy(groundColor)
    })

    return (
        <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -45]}>
            <planeGeometry args={[120, 140]} />
            <meshStandardMaterial color="#1a1508" roughness={1} />
        </mesh>
    )
}

function Road() {
    const meshRef = useRef()
    const colorA = useRef(new THREE.Color())
    const colorB = useRef(new THREE.Color())

    useFrame(() => {
        if (!meshRef.current) return
        const t = scrollState.progress
        const roadColor = new THREE.Color()
        roadColor.lerpColors(
            colorA.current.set('#3a2a15'),
            colorB.current.set('#111118'),
            t
        )
        meshRef.current.material.color.copy(roadColor)
        meshRef.current.material.emissive.copy(
            new THREE.Color('#00f0ff').multiplyScalar(Math.max(0, (t - 0.6) / 0.4) * 0.08)
        )
    })

    return (
        <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -45]}>
            <planeGeometry args={[3.5, 140]} />
            <meshStandardMaterial color="#3a2a15" roughness={0.8} />
        </mesh>
    )
}

/* ══════════════════════════════════════════
   VILLAGE ZONE — Huts + Trees (Z: 10 to -20)
   ══════════════════════════════════════════ */
function VillageBuildings() {
    const buildings = useMemo(() => {
        const arr = []
        for (let i = 0; i < 18; i++) {
            const side = i % 2 === 0 ? 1 : -1
            const x = side * (3 + Math.random() * 6)
            const z = 12 - i * 1.8 + (Math.random() - 0.5) * 2
            const h = 1.5 + Math.random() * 1.2
            const w = 1.5 + Math.random() * 0.8
            arr.push({ x, z, h, w })
        }
        return arr
    }, [])

    return (
        <group>
            {buildings.map((b, i) => (
                <group key={i} position={[b.x, b.h / 2, b.z]}>
                    <mesh castShadow>
                        <boxGeometry args={[b.w, b.h, b.w]} />
                        <meshStandardMaterial color="#8B7355" roughness={0.95} />
                    </mesh>
                    <mesh position={[0, b.h / 2 + 0.5, 0]} castShadow>
                        <coneGeometry args={[b.w * 0.75, 1.2, 4]} />
                        <meshStandardMaterial color="#5C3D1E" roughness={0.9} />
                    </mesh>
                    {/* Window glow */}
                    <mesh position={[b.w / 2 + 0.01, 0, 0]}>
                        <planeGeometry args={[0.25, 0.3]} />
                        <meshBasicMaterial color="#FFB347" transparent opacity={0.8} />
                    </mesh>
                </group>
            ))}
        </group>
    )
}

function Trees() {
    const trees = useMemo(() => {
        const arr = []
        for (let i = 0; i < 35; i++) {
            const side = i % 2 === 0 ? 1 : -1
            const x = side * (5 + Math.random() * 10)
            const z = 14 - i * 1.1 + (Math.random() - 0.5) * 3
            const h = 2 + Math.random() * 2.5
            arr.push({ x, z, h })
        }
        return arr
    }, [])

    return (
        <group>
            {trees.map((t, i) => (
                <group key={i} position={[t.x, 0, t.z]}>
                    <mesh position={[0, t.h / 2, 0]}>
                        <cylinderGeometry args={[0.08, 0.12, t.h, 5]} />
                        <meshStandardMaterial color="#5C4033" roughness={0.9} />
                    </mesh>
                    <mesh position={[0, t.h + 0.8, 0]}>
                        <coneGeometry args={[0.9, 2.2, 6]} />
                        <meshStandardMaterial color="#2D5A27" roughness={0.85} />
                    </mesh>
                </group>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   TOWN ZONE — Medium buildings (Z: -20 to -55)
   ══════════════════════════════════════════ */
function TownBuildings() {
    const buildings = useMemo(() => {
        const arr = []
        for (let i = 0; i < 22; i++) {
            const side = i % 2 === 0 ? 1 : -1
            const x = side * (2.5 + Math.random() * 5)
            const z = -20 - i * 1.6 + (Math.random() - 0.5) * 2
            const h = 4 + Math.random() * 6
            const w = 2 + Math.random() * 1.5
            const d = 2 + Math.random() * 1.5
            arr.push({ x, z, h, w, d })
        }
        return arr
    }, [])

    return (
        <group>
            {buildings.map((b, i) => (
                <group key={i} position={[b.x, b.h / 2, b.z]}>
                    <mesh castShadow>
                        <boxGeometry args={[b.w, b.h, b.d]} />
                        <meshStandardMaterial
                            color="#556677"
                            roughness={0.7}
                            metalness={0.1}
                        />
                    </mesh>
                    {/* Windows */}
                    {Array.from({ length: Math.floor(b.h / 1.5) }, (_, j) => (
                        <mesh
                            key={j}
                            position={[
                                b.w / 2 + 0.01,
                                -b.h / 2 + 1 + j * 1.5,
                                (Math.random() - 0.5) * b.d * 0.6,
                            ]}
                        >
                            <planeGeometry args={[0.35, 0.45]} />
                            <meshBasicMaterial
                                color="#FFDD88"
                                transparent
                                opacity={0.6 + Math.random() * 0.4}
                            />
                        </mesh>
                    ))}
                </group>
            ))}
        </group>
    )
}

function StreetLights() {
    const lights = useMemo(() => {
        const arr = []
        for (let i = 0; i < 14; i++) {
            const side = i % 2 === 0 ? 1 : -1
            const z = -15 - i * 3
            arr.push({ x: side * 2.2, z })
        }
        return arr
    }, [])

    return (
        <group>
            {lights.map((l, i) => (
                <group key={i} position={[l.x, 0, l.z]}>
                    <mesh position={[0, 2.5, 0]}>
                        <cylinderGeometry args={[0.04, 0.06, 5, 6]} />
                        <meshStandardMaterial color="#444444" metalness={0.6} />
                    </mesh>
                    <mesh position={[0, 5.2, 0]}>
                        <sphereGeometry args={[0.15, 8, 8]} />
                        <meshBasicMaterial color="#FFDD88" />
                    </mesh>
                    <pointLight
                        position={[0, 5, 0]}
                        color="#FFDD88"
                        intensity={0.4}
                        distance={8}
                        decay={2}
                    />
                </group>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   CITY ZONE — Skyscrapers + Neon (Z: -55 to -100)
   ══════════════════════════════════════════ */
function CityBuildings() {
    const buildings = useMemo(() => {
        const arr = []
        for (let i = 0; i < 30; i++) {
            const side = i % 2 === 0 ? 1 : -1
            const x = side * (2.5 + Math.random() * 8)
            const z = -55 - i * 1.5 + (Math.random() - 0.5) * 3
            const h = 10 + Math.random() * 25
            const w = 2 + Math.random() * 3
            const d = 2 + Math.random() * 3
            const neonColor =
                i % 3 === 0 ? '#00f0ff' : i % 3 === 1 ? '#8b5cf6' : '#ff00ff'
            arr.push({ x, z, h, w, d, neonColor })
        }
        return arr
    }, [])

    return (
        <group>
            {buildings.map((b, i) => (
                <group key={i} position={[b.x, b.h / 2, b.z]}>
                    {/* Main building body */}
                    <mesh castShadow>
                        <boxGeometry args={[b.w, b.h, b.d]} />
                        <meshStandardMaterial
                            color="#0a0a1a"
                            roughness={0.3}
                            metalness={0.7}
                        />
                    </mesh>
                    {/* Neon wireframe outline */}
                    <lineSegments>
                        <edgesGeometry
                            args={[new THREE.BoxGeometry(b.w, b.h, b.d)]}
                        />
                        <lineBasicMaterial
                            color={b.neonColor}
                            transparent
                            opacity={0.6}
                        />
                    </lineSegments>
                    {/* Glowing windows grid */}
                    {Array.from({ length: Math.min(Math.floor(b.h / 2), 8) }, (_, j) =>
                        Array.from({ length: 2 }, (_, k) => (
                            <mesh
                                key={`${j}-${k}`}
                                position={[
                                    b.w / 2 + 0.01,
                                    -b.h / 2 + 2 + j * 2,
                                    -b.d * 0.25 + k * b.d * 0.5,
                                ]}
                            >
                                <planeGeometry args={[0.4, 0.6]} />
                                <meshBasicMaterial
                                    color={b.neonColor}
                                    transparent
                                    opacity={0.3 + Math.random() * 0.5}
                                />
                            </mesh>
                        ))
                    )}
                    {/* Rooftop beacon */}
                    {b.h > 20 && (
                        <pointLight
                            position={[0, b.h / 2 + 1, 0]}
                            color={b.neonColor}
                            intensity={0.8}
                            distance={12}
                            decay={2}
                        />
                    )}
                </group>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   NEURAL NETWORK — Glowing lines in city sky
   ══════════════════════════════════════════ */
function NeuralNetwork() {
    const lines = useMemo(() => {
        const arr = []
        for (let i = 0; i < 16; i++) {
            const points = []
            const startX = (Math.random() - 0.5) * 30
            const startY = 8 + Math.random() * 15
            const startZ = -60 - Math.random() * 35

            for (let j = 0; j < 5; j++) {
                points.push(
                    new THREE.Vector3(
                        startX + (Math.random() - 0.5) * 10,
                        startY + (Math.random() - 0.5) * 5,
                        startZ + j * -3
                    )
                )
            }
            const curve = new THREE.CatmullRomCurve3(points)
            const geometry = new THREE.TubeGeometry(curve, 20, 0.02, 6, false)
            const color = i % 2 === 0 ? '#00f0ff' : '#8b5cf6'
            arr.push({ geometry, color })
        }
        return arr
    }, [])

    const groupRef = useRef()

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.children.forEach((child, i) => {
                if (child.material) {
                    child.material.opacity =
                        0.15 +
                        Math.sin(state.clock.elapsedTime * 0.8 + i) * 0.1
                }
            })
        }
    })

    return (
        <group ref={groupRef}>
            {lines.map((l, i) => (
                <mesh key={i} geometry={l.geometry}>
                    <meshBasicMaterial
                        color={l.color}
                        transparent
                        opacity={0.2}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   ATMOSPHERIC PARTICLES — Dust ➝ Data
   ══════════════════════════════════════════ */
function AtmosphericParticles({ count = 800 }) {
    const meshRef = useRef()

    const { positions, baseColors, sizes } = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const baseColors = new Float32Array(count * 3)
        const sizes = new Float32Array(count)

        const dustColor = new THREE.Color('#C4A265')
        const dataColor = new THREE.Color('#00f0ff')
        const violetColor = new THREE.Color('#8b5cf6')

        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 30
            positions[i * 3 + 1] = Math.random() * 12
            positions[i * 3 + 2] = 15 - Math.random() * 130

            const zNorm = (positions[i * 3 + 2] + 115) / 130
            const c = new THREE.Color()
            if (zNorm > 0.7) {
                c.copy(dustColor)
            } else if (zNorm > 0.3) {
                c.lerpColors(dustColor, dataColor, (0.7 - zNorm) / 0.4)
            } else {
                c.lerpColors(dataColor, violetColor, Math.random())
            }
            baseColors[i * 3] = c.r
            baseColors[i * 3 + 1] = c.g
            baseColors[i * 3 + 2] = c.b
            sizes[i] = 0.03 + Math.random() * 0.06
        }

        return { positions, baseColors, sizes }
    }, [count])

    useFrame((state) => {
        if (!meshRef.current) return
        const posArr = meshRef.current.geometry.attributes.position.array
        const time = state.clock.elapsedTime

        for (let i = 0; i < count; i++) {
            const idx = i * 3
            posArr[idx] += Math.sin(time * 0.3 + i * 0.1) * 0.003
            posArr[idx + 1] += Math.cos(time * 0.2 + i * 0.05) * 0.002

            // City zone particles drift upward
            if (posArr[idx + 2] < -55) {
                posArr[idx + 1] += 0.008
                if (posArr[idx + 1] > 15) posArr[idx + 1] = 0.5
            }
        }
        meshRef.current.geometry.attributes.position.needsUpdate = true

        meshRef.current.rotation.y = Math.sin(time * 0.02) * 0.05
    })

    return (
        <points ref={meshRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-color"
                    count={count}
                    array={baseColors}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.1}
                vertexColors
                transparent
                opacity={0.7}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
                depthWrite={false}
            />
        </points>
    )
}

/* ══════════════════════════════════════════
   HOLOGRAPHIC TECH ICONS (Town zone)
   ══════════════════════════════════════════ */
function HolographicIcons() {
    const groupRef = useRef()
    const icons = useMemo(() => {
        const arr = []
        for (let i = 0; i < 8; i++) {
            const side = i % 2 === 0 ? 1 : -1
            arr.push({
                pos: [
                    side * (4 + Math.random() * 3),
                    3 + Math.random() * 3,
                    -25 - i * 4,
                ],
                size: 0.3 + Math.random() * 0.3,
                rotSpeed: 0.5 + Math.random() * 1,
            })
        }
        return arr
    }, [])

    useFrame((state) => {
        if (!groupRef.current) return
        groupRef.current.children.forEach((child, i) => {
            child.rotation.y = state.clock.elapsedTime * icons[i].rotSpeed
            child.rotation.x = Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.3
            child.position.y =
                icons[i].pos[1] +
                Math.sin(state.clock.elapsedTime * 0.8 + i * 2) * 0.4
        })
    })

    return (
        <group ref={groupRef}>
            {icons.map((icon, i) => (
                <mesh key={i} position={icon.pos}>
                    <octahedronGeometry args={[icon.size, 0]} />
                    <meshBasicMaterial
                        color={i % 2 === 0 ? '#00f0ff' : '#8b5cf6'}
                        wireframe
                        transparent
                        opacity={0.5}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   ROAD GLOW LINES (City zone)
   ══════════════════════════════════════════ */
function RoadGlowLines() {
    const leftRef = useRef()
    const rightRef = useRef()

    useFrame(() => {
        const t = scrollState.progress
        const glow = Math.max(0, (t - 0.5) / 0.5) * 0.6
        if (leftRef.current) leftRef.current.material.opacity = glow
        if (rightRef.current) rightRef.current.material.opacity = glow
    })

    return (
        <group>
            <mesh ref={leftRef} rotation={[-Math.PI / 2, 0, 0]} position={[-1.7, 0.02, -75]}>
                <planeGeometry args={[0.05, 55]} />
                <meshBasicMaterial
                    color="#00f0ff"
                    transparent
                    opacity={0}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            <mesh ref={rightRef} rotation={[-Math.PI / 2, 0, 0]} position={[1.7, 0.02, -75]}>
                <planeGeometry args={[0.05, 55]} />
                <meshBasicMaterial
                    color="#8b5cf6"
                    transparent
                    opacity={0}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    )
}

/* ══════════════════════════════════════════
   SHOOTING STARS — Bright comets in the night sky
   ══════════════════════════════════════════ */
function ShootingStars({ count = 6 }) {
    const groupRef = useRef()

    const stars = useMemo(() => {
        const arr = []
        for (let i = 0; i < count; i++) {
            arr.push({
                speed: 8 + Math.random() * 12,
                delay: Math.random() * 20,
                y: 15 + Math.random() * 25,
                z: -30 - Math.random() * 70,
                angle: -0.3 - Math.random() * 0.4,
                length: 2 + Math.random() * 3,
            })
        }
        return arr
    }, [count])

    useFrame((state) => {
        if (!groupRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime
        const nightFade = Math.max(0, (t - 0.45) / 0.15)

        groupRef.current.children.forEach((child, i) => {
            const s = stars[i]
            const cycle = ((time + s.delay) % (s.speed + 3)) / s.speed

            if (cycle < 1) {
                const x = THREE.MathUtils.lerp(25, -30, cycle)
                const y = s.y + Math.sin(s.angle) * cycle * 15
                child.position.set(x, y, s.z)
                child.scale.setScalar(1)
                // Bright flash at start, fade to trail
                const fadeCurve = cycle < 0.1 ? cycle / 0.1 : Math.max(0, 1 - (cycle - 0.1) / 0.9)
                child.material.opacity = fadeCurve * nightFade * 0.9
            } else {
                child.material.opacity = 0
            }
        })
    })

    return (
        <group ref={groupRef}>
            {stars.map((s, i) => (
                <mesh key={i} rotation={[0, 0, s.angle]}>
                    <planeGeometry args={[s.length, 0.04]} />
                    <meshBasicMaterial
                        color="#ffffff"
                        transparent
                        opacity={0}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   AURORA BOREALIS — Shimmering color ribbons in city sky
   ══════════════════════════════════════════ */
function AuroraBorealis() {
    const meshRef = useRef()

    const { geometry, basePositions } = useMemo(() => {
        const segments = 80
        const rows = 6
        const positions = new Float32Array(segments * rows * 3)
        const basePositions = new Float32Array(segments * rows * 3)
        const indices = []

        for (let r = 0; r < rows; r++) {
            for (let s = 0; s < segments; s++) {
                const idx = (r * segments + s) * 3
                const x = (s / segments - 0.5) * 50
                const y = 18 + r * 1.2
                const z = -75 + Math.sin(s * 0.15) * 8
                positions[idx] = x
                positions[idx + 1] = y
                positions[idx + 2] = z
                basePositions[idx] = x
                basePositions[idx + 1] = y
                basePositions[idx + 2] = z
            }
        }

        for (let r = 0; r < rows - 1; r++) {
            for (let s = 0; s < segments - 1; s++) {
                const a = r * segments + s
                const b = a + 1
                const c = a + segments
                const d = c + 1
                indices.push(a, b, c)
                indices.push(b, d, c)
            }
        }

        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setIndex(indices)
        geo.computeVertexNormals()
        return { geometry: geo, basePositions }
    }, [])

    useFrame((state) => {
        if (!meshRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime
        const auroraFade = Math.max(0, Math.min(1, (t - 0.55) / 0.15))

        meshRef.current.material.opacity = auroraFade * 0.25

        // Animate wave displacement
        const posArr = meshRef.current.geometry.attributes.position.array
        const segments = 80
        const rows = 6
        for (let r = 0; r < rows; r++) {
            for (let s = 0; s < segments; s++) {
                const idx = (r * segments + s) * 3
                posArr[idx + 1] = basePositions[idx + 1] +
                    Math.sin(time * 0.4 + s * 0.08 + r * 1.5) * 1.5 +
                    Math.sin(time * 0.7 + s * 0.12) * 0.8
                posArr[idx] = basePositions[idx] +
                    Math.sin(time * 0.3 + r * 2 + s * 0.05) * 0.5
            }
        }
        meshRef.current.geometry.attributes.position.needsUpdate = true

        // Cycle color hue
        const hue = (Math.sin(time * 0.15) * 0.5 + 0.5) * 0.3 + 0.45
        meshRef.current.material.color.setHSL(hue, 0.8, 0.5)
    })

    return (
        <mesh ref={meshRef} geometry={geometry}>
            <meshBasicMaterial
                color="#00ff88"
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
            />
        </mesh>
    )
}

/* ══════════════════════════════════════════
   FLOATING EMBERS — Warm rising glow in village zone
   ══════════════════════════════════════════ */
function FloatingEmbers({ count = 60 }) {
    const meshRef = useRef()

    const { positions, velocities } = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const velocities = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 20
            positions[i * 3 + 1] = Math.random() * 6
            positions[i * 3 + 2] = 14 - Math.random() * 35
            velocities[i * 3] = (Math.random() - 0.5) * 0.01
            velocities[i * 3 + 1] = 0.008 + Math.random() * 0.015
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.005
        }
        return { positions, velocities }
    }, [count])

    useFrame((state) => {
        if (!meshRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime
        const villageFade = Math.max(0, 1 - t / 0.4)
        const posArr = meshRef.current.geometry.attributes.position.array

        for (let i = 0; i < count; i++) {
            const idx = i * 3
            posArr[idx] += velocities[idx] + Math.sin(time * 0.5 + i) * 0.003
            posArr[idx + 1] += velocities[idx + 1]
            posArr[idx + 2] += velocities[idx + 2]

            // Reset when too high
            if (posArr[idx + 1] > 10) {
                posArr[idx + 1] = 0.5
                posArr[idx] = (Math.random() - 0.5) * 20
            }
        }
        meshRef.current.geometry.attributes.position.needsUpdate = true
        meshRef.current.material.opacity = villageFade * 0.8
    })

    return (
        <points ref={meshRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.15}
                color="#FF6A00"
                transparent
                opacity={0.8}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
                depthWrite={false}
            />
        </points>
    )
}

/* ══════════════════════════════════════════
   ENERGY RINGS — Pulsing neon tori on city buildings
   ══════════════════════════════════════════ */
function EnergyRings() {
    const groupRef = useRef()

    const rings = useMemo(() => {
        const arr = []
        for (let i = 0; i < 8; i++) {
            arr.push({
                pos: [
                    (i % 2 === 0 ? 1 : -1) * (3 + Math.random() * 5),
                    12 + Math.random() * 15,
                    -60 - i * 5 - Math.random() * 3,
                ],
                radius: 1 + Math.random() * 2,
                speed: 0.5 + Math.random() * 1.5,
                color: ['#00f0ff', '#8b5cf6', '#ff00ff'][i % 3],
                rotAxis: Math.random() > 0.5 ? 'x' : 'z',
            })
        }
        return arr
    }, [])

    useFrame((state) => {
        if (!groupRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime
        const cityFade = Math.max(0, Math.min(1, (t - 0.55) / 0.15))

        groupRef.current.children.forEach((child, i) => {
            const r = rings[i]
            child.rotation.x = time * r.speed * (r.rotAxis === 'x' ? 1 : 0.3)
            child.rotation.z = time * r.speed * (r.rotAxis === 'z' ? 1 : 0.3)
            const pulse = 0.7 + Math.sin(time * 2 + i * 1.5) * 0.3
            child.scale.setScalar(pulse)
            child.material.opacity = cityFade * 0.35 * pulse
        })
    })

    return (
        <group ref={groupRef}>
            {rings.map((r, i) => (
                <mesh key={i} position={r.pos}>
                    <torusGeometry args={[r.radius, 0.03, 8, 48]} />
                    <meshBasicMaterial
                        color={r.color}
                        transparent
                        opacity={0}
                        blending={THREE.AdditiveBlending}
                        depthWrite={false}
                    />
                </mesh>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   WARP SPEED LINES — Hyperspace effect on fast scroll
   ══════════════════════════════════════════ */
function WarpSpeedLines({ count = 120 }) {
    const meshRef = useRef()

    const { positions, basePositions } = useMemo(() => {
        const positions = new Float32Array(count * 3)
        const basePositions = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2
            const radius = 1 + Math.random() * 8
            positions[i * 3] = Math.cos(angle) * radius
            positions[i * 3 + 1] = Math.sin(angle) * radius
            positions[i * 3 + 2] = -Math.random() * 30
            basePositions[i * 3] = positions[i * 3]
            basePositions[i * 3 + 1] = positions[i * 3 + 1]
            basePositions[i * 3 + 2] = positions[i * 3 + 2]
        }
        return { positions, basePositions }
    }, [count])

    useFrame((state) => {
        if (!meshRef.current) return
        const speed = scrollState.speed
        const warpIntensity = Math.min(1, Math.max(0, speed * 3 - 0.3))

        meshRef.current.material.opacity = warpIntensity * 0.6
        meshRef.current.material.size = 0.03 + warpIntensity * 0.12

        const posArr = meshRef.current.geometry.attributes.position.array
        const time = state.clock.elapsedTime

        for (let i = 0; i < count; i++) {
            const idx = i * 3
            // Stream towards camera
            posArr[idx + 2] += warpIntensity * 0.8
            if (posArr[idx + 2] > 5) {
                posArr[idx + 2] = -30
                const angle = Math.random() * Math.PI * 2
                const radius = 1 + Math.random() * 8
                posArr[idx] = Math.cos(angle) * radius
                posArr[idx + 1] = Math.sin(angle) * radius
            }
        }
        meshRef.current.geometry.attributes.position.needsUpdate = true
    })

    return (
        <points ref={meshRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.03}
                color="#ffffff"
                transparent
                opacity={0}
                sizeAttenuation
                blending={THREE.AdditiveBlending}
                depthWrite={false}
            />
        </points>
    )
}

/* ══════════════════════════════════════════
   DRIFTING CLOUDS — Soft translucent clouds in village/town sky
   ══════════════════════════════════════════ */
function DriftingClouds() {
    const groupRef = useRef()

    const clouds = useMemo(() => {
        const arr = []
        for (let i = 0; i < 12; i++) {
            const puffs = []
            const cx = (Math.random() - 0.5) * 40
            const cy = 10 + Math.random() * 8
            const cz = 10 - Math.random() * 50
            for (let p = 0; p < 5; p++) {
                puffs.push({
                    offset: [
                        (Math.random() - 0.5) * 3,
                        (Math.random() - 0.5) * 1,
                        (Math.random() - 0.5) * 1.5,
                    ],
                    scale: 1 + Math.random() * 2,
                })
            }
            arr.push({
                pos: [cx, cy, cz],
                puffs,
                driftSpeed: 0.1 + Math.random() * 0.2,
            })
        }
        return arr
    }, [])

    useFrame((state) => {
        if (!groupRef.current) return
        const t = scrollState.progress
        const time = state.clock.elapsedTime
        // Fade out clouds as night falls
        const cloudAlpha = Math.max(0, 1 - t / 0.55) * 0.2

        groupRef.current.children.forEach((cloudGroup, i) => {
            const c = clouds[i]
            // Drift sideways
            cloudGroup.position.x = c.pos[0] + Math.sin(time * c.driftSpeed) * 3
            cloudGroup.position.y = c.pos[1] + Math.sin(time * 0.1 + i) * 0.3
            cloudGroup.children.forEach((puff) => {
                if (puff.material) {
                    puff.material.opacity = cloudAlpha
                }
            })
        })
    })

    return (
        <group ref={groupRef}>
            {clouds.map((cloud, i) => (
                <group key={i} position={cloud.pos}>
                    {cloud.puffs.map((puff, j) => (
                        <mesh key={j} position={puff.offset}>
                            <sphereGeometry args={[puff.scale, 8, 8]} />
                            <meshBasicMaterial
                                color="#CCBBAA"
                                transparent
                                opacity={0.15}
                                depthWrite={false}
                            />
                        </mesh>
                    ))}
                </group>
            ))}
        </group>
    )
}

/* ══════════════════════════════════════════
   MAIN CANVAS EXPORT
   ══════════════════════════════════════════ */
export default function CinematicCanvas() {
    return (
        <div className="canvas-container">
            <Canvas
                camera={{ position: [0, 2.5, 15], fov: 55, near: 0.1, far: 150 }}
                gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: 'high-performance',
                    toneMapping: THREE.ACESFilmicToneMapping,
                    toneMappingExposure: 1.2,
                }}
                dpr={[1, 1.5]}
                shadows
            >
                <DynamicEnvironment />
                <CameraRig />

                {/* Celestial */}
                <SkyDome />
                <Sun />
                <Moon />
                <Stars />
                <LightShafts />
                <ShootingStars />
                <DriftingClouds />

                <Ground />
                <Road />
                <RoadGlowLines />

                {/* Village */}
                <VillageBuildings />
                <Trees />
                <Fireflies />
                <FloatingEmbers />

                {/* Town */}
                <TownBuildings />
                <StreetLights />
                <HolographicIcons />

                {/* City */}
                <CityBuildings />
                <NeuralNetwork />
                <AuroraBorealis />
                <EnergyRings />

                {/* Atmosphere */}
                <AtmosphericParticles />
                <WarpSpeedLines />
            </Canvas>
        </div>
    )
}
