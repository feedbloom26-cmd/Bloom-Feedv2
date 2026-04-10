import React, { Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Environment } from "@react-three/drei";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Trophy, Coins, Share2, Home } from "lucide-react";
import * as THREE from "three";

function TrophyModel() {
  const trophyRef = React.useRef();

  useFrame((state) => {
    if (trophyRef.current) {
      trophyRef.current.rotation.y += 0.01;
      trophyRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.2;
    }
  });

  // Try to load trophy GLB, fallback to procedural
  try {
    const { scene } = useGLTF("/models/brs_trophy_bloom.glb");
    return <primitive ref={trophyRef} object={scene.clone()} scale={2} />;
  } catch (e) {
    return (
      <group ref={trophyRef}>
        {/* Trophy Cup */}
        <mesh position={[0, 1, 0]}>
          <cylinderGeometry args={[0.8, 0.5, 1.5, 32]} />
          <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Trophy Handles */}
        <mesh position={[-0.9, 1.2, 0]} rotation={[0, 0, Math.PI / 6]}>
          <torusGeometry args={[0.3, 0.1, 16, 32, Math.PI]} />
          <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.9, 1.2, 0]} rotation={[0, 0, -Math.PI / 6]}>
          <torusGeometry args={[0.3, 0.1, 16, 32, Math.PI]} />
          <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Trophy Base */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.8, 0.5, 32]} />
          <meshStandardMaterial color="#B8860B" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    );
  }
}

function Confetti() {
  const particles = React.useMemo(() => {
    const temp = [];
    for (let i = 0; i < 100; i++) {
      temp.push({
        position: [
          (Math.random() - 0.5) * 20,
          Math.random() * 10 + 5,
          (Math.random() - 0.5) * 20,
        ],
        color: ['#ff00ff', '#00ffff', '#ffff00', '#ff0080'][Math.floor(Math.random() * 4)],
        scale: Math.random() * 0.5 + 0.2,
      });
    }
    return temp;
  }, []);

  return (
    <group>
      {particles.map((particle, i) => (
        <mesh key={i} position={particle.position} scale={particle.scale}>
          <boxGeometry args={[0.2, 0.2, 0.01]} />
          <meshBasicMaterial color={particle.color} />
        </mesh>
      ))}
    </group>
  );
}

export default function VictoryScene({ 
  bloomEarned = 0, 
  position = 1,
  opponentName = "AI Racer",
  onContinue 
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-black"
    >
      {/* 3D Trophy Scene */}
      <Canvas 
        camera={{ position: [0, 2, 5], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        style={{ touchAction: 'none' }}
      >
        <color attach="background" args={["#0a0a1a"]} />
        
        <ambientLight intensity={0.5} />
        <spotLight position={[10, 10, 5]} intensity={2} color="#FFD700" />
        <spotLight position={[-10, 10, 5]} intensity={1} color="#ff00ff" />
        <pointLight position={[0, 5, 0]} intensity={1} color="#00ffff" />
        
        <Suspense fallback={null}>
          <TrophyModel />
          <Confetti />
          <Environment preset="night" />
        </Suspense>
        
        {/* Glowing platform */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
          <circleGeometry args={[3, 64]} />
          <meshStandardMaterial 
            color="#ff00ff" 
            emissive="#ff00ff"
            emissiveIntensity={0.5}
          />
        </mesh>
      </Canvas>

      {/* Victory UI Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", duration: 1 }}
          className="text-center mb-8"
        >
          <h1 
            className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500 mb-4"
            style={{ textShadow: '0 0 40px rgba(255, 215, 0, 0.8)' }}
          >
            VICTORY!
          </h1>
          <p className="text-3xl text-white font-bold mb-2">
            {position === 1 ? "🏆 1st Place" : position === 2 ? "🥈 2nd Place" : "🥉 3rd Place"}
          </p>
          <p className="text-xl text-gray-300">
            Defeated {opponentName}
          </p>
        </motion.div>

        {/* Rewards Panel */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-md rounded-2xl border-2 border-yellow-500 p-8 max-w-md pointer-events-auto"
        >
          <div className="text-center space-y-6">
            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl p-6">
              <Coins className="w-12 h-12 text-black mx-auto mb-2" />
              <p className="text-sm text-black font-semibold mb-1">You Earned</p>
              <p className="text-5xl font-black text-black">+{bloomEarned}</p>
              <p className="text-lg font-bold text-black">$BLOOM</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-lg p-3">
                <Trophy className="w-6 h-6 text-purple-400 mx-auto mb-1" />
                <p className="text-xs text-gray-400">XP Gained</p>
                <p className="text-lg font-bold text-white">+250</p>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <Share2 className="w-6 h-6 text-cyan-400 mx-auto mb-1" />
                <p className="text-xs text-gray-400">Win Streak</p>
                <p className="text-lg font-bold text-white">3 🔥</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={onContinue}
                variant="outline"
                className="flex-1 border-white/20 text-white hover:bg-white/10"
              >
                Race Again
              </Button>
              <Button
                onClick={() => window.location.href = '/racing'}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500"
              >
                <Home className="w-4 h-4 mr-2" />
                Lobby
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}