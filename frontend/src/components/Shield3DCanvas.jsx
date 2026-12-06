import { useMemo, useRef } from 'react';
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

function ShieldCore({ isMobile }) {
  const groupRef = useRef(null);
  const outerRingRef = useRef(null);
  const innerRingRef = useRef(null);

  const shieldGeometry = useMemo(() => {
    const shape = createShieldShape();
    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.06,
    });
    geom.center();
    return geom;
  }, []);

  const circuitNodes = useMemo(
    () => [
      [0, 0.68, 0.16],
      [-0.42, 0.05, 0.16],
      [0.42, 0.05, 0.16],
      [0, -0.62, 0.16],
      [0, 0.18, 0.18],
    ],
    []
  );

  const circuitLineGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0.68, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(-0.42, 0.05, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(0.42, 0.05, 0.15),
      new THREE.Vector3(0, 0.18, 0.15),
      new THREE.Vector3(0, -0.62, 0.15),
    ];
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetY = isMobile ? 0 : state.pointer.x * 0.28;
      const targetX = isMobile ? 0 : -state.pointer.y * 0.16;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY + Math.sin(state.clock.elapsedTime * 0.65) * 0.16,
        Math.min(1, delta * 3.5)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        Math.min(1, delta * 3.5)
      );
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.24;
      outerRingRef.current.rotation.x = 1.15 + Math.sin(state.clock.elapsedTime * 0.4) * 0.08;
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.36;
      innerRingRef.current.rotation.y = 0.65 + Math.cos(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group>
      <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.35}>
        <group ref={groupRef} scale={isMobile ? 0.88 : 1.02}>
          {/* Metallic / Glass Shield Body */}
          <mesh geometry={shieldGeometry}>
            <meshPhysicalMaterial
              color="#0E1C36"
              metalness={0.68}
              roughness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.12}
              emissive="#092147"
              emissiveIntensity={0.55}
            />
          </mesh>

          {/* Glowing Edge Rim */}
          <mesh geometry={shieldGeometry} scale={[1.03, 1.03, 0.88]}>
            <meshBasicMaterial
              color="#00D4FF"
              wireframe
              transparent
              opacity={0.18}
            />
          </mesh>

          {/* Inner AI Circuit */}
          <line geometry={circuitLineGeometry}>
            <lineBasicMaterial color="#00D4FF" transparent opacity={0.9} />
          </line>

          {circuitNodes.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <sphereGeometry args={[idx === 4 ? 0.085 : 0.055, 16, 16]} />
              <meshStandardMaterial
                color={idx === 4 ? '#F8FAFC' : '#00D4FF'}
                emissive={idx === 3 ? '#8B5CF6' : '#00D4FF'}
                emissiveIntensity={1.8}
              />
            </mesh>
          ))}
        </group>
      </Float>

      {/* Holographic Orbital Rings */}
      <mesh ref={outerRingRef} rotation={[1.15, 0.2, 0]}>
        <torusGeometry args={[1.85, 0.015, 16, 96]} />
        <meshBasicMaterial color="#00D4FF" transparent opacity={0.45} />
      </mesh>

      <mesh ref={innerRingRef} rotation={[0.5, 0.65, 0]}>
        <torusGeometry args={[1.55, 0.012, 16, 80]} />
        <meshBasicMaterial color="#4263FF" transparent opacity={0.45} />
      </mesh>

      {/* Subtle Network Particles */}
      <Sparkles
        count={isMobile ? 18 : 34}
        scale={[4.2, 4.2, 2.5]}
        size={1.8}
        speed={0.35}
        opacity={0.6}
        color="#00D4FF"
      />
    </group>
  );
}

export default function Shield3DCanvas({ isMobile = false }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 6]} intensity={1.8} color="#00D4FF" />
      <directionalLight position={[-4, -3, 4]} intensity={1.2} color="#4263FF" />
      <pointLight position={[0, 0, 3]} intensity={1.1} color="#8B5CF6" />
      <ShieldCore isMobile={isMobile} />
    </Canvas>
  );
}
