import React, { useMemo, Suspense } from "react";
import { useGLTF } from "@react-three/drei";

function CustomBuildingModel({ modelUrl, position, rotation, scale }) {
  const result = useGLTF(modelUrl);
  if (!result?.scene) return null;
  return <primitive object={result.scene.clone()} position={position} rotation={rotation} scale={scale} />;
}

export default function CityEnvironment({ customCityAssets = [] }) {
  // Filter buildings from assets if any
  const customBuildings = useMemo(() => {
    return customCityAssets.filter(asset => asset.asset_type === 'building' && asset.model_url);
  }, [customCityAssets]);

  return (
    <group>
      {/* Main road */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[30, 0.1, 2000]} />
        <meshLambertMaterial color="#555555" />
      </mesh>

      {/* Road lanes */}
      {Array.from({ length: 100 }).map((_, i) => (
        <mesh key={`lane-${i}`} position={[0, 0.03, (i * 20) - 1000]}>
          <boxGeometry args={[0.3, 0.01, 8]} />
          <meshLambertMaterial color="#fdd835" emissive="#ffeb3b" emissiveIntensity={0.5} />
        </mesh>
      ))}

      {/* Sidewalks */}
      {[-18, 18].map((x, idx) => (
        <mesh key={`sidewalk-${idx}`} position={[x, 0.15, 0]} receiveShadow>
          <boxGeometry args={[6, 0.3, 2000]} />
          <meshLambertMaterial color="#555555" />
        </mesh>
      ))}

      {/* Advanced cityscape with varied building types */}
      {Array.from({ length: 80 }).map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const baseX = side * (25 + Math.random() * 35);
        const z = (i * 50) - 2000;
        const buildingType = Math.floor(Math.random() * 5);
        
        // Building dimensions
        const width = 8 + Math.random() * 15;
        const depth = 8 + Math.random() * 15;
        const height = 25 + Math.random() * 80;
        const hue = 200 + Math.random() * 50;
        const isGlass = Math.random() > 0.4;

        // Check if we should use a custom building here
        const useCustom = customBuildings.length > 0 && Math.random() < 0.3; // 30% chance to replace with custom
        const customAsset = useCustom ? customBuildings[Math.floor(Math.random() * customBuildings.length)] : null;

        if (customAsset) {
          return (
            <Suspense key={`custom-building-${i}`} fallback={null}>
               <CustomBuildingModel 
                 modelUrl={customAsset.model_url} 
                 position={[baseX, 0, z]} 
                 rotation={[0, Math.random() * Math.PI * 2, 0]}
                 scale={[3, 3, 3]} // Scale up a bit as most uploaded assets might be small
               />
            </Suspense>
          );
        }
        
        return (
          <group key={`building-${i}`} position={[baseX, 0, z]}>
            {/* Main tower */}
            <group position={[0, height / 2, 0]}>
              {buildingType === 0 && (
                // Futuristic spire tower
                <>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[width, height * 0.7, depth]} />
                    <meshLambertMaterial 
                      color={isGlass ? `hsl(${hue}, 35%, 25%)` : `hsl(${hue}, 20%, 15%)`}
                    />
                  </mesh>
                  {/* Spire top */}
                  <mesh position={[0, height * 0.45, 0]} castShadow>
                    <coneGeometry args={[width * 0.4, height * 0.3, 6]} />
                    <meshLambertMaterial 
                      color="#4a90e2"
                      emissive="#2a5080"
                      emissiveIntensity={0.3}
                    />
                  </mesh>
                  {/* Antenna */}
                  <mesh position={[0, height * 0.6, 0]} castShadow>
                    <cylinderGeometry args={[0.1, 0.2, height * 0.2]} />
                    <meshLambertMaterial color="#ffffff" />
                  </mesh>
                </>
              )}
              
              {buildingType === 1 && (
                // Stepped modern tower
                <>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[width, height * 0.5, depth]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 20%, 18%)`}
                    />
                  </mesh>
                  <mesh position={[0, height * 0.35, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width * 0.8, height * 0.3, depth * 0.8]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 25%, 22%)`}
                    />
                  </mesh>
                  <mesh position={[0, height * 0.55, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width * 0.6, height * 0.2, depth * 0.6]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 30%, 28%)`}
                    />
                  </mesh>
                </>
              )}
              
              {buildingType === 2 && (
                // Curved glass tower
                <>
                  <mesh castShadow receiveShadow>
                    <cylinderGeometry args={[width * 0.5, width * 0.6, height, 8]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 35%, 30%)`}
                    />
                  </mesh>
                  {/* Decorative rings */}
                  {[0.3, 0.6, 0.9].map((ratio, idx) => (
                    <mesh key={idx} position={[0, height * (ratio - 0.5), 0]}>
                      <torusGeometry args={[width * 0.7, 0.3, 8, 16]} />
                      <meshLambertMaterial 
                        color="#3a7ca5"
                        emissive="#1a4c6f"
                        emissiveIntensity={0.4}
                      />
                    </mesh>
                  ))}
                </>
              )}
              
              {buildingType === 3 && (
                // Twin tower design
                <>
                  <mesh position={[-width * 0.25, 0, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width * 0.4, height, depth]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 25%, 20%)`}
                    />
                  </mesh>
                  <mesh position={[width * 0.25, 0, 0]} castShadow receiveShadow>
                    <boxGeometry args={[width * 0.4, height * 0.9, depth]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 25%, 22%)`}
                    />
                  </mesh>
                  {/* Connecting bridge */}
                  <mesh position={[0, height * 0.3, 0]}>
                    <boxGeometry args={[width * 0.6, 2, depth]} />
                    <meshLambertMaterial 
                      color="#4a7ca5"
                    />
                  </mesh>
                </>
              )}
              
              {buildingType === 4 && (
                // Pyramidal tower
                <>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[width, height * 0.6, depth]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 18%, 16%)`}
                    />
                  </mesh>
                  <mesh position={[0, height * 0.4, 0]} castShadow receiveShadow>
                    <coneGeometry args={[width * 0.7, height * 0.4, 4]} />
                    <meshLambertMaterial 
                      color={`hsl(${hue}, 30%, 25%)`}
                    />
                  </mesh>
                </>
              )}
              
              {/* Detailed windows grid */}
              {isGlass && Array.from({ length: Math.floor(height / 2.5) }).map((_, floor) => (
                <React.Fragment key={`floor-${floor}`}>
                  {Array.from({ length: Math.floor(width / 1.5) }).map((_, win) => {
                    const isLit = Math.random() > 0.25;
                    return (
                      <mesh 
                        key={`win-${win}`}
                        position={[
                          -width/2 + 0.8 + win * 1.5,
                          -height/2 + 2 + floor * 2.5,
                          depth/2 + 0.06
                        ]}
                      >
                        <boxGeometry args={[1, 2, 0.05]} />
                        <meshLambertMaterial 
                          color={isLit ? "#fff8e1" : "#2a2a3a"} 
                          emissive={isLit ? "#ffd54f" : "#000000"}
                          emissiveIntensity={isLit ? 0.8 : 0}
                        />
                      </mesh>
                    );
                  })}
                </React.Fragment>
              ))}
              
              {/* Balconies and details */}
              {Math.random() > 0.6 && Array.from({ length: 3 }).map((_, idx) => (
                <mesh 
                  key={`balcony-${idx}`}
                  position={[0, -height/2 + height * (0.3 + idx * 0.25), depth/2 + 0.8]}
                  castShadow
                >
                  <boxGeometry args={[width * 0.9, 0.2, 1.5]} />
                  <meshLambertMaterial color="#3a3a4a" />
                </mesh>
              ))}
            </group>
            
            {/* Rooftop details */}
            <group position={[0, height, 0]}>
              {Math.random() > 0.5 && (
                <mesh castShadow>
                  <boxGeometry args={[width * 0.3, 3, depth * 0.3]} />
                  <meshLambertMaterial color="#2a2a3a" />
                </mesh>
              )}
              {/* Helipad */}
              {Math.random() > 0.7 && (
                <mesh position={[0, 0.5, 0]}>
                  <cylinderGeometry args={[width * 0.4, width * 0.4, 0.2, 32]} />
                  <meshLambertMaterial 
                    color="#ffeb3b" 
                    emissive="#ff9800"
                    emissiveIntensity={0.6}
                  />
                </mesh>
              )}
            </group>
          </group>
        );
      })}

      {/* Street lights */}
      {Array.from({ length: 80 }).map((_, i) => {
        const z = (i * 25) - 1000;
        return (
          <React.Fragment key={`light-${i}`}>
            {[-22, 22].map((x, idx) => (
              <group key={`pole-${idx}`} position={[x, 0, z]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.15, 0.15, 8]} />
                  <meshLambertMaterial color="#2a2a2a" />
                </mesh>
                <mesh position={[0, 4.5, 0]}>
                  <sphereGeometry args={[0.4, 16, 16]} />
                  <meshLambertMaterial 
                    color="#fff4d6" 
                    emissive="#ffe4a0"
                    emissiveIntensity={1.5}
                  />
                </mesh>
                {/* Point light removed for performance */}
              </group>
            ))}
          </React.Fragment>
        );
      })}

      {/* Elevated highways and bridges */}
      {Array.from({ length: 15 }).map((_, i) => {
        const z = (i * 140) - 1000;
        return (
          <group key={`bridge-${i}`} position={[0, 12, z]}>
            {/* Bridge deck */}
            <mesh receiveShadow>
              <boxGeometry args={[35, 0.5, 25]} />
              <meshLambertMaterial color="#3a3a4a" />
            </mesh>
            {/* Support columns */}
            {[-12, 12].map((x, idx) => (
              <mesh key={idx} position={[x, -6, 0]} castShadow>
                <cylinderGeometry args={[1.5, 2, 12, 8]} />
                <meshLambertMaterial color="#2a2a3a" />
              </mesh>
            ))}
            {/* Railings */}
            {[-17, 17].map((x, idx) => (
              <mesh key={idx} position={[x, 1, 0]}>
                <boxGeometry args={[0.3, 2, 25]} />
                <meshLambertMaterial color="#555555" />
              </mesh>
            ))}
            {/* Bridge lights - Visual only (emissive meshes remain) */}
            {Array.from({ length: 6 }).map((_, lightIdx) => (
              <React.Fragment key={`light-${lightIdx}`}>
                {/* Lights removed for performance */}
              </React.Fragment>
            ))}
          </group>
        );
      })}

      {/* Walkway bridges between buildings */}
      {Array.from({ length: 20 }).map((_, i) => {
        const z = (i * 100) - 1500;
        const height = 15 + Math.random() * 25;
        return (
          <group key={`walkway-${i}`} position={[0, height, z]}>
            <mesh castShadow>
              <boxGeometry args={[40, 1.5, 4]} />
              <meshLambertMaterial 
                color="#4a7ca5" 
                transparent
                opacity={0.7}
              />
            </mesh>
          </group>
        );
      })}
      
      {/* Barriers */}
      {Array.from({ length: 60 }).map((_, i) => (
        <React.Fragment key={`barrier-${i}`}>
          <mesh position={[-15.5, 0.6, (i * 33) - 1000]} castShadow>
            <boxGeometry args={[0.5, 1.2, 2]} />
            <meshLambertMaterial 
              color={i % 2 === 0 ? "#e53935" : "#ffffff"}
            />
          </mesh>
          <mesh position={[15.5, 0.6, (i * 33) - 1000]} castShadow>
            <boxGeometry args={[0.5, 1.2, 2]} />
            <meshLambertMaterial 
              color={i % 2 === 0 ? "#e53935" : "#ffffff"}
            />
          </mesh>
        </React.Fragment>
      ))}
      
      {/* Landmark tower (centerpiece) */}
      <group position={[60, 0, -500]}>
        <mesh position={[0, 60, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[8, 12, 120, 8]} />
          <meshLambertMaterial 
            color="#1e3a5f"
          />
        </mesh>
        {/* Observation deck */}
        <mesh position={[0, 110, 0]} castShadow>
          <cylinderGeometry args={[15, 10, 10, 8]} />
          <meshLambertMaterial 
            color="#3a7ca5"
            emissive="#2a5c8f"
            emissiveIntensity={0.5}
          />
        </mesh>
        {/* Spire */}
        <mesh position={[0, 130, 0]} castShadow>
          <coneGeometry args={[5, 30, 8]} />
          <meshLambertMaterial 
            color="#ffffff"
            emissive="#4a90e2"
            emissiveIntensity={0.7}
          />
        </mesh>
        <pointLight position={[0, 130, 0]} intensity={5} distance={100} color="#4a90e2" />
      </group>
    </group>
  );
}

export const CityLighting = () => (
  <>
    <ambientLight intensity={1.5} />
    <directionalLight 
      position={[50, 80, 30]} 
      intensity={2.0} 
      color="#f0f0ff"
    />
    <hemisphereLight args={['#7090c0', '#222222', 0.8]} />
    <fog attach="fog" args={['#1a1a2e', 80, 400]} />
  </>
);