import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { resolveAssetEntry } from '../../config/assetRegistry';

const STAGE_ACCENT_COLOR = 0xeab308; // Warm Brass-Yellow (#EAB308)
const STAGE_HIGHLIGHT_COLOR = 0xfacc15; // Bright Brass-Yellow (#FACC15)

// Cache loaded glTF scenes in memory across model switches within the session.
// Note: cached geometries/textures are shared across clones and must NOT be disposed on unmount.
const gltfSceneCache = new Map();

function triggerSoundProfile(profile = 'acoustic') {
  if (profile === 'piano') soundEngine.playPianoArpeggio();
  else if (profile === 'drums') soundEngine.playDrumGroove();
  else if (profile === 'violin') soundEngine.playViolinPhrase();
  else if (profile === 'electric') soundEngine.playGuitarStrum('Cmaj7');
  else soundEngine.playGuitarStrum('Em9');
}

/**
 * Normalizes a loaded GLB scene to a consistent world size, centered at (0, 0, 0).
 * Applies any base orientation correction (e.g., 90°/180° axis alignment) BEFORE
 * measuring the bounding box so upright framing and centering stay exact.
 */
function normalizeAndCenterModel(modelRoot, targetSize = 2.26, baseEuler = [0, 0, 0]) {
  const orientationWrapper = new THREE.Group();
  if (baseEuler[0] || baseEuler[1] || baseEuler[2]) {
    modelRoot.rotation.set(baseEuler[0] || 0, baseEuler[1] || 0, baseEuler[2] || 0);
  }
  orientationWrapper.add(modelRoot);
  orientationWrapper.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(orientationWrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;

  const wrapper = new THREE.Group();
  orientationWrapper.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  orientationWrapper.scale.setScalar(scale);
  wrapper.add(orientationWrapper);
  return wrapper;
}

export default function InstrumentScene({
  assetId = null,
  type = 'acoustic',
  lighting = 'studio',
  cameraPreset = 'hero',
  autoRotate = true,
  zoomLevel = 1,
  modelScale = 2.26,
  initialRotation = null,
  displayTilt = -0.155, // Iconic ~9° slight editorial lean (clockwise)
  showPedestalRings = false,
  showParticles = true,
  onRotateY = null,
  onDragStateChange = null,
  className = '',
  missingLabel = null,
  fallbackImage = null,
}) {
  const containerRef = useRef(null);
  const asset = resolveAssetEntry(assetId, type);

  const [loadState, setLoadState] = useState(asset ? 'loading' : 'missing');
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState(null);

  const callbacksRef = useRef({ onRotateY, onDragStateChange });
  callbacksRef.current.onRotateY = onRotateY;
  callbacksRef.current.onDragStateChange = onDragStateChange;

  const stateRef = useRef({
    cameraPreset,
    autoRotate,
    zoomLevel,
    lighting,
    displayTilt,
    pulseEnergy: 0,
    soundProfile: asset?.soundProfile || type,
  });

  useEffect(() => {
    stateRef.current.cameraPreset = cameraPreset;
    stateRef.current.autoRotate = autoRotate;
    stateRef.current.zoomLevel = zoomLevel;
    stateRef.current.lighting = lighting;
    stateRef.current.displayTilt = displayTilt;
    stateRef.current.soundProfile = asset?.soundProfile || type;
  }, [cameraPreset, autoRotate, zoomLevel, lighting, displayTilt, asset, type]);

  // Listen for audio events to pulse ambient studio energy
  useEffect(() => {
    const unsub = soundEngine.subscribe(() => {
      stateRef.current.pulseEnergy = 1.0;
    });
    return unsub;
  }, []);

  // Serialize rotation arrays so inline literals never tear down the WebGL context
  const resolvedInitRot = initialRotation || asset?.initialRotation || [0.05, -0.34, 0];
  const initRotKey = resolvedInitRot.join(',');
  const baseRotKey = (asset?.baseRotation || [0, 0, 0]).join(',');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !asset?.modelPath) {
      setLoadState('missing');
      return undefined;
    }

    setLoadState('loading');
    setLoadProgress(12);
    setLoadError(null);

    let disposed = false;
    const width = el.clientWidth || 720;
    const height = el.clientHeight || 540;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 100);
    const getTargetCameraZ = (aspect, zoom) => {
      const baseZ = aspect < 0.72 ? 5.15 : 4.55;
      return baseZ / (zoom || 1);
    };
    camera.position.set(0, 0.08, getTargetCameraZ(width / height, stateRef.current.zoomLevel));
    camera.lookAt(0, -0.02, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lighting === 'concert' ? 1.15 : 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

    // Physical Studio PBR Environment (RoomEnvironment softboxes for realistic chrome, frets & gloss lacquer)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = lighting === 'concert' ? 0.92 : 1.12;

    // Warm Studio Spotlight Rig tailored for True Black (#0A0A09) + Warm Brass-Yellow (#EAB308)
    // 1. Hemisphere Light: warm studio ceiling bounce + ebony floor base
    const hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x1a1815, lighting === 'concert' ? 0.58 : 0.75);
    scene.add(hemiLight);

    // 2. Primary Warm Key Directional Light: reveals wood grain, figured maple top & sunburst finishes
    const keyLight = new THREE.DirectionalLight(
      lighting === 'concert' ? 0xfef08a : 0xfff5e0,
      lighting === 'concert' ? 2.75 : 2.55
    );
    keyLight.position.set(3.4, 4.8, 4.6);
    keyLight.castShadow = true;
    scene.add(keyLight);

    // 3. Soft Warm-Ivory Fill Light: keeps shadow side rich and legible without cold blue cast
    const fillLight = new THREE.DirectionalLight(0xfef9e7, lighting === 'concert' ? 1.0 : 0.95);
    fillLight.position.set(-3.8, 1.4, 3.4);
    scene.add(fillLight);

    // 4. Warm Brass-Yellow Silhouette Rim Light: carves a sharp golden edge against #0A0A09
    const rimLight = new THREE.DirectionalLight(STAGE_HIGHLIGHT_COLOR, lighting === 'concert' ? 1.65 : 1.35);
    rimLight.position.set(-3.0, 2.5, -3.8);
    scene.add(rimLight);

    // 5. Top-Back Hair Light: illuminates headstock, chrome tuners, and cutaway horn contours
    const topBackLight = new THREE.DirectionalLight(0xfffbeb, lighting === 'concert' ? 1.25 : 1.1);
    topBackLight.position.set(1.8, 4.2, -3.2);
    scene.add(topBackLight);

    // 6. Subtle Brass Turntable Uplight: warm reflection from the golden ring onto the lower guitar bout
    const floorBounce = new THREE.PointLight(STAGE_ACCENT_COLOR, lighting === 'concert' ? 4.5 : 3.2, 6.5);
    floorBounce.position.set(0, -2.05, 0.9);
    scene.add(floorBounce);

    // Optional internal 3D pedestal rings (disabled by default on Hero stage where the segmented SVG ring sits below)
    let ring1 = null;
    let ring2 = null;
    let ringMat = null;
    let ring2Mat = null;
    if (showPedestalRings) {
      ringMat = new THREE.MeshBasicMaterial({
        color: STAGE_ACCENT_COLOR,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      });
      const ringFactor = Math.max(0.65, modelScale / 2.4);
      ring1 = new THREE.Mesh(new THREE.RingGeometry(1.32 * ringFactor, 1.35 * ringFactor, 72), ringMat);
      ring1.rotation.x = -Math.PI / 2;
      ring1.position.y = -1.36 * ringFactor;
      scene.add(ring1);

      ring2Mat = ringMat.clone();
      ring2Mat.opacity = 0.08;
      ring2 = new THREE.Mesh(new THREE.RingGeometry(1.78 * ringFactor, 1.8 * ringFactor, 72), ring2Mat);
      ring2.rotation.x = -Math.PI / 2;
      ring2.position.y = -1.36 * ringFactor;
      scene.add(ring2);
    }

    // Subtle Warm Studio Dust Motes
    let particles = null;
    let pGeo = null;
    let pMat = null;
    if (showParticles) {
      const pCount = 40;
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i += 1) {
        pPos[i * 3] = (Math.random() - 0.5) * 6.4;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 3.8;
      }
      pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pMat = new THREE.PointsMaterial({
        color: STAGE_ACCENT_COLOR,
        size: 0.022,
        transparent: true,
        opacity: 0.24,
      });
      particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);
    }

    // Parse orientation: separate any large 90°/180° model-upright fix from gentle showcase angles
    const rawInit = initRotKey.split(',').map((n) => Number(n) || 0);
    const rawBase = baseRotKey.split(',').map((n) => Number(n) || 0);
    const bakeX = Math.abs(rawInit[0]) > 0.75 ? rawInit[0] : 0;
    const bakeZ = Math.abs(rawInit[2]) > 0.75 ? rawInit[2] : 0;
    const effectiveBaseEuler = [
      (rawBase[0] || 0) + bakeX,
      rawBase[1] || 0,
      (rawBase[2] || 0) + bakeZ,
    ];
    const startRotX = bakeX ? 0.05 : rawInit[0];
    const startRotY = rawInit[1];

    // Two-level pivot hierarchy:
    // - stageGroup: holds subtle float, ~9° editorial display tilt (rotation.z), and clamped vertical inspection pitch (rotation.x)
    // - spinGroup: rotates smoothly full 360° around the guitar's own longitudinal Y spine with zero precession wobble
    const stageGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    stageGroup.add(spinGroup);
    scene.add(stageGroup);

    const clonedMaterials = [];

    const mountModel = (sourceScene) => {
      if (disposed) return;
      const clone = sourceScene.clone(true);
      clone.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            const enhanceMat = (origMat) => {
              const m = origMat.clone();
              clonedMaterials.push(m);
              if (typeof m.envMapIntensity === 'number' && m.envMapIntensity < 1.0) {
                m.envMapIntensity = 1.08;
              }
              if (m.map) m.map.anisotropy = maxAnisotropy;
              if (m.normalMap) m.normalMap.anisotropy = maxAnisotropy;
              if (m.roughnessMap) m.roughnessMap.anisotropy = maxAnisotropy;
              return m;
            };
            child.material = Array.isArray(child.material)
              ? child.material.map(enhanceMat)
              : enhanceMat(child.material);
          }
        }
      });

      const normalized = normalizeAndCenterModel(clone, modelScale, effectiveBaseEuler);
      spinGroup.add(normalized);
      setLoadProgress(100);
      setLoadState('ready');
    };

    if (gltfSceneCache.has(asset.modelPath)) {
      mountModel(gltfSceneCache.get(asset.modelPath));
    } else {
      const loader = new GLTFLoader();
      loader.load(
        asset.modelPath,
        (gltf) => {
          gltfSceneCache.set(asset.modelPath, gltf.scene);
          mountModel(gltf.scene);
        },
        (xhr) => {
          if (!disposed && xhr && xhr.total > 0) {
            const pct = Math.min(98, Math.max(12, Math.round((xhr.loaded / xhr.total) * 100)));
            setLoadProgress(pct);
          }
        },
        () => {
          if (!disposed) {
            setLoadError('Không thể tải mô hình 3D lúc này.');
            setLoadState('error');
          }
        }
      );
    }

    // Smooth 360° Drag Orbit with Damped Inertia + Auto-Rotate Pause & Resume Cooldown
    let isDragging = false;
    let activePointerId = null;
    let movedDist = 0;
    let prevX = 0;
    let prevY = 0;
    let velocityY = 0;
    let velocityX = 0;
    let resumeAutoRotateAt = 0;

    let targetRotY = startRotY;
    let targetRotX = Math.max(-0.5, Math.min(0.5, startRotX));
    let currentRotY = targetRotY;
    let currentRotX = targetRotX;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dom = renderer.domElement;

    const onPointerDown = (e) => {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      isDragging = true;
      activePointerId = e.pointerId;
      movedDist = 0;
      velocityY = 0;
      velocityX = 0;
      prevX = e.clientX;
      prevY = e.clientY;
      try {
        dom.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore if pointer capture is unavailable
      }
      callbacksRef.current.onDragStateChange?.(true);
    };

    const onPointerMove = (e) => {
      if (!isDragging || e.isPrimary === false) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      movedDist += Math.abs(dx) + Math.abs(dy);

      // Unconstrained 360° horizontal spin + momentum tracking
      const deltaY = dx * 0.0105;
      const deltaX = dy * 0.006;
      targetRotY += deltaY;
      targetRotX = Math.max(-0.5, Math.min(0.5, targetRotX + deltaX));

      velocityY = velocityY * 0.55 + deltaY * 0.45;
      velocityX = velocityX * 0.55 + deltaX * 0.45;

      prevX = e.clientX;
      prevY = e.clientY;
    };

    const endDrag = (e, allowClickSound) => {
      if (!isDragging) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      isDragging = false;
      activePointerId = null;
      resumeAutoRotateAt = performance.now() + 1800;
      try {
        if (e.pointerId !== undefined && dom.hasPointerCapture?.(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      } catch (_) {
        // Ignore release errors
      }
      callbacksRef.current.onDragStateChange?.(false);

      // Short click directly on the instrument mesh triggers authentic acoustic/electric preview
      if (allowClickSound && movedDist < 6 && spinGroup.children.length > 0) {
        const rect = dom.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(spinGroup.children, true);
        if (hits.length > 0) {
          triggerSoundProfile(stateRef.current.soundProfile);
        }
      }
    };

    const onPointerUp = (e) => endDrag(e, true);
    const onPointerCancel = (e) => endDrag(e, false);

    // Allow vertical touch scrolling on mobile while horizontal drags spin the 3D guitar smoothly
    dom.style.touchAction = 'pan-y';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    const onResize = () => {
      if (!el || disposed) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w && h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', onResize);

    let rafId;
    const clock = new THREE.Clock();
    let lastPreset = cameraPreset;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const st = stateRef.current;
      const now = performance.now();

      if (st.cameraPreset !== lastPreset) {
        lastPreset = st.cameraPreset;
        velocityY = 0;
        velocityX = 0;
        if (lastPreset === 'front') {
          targetRotY = 0;
          targetRotX = 0.04;
        } else if (lastPreset === 'side') {
          targetRotY = 1.05;
          targetRotX = 0.1;
        } else if (lastPreset === 'back') {
          targetRotY = Math.PI;
          targetRotX = 0.04;
        } else if (lastPreset === 'top') {
          targetRotY = 0.18;
          targetRotX = 0.45;
        } else {
          targetRotY = startRotY;
          targetRotX = startRotX;
        }
      }

      if (!isDragging) {
        // Apply damped rotational inertia after flick-release
        if (Math.abs(velocityY) > 0.0001) {
          targetRotY += velocityY;
          velocityY *= Math.pow(0.91, dt * 60);
        } else {
          velocityY = 0;
        }
        if (Math.abs(velocityX) > 0.0001) {
          targetRotX = Math.max(-0.5, Math.min(0.5, targetRotX + velocityX));
          velocityX *= Math.pow(0.88, dt * 60);
        } else {
          velocityX = 0;
        }

        // Gentle studio auto-turntable rotation (pauses while dragging & during post-drag cooldown)
        if (st.autoRotate && now >= resumeAutoRotateAt) {
          targetRotY += 0.34 * dt;
        }
      }

      // Frame-rate independent smooth exponential damping
      const lerpAlpha = 1 - Math.exp(-9.5 * dt);
      currentRotY += (targetRotY - currentRotY) * lerpAlpha;
      currentRotX += (targetRotX - currentRotX) * lerpAlpha;

      spinGroup.rotation.y = currentRotY;
      stageGroup.rotation.x = currentRotX;
      stageGroup.rotation.z = st.displayTilt;
      stageGroup.position.y = Math.sin(t * 1.15) * 0.032;

      callbacksRef.current.onRotateY?.(currentRotY);

      // Keep camera framing strictly balanced across desktop & mobile viewports
      const targetZ = getTargetCameraZ(camera.aspect, st.zoomLevel);
      camera.position.z += (targetZ - camera.position.z) * lerpAlpha;

      // Audio-reactive brass uplight & optional rings
      st.pulseEnergy *= Math.pow(0.92, dt * 60);
      floorBounce.intensity = (st.lighting === 'concert' ? 4.5 : 3.2) + st.pulseEnergy * 4.5;
      if (ring1 && ring2 && ringMat && ring2Mat) {
        ring1.scale.setScalar(1 + st.pulseEnergy * 0.14);
        ring2.scale.setScalar(1 + st.pulseEnergy * 0.24);
        ringMat.opacity = 0.16 + st.pulseEnergy * 0.4;
        ring2Mat.opacity = 0.08 + st.pulseEnergy * 0.24;
      }

      if (particles) {
        particles.rotation.y = t * 0.03;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('resize', onResize);

      // Dispose ONLY per-instance cloned materials (preserve cached geometries & textures in gltfSceneCache)
      clonedMaterials.forEach((m) => m.dispose());
      if (ring1) ring1.geometry.dispose();
      if (ring2) ring2.geometry.dispose();
      if (ringMat) ringMat.dispose();
      if (ring2Mat) ring2Mat.dispose();
      if (pGeo) pGeo.dispose();
      if (pMat) pMat.dispose();
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [asset?.modelPath, lighting, modelScale, initRotKey, baseRotKey, showPedestalRings, showParticles]);

  if (!asset || loadState === 'missing') {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center text-center px-6 py-8 bg-obsidian-950/60 ${className}`}>
        {fallbackImage && (
          <img
            src={fallbackImage}
            alt={missingLabel || 'Product preview'}
            className="w-40 h-40 object-contain mb-4 opacity-90"
          />
        )}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/30 text-primary-300 text-xs font-medium mb-3">
          <i className="fas fa-circle-info" />
          <span>Chưa có mô hình 3D xác thực</span>
        </div>
        <p className="text-sm font-medium text-ink-primary max-w-md">
          {missingLabel || 'Dòng sản phẩm này hiện chưa có file 3D PBR mở phép sử dụng hợp lệ trong thư viện tài nguyên.'}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
        title="Kéo để xoay 360° • Nhấp vào nhạc cụ để nghe thử âm sắc"
      />
      {loadState === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6">
          {fallbackImage && (
            <img
              src={fallbackImage}
              alt=""
              aria-hidden="true"
              className="absolute max-h-[68%] max-w-[68%] object-contain opacity-20 blur-[2px] scale-95 transition-opacity duration-300"
            />
          )}
          <div className="relative z-10 w-60 max-w-full rounded-xl bg-[#141311]/92 border border-primary-500/25 px-4 py-3.5 backdrop-blur-md shadow-elevated space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-secondary">Đang tải mô hình 3D</span>
              <span className="font-mono text-primary-400 font-medium tnum">{loadProgress}%</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-500 transition-[width] duration-150 ease-out"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}
      {loadState === 'error' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div className="px-4 py-2.5 rounded-xl bg-red-950/75 border border-red-500/30 text-xs text-red-200">
            {loadError || 'Không thể tải mô hình 3D.'}
          </div>
        </div>
      )}
    </div>
  );
}
