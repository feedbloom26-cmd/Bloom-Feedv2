import React from "react";
import * as THREE from "three";

export default function DesertEnvironment() {
  return (
    <group>
      {/* Sandy desert road */}
      {Array.from({ length: 100 }).map((_, i) => {
        const z = (i * 20) - 1000;
        const waviness = Math.sin(i * 0.3) * 5;
        const elevation = Math.cos(i * 0.1) * 4;
        
        return (
          <mesh 
            key={`road-${i}`} 
            position={[waviness, elevation + 0.05, z]} 
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[16, 20]} />
            <meshLambertMaterial color="#8b7355" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Sand dunes - large rolling terrain */}
      {Array.from({ length: 50 }).map((_, i) => {
        const x = (i % 2 === 0 ? -50 : 50) + (Math.random() - 0.5) * 40;
        const z = (i * 40) - 1000;
        const duneWidth = 30 + Math.random() * 20;
        const duneHeight = 8 + Math.random() * 12;
        
        return (
          <mesh 
            key={`dune-${i}`} 
            position={[x, -duneHeight/2, z]}
            scale={[1, 0.4, 1.5]}
            receiveShadow
          >
            <sphereGeometry args={[duneWidth, 16, 16]} />
            <meshLambertMaterial 
              color="#d4a574" 
              roughness={0.98}
            />
          </mesh>
        );
      })}

      {/* Canyon walls */}
      {Array.from({ length: 30 }).map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (30 + Math.random() * 20);
        const z = (i * 70) - 1500;
        const height = 25 + Math.random() * 30;
        const width = 15 + Math.random() * 10;
        
        return (
          <mesh 
            key={`canyon-${i}`} 
            position={[x, height/2, z]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width, height, 40]} />
            <meshLambertMaterial 
              color="#9b6b4a" 
              roughness={0.95}
            />
          </mesh>
        );
      })}

      {/* Rock formations */}
      {Array.from({ length: 60 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 100;
        const z = (i * 35) - 1000;
        const height = 3 + Math.random() * 8;
        const width = 2 + Math.random() * 3;
        
        return (
          <mesh 
            key={`rock-${i}`} 
            position={[x, height/2, z]}
            rotation={[0, Math.random() * Math.PI, 0]}
            castShadow
          >
            <boxGeometry args={[width, height, width * 1.2]} />
            <meshLambertMaterial 
              color="#7a5c47" 
              roughness={0.95}
            />
          </mesh>
        );
      })}

      {/* Cacti */}
      {Array.from({ length: 80 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 80;
        const z = (i * 25) - 1000 + Math.random() * 15;
        const height = 2 + Math.random() * 3;
        
        return (
          <group key={`cactus-${i}`} position={[x, 0, z]}>
            {/* Main trunk */}
            <mesh castShadow>
              <cylinderGeometry args={[0.3, 0.4, height, 8]} />
              <meshLambertMaterial color="#4a7c4a" roughness={0.9} />
            </mesh>
            {/* Arms */}
            {Math.random() > 0.5 && (
              <>
                <mesh position={[-0.7, height * 0.4, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
                  <cylinderGeometry args={[0.2, 0.25, height * 0.6, 8]} />
                  <meshLambertMaterial color="#4a7c4a" roughness={0.9} />
                </mesh>
                <mesh position={[0.7, height * 0.6, 0]} rotation={[0, 0, -Math.PI / 4]} castShadow>
                  <cylinderGeometry args={[0.2, 0.25, height * 0.5, 8]} />
                  <meshLambertMaterial color="#4a7c4a" roughness={0.9} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Tumbleweeds */}
      {Array.from({ length: 20 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 60;
        const z = (i * 100) - 1000 + Math.random() * 40;
        
        return (
          <mesh 
            key={`tumbleweed-${i}`} 
            position={[x, 0.5, z]}
            rotation={[Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI]}
          >
            <icosahedronGeometry args={[0.8, 1]} />
            <meshLambertMaterial 
              color="#8b7355" 
              wireframe={true}
              roughness={0.9}
            />
          </mesh>
        );
      })}

      {/* Desert flowers/bushes */}
      {Array.from({ length: 40 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 70;
        const z = (i * 50) - 1000 + Math.random() * 25;
        
        return (
          <mesh 
            key={`bush-${i}`} 
            position={[x, 0.3, z]}
            castShadow
          >
            <sphereGeometry args={[0.5 + Math.random() * 0.3, 8, 8]} />
            <meshLambertMaterial color="#6b8b5a" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Sand particles effect */}
      {Array.from({ length: 100 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 80;
        const y = Math.random() * 2;
        const z = (i * 20) - 1000 + Math.random() * 10;
        
        return (
          <mesh key={`particle-${i}`} position={[x, y, z]}>
            <sphereGeometry args={[0.1, 4, 4]} />
            <meshLambertMaterial 
              color="#d4a574" 
              transparent 
              opacity={0.3}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export const DesertLighting = () => (
  <>
    <ambientLight intensity={0.7} color="#fff4e6" />
    <directionalLight 
      position={[100, 150, 80]} 
      intensity={2.2} 
      color="#ffe4b5"
    />
    <hemisphereLight args={['#ffd89b', '#c98850', 0.8]} />
    <fog attach="fog" args={['#e8d4b8', 150, 600]} />
  </>
);