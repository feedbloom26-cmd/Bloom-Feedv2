import React, { useEffect, useRef, useState, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics, useBox, usePlane } from "@react-three/cannon";
import { Stars, useGLTF } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Gauge, Zap, Trophy, Coins, MapPin, Video, ShoppingCart, Eye, EyeOff } from "lucide-react";
import { useSolanaWallet } from "../wallet/SolanaWalletProvider";
import BloomFeedAPI from "./BloomFeedAPI";
import RaceReplayRecorder from "./RaceReplayRecorder";
import BloomFeedIntegration from "./BloomFeedIntegration";
import RaceChat from "./RaceChat";
import ModularTrack from "./ModularTrack";
import TouchControls from "./TouchControls";
import OptimizedCityEnvironment, { CityLighting } from "./OptimizedCityEnvironment";
import CountryRoadEnvironment, { CountryLighting } from "./environments/CountryRoadEnvironment";
import DesertEnvironment, { DesertLighting } from "./environments/DesertEnvironment";
import AudioManager from "./AudioManager";
import { NitroParticles, CrashSparks } from "./ParticleEffects";
import { sanitizeSceneMaterials } from "../utils/threeUtils";
import * as THREE from "three";

// Buffer polyfill
if (typeof window !== 'undefined' && !window.Buffer) {
  window.Buffer = class Buffer extends Uint8Array {
    static from(data) { return new Uint8Array(data); }
    static alloc(size) { return new Uint8Array(size); }
  };
}

// Simple fallback car - NO IMPORTS
function SimpleFallbackCar() {
  return (
    <group position={[0, 0.5, 0]} scale={[2, 2, 2]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.9, 4]} />
        <meshLambertMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0.6, 0.5]} castShadow>
        <boxGeometry args={[1.6, 0.7, 2]} />
        <meshLambertMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={0.3} />
      </mesh>
      {/* Wheels */}
      {[[-0.8, -0.4, 1.4], [0.8, -0.4, 1.4], [-0.8, -0.4, -1.4], [0.8, -0.4, -1.4]].map((pos, i) => (
        <mesh key={i} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.35, 16]} />
          <meshLambertMaterial color="#222222" emissive="#ff00ff" emissiveIntensity={0.1} />
        </mesh>
      ))}
      {/* Hood details */}
      <mesh position={[0, 0.95, 1.2]}>
        <boxGeometry args={[1.4, 0.05, 1.5]} />
        <meshLambertMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.5} />
      </mesh>
      {/* Rear spoiler */}
      <mesh position={[0, 1.2, -1.8]}>
        <boxGeometry args={[1.6, 0.1, 0.4]} />
        <meshLambertMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

// Custom car model loader with material sanitization
function CustomCarModel({ modelUrl }) {
  const gltf = useGLTF(modelUrl);

  if (!gltf?.scene) {
    console.error('❌ GLTF scene not loaded:', modelUrl);
    return <SimpleFallbackCar />;
  }

  const clonedScene = React.useMemo(() => {
    const scene = gltf.scene.clone();

    // Keep original materials but optimize
    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        child.castShadow = false;
        child.receiveShadow = false;

        // Preserve original material with textures
        if (child.material.map) {
          child.material.needsUpdate = true;
        }
      }
    });

    // Auto-scale to fit chassis
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 4 / maxDim;

    scene.scale.setScalar(scale);
    scene.position.set(-center.x * scale, -center.y * scale + 0.8, -center.z * scale);

    return scene;
  }, [gltf.scene]);

  return <primitive object={clonedScene} />;
}

// Ground component
function Ground() {
  usePlane(() => ({ 
    rotation: [-Math.PI / 2, 0, 0],
    position: [0, 0, 0],
    material: { friction: 0.7, restitution: 0 }
  }));
  
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[2000, 10000]} />
      <meshLambertMaterial color="#1a0033" emissive="#0a0014" emissiveIntensity={0.1} />
    </mesh>
  );
}

// Smooth Chase Camera
function ChaseCamera({ target }) {
  const { camera } = useThree();
  const cameraOffset = useRef(new THREE.Vector3(0, 8, 15));
  
  useFrame(() => {
    if (target) {
      const targetPos = new THREE.Vector3(target[0], target[1] + 6, target[2] + 12);
      const lookAt = new THREE.Vector3(target[0], target[1] + 2, target[2] - 5);
      
      // Smooth camera follow with lerp
      camera.position.lerp(targetPos, 0.15);
      
      // Smooth look-at
      const currentLookAt = new THREE.Vector3();
      camera.getWorldDirection(currentLookAt);
      const targetLookAt = lookAt.clone().sub(camera.position).normalize();
      currentLookAt.lerp(targetLookAt, 0.1);
      camera.lookAt(camera.position.clone().add(currentLookAt.multiplyScalar(10)));
    }
  });
  return null;
}

// Wheel component - Rotation based on speed
function Wheel({ speed = 0 }) {
  const wheelRef = useRef();
  useFrame((state, delta) => {
    if (wheelRef.current) {
      // Realistic wheel rotation based on velocity
      wheelRef.current.rotation.x += speed * delta * 3;
    }
  });
  
  return (
    <group ref={wheelRef}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.4, 0.4, 0.35, 16]} />
        <meshLambertMaterial color="#222222" emissive="#ff00ff" emissiveIntensity={0.15} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.28, 0.28, 0.37, 16]} />
        <meshLambertMaterial color="#666666" emissive="#00ffff" emissiveIntensity={0.1} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI) / 5, Math.PI / 2]} position={[0, 0, 0.05]}>
          <boxGeometry args={[0.45, 0.06, 0.02]} />
          <meshLambertMaterial color="#444444" emissive="#a855f7" emissiveIntensity={0.2} />
        </mesh>
      ))}
    </group>
  );
}

// Vehicle body wrapper with validation
function VehicleBody({ carModelUrl }) {
  console.log('🚙 VehicleBody rendering with URL:', carModelUrl);

  // Check if URL is valid GLTF/GLB
  if (!carModelUrl) {
    console.warn('⚠️ No car model URL, using fallback');
    return <SimpleFallbackCar />;
  }

  const isGLTF = carModelUrl.toLowerCase().includes('.glb') || carModelUrl.toLowerCase().includes('.gltf');
  if (!isGLTF) {
    console.warn('⚠️ Not a GLB/GLTF file:', carModelUrl);
    return <SimpleFallbackCar />;
  }

  console.log('✅ Loading car model:', carModelUrl);
  return (
    <Suspense fallback={<SimpleFallbackCar />}>
      <CustomCarModel modelUrl={carModelUrl} />
    </Suspense>
  );
}

// Simple error boundary for 3D model loading
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🚫 3D Model Error Boundary caught:', error);
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Arcade Physics Vehicle with Cannon.js - Perfect Drift + Nitro + Checkpoint Detection
function Vehicle({ controls, onUpdate, carModelUrl, onDrift, checkpoints = [], onCheckpointPass }) {
  const [ref, api] = useBox(() => ({
    mass: 200,
    position: [0, 2, 0],
    args: [2, 1, 4],
    material: { friction: 0.8, restitution: 0.1 },
    linearDamping: 0.3,
    angularDamping: 0.5,
  }));

  const velocity = useRef([0, 0, 0]);
  const position = useRef([0, 2, 0]);
  const rotation = useRef(0);

  // Wake up physics body
  useEffect(() => {
    api.wakeUp();
  }, [api]);
  const driftAngle = useRef(0);
  const isDrifting = useRef(false);
  const driftTime = useRef(0);
  const nitroCharge = useRef(0);

  useEffect(() => {
    api.velocity.subscribe((v) => (velocity.current = v));
    api.position.subscribe((p) => (position.current = p));
  }, [api]);

  useFrame((state, delta) => {
    const currentVel = velocity.current;
    const speed = Math.sqrt(currentVel[0] ** 2 + currentVel[2] ** 2);

    // Keep body awake
    api.wakeUp();

    // Direction vector based on rotation
    const dirX = Math.sin(rotation.current);
    const dirZ = -Math.cos(rotation.current);

    // Handle steering (left/right)
    if (controls.left) {
      rotation.current += 0.04;
    }
    if (controls.right) {
      rotation.current -= 0.04;
    }

    // Set rotation every frame
    api.rotation.set(0, rotation.current, 0);
    api.angularVelocity.set(0, 0, 0);

    // Handle acceleration (forward/backward)
    if (controls.forward) {
      const targetSpeed = 45;
      api.velocity.set(
        dirX * targetSpeed,
        Math.max(currentVel[1], -1), // Prevent falling through ground
        dirZ * targetSpeed
      );
    } else if (controls.backward) {
      const targetSpeed = 20;
      api.velocity.set(
        -dirX * targetSpeed,
        Math.max(currentVel[1], -1),
        -dirZ * targetSpeed
      );
    } else {
      // Coast to stop with friction
      api.velocity.set(
        currentVel[0] * 0.85,
        Math.max(currentVel[1], -1),
        currentVel[2] * 0.85
      );
    }



    // Checkpoint collision detection
    if (checkpoints && onCheckpointPass) {
      checkpoints.forEach((checkpoint, i) => {
        if (!checkpoint.passed) {
          const dx = position.current[0] - checkpoint.position[0];
          const dz = position.current[2] - checkpoint.position[2];
          const distance = Math.sqrt(dx * dx + dz * dz);
          
          if (distance < 8) { // Within checkpoint radius
            onCheckpointPass(i);
          }
        }
      });
    }

    if (onUpdate) {
      onUpdate(position.current, isDrifting.current, nitroCharge.current, currentVel);
    }
  });

  return (
    <group ref={ref} scale={[2, 2, 2]}>
      <VehicleBody carModelUrl={carModelUrl} />

      {/* Drift smoke particles - neon glow */}
      {isDrifting.current && (
        <>
          <mesh position={[-0.8, -0.5, -1.4]}>
            <sphereGeometry args={[0.4, 8, 8]} />
            <meshLambertMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={0.8}
              transparent 
              opacity={0.6} 
            />
          </mesh>
          <mesh position={[0.8, -0.5, -1.4]}>
            <sphereGeometry args={[0.4, 8, 8]} />
            <meshLambertMaterial 
              color="#00ffff" 
              emissive="#00ffff"
              emissiveIntensity={0.8}
              transparent 
              opacity={0.6} 
            />
          </mesh>
          <mesh position={[-0.8, -0.5, -1.4]}>
            <sphereGeometry args={[0.6, 8, 8]} />
            <meshLambertMaterial 
              color="#ffffff" 
              emissive="#ffffff"
              emissiveIntensity={0.5}
              transparent 
              opacity={0.3} 
            />
          </mesh>
          <mesh position={[0.8, -0.5, -1.4]}>
            <sphereGeometry args={[0.6, 8, 8]} />
            <meshLambertMaterial 
              color="#ffffff" 
              emissive="#ffffff"
              emissiveIntensity={0.5}
              transparent 
              opacity={0.3} 
            />
          </mesh>
        </>
      )}

      {/* Bloom purple nitro particles */}
      <NitroParticles position={[0, -0.3, -2]} active={controls.nitro} />

      {/* Nitro flames - cones + glow rings */}
      {controls.nitro && (
        <>
          {/* Left flame cone */}
          <mesh position={[-0.6, -0.3, -2]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.4, 2.5, 8]} />
            <meshLambertMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={1.2}
              transparent 
              opacity={0.9} 
            />
          </mesh>
          <mesh position={[-0.6, -0.3, -2.5]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.3, 2, 8]} />
            <meshLambertMaterial 
              color="#00ffff" 
              emissive="#00ffff"
              emissiveIntensity={1.0}
              transparent 
              opacity={0.7} 
            />
          </mesh>
          
          {/* Right flame cone */}
          <mesh position={[0.6, -0.3, -2]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.4, 2.5, 8]} />
            <meshLambertMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={1.2}
              transparent 
              opacity={0.9} 
            />
          </mesh>
          <mesh position={[0.6, -0.3, -2.5]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.3, 2, 8]} />
            <meshLambertMaterial 
              color="#00ffff" 
              emissive="#00ffff"
              emissiveIntensity={1.0}
              transparent 
              opacity={0.7} 
            />
          </mesh>
          
          {/* Nitro glow rings */}
          <mesh position={[-0.6, -0.3, -1.8]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.5, 0.1, 8, 16]} />
            <meshLambertMaterial 
              color="#ffffff" 
              emissive="#ffffff"
              emissiveIntensity={1.5}
              transparent 
              opacity={0.6} 
            />
          </mesh>
          <mesh position={[0.6, -0.3, -1.8]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.5, 0.1, 8, 16]} />
            <meshLambertMaterial 
              color="#ffffff" 
              emissive="#ffffff"
              emissiveIntensity={1.5}
              transparent 
              opacity={0.6} 
            />
          </mesh>
        </>
      )}
    </group>
  );
}

// Main game component
export default function RacingGame({ onExit, activeCar }) {
  const base44 = useBackend();
  const { connected, publicKey } = useSolanaWallet();
  const [controls, setControls] = useState({ forward: false, backward: false, left: false, right: false, nitro: false });
  const [touchControlsActive, setTouchControlsActive] = useState(false);
  const [stats, setStats] = useState({ speed: 0, distance: 0, nitro: 100, rewards: 0, time: 0, lap: 1, checkpoint: 0 });
  const [carPos, setCarPos] = useState([0, 4, 0]);
  const [environment, setEnvironment] = useState('city');
  const [isDrifting, setIsDrifting] = useState(false);
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [sceneError, setSceneError] = useState(null);
  const [checkpoints] = useState([
    { position: [0, 0, 200], passed: false },
    { position: [0, 0, 400], passed: false },
    { position: [0, 0, 600], passed: false },
    { position: [0, 0, 800], passed: false },
  ]);
  const [driftScore, setDriftScore] = useState(0);
  const [raceStartTime] = useState(Date.now());
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [showRaceComplete, setShowRaceComplete] = useState(false);
  const [raceResults, setRaceResults] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [showBloomFeed, setShowBloomFeed] = useState(false);
  const [raceId] = useState(`race-${Date.now()}`);
  const [isDayMode, setIsDayMode] = useState(true);
  const [crashed, setCrashed] = useState(false);
  const canvasRef = useRef(null);
  const lastCheckpoint = useRef(0);
  const lapRewarded = useRef(new Set());
  const [debugMode, setDebugMode] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [showControlsHint, setShowControlsHint] = useState(true);

  // Use activeCar passed from parent (Racing page)
  // Note: activeCar is passed as prop from Racing.js

  // Fetch custom track assets
  const { data: trackAssets } = useQuery({
    queryKey: ['trackAssets', publicKey?.toString()],
    queryFn: async () => {
      if (!publicKey) return [];
      const assets = await base44.entities.TrackAsset.list({
        owner: publicKey.toString()
      });
      console.log('🛤️ Loaded Track Assets:', assets);
      return assets;
    },
    enabled: !!publicKey,
  });

  // Fetch custom props
  const { data: propAssets } = useQuery({
    queryKey: ['propAssets', publicKey?.toString()],
    queryFn: async () => {
      if (!publicKey) return [];
      const assets = await base44.entities.PropAsset.list({
        owner: publicKey.toString()
      });
      console.log('🎨 Loaded Prop Assets:', assets);
      return assets;
    },
    enabled: !!publicKey,
  });

  // Fetch custom city assets
  const { data: cityAssets } = useQuery({
    queryKey: ['cityAssets', publicKey?.toString()],
    queryFn: async () => {
      if (!publicKey) return [];
      const assets = await base44.entities.CityAsset.list({
        owner: publicKey.toString()
      });
      console.log('🏙️ Loaded City Assets:', assets);
      return assets;
    },
    enabled: !!publicKey,
  });

  // Debug and preload car model
  useEffect(() => {
    if (activeCar) {
      const modelUrl = activeCar?.model_url || activeCar?.image_url;
      console.log('🚗 ACTIVE CAR:', {
        name: activeCar?.car_name,
        modelUrl: modelUrl,
        isGLTF: modelUrl?.toLowerCase().includes('.glb') || modelUrl?.toLowerCase().includes('.gltf'),
        fullCar: activeCar
      });

      // Preload the car model if it's a valid GLB/GLTF
      if (modelUrl && (modelUrl.toLowerCase().includes('.glb') || modelUrl.toLowerCase().includes('.gltf'))) {
        console.log('⏳ Preloading car model:', modelUrl);
        import('@react-three/drei').then(({ useGLTF }) => {
          useGLTF.preload(modelUrl);
        });
      }
    }
  }, [activeCar]);

  useEffect(() => {
    const timer = setTimeout(() => setShowControlsHint(false), 10000);
    return () => clearTimeout(timer);
  }, []);

  const environments = {
    city: { component: null, lighting: CityLighting, name: '🏙️ City', bg: '#0d1117' }, // Uses OptimizedCityEnvironment directly
    country: { component: CountryRoadEnvironment, lighting: CountryLighting, name: '🌳 Country', bg: '#1a2f1a' },
    desert: { component: DesertEnvironment, lighting: DesertLighting, name: '🏜️ Desert', bg: '#3a2a1a' }
  };

  const CurrentEnvironment = environments[environment]?.component;
  const CurrentLighting = environments[environment]?.lighting || (() => null);

  useEffect(() => {
    // Detect if mobile/touch device
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setTouchControlsActive(isTouchDevice);

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      setControls(c => {
        const newControls = {
          ...c,
          forward: key === 'w' || key === 'arrowup' ? true : c.forward,
          backward: key === 's' || key === 'arrowdown' ? true : c.backward,
          left: key === 'a' || key === 'arrowleft' ? true : c.left,
          right: key === 'd' || key === 'arrowright' ? true : c.right,
          nitro: (e.key === ' ' || e.shiftKey) && stats.nitro > 0 ? true : c.nitro,
        };
        return newControls;
      });
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      setControls(c => ({
        ...c,
        forward: key === 'w' || key === 'arrowup' ? false : c.forward,
        backward: key === 's' || key === 'arrowdown' ? false : c.backward,
        left: key === 'a' || key === 'arrowleft' ? false : c.left,
        right: key === 'd' || key === 'arrowright' ? false : c.right,
        nitro: (e.key === ' ' || e.key === 'Shift') ? false : c.nitro,
      }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Update rewards based on distance
    const interval = setInterval(() => {
      setStats(s => ({
        ...s,
        rewards: connected ? (Math.floor(s.distance / 1000) * 10) : 0
      }));
    }, 100);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      clearInterval(interval);
    };
  }, [controls, stats.nitro, connected, maxSpeed]);

  const handleFinishRace = async () => {
    if (!connected) return;

    const raceData = {
      track: environment,
      distance_meters: stats.distance,
      time_seconds: stats.time,
      top_speed: maxSpeed,
      race_type: 'free_roam',
      timestamp: Date.now(),
    };

    try {
      // Calculate rewards
      const distanceBonus = Math.floor(stats.distance / 1000) * 10;
      const speedBonus = maxSpeed > 200 ? 50 : 0;
      const timeBonus = stats.time > 60 ? Math.floor(stats.time / 10) * 5 : 0;
      const bloomAmount = distanceBonus + speedBonus + timeBonus;

      // Award $BLOOM tokens via bloom-feed.com API
      const result = await BloomFeedAPI.awardBloomTokens(
        publicKey,
        bloomAmount,
        raceData
      );

      if (result.success) {
        // Verify race on-chain
        let verified = false;
        if (result.signature) {
          try {
            const { verifyRaceHash } = await import('@/functions/verifyRaceHash');
            const verifyResult = await verifyRaceHash({
              raceData,
              signature: result.signature,
            });
            verified = verifyResult.verified;
          } catch (e) {
            console.error('On-chain verification failed:', e);
          }
        }

        setRaceResults({
          success: true,
          bloomEarned: bloomAmount,
          signature: result.signature,
          tokensTransferred: result.tokensTransferred,
          verified: verified,
          solscanUrl: result.signature ? `https://solscan.io/tx/${result.signature}?cluster=mainnet` : null,
        });
        setShowRaceComplete(true);
        
        // Refresh wallet balance
        setTimeout(() => window.location.reload(), 3000);
      } else {
        throw new Error(result.error || 'Race completion failed');
      }
    } catch (error) {
      console.error('Failed to complete race:', error);
      alert('Race completion failed: ' + error.message);
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-screen bg-black overflow-hidden touch-none z-50 pointer-events-none">
      {sceneError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90">
          <div className="text-center text-white p-8 max-w-md">
            <h2 className="text-2xl font-bold mb-4">⚠️ WebGL Error</h2>
            <p className="text-gray-300 mb-4">{sceneError}</p>
            <Button onClick={onExit} className="bg-purple-600 hover:bg-purple-700">
              Back to Menu
            </Button>
          </div>
        </div>
      )}
      
      {!sceneLoaded && !sceneError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-black via-purple-900/40 to-black">
          <div className="text-center text-white">
            <div className="w-20 h-20 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <h2 className="text-3xl font-bold mb-2" style={{ textShadow: '0 0 20px rgba(168, 85, 247, 0.8)' }}>
              BLOOM RUSH SYNDICATE
            </h2>
            <p className="text-lg text-purple-300">Initializing Neon Bloomara...</p>
            <p className="text-sm text-gray-500 mt-2">Optimizing WebGL renderer</p>
          </div>
        </div>
      )}
      
      <Canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full block"
        style={{ width: '100vw', height: '100vh' }}
        shadows={false}
        camera={{ position: [0, 8, 15], fov: 75 }}
        gl={{ 
          antialias: false, 
          alpha: false, 
          powerPreference: "high-performance", 
          stencil: false, 
          depth: true,
          logarithmicDepthBuffer: true // Fixes z-fighting
        }}
        dpr={[1, 1.5]}
        frameloop="always"
        performance={{ min: 0.5 }}
        onCreated={({ gl }) => {
          console.log('✅ WebGL context created');
          // Handle context loss
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            console.warn('⚠️ WebGL context lost');
            setSceneError('GPU context lost. Reloading...');
            setTimeout(() => window.location.reload(), 2000);
          });
          setSceneLoaded(true);
        }}
        onError={(error) => {
          console.error('❌ Canvas error:', error);
          setSceneError('Failed to initialize WebGL.');
        }}
      >
        <color attach="background" args={[
          environment === 'city' ? (isDayMode ? "#87ceeb" : "#0a0014") :
          environment === 'desert' ? (isDayMode ? "#ffd89b" : "#3a2a1a") :
          isDayMode ? "#87ceeb" : "#0a0014"
        ]} />
        <fog attach="fog" args={[
          environment === 'city' ? (isDayMode ? "#b0c4de" : "#1a0033") :
          environment === 'desert' ? (isDayMode ? "#ffe4b5" : "#4a3a2a") :
          isDayMode ? "#b0c4de" : "#1a0033",
          50, 
          300
        ]} />

        {/* Dynamic lighting - day/night cycle */}
        <hemisphereLight args={[
          isDayMode ? '#ffffff' : '#ff00ff',
          isDayMode ? '#87ceeb' : '#00ffff',
          isDayMode ? 1.2 : 0.8
        ]} />
        <ambientLight intensity={isDayMode ? 0.6 : 0.3} />
        {!isDayMode && <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />}



        <Physics gravity={[0, -20, 0]} defaultContactMaterial={{ friction: 0.3 }} iterations={4} tolerance={0.1}>
          <Ground />

          {/* Modular Track System with environment variants */}
          <ModularTrack 
            layout={environment} 
            customTrackAssets={trackAssets}
            customPropAssets={propAssets}
            isDayMode={isDayMode}
          />

          {/* Player Vehicle */}
          <Vehicle 
            controls={controls} 
            onUpdate={(pos, drifting, nitro, velocity) => {
              setCarPos(pos);
              setIsDrifting(drifting);
              
              // Update stats with real physics velocity
              const speed = Math.sqrt(velocity[0] ** 2 + velocity[2] ** 2) * 6; // Convert to km/h
              setStats(s => {
                const newNitro = controls.nitro && s.nitro > 0 ? s.nitro - 0.8 : Math.min(100, s.nitro + (nitro * 0.01));
                const newDistance = s.distance + (speed * 0.028);
                
                // Track max speed
                if (speed > maxSpeed) {
                  setMaxSpeed(speed);
                }
                
                return {
                  ...s,
                  speed: speed,
                  nitro: newNitro,
                  distance: newDistance,
                  time: s.time + 0.016 // 60fps
                };
              });
              
              if (drifting) {
                setDriftScore(prev => prev + 1);
              }
            }}
            onDrift={(score) => {
              if (score > 0) {
                setDriftScore(score);
              }
            }}
            carModelUrl={activeCar?.model_url || activeCar?.image_url || null}
            checkpoints={checkpoints}
            onCheckpointPass={(checkpointIndex) => {
              // Update checkpoint state
              const newCheckpoints = [...checkpoints];
              newCheckpoints[checkpointIndex] = { ...newCheckpoints[checkpointIndex], passed: true };
              
              // Check if all checkpoints passed (lap complete)
              if (newCheckpoints.every(cp => cp.passed)) {
                const currentLap = stats.lap + 1;
                
                if (connected && !lapRewarded.current.has(currentLap)) {
                  lapRewarded.current.add(currentLap);
                  const lapBonus = 25 * currentLap;
                  
                  console.log(`🏁 LAP ${currentLap} COMPLETE! Awarding ${lapBonus} $BLOOM...`);
                  
                  BloomFeedAPI.awardBloomTokens(publicKey, lapBonus, {
                    event: 'lap_complete',
                    lap: currentLap,
                    time: stats.time,
                    distance: stats.distance
                  }).then(result => {
                    if (result.success) {
                      console.log(`✅ Lap ${currentLap} reward: ${lapBonus} $BLOOM`);
                    }
                  });
                }
                
                // Reset checkpoints for next lap
                newCheckpoints.forEach(cp => cp.passed = false);
                setStats(s => ({ ...s, lap: currentLap }));
              }
            }}
          />



          {/* Neon checkpoints */}
          {checkpoints.map((cp, i) => (
            <mesh key={i} position={cp.position}>
              <boxGeometry args={[10, 5, 0.2]} />
              <meshLambertMaterial 
                color={cp.passed ? "#00ff00" : "#ff00ff"} 
                emissive={cp.passed ? "#00ff00" : "#ff00ff"}
                emissiveIntensity={0.8}
                transparent 
                opacity={0.5}
              />
            </mesh>
          ))}
        </Physics>

        {environment === 'city' && <OptimizedCityEnvironment isDayMode={isDayMode} />}
        {environment !== 'city' && CurrentEnvironment && <CurrentEnvironment customCityAssets={cityAssets} isDayMode={isDayMode} />}

        {/* Crash effect */}
        {crashed && <CrashSparks position={carPos} active={crashed} />}

        <ChaseCamera target={carPos} />

        {/* Bloom post-processing removed temporarily to fix texture source error */}
      </Canvas>

      {/* Audio Manager */}
      <AudioManager 
        isNitro={controls.nitro}
        speed={stats.speed}
        isDrifting={isDrifting}
        onVictory={showRaceComplete}
      />

      {/* Vignette Overlay for Depth */}
      <div className="absolute inset-0 pointer-events-none z-30 bg-[radial-gradient(circle_at_center,transparent_50%,rgba(0,0,0,0.6)_100%)]" />

      {/* HUD Container - Full Screen Overlay */}
      <div className="absolute inset-0 pointer-events-none z-40">
        
        {/* TOP LEFT: Menu Controls */}
        <div className="absolute top-4 left-4 flex gap-2 pointer-events-auto flex-wrap max-w-[50vw]">
          <Button size="icon" variant="ghost" onClick={onExit} className="bg-black/60 hover:bg-black/80 backdrop-blur w-9 h-9 border border-white/10">
            <X className="w-4 h-4 text-white" />
          </Button>

          <Button size="icon" variant="ghost" onClick={() => setHudVisible(!hudVisible)} className="bg-black/60 hover:bg-black/80 backdrop-blur w-9 h-9 border border-white/10">
            {hudVisible ? <Eye className="w-4 h-4 text-white" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
          </Button>

          {hudVisible && (
            <>
              <Button size="icon" variant="ghost" onClick={() => setIsDayMode(!isDayMode)} className="bg-black/60 hover:bg-black/80 backdrop-blur w-9 h-9 border border-white/10">
                {isDayMode ? "🌙" : "☀️"}
              </Button>
              
              <Button size="icon" variant="ghost" onClick={() => setDebugMode(!debugMode)} className="bg-black/60 hover:bg-black/80 backdrop-blur w-9 h-9 border border-white/10">
                🔧
              </Button>

              <RaceReplayRecorder canvasRef={canvasRef} isRecording={isRecording} onRecordingChange={setIsRecording} />

              <Button onClick={() => setShowBloomFeed(true)} size="sm" className="bg-gradient-to-r from-purple-500 to-pink-500 h-9 px-3 text-xs">
                <ShoppingCart className="w-3 h-3 mr-2" />
                Shop
              </Button>
              
              <div className="flex gap-1 bg-black/60 backdrop-blur-md rounded-lg p-1 border border-white/10">
                {Object.entries(environments).map(([key, env]) => (
                  <Button
                    key={key}
                    size="sm"
                    variant="ghost"
                    onClick={() => setEnvironment(key)}
                    className={`h-7 px-2 text-xs ${environment === key ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`}
                  >
                    <MapPin className="w-3 h-3 mr-1" />
                    {env.name.split(' ')[1]}
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* TOP CENTER: Controls Hint */}
        <AnimatePresence>
          {showControlsHint && hudVisible && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-auto bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10"
            >
              <p className="text-xs font-medium text-white/80 whitespace-nowrap">
                <span className="text-purple-300">WASD</span> to Drive • <span className="text-cyan-300">SHIFT</span> for Nitro
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP RIGHT: Stats & Rewards */}
        <div className={`absolute top-4 right-4 pointer-events-auto flex flex-col items-end gap-2 transition-opacity duration-300 ${hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div className="bg-black/80 backdrop-blur-md px-4 py-3 rounded-xl border border-cyan-500/30 shadow-lg min-w-[160px]">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] uppercase text-gray-400">Time</span>
              <span className="text-lg font-mono font-bold text-blue-400">{stats.time.toFixed(1)}s</span>
            </div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] uppercase text-gray-400">Dist</span>
              <span className="text-lg font-mono font-bold text-cyan-400">{Math.floor(stats.distance)}m</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] uppercase text-gray-400">Lap</span>
              <span className="text-lg font-mono font-bold text-purple-400">{stats.lap}/3</span>
            </div>
          </div>

          {connected && (
            <div className="bg-gradient-to-r from-yellow-900/80 to-amber-900/80 backdrop-blur-md px-4 py-2 rounded-xl border border-yellow-500/30 flex items-center gap-3">
              <Coins className="w-5 h-5 text-yellow-400" />
              <div>
                <p className="text-[10px] uppercase text-yellow-200/70">Earnings</p>
                <p className="text-lg font-bold text-yellow-400">+{stats.rewards} $BLOOM</p>
              </div>
            </div>
          )}

          {driftScore > 0 && (
            <div className="bg-pink-900/80 backdrop-blur-md px-4 py-2 rounded-xl border border-pink-500/30 animate-pulse">
              <p className="text-sm font-bold text-pink-400">🔥 DRIFT: +{driftScore}</p>
            </div>
          )}

          {stats.distance > 500 && connected && (
            <Button
              onClick={handleFinishRace}
              className="mt-2 bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg shadow-green-900/20"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Finish Race
            </Button>
          )}
        </div>

        {/* BOTTOM LEFT: Speedometer */}
        <div className={`absolute bottom-6 left-6 pointer-events-auto transition-opacity duration-300 ${hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div className="relative w-32 h-32 bg-black/80 backdrop-blur-md rounded-full border-2 border-purple-500/30 flex items-center justify-center shadow-2xl">
            <div className="text-center">
              <p className="text-4xl font-black text-white italic tabular-nums">{Math.floor(stats.speed)}</p>
              <p className="text-[10px] text-purple-400 font-bold uppercase mt-1">KM/H</p>
            </div>
            <svg className="absolute inset-0 w-full h-full rotate-[-90deg]" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="#333" strokeWidth="4" />
              <circle 
                cx="50" cy="50" r="45" 
                fill="none" 
                stroke="#a855f7" 
                strokeWidth="4"
                strokeDasharray="283"
                strokeDashoffset={283 - (Math.min(stats.speed, 220) / 220) * 283}
                className="transition-all duration-100 ease-linear"
              />
            </svg>
          </div>
        </div>

        {/* BOTTOM CENTER: Nitro Bar */}
        <div className={`absolute bottom-8 md:bottom-8 bottom-[140px] left-1/2 -translate-x-1/2 pointer-events-auto w-[200px] md:w-[300px] transition-opacity duration-300 ${hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div className="bg-black/80 backdrop-blur-md p-3 rounded-xl border border-cyan-500/30 shadow-2xl">
            <div className="flex justify-between items-end mb-2">
              <div className="flex items-center gap-2">
                <Zap className={`w-5 h-5 ${controls.nitro ? 'text-white fill-white' : 'text-cyan-400'}`} />
                <span className="text-xs font-bold text-white uppercase tracking-widest">Nitro</span>
              </div>
              <span className="text-lg font-mono font-bold text-cyan-400">{Math.floor(stats.nitro)}%</span>
            </div>
            <div className="h-3 bg-gray-900/80 rounded-full overflow-hidden border border-white/10">
              <motion.div 
                className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600"
                style={{ width: `${stats.nitro}%` }}
              />
            </div>
          </div>
        </div>

        {/* BOTTOM RIGHT: Chat */}
        <div className={`absolute bottom-6 right-6 pointer-events-auto z-50 transition-opacity duration-300 ${hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <RaceChat channel="race" raceId={raceId} compact />
        </div>

        {/* Modals */}
        <AnimatePresence>
          {showBloomFeed && <BloomFeedIntegration onClose={() => setShowBloomFeed(false)} />}
        </AnimatePresence>
        
        {/* Race Complete Modal */}
        {showRaceComplete && raceResults && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur-xl flex items-center justify-center z-50 pointer-events-auto">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-gray-900 border border-purple-500/50 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl shadow-purple-900/20"
            >
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trophy className="w-10 h-10 text-yellow-400" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-1">Race Finished!</h2>
                <p className="text-gray-400">Great driving, racer!</p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-black/40 p-3 rounded-lg border border-white/5">
                  <p className="text-xs text-gray-500 uppercase">Distance</p>
                  <p className="text-xl font-mono text-white">{Math.floor(stats.distance)}m</p>
                </div>
                <div className="bg-black/40 p-3 rounded-lg border border-white/5">
                  <p className="text-xs text-gray-500 uppercase">Top Speed</p>
                  <p className="text-xl font-mono text-white">{Math.floor(maxSpeed)} km/h</p>
                </div>
                <div className="bg-black/40 p-3 rounded-lg border border-white/5">
                  <p className="text-xs text-gray-500 uppercase">Time</p>
                  <p className="text-xl font-mono text-white">{stats.time.toFixed(1)}s</p>
                </div>
                <div className="bg-yellow-900/20 p-3 rounded-lg border border-yellow-500/20">
                  <p className="text-xs text-yellow-500 uppercase">Earned</p>
                  <p className="text-xl font-mono text-yellow-400">+{raceResults.bloomEarned}</p>
                </div>
              </div>

              {raceResults.solscanUrl && (
                <div className="mb-4">
                  <a 
                    href={raceResults.solscanUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full text-center bg-purple-600/20 border border-purple-500/30 rounded-lg py-3 px-4 hover:bg-purple-600/30 transition-colors"
                  >
                    <p className="text-sm text-purple-300 mb-1">✅ Transaction Confirmed</p>
                    <p className="text-xs text-purple-400 font-mono truncate">
                      {raceResults.signature.slice(0, 8)}...{raceResults.signature.slice(-8)}
                    </p>
                    <p className="text-xs text-purple-500 mt-1">View on Solscan →</p>
                  </a>
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={onExit} variant="outline" className="flex-1 h-12">Exit</Button>
                <Button onClick={() => window.location.reload()} className="flex-1 h-12 bg-white text-black hover:bg-gray-200">Play Again</Button>
              </div>
            </motion.div>
          </div>
        )}

      </div>

      {/* Touch Controls (Mobile) */}
      <TouchControls 
        visible={touchControlsActive}
        onControlChange={(touchControls) => {
          setControls(prev => ({ ...prev, ...touchControls }));
        }}
      />
    </div>
  );
}