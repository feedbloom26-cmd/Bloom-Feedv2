import React from "react";
import * as THREE from "three";

export default function CountryRoadEnvironment() {
  return (
    <group>
      {/* Winding asphalt road */}
      {Array.from({ length: 100 }).map((_, i) => {
        const z = (i * 20) - 1000;
        const curve = Math.sin(i * 0.2) * 8;
        const elevation = Math.sin(i * 0.15) * 3;
        
        return (
          <mesh 
            key={`road-${i}`} 
            position={[curve, elevation + 0.1, z]} 
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[18, 20]} />
            <meshLambertMaterial color="#3a3a3a" roughness={0.9} />
          </mesh>
        );
      })}

      {/* Road markings */}
      {Array.from({ length: 100 }).map((_, i) => {
        const z = (i * 20) - 1000;
        const curve = Math.sin(i * 0.2) * 8;
        const elevation = Math.sin(i * 0.15) * 3;
        
        return (
          <mesh 
            key={`marking-${i}`} 
            position={[curve, elevation + 0.12, z]}
          >
            <boxGeometry args={[0.3, 0.01, 8]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
        );
      })}

      {/* Rolling hills terrain */}
      {Array.from({ length: 30 }).map((_, i) => {
        const x = (i % 2 === 0 ? -40 : 40) + (Math.random() - 0.5) * 20;
        const z = (i * 70) - 1000;
        const hillSize = 20 + Math.random() * 15;
        
        return (
          <mesh 
            key={`hill-${i}`} 
            position={[x, -hillSize/3, z]}
            receiveShadow
          >
            <sphereGeometry args={[hillSize, 16, 16]} />
            <meshLambertMaterial color="#4a7c2e" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Dense forest */}
      {Array.from({ length: 200 }).map((_, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        const x = side * (12 + Math.random() * 30);
        const z = (i * 10) - 1000 + Math.random() * 8;
        const curve = Math.sin((z + 1000) / 20 * 0.2) * 8;
        const elevation = Math.sin((z + 1000) / 20 * 0.15) * 3;
        const treeHeight = 4 + Math.random() * 6;
        
        return (
          <group key={`tree-${i}`} position={[x + curve, elevation, z]}>
            {/* Trunk */}
            <mesh castShadow>
              <cylinderGeometry args={[0.4, 0.5, treeHeight]} />
              <meshLambertMaterial color="#4a3728" roughness={0.9} />
            </mesh>
            {/* Foliage - layered */}
            <mesh position={[0, treeHeight * 0.6, 0]} castShadow>
              <coneGeometry args={[2 + Math.random(), treeHeight * 0.7, 8]} />
              <meshLambertMaterial color="#2d5016" roughness={0.95} />
            </mesh>
            <mesh position={[0, treeHeight * 0.8, 0]} castShadow>
              <coneGeometry args={[1.5 + Math.random(), treeHeight * 0.5, 8]} />
              <meshLambertMaterial color="#355a1a" roughness={0.95} />
            </mesh>
          </group>
        );
      })}

      {/* Wooden fences */}
      {Array.from({ length: 80 }).map((_, i) => {
        const z = (i * 25) - 1000;
        const curve = Math.sin(i * 0.2) * 8;
        const elevation = Math.sin(i * 0.15) * 3;
        
        return (
          <React.Fragment key={`fence-${i}`}>
            {[-10, 10].map((offset, idx) => (
              <group key={idx} position={[curve + offset, elevation, z]}>
                <mesh castShadow>
                  <boxGeometry args={[0.15, 1.5, 0.15]} />
                  <meshLambertMaterial color="#6b5540" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.8, 0]} castShadow>
                  <boxGeometry args={[0.1, 0.1, 4]} />
                  <meshLambertMaterial color="#6b5540" roughness={0.9} />
                </mesh>
              </group>
            ))}
          </React.Fragment>
        );
      })}

      {/* Rocks and boulders */}
      {Array.from({ length: 40 }).map((_, i) => {
        const x = (i % 2 === 0 ? -35 : 35) + Math.random() * 15;
        const z = (i * 50) - 1000 + Math.random() * 20;
        const size = 1 + Math.random() * 2;
        
        return (
          <mesh 
            key={`rock-${i}`} 
            position={[x, size/2, z]}
            rotation={[Math.random(), Math.random(), Math.random()]}
            castShadow
          >
            <dodecahedronGeometry args={[size, 0]} />
            <meshLambertMaterial color="#6b6b6b" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Grass patches */}
      {Array.from({ length: 100 }).map((_, i) => {
        const x = (Math.random() - 0.5) * 80;
        const z = (i * 20) - 1000 + Math.random() * 10;
        const curve = Math.sin((z + 1000) / 20 * 0.2) * 8;
        const elevation = Math.sin((z + 1000) / 20 * 0.15) * 3;
        
        return (
          <mesh 
            key={`grass-${i}`} 
            position={[x + curve, elevation + 0.05, z]}
            rotation={[-Math.PI / 2, 0, Math.random() * Math.PI]}
          >
            <circleGeometry args={[2 + Math.random() * 3, 8]} />
            <meshLambertMaterial color="#3d6b2a" roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}

export const CountryLighting = () => (
  <>
    <ambientLight intensity={0.5} />
    <directionalLight 
      position={[100, 120, 50]} 
      intensity={1.8} 
      color="#fff8e1"
    />
    <hemisphereLight args={['#87ceeb', '#3d6b2a', 0.7]} />
    <fog attach="fog" args={['#b8d4f0', 100, 500]} />
  </>
);