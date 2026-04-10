import React, { useMemo, Suspense } from "react";
import { useGLTF, Instances, Instance } from "@react-three/drei";
import { useBox } from "@react-three/cannon";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sanitizeSceneMaterials } from "../utils/threeUtils";

// Desert props - dunes and cacti
function DesertEnvironmentProps({ isDayMode = false }) {
  const props = useMemo(() => {
    const list = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      list.push({
        type: i % 3 === 0 ? 'cactus' : 'dune',
        position: [side * (15 + Math.random() * 20), i % 3 === 0 ? 2 : 1, i * 80],
      });
    }
    return list;
  }, []);

  return (
    <group>
      {props.map((prop, i) => (
        <group key={i} position={prop.position}>
          {prop.type === 'cactus' ? (
            <>
              <mesh>
                <cylinderGeometry args={[0.4, 0.4, 3, 8]} />
                <meshLambertMaterial color="#2d5016" emissive="#1a3010" emissiveIntensity={0.2} />
              </mesh>
              <mesh position={[0.5, 1, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 1, 8]} />
                <meshLambertMaterial color="#2d5016" emissive="#1a3010" emissiveIntensity={0.2} />
              </mesh>
            </>
          ) : (
            <mesh>
              <sphereGeometry args={[4, 8, 8]} />
              <meshLambertMaterial color="#d2b48c" emissive="#8b7355" emissiveIntensity={0.1} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

// Country road props - trees and grass
function CountryEnvironmentProps({ isDayMode = false }) {
  const props = useMemo(() => {
    const list = [];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      list.push({
        position: [side * (15 + Math.random() * 20), 0, i * 80],
      });
    }
    return list;
  }, []);

  return (
    <group>
      {props.map((prop, i) => (
        <group key={i} position={prop.position}>
          {/* Tree trunk */}
          <mesh position={[0, 2, 0]}>
            <cylinderGeometry args={[0.3, 0.4, 4, 8]} />
            <meshLambertMaterial color="#3a2a1a" emissive="#2a1a0a" emissiveIntensity={0.1} />
          </mesh>
          {/* Tree foliage */}
          <mesh position={[0, 5, 0]}>
            <sphereGeometry args={[2, 8, 8]} />
            <meshLambertMaterial color="#2d5016" emissive="#1a3010" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// City Buildings - REMOVED (use OptimizedCityEnvironment instead)
function CityBuildings({ count = 0, variant = "city", isDayMode = false }) {
  // This component is deprecated - city rendering now uses OptimizedCityEnvironment with instancing
  return null;

  }

// Custom track model loader - async safe
function CustomTrackModel({ modelUrl, position, rotation }) {
  const [scene, setScene] = React.useState(null);

  React.useEffect(() => {
    if (!modelUrl || (!modelUrl.startsWith('http') && !modelUrl.startsWith('/'))) return;

    let cancelled = false;

    useGLTF.preload(modelUrl).then((gltf) => {
      if (!cancelled && gltf?.scene) {
        const cloned = gltf.scene.clone();
        sanitizeSceneMaterials(cloned);
        setScene(cloned);
      }
    }).catch(() => {
      if (!cancelled) setScene(null);
    });

    return () => { cancelled = true; };
  }, [modelUrl]);

  return scene ? <primitive object={scene} position={position} rotation={rotation} scale={[1, 1, 1]} /> : null;
}

// Modular track piece component
function TrackPiece({ type = "straight", position, rotation, modelUrl, trackType = "underground", customAssets = [] }) {
  // Create collision box for track piece
  const [ref] = useBox(() => ({
    type: "Static",
    position: position,
    rotation: rotation,
    args: type === "straight" ? [20, 1, 50] : type === "curve" ? [20, 1, 20] : [20, 3, 30],
  }));

  // Try to use custom track asset if available
  const customTrack = customAssets?.find(asset => 
    asset.asset_type === type || asset.asset_type === 'tunnel'
  );

  // Procedural geometry fallback
  const geometry = useMemo(() => {
    if (type === "straight") {
      return <boxGeometry args={[20, 1, 50]} />;
    } else if (type === "curve") {
      return <torusGeometry args={[10, 10, 16, 32, Math.PI / 2]} />;
    } else if (type === "jump") {
      return <boxGeometry args={[20, 3, 30]} />;
    }
  }, [type]);

  return (
    <group ref={ref} position={position} rotation={rotation}>
      {/* Use custom model if available, otherwise fallback to procedural */}
      {customTrack?.model_url ? (
        <Suspense fallback={null}>
          <CustomTrackModel 
            modelUrl={customTrack.model_url} 
            position={[0, 0, 0]} 
            rotation={[0, 0, 0]} 
          />
        </Suspense>
      ) : (
        <>
          {/* Procedural fallback */}
          <mesh castShadow receiveShadow>
            {geometry}
            <meshLambertMaterial color="#2a2a2a" />
          </mesh>

          {/* Road markings (only for straight) */}
          {type === 'straight' && (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.51, 0]}>
                <planeGeometry args={[0.5, 48]} />
                <meshBasicMaterial color="#ffff00" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9.5, 0.51, 0]}>
                <planeGeometry args={[0.3, 50]} />
                <meshBasicMaterial color="#00ffff" />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9.5, 0.51, 0]}>
                <planeGeometry args={[0.3, 50]} />
                <meshBasicMaterial color="#ff00ff" />
              </mesh>
            </>
          )}

          {/* Neon edge lights */}
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[type === "straight" ? 20.5 : 20.5, 0.15, type === "straight" ? 50.5 : 20.5]} />
            <meshBasicMaterial color="#00ffff" transparent opacity={0.3} />
          </mesh>
        </>
      )}
    </group>
  );
}

// Dynamic prop scattering - Uses custom props if available (max 6 for perf)
function ScatteredProps({ trackType = "underground", customProps = [] }) {
  const props = useMemo(() => {
    const propsList = [];
    const maxProps = 4; // Reduced from 6
    
    // If we have custom props, use them
    if (customProps && customProps.length > 0) {
      for (let i = 0; i < Math.min(maxProps, customProps.length); i++) {
        const customProp = customProps[i];
        propsList.push({
          position: [
            (Math.random() - 0.5) * 25 + (i % 2 === 0 ? -15 : 15),
            Math.random() * 2 + 1,
            i * 100,
          ],
          rotation: [0, Math.random() * Math.PI * 2, 0],
          scale: 0.8 + Math.random() * 0.5,
          modelUrl: customProp.model_url,
          isCustom: true
        });
      }
    } else {
      // Fallback to procedural (graffiti, drones, barrels, signs)
      for (let i = 0; i < maxProps; i++) {
        propsList.push({
          position: [
            (Math.random() - 0.5) * 25 + (i % 2 === 0 ? -15 : 15),
            i % 4 === 1 ? 3 : 1, // Drones hover higher
            i * 100,
          ],
          rotation: [0, Math.random() * Math.PI * 2, 0],
          scale: 0.8 + Math.random() * 0.4,
          type: i % 4, // Graffiti walls, drones, barrels, signs
          isCustom: false
        });
      }
    }
    return propsList;
  }, [customProps]);

  return (
    <group>
      {props.map((prop, i) => 
        prop.isCustom ? (
          <Suspense key={i} fallback={null}>
            <PropMesh 
              modelUrl={prop.modelUrl} 
              position={prop.position} 
              rotation={prop.rotation} 
              scale={prop.scale} 
            />
          </Suspense>
        ) : (
          <ProceduralProp key={i} {...prop} />
        )
      )}
    </group>
  );
}

// Simple procedural props (graffiti, drones, barrels, signs) - max 12 for perf
function ProceduralProp({ position, rotation, scale, type }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {type === 0 && ( // Graffiti wall
        <mesh>
          <boxGeometry args={[2.5, 2.5, 0.3]} />
          <meshLambertMaterial color="#1a1a1a" emissive="#1a0033" emissiveIntensity={0.3} />
          {/* Graffiti decal - bloom syndicate tag */}
          <mesh position={[0, 0, 0.16]}>
            <planeGeometry args={[2.2, 2.2]} />
            <meshLambertMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={1.5} />
          </mesh>
        </mesh>
      )}
      {type === 1 && ( // Hovering surveillance drone
        <group>
          <mesh>
            <boxGeometry args={[0.8, 0.4, 0.8]} />
            <meshLambertMaterial color="#222222" emissive="#ff0000" emissiveIntensity={0.8} />
          </mesh>
          {/* Propellers with cyan glow */}
          {[[-0.5, 0.25, -0.5], [0.5, 0.25, -0.5], [-0.5, 0.25, 0.5], [0.5, 0.25, 0.5]].map((pos, i) => (
            <mesh key={i} position={pos}>
              <cylinderGeometry args={[0.2, 0.2, 0.02, 8]} />
              <meshLambertMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={1.5} />
            </mesh>
          ))}
          {/* Red eye light */}
          <mesh position={[0, 0, 0.41]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshLambertMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={2.0} />
          </mesh>
        </group>
      )}
      {type === 2 && ( // Hazard barrel
        <mesh>
          <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
          <meshLambertMaterial color="#cc3300" emissive="#ff6600" emissiveIntensity={0.8} />
          {/* Hazard stripes */}
          <mesh position={[0, 0.3, 0.51]}>
            <planeGeometry args={[0.8, 0.3]} />
            <meshLambertMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={1.0} />
          </mesh>
        </mesh>
      )}
      {type === 3 && ( // Neon sign board
        <mesh>
          <boxGeometry args={[2, 1.5, 0.15]} />
          <meshLambertMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={2.0} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function PropMesh({ modelUrl, position, rotation, scale }) {
  const [scene, setScene] = React.useState(null);

  React.useEffect(() => {
    if (!modelUrl || (!modelUrl.startsWith('http') && !modelUrl.startsWith('/'))) return;

    let cancelled = false;

    useGLTF.preload(modelUrl).then((gltf) => {
      if (!cancelled && gltf?.scene) {
        setScene(gltf.scene);
      }
    }).catch(() => {
      if (!cancelled) setScene(null);
    });

    return () => { cancelled = true; };
  }, [modelUrl]);

  if (scene) {
       const clonedScene = scene.clone();
       
       // Create 1x1 white texture fallback
       const fallbackTexture = new THREE.DataTexture(
         new Uint8Array([255, 255, 255, 255]),
         1, 1,
         THREE.RGBAFormat
       );
       fallbackTexture.needsUpdate = true;
       
       // Apply MeshLambertMaterial with emissive
       clonedScene.traverse((child) => {
         if (child.isMesh) {
           const originalColor = child.material?.color || new THREE.Color(0x666666);
           child.material = new THREE.MeshLambertMaterial({
             color: originalColor,
             emissive: new THREE.Color(0x330066),
             emissiveIntensity: 0.3,
             map: fallbackTexture,
           });
         }
       });
       
       return <primitive object={clonedScene} position={position} rotation={rotation} scale={scale} />;
  }

  // Fallback procedural props (graffiti, drones, barrels)
  const type = Math.floor(Math.abs(position[0] + position[2]) % 3);

  return (
      <group position={position} rotation={rotation} scale={scale}>
          {type === 0 && ( // Graffiti wall
              <mesh castShadow receiveShadow position={[0, 1, 0]}>
                  <boxGeometry args={[2, 2, 0.2]} />
                  <meshLambertMaterial color="#1a1a1a" emissive="#330033" emissiveIntensity={0.2} />
                  <mesh position={[0, 0, 0.11]}>
                       <planeGeometry args={[1.8, 1.8]} />
                       <meshLambertMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={0.8} />
                  </mesh>
              </mesh>
          )}
          {type === 1 && ( // Drone
              <mesh castShadow receiveShadow position={[0, 0, 0]}>
                  <boxGeometry args={[0.6, 0.3, 0.6]} />
                  <meshLambertMaterial color="#222222" emissive="#ff0000" emissiveIntensity={0.6} />
              </mesh>
          )}
          {type === 2 && ( // Barrel
              <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
                  <cylinderGeometry args={[0.4, 0.4, 0.8, 16]} />
                  <meshLambertMaterial color="#cc3300" emissive="#ff6600" emissiveIntensity={0.5} />
              </mesh>
          )}
      </group>
  );
}

// Generate modular track layout
export default function ModularTrack({ layout = "underground", customTrackAssets = [], customPropAssets = [], isDayMode = false }) {
  const trackPieces = useMemo(() => {
    const pieces = [];

    // Underground neon tunnel layout
    if (layout === "underground") {
      // Straight sections - Extended for full screen
      for (let i = 0; i < 20; i++) {
        pieces.push({
          type: "straight",
          position: [0, 0, i * 50],
          rotation: [0, 0, 0],
          trackType: "underground",
        });
      }

      // Add curves
      pieces.push({
        type: "curve",
        position: [0, 0, 2000],
        rotation: [0, 0, 0],
        trackType: "underground",
      });

      // Add jump
      pieces.push({
        type: "jump",
        position: [0, 2, 2050],
        rotation: [Math.PI / 12, 0, 0],
        trackType: "underground",
      });
    } else if (layout === "city") {
      // City street layout
      for (let i = 0; i < 8; i++) {
        pieces.push({
          type: "straight",
          position: [0, 0, i * 50],
          rotation: [0, 0, 0],
          trackType: "city",
        });

        if (i % 3 === 0) {
          pieces.push({
            type: "intersection",
            position: [0, 0, i * 50 + 25],
            rotation: [0, 0, 0],
            trackType: "city",
          });
        }
      }
    }

    return pieces;
  }, [layout]);

  return (
    <group>
      {trackPieces.map((piece, i) => (
        <TrackPiece key={i} {...piece} customAssets={customTrackAssets} />
      ))}

      {/* Environment props - reduced for performance */}
      {layout === "country" && <CountryEnvironmentProps isDayMode={isDayMode} />}
      {layout === "desert" && <DesertEnvironmentProps isDayMode={isDayMode} />}

      {/* Dynamic scattered props (max 4) */}
      <ScatteredProps trackType={layout} customProps={customPropAssets} />

      {/* INSTANCED TUNNEL WALLS (40 walls → 2 draw calls) */}
      {layout === "underground" && (
        <>
          <Instances limit={20}>
            <boxGeometry args={[1, 10, 50]} />
            <meshLambertMaterial color="#ff00ff" />
            {Array.from({ length: 20 }).map((_, i) => (
              <Instance key={i} position={[-12, 5, i * 50]} />
            ))}
          </Instances>
          <Instances limit={20}>
            <boxGeometry args={[1, 10, 50]} />
            <meshLambertMaterial color="#00ffff" />
            {Array.from({ length: 20 }).map((_, i) => (
              <Instance key={i} position={[12, 5, i * 50]} />
            ))}
          </Instances>
        </>
      )}
    </group>
  );
}