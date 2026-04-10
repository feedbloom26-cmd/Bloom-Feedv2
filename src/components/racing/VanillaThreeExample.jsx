import React, { useEffect, useRef } from "react";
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
// Removed explicit GLTFLoader import as it's part of THREE now

/**
 * Vanilla Three.js WebGL Example
 * This demonstrates direct Three.js usage without React Three Fiber
 */
export default function VanillaThreeExample({ modelUrl }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const carModelRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0b0d);
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = false;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Ground plane
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x1a1a2e });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Load car model from uploaded GLTF
    const loader = new THREE.GLTFLoader();
    if (modelUrl) {
      loader.load(
        modelUrl,
        (gltf) => {
          const car = gltf.scene;
          car.position.set(0, 0.5, 0);
          car.scale.set(0.5, 0.5, 0.5);
          car.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              if (child.material) {
                try {
                  if (Array.isArray(child.material)) {
                    child.material = child.material.map((m) => { const cm = m?.clone ? m.clone() : m; sanitizeMaterial(cm); return cm; });
                  } else {
                    child.material = child.material.clone();
                    sanitizeMaterial(child.material);
                  }
                } catch (e) {
                  child.material = new THREE.MeshLambertMaterial({ color: 0xe91e63 });
                }
              }
            }
          });
          scene.add(car);
          carModelRef.current = car;
        },
        (progress) => {
          console.log('Loading model...', (progress.loaded / progress.total * 100) + '%');
        },
        (error) => {
          console.error('Error loading model:', error);
        }
      );
    } else {
      // Fallback cube if no model
      const cubeGeometry = new THREE.BoxGeometry(2, 1, 4);
      const cubeMaterial = new THREE.MeshLambertMaterial({ color: 0xe91e63 });
      const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
      cube.position.y = 0.5;
      cube.castShadow = true;
      scene.add(cube);
      carModelRef.current = cube;
    }

    // Animation loop for racing
    let velocity = 0;
    let rotation = 0;
    const keys = {};

    const handleKeyDown = (e) => { keys[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    function animate() {
      requestAnimationFrame(animate);

      // Controls for movement, drifts
      if (carModelRef.current) {
        const maxSpeed = 0.3;
        const acceleration = 0.01;
        const turnSpeed = 0.03;

        // Forward/backward
        if (keys['w'] || keys['arrowup']) {
          velocity = Math.min(velocity + acceleration, maxSpeed);
        } else if (keys['s'] || keys['arrowdown']) {
          velocity = Math.max(velocity - acceleration, -maxSpeed * 0.5);
        } else {
          velocity *= 0.95; // Friction
        }

        // Steering
        if (keys['a'] || keys['arrowleft']) {
          rotation += turnSpeed;
        }
        if (keys['d'] || keys['arrowright']) {
          rotation -= turnSpeed;
        }

        // Apply movement
        carModelRef.current.rotation.y = rotation;
        carModelRef.current.position.x -= Math.sin(rotation) * velocity;
        carModelRef.current.position.z -= Math.cos(rotation) * velocity;

        // Camera follows car
        const cameraOffset = new THREE.Vector3(0, 5, 10);
        const cameraPosition = new THREE.Vector3()
          .copy(carModelRef.current.position)
          .add(cameraOffset.applyQuaternion(carModelRef.current.quaternion));
        
        camera.position.lerp(cameraPosition, 0.1);
        camera.lookAt(carModelRef.current.position);
      }

      renderer.render(scene, camera);
    }
    animate();

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current) return;
      camera.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [modelUrl]);

  return (
    <div ref={containerRef} className="w-full h-screen">
      <div className="absolute top-4 left-4 bg-black/80 text-white p-4 rounded">
        <p className="text-sm">Controls: WASD or Arrow Keys</p>
        <p className="text-xs text-gray-400 mt-1">
          {modelUrl ? 'Custom model loaded' : 'Using fallback cube'}
        </p>
      </div>
    </div>
  );
}