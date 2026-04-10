import React, { Suspense } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

// Sanitized avatar model loader with cyberpunk helmet + bloom tattoos
function AvatarModel({ modelUrl }) {
  let model = null;
  try {
    if (modelUrl && (modelUrl.startsWith('http') || modelUrl.startsWith('/'))) {
      model = useGLTF(modelUrl);
    }
  } catch (e) {
    console.error('Failed to load avatar:', e);
  }

  if (model?.scene) {
    const clonedScene = model.scene.clone();
    
    // Create 1x1 white texture fallback
    const fallbackTexture = new THREE.DataTexture(
      new Uint8Array([255, 255, 255, 255]),
      1, 1,
      THREE.RGBAFormat
    );
    fallbackTexture.needsUpdate = true;
    
    // Apply MeshLambertMaterial with emissive for cyberpunk glow
    clonedScene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = false;
        const originalColor = child.material?.color || new THREE.Color(0x8b7355);
        
        // Helmet parts get cyan glow, body gets bloom purple tattoos
        const isHelmet = child.name?.toLowerCase().includes('helmet') || child.position.y > 1.5;
        
        child.material = new THREE.MeshLambertMaterial({
          color: originalColor,
          emissive: isHelmet ? new THREE.Color(0x00ffff) : new THREE.Color(0xa855f7),
          emissiveIntensity: isHelmet ? 0.6 : 0.4,
          map: fallbackTexture,
        });
      }
    });
    
    return <primitive object={clonedScene} />;
  }
  
  // Fallback low-poly avatar
  return <FallbackAvatar />;
}

// Simple fallback avatar - low-poly cyberpunk driver
function FallbackAvatar() {
  return (
    <group position={[0, -0.5, 0]} scale={0.5}>
      {/* Head with cyberpunk helmet */}
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.3, 8, 8]} />
        <meshLambertMaterial color="#333333" emissive="#00ffff" emissiveIntensity={0.6} />
      </mesh>
      {/* Helmet visor */}
      <mesh position={[0, 1.7, 0.31]}>
        <planeGeometry args={[0.4, 0.2]} />
        <meshLambertMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.2} transparent opacity={0.8} />
      </mesh>
      
      {/* Torso */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.5, 0.7, 0.3]} />
        <meshLambertMaterial color="#1a1a1a" emissive="#0a0a0a" emissiveIntensity={0.1} />
      </mesh>
      
      {/* Bloom tattoo on chest */}
      <mesh position={[0, 1.3, 0.16]}>
        <planeGeometry args={[0.3, 0.3]} />
        <meshLambertMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.0} transparent opacity={0.8} />
      </mesh>
      
      {/* Arms */}
      <mesh position={[-0.35, 1.1, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color="#1a1a1a" emissive="#330066" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0.35, 1.1, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshLambertMaterial color="#1a1a1a" emissive="#330066" emissiveIntensity={0.2} />
      </mesh>
      
      {/* Legs (simplified) */}
      <mesh position={[-0.15, 0.5, 0]}>
        <boxGeometry args={[0.18, 0.8, 0.18]} />
        <meshLambertMaterial color="#222222" emissive="#0a0a0a" emissiveIntensity={0.1} />
      </mesh>
      <mesh position={[0.15, 0.5, 0]}>
        <boxGeometry args={[0.18, 0.8, 0.18]} />
        <meshLambertMaterial color="#222222" emissive="#0a0a0a" emissiveIntensity={0.1} />
      </mesh>
    </group>
  );
}

// Driver Avatar Component - cockpit view
export default function DriverAvatar({ avatarUrl, position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <Suspense fallback={<FallbackAvatar />}>
        {avatarUrl ? (
          <AvatarModel modelUrl={avatarUrl} />
        ) : (
          <FallbackAvatar />
        )}
      </Suspense>
    </group>
  );
}