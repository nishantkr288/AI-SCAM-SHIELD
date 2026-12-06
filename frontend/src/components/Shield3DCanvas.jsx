import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function createShieldShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.45);
  shape.lineTo(1.1, 0.98);
  shape.quadraticCurveTo(1.15, -0.25, 0, -1.45);
  shape.quadraticCurveTo(-1.15, -0.25, -1.1, 0.98);
  shape.closePath();
  return shape;
}

function createCheckmarkGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.02, 0.18),
    new THREE.Vector3(-0.1, -0.24, 0.19),
    new THREE.Vector3(0.38, 0.3, 0.18),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.048, 12, false);
}

const pseudoRandom = (seed) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Reference-1 inspired 3D particle sphere rendered behind/around the shield
 * with cyan, electric blue, violet, and subtle warm gold particles.
 */
function ParticleSphere({ isMobile, pausedRef }) {
  const pointsRef = useRef(null);
  const count = isMobile ? 950 : 2400;

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);

    const palette = [
      new THREE.Color('#00D4FF'), // cyan
      new THREE.Color('#4263FF'), // electric blue
      new THREE.Color('#8B5CF6'), // violet
      new THREE.Color('#FBBF24'), // warm gold accent
    ];

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const radius = 2.15;

    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + (pseudoRandom(i * 3 + 1) - 0.5) * 0.12;
      const radialJitter = radius + (pseudoRandom(i * 3 + 2) - 0.5) * 0.16;

      positions[i * 3] = Math.cos(theta) * rAtY * radialJitter;
      positions[i * 3 + 1] = y * radialJitter;
      positions[i * 3 + 2] = Math.sin(theta) * rAtY * radialJitter;

      phases[i] = pseudoRandom(i * 3 + 3) * Math.PI * 2;
      sizes[i] = 0.75 + pseudoRandom(i * 3 + 4) * 1.25;

      // Palette weighting: mostly cyan/blue/violet with subtle warm gold shimmer
      const roll = pseudoRandom(i * 3 + 5);
      const c =
        roll < 0.42
          ? palette[0]
          : roll < 0.72
          ? palette[1]
          : roll < 0.88
          ? palette[2]
          : palette[3];

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        attribute vec3 color;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          vec3 pos = position;
          float wave = sin(uTime * 1.15 + aPhase + pos.y * 2.2) * 0.045;
          pos += normalize(pos) * wave;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
          vAlpha = 0.48 + 0.35 * sin(uTime * 1.6 + aPhase);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float glow = pow(1.0 - dist * 2.0, 1.8);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
    });

    return { geometry: geom, material: mat };
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    if (pausedRef.current) return;

    if (pointsRef.current) {
      if (pointsRef.current.material?.uniforms?.uTime) {
        pointsRef.current.material.uniforms.uTime.value = state.clock.elapsedTime;
      }
      pointsRef.current.rotation.y += delta * 0.09;
      pointsRef.current.rotation.x = THREE.MathUtils.lerp(
        pointsRef.current.rotation.x,
        isMobile ? 0.08 : -state.pointer.y * 0.14 + 0.08,
        Math.min(1, delta * 2.2)
      );
      pointsRef.current.rotation.z = THREE.MathUtils.lerp(
        pointsRef.current.rotation.z,
        isMobile ? 0 : state.pointer.x * 0.1,
        Math.min(1, delta * 2.2)
      );
    }
  });

  return <points ref={pointsRef} position={[0, 0, -0.55]} geometry={geometry} material={material} />;
}

function OrbitalSystem({ pausedRef }) {
  const outerRingRef = useRef(null);
  const innerRingRef = useRef(null);
  const violetRingRef = useRef(null);
  const orb1Ref = useRef(null);
  const orb2Ref = useRef(null);

  useFrame((state, delta) => {
    if (pausedRef.current) return;
    const t = state.clock.elapsedTime;

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.22;
      outerRingRef.current.rotation.x = 1.15 + Math.sin(t * 0.4) * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.34;
      innerRingRef.current.rotation.y = 0.65 + Math.cos(t * 0.5) * 0.1;
    }
    if (violetRingRef.current) {
      violetRingRef.current.rotation.z += delta * 0.16;
      violetRingRef.current.rotation.x = 0.85 + Math.cos(t * 0.35) * 0.07;
    }
    if (orb1Ref.current) {
      orb1Ref.current.position.set(Math.cos(t * 0.9) * 1.92, Math.sin(t * 0.9) * 1.92, 0);
    }
    if (orb2Ref.current) {
      orb2Ref.current.position.set(Math.cos(-t * 1.15) * 1.6, Math.sin(-t * 1.15) * 1.6, 0);
    }
  });

  return (
    <group>
      <group ref={outerRingRef} rotation={[1.15, 0.2, 0]}>
        <mesh>
          <torusGeometry args={[1.92, 0.014, 16, 110]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.45} />
        </mesh>
        <mesh ref={orb1Ref}>
          <sphereGeometry args={[0.045, 14, 14]} />
          <meshBasicMaterial color="#00D4FF" />
        </mesh>
      </group>

      <group ref={innerRingRef} rotation={[0.5, 0.65, 0]}>
        <mesh>
          <torusGeometry args={[1.6, 0.011, 16, 96]} />
          <meshBasicMaterial color="#4263FF" transparent opacity={0.48} />
        </mesh>
        <mesh ref={orb2Ref}>
          <sphereGeometry args={[0.038, 14, 14]} />
          <meshBasicMaterial color="#FBBF24" />
        </mesh>
      </group>

      <mesh ref={violetRingRef} rotation={[0.85, -0.55, 0]}>
        <torusGeometry args={[2.12, 0.009, 12, 110]} />
        <meshBasicMaterial color="#8B5CF6" transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

function ShieldCore({ isMobile, pausedRef }) {
  const groupRef = useRef(null);
  const checkRef = useRef(null);

  const shieldGeometry = useMemo(() => {
    const shape = createShieldShape();
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.06,
    });
    geom.center();
    return geom;
  }, []);

  const checkGeometry = useMemo(() => createCheckmarkGeometry(), []);

  const circuitNodes = useMemo(
    () => [
      [0, 0.72, 0.16],
      [-0.46, 0.05, 0.16],
      [0.46, 0.05, 0.16],
      [0, -0.66, 0.16],
    ],
    []
  );

  const circuitLineGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0.72, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(-0.46, 0.05, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(0.46, 0.05, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(0, -0.66, 0.15),
    ];
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  useEffect(() => {
    return () => {
      shieldGeometry.dispose();
      checkGeometry.dispose();
      circuitLineGeometry.dispose();
    };
  }, [shieldGeometry, checkGeometry, circuitLineGeometry]);

  useFrame((state, delta) => {
    if (pausedRef.current) return;
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      const targetY = isMobile ? 0 : state.pointer.x * 0.32;
      const targetX = isMobile ? 0 : -state.pointer.y * 0.18;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY + Math.sin(t * 0.65) * 0.16,
        Math.min(1, delta * 3.5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        Math.min(1, delta * 3.5)
      );
    }

    if (checkRef.current) {
      checkRef.current.emissiveIntensity = 1.35 + Math.sin(t * 2.1) * 0.35;
    }
  });

  return (
    <group>
      <ParticleSphere isMobile={isMobile} pausedRef={pausedRef} />

      <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.35}>
        <group ref={groupRef} scale={isMobile ? 0.88 : 1.04}>
          {/* Holographic Glass Shield Body */}
          <mesh geometry={shieldGeometry}>
            <meshPhysicalMaterial
              color="#0D1E3D"
              metalness={0.72}
              roughness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.1}
              iridescence={0.6}
              iridescenceIOR={1.3}
              emissive="#0A2552"
              emissiveIntensity={0.62}
            />
          </mesh>

          {/* Neon Rim Wireframe */}
          <mesh geometry={shieldGeometry} scale={[1.03, 1.03, 0.88]}>
            <meshBasicMaterial color="#00D4FF" wireframe transparent opacity={0.2} />
          </mesh>

          {/* Inner AI Circuit */}
          <line geometry={circuitLineGeometry}>
            <lineBasicMaterial color="#00D4FF" transparent opacity={0.75} />
          </line>

          {circuitNodes.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshStandardMaterial
                color="#00D4FF"
                emissive={idx === 3 ? '#8B5CF6' : '#00D4FF'}
                emissiveIntensity={1.6}
              />
            </mesh>
          ))}

          {/* Soft Glowing 3D Checkmark */}
          <mesh geometry={checkGeometry}>
            <meshStandardMaterial
              ref={checkRef}
              color="#E0F7FF"
              emissive="#00D4FF"
              emissiveIntensity={1.5}
              roughness={0.2}
            />
          </mesh>
        </group>
      </Float>

      <OrbitalSystem pausedRef={pausedRef} />

      <Sparkles
        count={isMobile ? 16 : 32}
        scale={[4.2, 4.2, 2.5]}
        size={1.7}
        speed={0.35}
        opacity={0.55}
        color="#00D4FF"
      />
    </group>
  );
}

export default function Shield3DCanvas({ isMobile = false }) {
  const pausedRef = useRef(false);

  useEffect(() => {
    const onVisibility = () => {
      pausedRef.current = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.4], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.78} />
      <directionalLight position={[4, 5, 6]} intensity={1.9} color="#00D4FF" />
      <directionalLight position={[-4, -3, 4]} intensity={1.3} color="#4263FF" />
      <pointLight position={[0, 0, 3]} intensity={1.2} color="#8B5CF6" />
      <ShieldCore isMobile={isMobile} pausedRef={pausedRef} />
    </Canvas>
  );
}
