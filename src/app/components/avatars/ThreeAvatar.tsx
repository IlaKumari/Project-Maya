import React, { Suspense, useEffect } from 'react';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Environment, ContactShadows, useProgress } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import * as THREE from 'three';

type ThreeAvatarProps = {
  modelPath: string;
  height?: string;
  autoRotate?: boolean;
  scale?: {
    sx: number;
    sy: number;
    sz: number;
  };
};

function LoaderHtml() {
  const { progress } = useProgress();
  return <Html center>{Math.round(progress)}%</Html>;
}

function Model({ url, scale }: { url: string; scale: { sx: number; sy: number; sz: number } }) {
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    try {
      // When glTF references relative textures, set the resource path to the folder in public
      // @ts-ignore
      loader.setResourcePath('/realistic_female/');
    } catch (e) {
      // ignore
    }
  });

  useEffect(() => {
    if (!gltf || !gltf.scene) return;
    const scene = gltf.scene;

    // Apply non-uniform scaling from measurements before fitting to view
    scene.scale.set(scale.sx, scale.sy, scale.sz);

    // Compute bounding box and scale the model to fit the view nicely
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());

    const maxDim = Math.max(size.x, size.y, size.z);
    const desiredSize = 1.6; // units in world space to fit the avatar comfortably
    const fitScale = desiredSize / maxDim;
    scene.scale.multiplyScalar(fitScale);

    // Recompute center after scale
    const boxScaled = new THREE.Box3().setFromObject(scene);
    const newCenter = boxScaled.getCenter(new THREE.Vector3());
    scene.position.x -= newCenter.x;
    scene.position.y -= newCenter.y;
    scene.position.z -= newCenter.z;

    // Lift model so feet sit near y=0
    boxScaled.setFromObject(scene);
    scene.position.y -= boxScaled.min.y;
  }, [gltf, scale]);

  return <primitive object={(gltf as any).scene} dispose={null} />;
}

export function ThreeAvatar({ modelPath, height = '500px', autoRotate = true, scale = { sx: 1, sy: 1, sz: 1 } }: ThreeAvatarProps) {
  return (
    <div style={{ width: '100%', height, touchAction: 'none' }}>
      <Canvas
        camera={{ position: [0, 1.6, 2.6], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 7]} intensity={1.2} castShadow />
        <Suspense fallback={<LoaderHtml />}>
          <Environment preset="studio" />
          <Model url={modelPath} scale={scale} />
        </Suspense>

        <ContactShadows position={[0, -0.01, 0]} opacity={0.6} scale={2} blur={2.5} far={1.5} />

        <OrbitControls autoRotate={autoRotate} enablePan={false} minPolarAngle={0} maxPolarAngle={Math.PI / 2.1} />
      </Canvas>
    </div>
  );
}

export default ThreeAvatar;
