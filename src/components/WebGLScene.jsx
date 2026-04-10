import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { sanitizeSceneMaterials } from './utils/threeUtils';

export default function WebGLScene({ modelUrl, enableOrbitControls = true, autoRotate = false }) {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // Detect mobile for performance optimization
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0f);
    scene.fog = new THREE.Fog(0x0a0a0f, 10, 50);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      50,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(5, 3, 8);

    // Renderer with performance optimizations
    const renderer = new THREE.WebGLRenderer({ 
      antialias: !isMobile,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = false; // Disable shadows globally for performance
    renderer.shadowMap.type = THREE.BasicShadowMap;
    mountRef.current.appendChild(renderer.domElement);

    // Orbit Controls
    let controls;
    if (enableOrbitControls) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 3;
      controls.maxDistance = 20;
      controls.maxPolarAngle = Math.PI / 2;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.0;
    }

    // Lights
    const ambientLight = new THREE.AmbientLight(0x6633ff, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight.position.set(10, 15, 10);
    if (!isMobile) {
      directionalLight.castShadow = true;
      directionalLight.shadow.mapSize.width = 1024; // Reduced from 2048 for performance
      directionalLight.shadow.mapSize.height = 1024;
      directionalLight.shadow.camera.near = 0.5;
      directionalLight.shadow.camera.far = 50;
    }
    scene.add(directionalLight);

    const pointLight1 = new THREE.PointLight(0xff00ff, 1, 20);
    pointLight1.position.set(-5, 3, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x00ffff, 1, 20);
    pointLight2.position.set(5, 3, -5);
    scene.add(pointLight2);

    // Ground platform - simplified on mobile
    const groundGeometry = new THREE.CircleGeometry(8, isMobile ? 16 : 32);
    const groundMaterial = new THREE.MeshLambertMaterial({ 
      color: 0x1a1a2e,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = !isMobile;
    scene.add(ground);

    // Grid helper - reduced divisions on mobile
    const gridHelper = new THREE.GridHelper(20, isMobile ? 10 : 20, 0xff00ff, 0x444444);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Load GLB model or show placeholder
    let loadedModel;
    if (modelUrl) {
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          loadedModel = gltf.scene;
          loadedModel.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = !isMobile;
              child.receiveShadow = !isMobile;
            }
          });

          sanitizeSceneMaterials(loadedModel);
          
          // Center and scale model
          const box = new THREE.Box3().setFromObject(loadedModel);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = 3 / maxDim;
          
          loadedModel.scale.setScalar(scale);
          loadedModel.position.sub(center.multiplyScalar(scale));
          loadedModel.position.y = 0;
          
          scene.add(loadedModel);
        },
        undefined,
        (error) => {
          console.error('Error loading GLB model:', error);
          // Show placeholder cube on error
          addPlaceholderCube();
        }
      );
    } else {
      addPlaceholderCube();
    }

    function addPlaceholderCube() {
      const geometry = new THREE.BoxGeometry(2, 2, 2);
      const material = new THREE.MeshLambertMaterial({ 
        color: 0xa855f7,
      });
      const cube = new THREE.Mesh(geometry, material);
      cube.castShadow = !isMobile;
      cube.receiveShadow = !isMobile;
      scene.add(cube);
      loadedModel = cube;
    }

    // FPS management for consistent 40-60 FPS
    let lastTime = performance.now();
    const targetFPS = isMobile ? 40 : 60;
    const frameTime = 1000 / targetFPS;
    
    // Animation loop with FPS throttling
    const animate = (currentTime) => {
      requestAnimationFrame(animate);
      
      const deltaTime = currentTime - lastTime;
      
      // Throttle to target FPS
      if (deltaTime < frameTime) return;
      
      lastTime = currentTime - (deltaTime % frameTime);
      
      if (controls) {
        controls.update();
      }
      
      // Auto-rotate placeholder cube if no orbit controls
      if (!enableOrbitControls && loadedModel && loadedModel.geometry) {
        loadedModel.rotation.y += 0.01;
      }
      
      renderer.render(scene, camera);
    };
    animate(performance.now());

    // Handle window resize
    const handleResize = () => {
      if (!mountRef.current) return;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (controls) controls.dispose();
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(mat => mat.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [modelUrl, enableOrbitControls, autoRotate]);

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        minHeight: '400px'
      }} 
    />
  );
}