import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

interface FemaleAvatarProps {
  use3D?: boolean;
  modelPath?: string;
  measurements?: {
    height: number;
    chest: number;
    waist: number;
    hips: number;
    gender: 'male' | 'female' | 'other';
  };
}

export function FemaleAvatar({ use3D = false, modelPath = '/female_mesh.glb', measurements }: FemaleAvatarProps) {
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const base = { height: 172, chest: 91, waist: 72, hips: 96 };
  const upperX = measurements
    ? clamp((measurements.chest / base.chest + measurements.waist / base.waist) / 2, 0.85, 1.2)
    : 1;
  const lowerX = measurements ? clamp(measurements.hips / base.hips, 0.85, 1.25) : 1;
  const upperY = measurements ? clamp(measurements.height / base.height, 0.95, 1.05) : 1;
  const lowerY = measurements ? clamp(measurements.height / base.height, 0.9, 1.12) : 1;

  const upperTransform = `translate(140 190) scale(${upperX} ${upperY}) translate(-140 -190)`;
  const lowerTransform = `translate(140 320) scale(${lowerX} ${lowerY}) translate(-140 -320)`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modelRootRef = useRef<THREE.Object3D | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!use3D) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let controls: OrbitControls | null = null;
    let rafId: number | null = null;

    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 280;
    const height = container.clientHeight || 500;

    scene = new THREE.Scene();
    // keep background transparent so the app UI gradient shows through
    scene.background = null;

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 1.4, 2.8);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
    hemi.position.set(0, 1, 0);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(0.5, 1, 0.5);
    scene.add(dir);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1, 0);

    const loader = new GLTFLoader();
    try {
      // Ensure relative textures and the bin are loaded from public/realistic_female
      // @ts-ignore
      (loader as any).setResourcePath('/realistic_female/');
    } catch (e) {
      // ignore if method unavailable
    }
    setIsLoading(true);
    setHasError(false);

    const buildProcedural = () => {
      // simple stylized humanoid made from primitives
      const group = new THREE.Group();

      const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd4c4 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1f });
      const dressMat = new THREE.MeshStandardMaterial({ color: 0x6b8ab8 });

      // head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 32), skinMat);
      head.position.set(0, 1.6, 0);
      group.add(head);

      // torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.6, 32), dressMat);
      torso.position.set(0, 1.0, 0);
      group.add(torso);

      // left arm
      const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 16), skinMat);
      lArm.position.set(-0.45, 1.1, 0);
      lArm.rotation.z = 0.25;
      group.add(lArm);

      // right arm
      const rArm = lArm.clone();
      rArm.position.set(0.45, 1.1, 0);
      rArm.rotation.z = -0.25;
      group.add(rArm);

      // left leg
      const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 16), skinMat);
      lLeg.position.set(-0.12, 0.22, 0);
      group.add(lLeg);

      // right leg
      const rLeg = lLeg.clone();
      rLeg.position.set(0.12, 0.22, 0);
      group.add(rLeg);

      // hair (simple cap)
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 32, 32, 0, Math.PI * 2, 0, Math.PI / 1.9), hairMat);
      hair.position.set(0, 1.62, 0);
      group.add(hair);

      // slight scale to match viewer
      group.scale.set(1.2, 1.2, 1.2);
      return group;
    };

    loader.load(
      modelPath,
      (gltf: any) => {
        const root = gltf.scene || gltf.scenes[0];
        if (!root) {
          setHasError(true);
          setIsLoading(false);
          return;
        }

        // Normalize position/rotation
        root.position.set(0, 0, 0);
        root.rotation.set(0, 0, 0);

        if (measurements) {
          // Reference base body proportions (approximate)
          // SMPL-X Enhanced Proportions (Ref: SMPL-X v1.1 Female)
          const base = { height: 172, chest: 91, waist: 72, hips: 96 };
          const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
          const sx = clamp((measurements.chest / base.chest + measurements.waist / base.waist) / 2, 0.85, 1.2);
          const sy = clamp(measurements.height / base.height, 0.9, 1.12);
          const sz = clamp(measurements.hips / base.hips, 0.85, 1.25);

          // Apply non-uniform scaling to reflect measured proportions
          root.scale.set(sx, sy, sz);
        } else {
          root.scale.set(1, 1, 1);
        }

        // Remove previous model if any
        if (modelRootRef.current) {
          scene!.remove(modelRootRef.current);
        }

        modelRootRef.current = root;
        scene!.add(root);

        // After adding, adjust vertical position so feet sit at y=0
        try {
          const box = new THREE.Box3().setFromObject(root);
          root.position.y -= box.min.y;
        } catch (e) {
          // ignore
        }

        setIsLoading(false);
        setHasError(false);
      },
      (xhr: any) => {
        // progress - optional
      },
      (err: any) => {
        console.warn('GLTF load error, falling back to procedural model', err);
        setHasError(true);
        setIsLoading(false);

        // build procedural model and add to scene
        try {
          const proc = buildProcedural();
          if (modelRootRef.current) scene!.remove(modelRootRef.current);
          modelRootRef.current = proc;
          scene!.add(proc);
        } catch (e) {
          console.error('Failed to build procedural model', e);
        }
      }
    );

    const onResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 280;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (controls) controls.update();
      // subtle rotation
      if (modelRootRef.current) modelRootRef.current.rotation.y += 0.005;
      if (renderer && scene && camera) renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (controls) controls.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      if (scene) {
        scene.traverse((obj: any) => {
          // dispose geometries & materials
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m: any) => m.dispose && m.dispose());
            } else {
              obj.material.dispose && obj.material.dispose();
            }
          }
        });
      }
      modelRootRef.current = null;
    };
  }, [use3D, modelPath]);

  const renderSVG = () => (
    <svg viewBox="0 0 280 500" className="w-full h-full drop-shadow-2xl" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* Skin tone gradient */}
        <radialGradient id="femaleSkin" cx="40%" cy="30%">
          <stop offset="0%" style={{ stopColor: '#ffe8db', stopOpacity: 1 }} />
          <stop offset="60%" style={{ stopColor: '#ffd4c4', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: '#f0bcab', stopOpacity: 1 }} />
        </radialGradient>

        {/* Hair gradient - long flowing */}
        <linearGradient id="femaleHair" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: '#4a2f1f', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: '#2d1810', stopOpacity: 1 }} />
        </linearGradient>

        {/* Dress gradient - elegant blue */}
        <radialGradient id="blueDress" cx="50%" cy="30%">
          <stop offset="0%" style={{ stopColor: '#8fa8d4', stopOpacity: 1 }} />
          <stop offset="50%" style={{ stopColor: '#6b8ab8', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: '#4a6a94', stopOpacity: 1 }} />
        </radialGradient>

        {/* Black boots gradient */}
        <linearGradient id="blackBoots" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: '#2a2a2a', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: '#0f0f0f', stopOpacity: 1 }} />
        </linearGradient>

        <filter id="shadow3D">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.4" />
        </filter>
      </defs>

      {/* Long flowing hair - back layer */}
      <g filter="url(#shadow3D)">
        <path d="M 95 40 Q 85 25 105 18 Q 140 12 175 18 Q 195 25 185 40 L 188 120 Q 185 140 180 155 L 175 165 Q 172 140 170 120 L 168 100 Q 165 80 140 78 Q 115 80 112 100 L 110 120 Q 108 140 105 165 L 100 155 Q 95 140 92 120 Z"
          fill="url(#femaleHair)" />
      </g>

      {/* Head */}
      <ellipse cx="140" cy="60" rx="36" ry="42" fill="url(#femaleSkin)" filter="url(#shadow3D)" />

      {/* Hair front */}
      <g filter="url(#shadow3D)">
        <path d="M 104 35 Q 98 25 115 20 Q 140 16 165 20 Q 182 25 176 35 L 178 50 Q 175 45 170 50 L 165 55 Q 160 48 140 47 Q 120 48 115 55 L 110 50 Q 105 45 102 50 Z"
          fill="url(#femaleHair)" />
        {/* Hair bangs */}
        <path d="M 118 35 Q 118 45 120 50" stroke="url(#femaleHair)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 140 32 Q 140 42 140 50" stroke="url(#femaleHair)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 162 35 Q 162 45 160 50" stroke="url(#femaleHair)" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Face features */}
      {/* Eyes */}
      <ellipse cx="123" cy="58" rx="4.5" ry="5.5" fill="#2d2020" />
      <ellipse cx="157" cy="58" rx="4.5" ry="5.5" fill="#2d2020" />

      {/* Eyebrows */}
      <path d="M 115 50 Q 123 48 131 50" stroke="#3a2518" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M 149 50 Q 157 48 165 50" stroke="#3a2518" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Eye highlights */}
      <ellipse cx="125" cy="57" rx="1.5" ry="2" fill="#fff" opacity="0.9" />
      <ellipse cx="159" cy="57" rx="1.5" ry="2" fill="#fff" opacity="0.9" />

      {/* Eyelashes */}
      <path d="M 118 56 Q 116 54 115 52" stroke="#2d2020" strokeWidth="1" fill="none" />
      <path d="M 128 56 Q 130 54 131 52" stroke="#2d2020" strokeWidth="1" fill="none" />
      <path d="M 152 56 Q 150 54 149 52" stroke="#2d2020" strokeWidth="1" fill="none" />
      <path d="M 162 56 Q 164 54 165 52" stroke="#2d2020" strokeWidth="1" fill="none" />

      {/* Nose */}
      <path d="M 140 65 Q 138 68 140 70" stroke="#e8a996" strokeWidth="1.5" fill="none" strokeLinecap="round" />

      {/* Lips - pink/coral */}
      <path d="M 130 76 Q 140 80 150 76" stroke="#d87b85" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 130 76 Q 140 78 150 76" stroke="#f0a0a8" strokeWidth="1.5" fill="none" strokeLinecap="round" />

      {/* Neck */}
      <rect x="122" y="98" width="36" height="28" fill="url(#femaleSkin)" rx="7" />

      {/* Upper body (scaled by chest/waist + height) */}
      <g transform={upperTransform}>
        {/* Shoulders and arms with dress straps */}
        <g filter="url(#shadow3D)">
          {/* Arms */}
          <ellipse cx="75" cy="170" rx="14" ry="65" fill="url(#femaleSkin)" transform="rotate(-8 75 170)" />
          <ellipse cx="205" cy="170" rx="14" ry="65" fill="url(#femaleSkin)" transform="rotate(8 205 170)" />

          {/* Forearms */}
          <ellipse cx="70" cy="240" rx="11" ry="48" fill="url(#femaleSkin)" transform="rotate(-5 70 240)" />
          <ellipse cx="210" cy="240" rx="11" ry="48" fill="url(#femaleSkin)" transform="rotate(5 210 240)" />
        </g>

        {/* Elegant ruffled dress */}
        <g filter="url(#shadow3D)">
          {/* Bodice - sweetheart neckline */}
          <path d="M 88 130 Q 85 135 85 145 L 82 185 Q 85 190 92 190 L 188 190 Q 195 190 198 185 L 195 145 Q 195 135 192 130 Q 185 125 170 123 L 165 128 Q 160 132 140 132 Q 120 132 115 128 L 110 123 Q 95 125 88 130 Z"
            fill="url(#blueDress)" />

          {/* Dress decorative top */}
          <path d="M 110 125 Q 115 130 140 130 Q 165 130 170 125" stroke="#7a95c2" strokeWidth="2" fill="none" />

          {/* Waist belt */}
          <rect x="85" y="187" width="110" height="10" fill="#8ba5c9" rx="2" opacity="0.9" />
          <circle cx="140" cy="192" r="4" fill="#6b8ab8" />

          {/* First ruffle layer */}
          <path d="M 88 197 Q 88 205 95 215 Q 105 225 115 222 Q 128 219 140 222 Q 152 219 165 222 Q 175 225 185 215 Q 192 205 192 197 Z"
            fill="url(#blueDress)" opacity="0.95" />

          {/* Second ruffle layer */}
          <path d="M 92 215 Q 92 225 98 237 Q 108 248 118 244 Q 130 240 140 244 Q 150 240 162 244 Q 172 248 182 237 Q 188 225 188 215 Z"
            fill="url(#blueDress)" opacity="0.9" />

          {/* Third ruffle layer - shorter dress */}
          <path d="M 96 237 Q 93 248 100 262 Q 110 275 120 270 Q 130 266 140 270 Q 150 266 160 270 Q 170 275 180 262 Q 187 248 184 237 Z"
            fill="url(#blueDress)" opacity="0.85" />

          {/* Dress hem highlight */}
          <ellipse cx="140" cy="270" rx="50" ry="10" fill="url(#blueDress)" opacity="0.6" />

          {/* Ruffle details - decorative lines */}
          <path d="M 100 210 Q 110 212 120 210" stroke="#6b8ab8" strokeWidth="1" fill="none" opacity="0.6" />
          <path d="M 160 210 Q 170 212 180 210" stroke="#6b8ab8" strokeWidth="1" fill="none" opacity="0.6" />
        </g>
      </g>

      {/* Lower body (scaled by hips + height) */}
      <g transform={lowerTransform}>
        {/* Legs */}
        <g filter="url(#shadow3D)">
          <rect x="110" y="273" width="28" height="105" fill="url(#femaleSkin)" rx="7" />
          <rect x="142" y="273" width="28" height="105" fill="url(#femaleSkin)" rx="7" />
        </g>

        {/* Black combat boots */}
        <g filter="url(#shadow3D)">
          {/* Left boot */}
          <rect x="105" y="378" width="34" height="65" fill="url(#blackBoots)" rx="5" />
          <ellipse cx="122" cy="380" rx="18" ry="8" fill="url(#blackBoots)" />

          {/* Right boot */}
          <rect x="141" y="378" width="34" height="65" fill="url(#blackBoots)" rx="5" />
          <ellipse cx="158" cy="380" rx="18" ry="8" fill="url(#blackBoots)" />

          {/* Boot soles */}
          <ellipse cx="122" cy="448" rx="20" ry="11" fill="#0a0a0a" />
          <ellipse cx="158" cy="448" rx="20" ry="11" fill="#0a0a0a" />

          {/* Boot details - studs/buckles */}
          <g opacity="0.6">
            <circle cx="115" cy="395" r="2" fill="#5a5a5a" />
            <circle cx="115" cy="410" r="2" fill="#5a5a5a" />
            <circle cx="115" cy="425" r="2" fill="#5a5a5a" />

            <circle cx="151" cy="395" r="2" fill="#5a5a5a" />
            <circle cx="151" cy="410" r="2" fill="#5a5a5a" />
            <circle cx="151" cy="425" r="2" fill="#5a5a5a" />
          </g>

          {/* Boot highlights */}
          <ellipse cx="118" cy="400" rx="3" ry="7" fill="#3a3a3a" opacity="0.7" />
          <ellipse cx="154" cy="400" rx="3" ry="7" fill="#3a3a3a" opacity="0.7" />
        </g>
      </g>
    </svg>
  );

  if (use3D && !hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Loading 3D avatar...</p>
            </div>
          </div>
        )}

        <div ref={containerRef} style={{ width: '280px', height: '500px' }} />
      </div>
    );
  }

  return renderSVG();
}
