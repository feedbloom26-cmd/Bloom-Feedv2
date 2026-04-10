import * as THREE from "three";

// Shared 1x1 white placeholder texture to avoid undefined.source crashes
export const PLACEHOLDER_TEX = (() => {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
})();

// Sanitize material to ensure all textures are valid
export function sanitizeMaterial(mat) {
  if (!mat) return;
  
  const textureProps = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 
    'occlusionMap', 'emissiveMap', 'alphaMap', 'bumpMap', 
    'displacementMap', 'lightMap', 'envMap', 'specularMap',
    'sheenColorMap', 'sheenRoughnessMap', 'clearcoatMap',
    'clearcoatNormalMap', 'clearcoatRoughnessMap', 'transmissionMap',
    'thicknessMap', 'attenuationColorMap', 'iorMap',
    'specularColorMap', 'specularIntensityMap', 'anisotropyMap',
    'anistropyMap', 'matcap', 'gradientMap'
  ];
  
  textureProps.forEach((prop) => {
    const tex = mat[prop];
    if (!tex) return;
    
    if (!tex.isTexture) {
      mat[prop] = PLACEHOLDER_TEX;
      return;
    }
    
    const hasValidSource = tex.source && (
      tex.source.data || 
      (tex.image && (tex.image.width > 0 || tex.image.complete))
    );
    
    if (!hasValidSource) {
      mat[prop] = PLACEHOLDER_TEX;
    } else {
      tex.needsUpdate = true;
    }
  });
  
  mat.needsUpdate = true;
}

// Sanitize all materials in a Three.js scene/object
export function sanitizeSceneMaterials(scene) {
  scene.traverse((child) => {
    if (child.isMesh && child.material) {
      try {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const clonedMat = m?.clone ? m.clone() : m;
            sanitizeMaterial(clonedMat);
            return clonedMat;
          });
        } else {
          child.material = child.material.clone();
          sanitizeMaterial(child.material);
        }
      } catch (e) {
        child.material = new THREE.MeshLambertMaterial({ color: 0x888888 });
      }
    }
  });
  return scene;
}