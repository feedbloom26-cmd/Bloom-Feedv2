import React, { useState, useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF, Environment } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { RotateCw, Palette, Zap, Shield, ChevronLeft, ChevronRight } from "lucide-react";
import * as THREE from "three";

// Shared 1x1 white placeholder texture and material sanitizer
const PLACEHOLDER_TEX = (() => {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
})();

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

// Available vehicle models from TripoAI
const VEHICLE_MODELS = {
  supercar: "/models/brs_vehicle_supercar.glb",
  muscle: "/models/brs_vehicle_muscle.glb",
  sport: "/models/brs_vehicle_sport.glb",
  hypercar: "/models/brs_vehicle_hypercar.glb",
};

// Available part models
const PART_MODELS = {
  spoiler: [
    "/models/brs_parts_spoiler_01.glb",
    "/models/brs_parts_spoiler_02.glb",
  ],
  wheels: [
    "/models/brs_parts_wheel_01.glb",
    "/models/brs_parts_wheel_02.glb",
  ],
  exhaust: [
    "/models/brs_parts_exhaust_01.glb",
    "/models/brs_parts_exhaust_02.glb",
  ],
};

function RotatingCarModel({ modelUrl, color = "#ff00ff", parts = {} }) {
  const groupRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.005;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.1;
    }
  });

  try {
    const { scene } = useGLTF(modelUrl);
    const carModel = scene.clone();

    // Apply color and materials
    carModel.traverse((child) => {
      if (child.isMesh) {
        child.material = new THREE.MeshLambertMaterial({
          color: color,
          emissive: color,
          emissiveIntensity: 0.3,
        });
      }
    });

    return (
      <group 
        ref={groupRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        scale={hovered ? 1.05 : 1}
      >
        <primitive object={carModel} />
        
        {/* Load custom parts */}
        {parts.spoiler && (
          <Suspense fallback={null}>
            <PartMesh modelUrl={parts.spoiler} position={[0, 0.5, -1.5]} />
          </Suspense>
        )}
        {parts.wheels && Array.from({ length: 4 }).map((_, i) => (
          <Suspense key={i} fallback={null}>
            <PartMesh 
              modelUrl={parts.wheels} 
              position={[
                i % 2 === 0 ? -0.8 : 0.8,
                -0.3,
                i < 2 ? 1.2 : -1.2
              ]}
              scale={0.4}
            />
          </Suspense>
        ))}
        {parts.exhaust && (
          <Suspense fallback={null}>
            <PartMesh modelUrl={parts.exhaust} position={[0, -0.2, -2]} />
          </Suspense>
        )}
      </group>
    );
  } catch (e) {
    console.error("Error loading car model:", e);
    return (
      <mesh>
        <boxGeometry args={[2, 1, 4]} />
        <meshLambertMaterial color={color} />
      </mesh>
    );
  }
}

function PartMesh({ modelUrl, position, scale = 1 }) {
  try {
    const { scene } = useGLTF(modelUrl);
    const cloned = scene.clone();
    cloned.traverse((child) => {
      if (child.isMesh && child.material) {
        try {
          if (Array.isArray(child.material)) {
            child.material = child.material.map((m) => { const cm = m?.clone ? m.clone() : m; sanitizeMaterial(cm); return cm; });
          } else {
            child.material = child.material.clone();
            sanitizeMaterial(child.material);
          }
        } catch (e) {
          child.material = new THREE.MeshLambertMaterial({ color: 0x888888 });
        }
      }
    });
    return (
      <primitive 
        object={cloned} 
        position={position}
        scale={scale}
      />
    );
  } catch (e) {
    return null;
  }
}

export default function GarageViewer3D({ 
  selectedCar = "supercar",
  onCarChange,
  onCustomize 
}) {
  const [color, setColor] = useState("#ff00ff");
  const [selectedParts, setSelectedParts] = useState({
    spoiler: null,
    wheels: null,
    exhaust: null,
  });
  const [currentPartIndex, setCurrentPartIndex] = useState({
    spoiler: 0,
    wheels: 0,
    exhaust: 0,
  });

  const colors = ["#ff00ff", "#00ffff", "#ff0080", "#00ff00", "#ffff00", "#ff3300"];

  const handlePartCycle = (partType, direction) => {
    const parts = PART_MODELS[partType];
    if (!parts) return;

    const currentIdx = currentPartIndex[partType];
    const newIdx = direction === 'next' 
      ? (currentIdx + 1) % parts.length
      : (currentIdx - 1 + parts.length) % parts.length;

    setCurrentPartIndex(prev => ({ ...prev, [partType]: newIdx }));
    setSelectedParts(prev => ({ ...prev, [partType]: parts[newIdx] }));
  };

  return (
    <div className="relative w-full h-[500px] bg-black/40 rounded-xl border-2 border-purple-500/30 overflow-hidden">
      {/* 3D Viewer */}
      <Canvas 
        camera={{ position: [5, 2, 5], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        style={{ touchAction: 'none' }}
      >
        <color attach="background" args={["#0a0a1a"]} />
        
        <ambientLight intensity={0.3} color="#ff00ff" />
        <spotLight position={[10, 10, 10]} intensity={1} color="#00ffff" />
        <spotLight position={[-10, 5, -10]} intensity={0.5} color="#ff00ff" />
        
        <Suspense fallback={null}>
          <RotatingCarModel 
            modelUrl={VEHICLE_MODELS[selectedCar] || VEHICLE_MODELS.supercar}
            color={color}
            parts={selectedParts}
          />
          <Environment preset="night" />
        </Suspense>
        
        <OrbitControls 
          enableZoom={true}
          minDistance={3}
          maxDistance={10}
          enablePan={false}
        />
        
        {/* Neon grid floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshLambertMaterial 
            color="#1a1a2e" 
            emissive="#ff00ff"
            emissiveIntensity={0.2}
            wireframe
          />
        </mesh>
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-3">
        {/* Color Picker */}
        <div className="bg-black/80 backdrop-blur-md rounded-lg p-3 border border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <Palette className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-white font-semibold">Paint Color</span>
          </div>
          <div className="flex gap-2">
            {colors.map((c) => (
              <Button variant="ghost"
                key={c}
                onClick={() => setColor(c)}
                className={`w-10 h-10 rounded-full border-2 transition-all ${
                  color === c ? "border-white scale-110" : "border-white/30"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Part Customization */}
        <div className="bg-black/80 backdrop-blur-md rounded-lg p-3 border border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span className="text-sm text-white font-semibold">Parts</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {Object.keys(PART_MODELS).map((partType) => (
              <div key={partType} className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePartCycle(partType, 'prev')}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="w-3 h-3" />
                </Button>
                <span className="text-xs text-white capitalize flex-1 text-center">
                  {partType}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePartCycle(partType, 'next')}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <Button
          onClick={() => onCustomize && onCustomize({ color, parts: selectedParts })}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 font-bold"
        >
          <Shield className="w-4 h-4 mr-2" />
          Save Customization
        </Button>
      </div>

      {/* Rotate Hint */}
      <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/20">
        <div className="flex items-center gap-2 text-xs text-white">
          <RotateCw className="w-3 h-3" />
          <span>Drag to rotate • Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
}