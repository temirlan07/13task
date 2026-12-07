import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';

interface ProductViewer3DProps {
  objPath: string;
  mtlPath?: string;
  accentColor: string;
  autoRotate: boolean;
}

export const ProductViewer3D: React.FC<ProductViewer3DProps> = ({
  objPath,
  mtlPath,
  accentColor,
  autoRotate,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Сцена
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f4f2ed');

    // 2. Перспективная камера
    const width = container.clientWidth;
    const height = container.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(2.4, 1.8, 2.8);

    // 3. Рендерер
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 4. Освещение (чтобы модель не была чёрной и давала объём)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
    dirLight.position.set(5, 8, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xfff5e4, 0.6);
    fillLight.position.set(-5, 3, -5);
    scene.add(fillLight);

    // Подиум-тень под объектом
    const grid = new THREE.GridHelper(6, 20, 0xd8d3c8, 0xe6e2d8);
    grid.position.y = -0.85;
    scene.add(grid);

    // 5. Управление мышкой (OrbitControls)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.2;
    controls.maxDistance = 8;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.5;
    controlsRef.current = controls;

    // Функция нормализации размера и центрирования любой модели
    const setupLoadedObject = (object: THREE.Group) => {
      const box = new THREE.Box3().setFromObject(object);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.7 / maxDim;

      object.scale.setScalar(scale);
      object.position.sub(center.multiplyScalar(scale));

      object.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          // Если у модели не подгрузился материал, ставим базовый матовый
          if (!child.material) {
            child.material = new THREE.MeshStandardMaterial({
              color: accentColor,
              roughness: 0.55,
              metalness: 0.1,
            });
          }
        }
      });

      modelRef.current = object;
      scene.add(object);
      setLoading(false);
    };

    // 6. Загрузка MTL и OBJ из public/
    const loadModel = () => {
      const objLoader = new OBJLoader();

      if (mtlPath) {
        const mtlLoader = new MTLLoader();
        const baseDir = mtlPath.substring(0, mtlPath.lastIndexOf('/') + 1);
        const fileName = mtlPath.substring(mtlPath.lastIndexOf('/') + 1);
        mtlLoader.setPath(baseDir);

        mtlLoader.load(
          fileName,
          (materials) => {
            materials.preload();
            objLoader.setMaterials(materials);
            objLoader.load(
              objPath,
              setupLoadedObject,
              undefined,
              () => {
                setError('Не удалось загрузить файл .obj');
                setLoading(false);
              }
            );
          },
          undefined,
          () => {
            // Если .mtl не найден, грузим только .obj
            objLoader.load(
              objPath,
              setupLoadedObject,
              undefined,
              () => {
                setError('Не удалось загрузить 3D-модель из public/models/');
                setLoading(false);
              }
            );
          }
        );
      } else {
        objLoader.load(
          objPath,
          setupLoadedObject,
          undefined,
          () => {
            setError('Не удалось загрузить 3D-модель из public/models/');
            setLoading(false);
          }
        );
      }
    };

    loadModel();

    // 7. Анимационный цикл
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 8. Адаптация при изменении размера окна
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [objPath, mtlPath]);

  // Переключение авто-вращения без перезагрузки модели
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Смена оттенка тонировки материала
  useEffect(() => {
    if (!modelRef.current) return;
    modelRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        materials.forEach((mat) => {
          if ('color' in mat && mat.color instanceof THREE.Color) {
            mat.color.set(accentColor);
          }
        });
      }
    });
  }, [accentColor]);

  return (
    <div className="canvas-wrapper">
      <div ref={containerRef} className="three-canvas-container" />
      {loading && <div className="canvas-overlay">Загрузка 3D-модели...</div>}
      {error && <div className="canvas-overlay error">{error}</div>}
      <div className="canvas-hint">
        ЛКМ — вращать • Колёсико — масштаб • ПКМ — перемещать
      </div>
    </div>
  );
};