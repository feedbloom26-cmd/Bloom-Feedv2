import React, { useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { SkipForward } from "lucide-react";
import * as THREE from "three";

// 3D Flythrough camera animation
function FlyingCamera() {
  const cameraRef = useRef();
  
  useFrame(({ camera, clock }) => {
    const t = clock.getElapsedTime();
    camera.position.set(
      Math.sin(t * 0.2) * 20,
      5 + Math.sin(t * 0.3) * 3,
      t * 5
    );
    camera.lookAt(0, 0, t * 5 + 10);
  });
  
  return null;
}

// Neon city environment for cutscene
function CutsceneEnvironment() {
  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#1a1a2e" emissive="#ff00ff" emissiveIntensity={0.2} />
      </mesh>
      
      {/* Neon buildings */}
      {Array.from({ length: 20 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 50;
        const z = i * 10;
        const height = 10 + Math.random() * 20;
        const color = i % 2 === 0 ? "#ff00ff" : "#00ffff";
        
        return (
          <mesh key={i} position={[x, height / 2, z]}>
            <boxGeometry args={[5, height, 5]} />
            <meshStandardMaterial 
              color="#0a0a1a"
              emissive={color}
              emissiveIntensity={0.5}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        );
      })}
      
      <ambientLight intensity={0.3} color="#ff00ff" />
      <pointLight position={[0, 10, 10]} intensity={2} color="#00ffff" distance={30} />
      <fog attach="fog" args={['#0a0a1a', 30, 100]} />
    </group>
  );
}

export default function PrologueCutscene({ onComplete }) {
  const [textIndex, setTextIndex] = useState(0);
  const [showSkip, setShowSkip] = useState(true);
  
  const storyBeats = [
    {
      text: "Neo-Tokyo, 2089...",
      duration: 3000,
    },
    {
      text: "The Underground Bloom Circuit — where outlaws race for survival.",
      duration: 4000,
    },
    {
      text: "Aria Bloom, a street racer from the raided slums...",
      duration: 4000,
    },
    {
      text: "Discovers a prototype hypercar in an abandoned megacorp warehouse.",
      duration: 4500,
    },
    {
      text: "The car is equipped with experimental $BLOOM tokens — currency of the underground.",
      duration: 5000,
    },
    {
      text: "Now, she must race to survive, earn, and uncover the truth...",
      duration: 4500,
    },
    {
      text: "Welcome to Bloom Rush Syndicate.",
      duration: 3000,
    },
  ];

  React.useEffect(() => {
    if (textIndex < storyBeats.length) {
      const timer = setTimeout(() => {
        setTextIndex(textIndex + 1);
      }, storyBeats[textIndex].duration);
      return () => clearTimeout(timer);
    } else {
      const finishTimer = setTimeout(() => {
        onComplete();
      }, 2000);
      return () => clearTimeout(finishTimer);
    }
  }, [textIndex]);

  const handleSkip = () => {
    onComplete();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black"
    >
      {/* 3D Background Flythrough */}
      <Canvas 
        camera={{ position: [0, 5, 0], fov: 70 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        style={{ touchAction: 'none' }}
      >
        <color attach="background" args={["#0a0a1a"]} />
        <FlyingCamera />
        <CutsceneEnvironment />
      </Canvas>

      {/* Story Text Overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <AnimatePresence mode="wait">
          {textIndex < storyBeats.length && (
            <motion.div
              key={textIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl px-8 text-center"
            >
              <p className="text-3xl md:text-5xl font-bold text-white leading-relaxed"
                 style={{ textShadow: '0 0 20px rgba(255, 0, 255, 0.8)' }}>
                {storyBeats[textIndex].text}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Skip Button */}
      {showSkip && (
        <div className="absolute bottom-8 right-8 pointer-events-auto">
          <Button
            onClick={handleSkip}
            variant="outline"
            className="bg-black/60 backdrop-blur-md border-purple-500 text-white"
          >
            <SkipForward className="w-4 h-4 mr-2" />
            Skip
          </Button>
        </div>
      )}

      {/* Progress Indicator */}
      <div className="absolute bottom-8 left-8">
        <div className="flex gap-2">
          {storyBeats.map((_, i) => (
            <div
              key={i}
              className={`w-12 h-1 rounded-full transition-all ${
                i <= textIndex ? "bg-purple-500" : "bg-white/20"
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}