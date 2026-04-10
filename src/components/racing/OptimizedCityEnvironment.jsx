import React, { useMemo, useRef } from "react";
import { Instances, Instance } from "@react-three/drei";
import * as THREE from "three";

// Performance-optimized city using instancing
export default function OptimizedCityEnvironment({ isDayMode = false }) {
  // Shared geometries (created once, reused via instancing)
  const streetLightGeometry = useMemo(() => new THREE.CylinderGeometry(0.15, 0.15, 8, 8), []);
  const lightBulbGeometry = useMemo(() => new THREE.SphereGeometry(0.4, 8, 8), []);
  const barrierGeometry = useMemo(() => new THREE.BoxGeometry(0.5, 1.2, 2), []);
  
  // Shared materials (no unique materials per instance)
  const poleMatRef = useRef(new THREE.MeshLambertMaterial({ color: "#2a2a2a" }));
  const bulbMatRef = useRef(new THREE.MeshLambertMaterial({ 
    color: "#fff4d6", 
    emissive: "#ffe4a0", 
    emissiveIntensity: 1.5 
  }));
  const barrierRedMatRef = useRef(new THREE.MeshLambertMaterial({ color: "#e53935" }));
  const barrierWhiteMatRef = useRef(new THREE.MeshLambertMaterial({ color: "#ffffff" }));

  // Building instance data (reduced count: 80→20)
  const buildingData = useMemo(() => {
    const data = [];
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * (25 + Math.random() * 35);
      const z = (i * 200) - 2000;
      const width = 8 + Math.random() * 15;
      const depth = 8 + Math.random() * 15;
      const height = 25 + Math.random() * 80;
      
      data.push({
        position: [baseX, height / 2, z],
        scale: [width, height, depth],
        color: `hsl(${200 + Math.random() * 50}, 20%, ${isDayMode ? 35 : 15}%)`,
      });
    }
    return data;
  }, [isDayMode]);

  // Street light positions (80→30)
  const streetLights = useMemo(() => {
    const lights = [];
    for (let i = 0; i < 30; i++) {
      const z = (i * 67) - 1000;
      lights.push({ position: [-22, 4, z] }, { position: [22, 4, z] });
    }
    return lights;
  }, []);

  // Barriers (60→20)
  const barriers = useMemo(() => {
    const b = [];
    for (let i = 0; i < 20; i++) {
      const z = (i * 100) - 1000;
      b.push(
        { position: [-15.5, 0.6, z], isRed: i % 2 === 0 },
        { position: [15.5, 0.6, z], isRed: i % 2 === 0 }
      );
    }
    return b;
  }, []);

  return (
    <group>
      {/* Ground road - single static mesh */}
      <mesh position={[0, 0.02, 0]} receiveShadow={false} matrixAutoUpdate={false}>
        <boxGeometry args={[30, 0.1, 2000]} />
        <meshLambertMaterial color="#555555" />
      </mesh>

      {/* Sidewalks - merged static */}
      <mesh position={[-18, 0.15, 0]} receiveShadow={false} matrixAutoUpdate={false}>
        <boxGeometry args={[6, 0.3, 2000]} />
        <meshLambertMaterial color="#555555" />
      </mesh>
      <mesh position={[18, 0.15, 0]} receiveShadow={false} matrixAutoUpdate={false}>
        <boxGeometry args={[6, 0.3, 2000]} />
        <meshLambertMaterial color="#555555" />
      </mesh>

      {/* INSTANCED BUILDINGS (20 buildings, 1 draw call) */}
      <Instances limit={20} castShadow={false} receiveShadow={false}>
        <boxGeometry />
        <meshLambertMaterial />
        {buildingData.map((b, i) => (
          <Instance 
            key={i} 
            position={b.position} 
            scale={b.scale} 
            color={b.color}
          />
        ))}
      </Instances>

      {/* INSTANCED STREET LIGHTS (60 poles, 2 draw calls) */}
      <Instances limit={60} geometry={streetLightGeometry} material={poleMatRef.current}>
        {streetLights.map((light, i) => (
          <Instance key={i} position={light.position} />
        ))}
      </Instances>

      {/* INSTANCED LIGHT BULBS */}
      <Instances limit={60} geometry={lightBulbGeometry} material={bulbMatRef.current}>
        {streetLights.map((light, i) => (
          <Instance key={i} position={[light.position[0], light.position[1] + 0.5, light.position[2]]} />
        ))}
      </Instances>

      {/* INSTANCED BARRIERS (40 barriers, 2 draw calls) */}
      <Instances limit={25} geometry={barrierGeometry} material={barrierRedMatRef.current}>
        {barriers.filter(b => b.isRed).map((b, i) => (
          <Instance key={i} position={b.position} />
        ))}
      </Instances>
      <Instances limit={25} geometry={barrierGeometry} material={barrierWhiteMatRef.current}>
        {barriers.filter(b => !b.isRed).map((b, i) => (
          <Instance key={i} position={b.position} />
        ))}
      </Instances>

      {/* Single landmark tower (keep as is, it's unique) */}
      <group position={[60, 60, -500]}>
        <mesh castShadow={false} receiveShadow={false} matrixAutoUpdate={false}>
          <cylinderGeometry args={[8, 12, 120, 8]} />
          <meshLambertMaterial color="#1e3a5f" />
        </mesh>
        <mesh position={[0, 50, 0]} castShadow={false} matrixAutoUpdate={false}>
          <cylinderGeometry args={[15, 10, 10, 8]} />
          <meshLambertMaterial 
            color="#3a7ca5" 
            emissive="#2a5c8f" 
            emissiveIntensity={0.5} 
          />
        </mesh>
      </group>
    </group>
  );
}

export const CityLighting = () => (
  <>
    <ambientLight intensity={1.5} />
    <directionalLight position={[50, 80, 30]} intensity={2.0} color="#f0f0ff" castShadow={false} />
    <hemisphereLight args={['#7090c0', '#222222', 0.8]} />
  </>
);