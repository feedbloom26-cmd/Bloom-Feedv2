import React, { Suspense, useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

// Shared 1x1 white placeholder texture to avoid undefined.source crashes
const PLACEHOLDER_TEX = (() => {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
})();

function Car3DModelInner({ modelUrl, scale, position }) {
  let gltfResult;
  try {
    gltfResult = useGLTF(modelUrl);
  } catch (error) {
    return <FallbackCar />;
  }
  
  if (!gltfResult?.scene) {
    return <FallbackCar />;
  }
  
  const cleanedScene = React.useMemo(() => {
    const scene = gltfResult.scene.clone();

    const sanitizeMaterial = (mat) => {
      if (!mat) return;
      const props = ['map','normalMap','roughnessMap','metalnessMap','aoMap','occlusionMap','emissiveMap','alphaMap','bumpMap','displacementMap','lightMap','envMap','specularMap','sheenColorMap','sheenRoughnessMap','clearcoatMap','clearcoatNormalMap','clearcoatRoughnessMap','transmissionMap','thicknessMap','attenuationColorMap','iorMap','specularColorMap','specularIntensityMap','anisotropyMap','anistropyMap','matcap','gradientMap'];
      props.forEach((p) => {
        const tex = mat[p];
        if (!tex) return;
        // Strict check: must be a texture AND have valid source data
        if (!tex.isTexture) {
          mat[p] = PLACEHOLDER_TEX;
          return;
        }
        // TripoAI/GLB edge case: texture exists but source is null/undefined
        const hasValidSource = tex.source && (tex.source.data || (tex.image && (tex.image.width > 0 || tex.image.complete)));
        if (!hasValidSource) {
          mat[p] = PLACEHOLDER_TEX;
        } else {
          tex.needsUpdate = true;
        }
      });
      mat.needsUpdate = true;
    };

    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          try {
            if (Array.isArray(child.material)) {
              child.material = child.material.map((m) => {
                const cm = m?.clone ? m.clone() : m;
                sanitizeMaterial(cm);
                return cm;
              });
            } else {
              child.material = child.material.clone();
              sanitizeMaterial(child.material);
            }
          } catch (e) {
            child.material = new THREE.MeshLambertMaterial({
              color: 0xe91e63,
              emissive: 0xe91e63,
              emissiveIntensity: 0.2,
            });
          }
        }
      }
    });
    return scene;
  }, [gltfResult.scene]);

  return <primitive object={cleanedScene} scale={scale} position={position} />;
}

export default function Car3DModel({ modelUrl, scale = 0.5, position = [0, -0.5, 0] }) {
  if (!modelUrl) {
    return <FallbackCar />;
  }

  return (
    <Suspense fallback={<FallbackCar />}>
      <Car3DModelInner modelUrl={modelUrl} scale={scale} position={position} />
    </Suspense>
  );
}

// Fallback simple car if model fails to load
export function FallbackCar() {
  return (
    <group position={[0, -0.3, 0]}>
      {/* Main chassis */}
      <mesh>
        <boxGeometry args={[1.7, 0.6, 3.8]} />
        <meshLambertMaterial color="#e91e63" />
      </mesh>
      
      {/* Roof */}
      <mesh position={[0, 0.6, -0.2]}>
        <boxGeometry args={[1.5, 0.5, 1.8]} />
        <meshLambertMaterial color="#c2185b" />
      </mesh>

      {/* Front bumper */}
      <mesh position={[0, -0.1, 2]}>
        <boxGeometry args={[1.6, 0.3, 0.3]} />
        <meshLambertMaterial color="#880e4f" />
      </mesh>

      {/* Rear spoiler */}
      <mesh position={[0, 0.5, -2]}>
        <boxGeometry args={[1.6, 0.1, 0.4]} />
        <meshLambertMaterial color="#ad1457" />
      </mesh>

      {/* Headlights */}
      <mesh position={[-0.6, 0, 2.05]}>
        <boxGeometry args={[0.3, 0.2, 0.05]} />
        <meshLambertMaterial color="#ffff00" emissive="#ffff00" />
      </mesh>
      <mesh position={[0.6, 0, 2.05]}>
        <boxGeometry args={[0.3, 0.2, 0.05]} />
        <meshLambertMaterial color="#ffff00" emissive="#ffff00" />
      </mesh>

      {/* Tail lights */}
      <mesh position={[-0.6, 0, -2.05]}>
        <boxGeometry args={[0.2, 0.15, 0.05]} />
        <meshLambertMaterial color="#ff0000" emissive="#ff0000" />
      </mesh>
      <mesh position={[0.6, 0, -2.05]}>
        <boxGeometry args={[0.2, 0.15, 0.05]} />
        <meshLambertMaterial color="#ff0000" emissive="#ff0000" />
      </mesh>
    </group>
  );
}