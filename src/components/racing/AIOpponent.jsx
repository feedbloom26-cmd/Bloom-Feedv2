import React, { useRef, useEffect, Suspense } from "react";
import { useBox } from "@react-three/cannon";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sanitizeSceneMaterials } from "../utils/threeUtils";

// Inline FallbackCar to avoid circular dependency
function FallbackCar() {
  return (
    <group position={[0, 0.4, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.8, 3.5]} />
        <meshLambertMaterial color="#a855f7" />
      </mesh>
      <mesh position={[0, 0.6, 0.3]} castShadow>
        <boxGeometry args={[1.6, 0.6, 1.5]} />
        <meshLambertMaterial color="#7c3aed" />
      </mesh>
    </group>
  );
}

// Inline Car3DModel to avoid circular dependency
function Car3DModelInline({ modelUrl, scale = 0.5, position = [0, 0.4, 0] }) {
  const result = useGLTF(modelUrl);
  
  if (!result?.scene) return <FallbackCar />;
  
  const clonedScene = result.scene.clone();
  clonedScene.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  sanitizeSceneMaterials(clonedScene);
  
  return <primitive object={clonedScene} position={position} scale={scale} />;
}

export default function AIOpponent({ 
  startPosition = [5, 2, -20], 
  carModelUrl = null,
  trackPath,
  speed = 0.8,
  name = "AI Racer"
}) {
  const [ref, api] = useBox(() => ({
    mass: 1200,
    position: startPosition,
    args: [2, 1, 4],
  }));

  const velocity = useRef([0, 0, 0]);
  const position = useRef(startPosition);
  const rotation = useRef(0);
  const currentPathIndex = useRef(0);

  useEffect(() => {
    api.velocity.subscribe((v) => (velocity.current = v));
    api.position.subscribe((p) => (position.current = p));
  }, [api]);

  useFrame((state, delta) => {
    const aiSpeed = 15 + Math.sin(state.clock.elapsedTime * 0.5) * 3; // Variable speed
    
    // Simple forward movement with slight weaving
    const weave = Math.sin(state.clock.elapsedTime * 2) * 0.5;
    const forceX = weave;
    const forceZ = aiSpeed;

    api.applyForce([forceX, 0, forceZ], [0, 0, 0]);
    
    // Face forward direction
    const targetRotation = Math.atan2(velocity.current[0], velocity.current[2]);
    rotation.current = THREE.MathUtils.lerp(rotation.current, targetRotation, 0.1);
    api.rotation.set(0, rotation.current, 0);

    // Friction
    api.velocity.set(
      velocity.current[0] * 0.98,
      velocity.current[1],
      velocity.current[2] * 0.98
    );
  });

  return (
    <group ref={ref}>
      {carModelUrl ? (
        <Suspense fallback={<FallbackCar />}>
          <Car3DModelInline modelUrl={carModelUrl} scale={0.5} position={[0, 0.4, 0]} />
        </Suspense>
      ) : (
        <FallbackCar />
      )}
      
      {/* AI name tag */}
      <mesh position={[0, 2, 0]}>
        <planeGeometry args={[2, 0.5]} />
        <meshBasicMaterial color="#ff00ff" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}