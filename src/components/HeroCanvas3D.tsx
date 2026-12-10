'use client';

import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type HeroFocusMode = 'all' | 'console' | 'controller';

function buildFuturisticConsole(): THREE.Group {
  const consoleGroup = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#131624'),
    metalness: 0.78,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const facePlateMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e2e8f0'),
    metalness: 0.35,
    roughness: 0.14,
    clearcoat: 0.9,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22d3ee'),
    emissive: new THREE.Color('#06b6d4'),
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });

  const purpleGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a855f7'),
    emissive: new THREE.Color('#7c3aed'),
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.55, 1.35), shellMat);
  consoleGroup.add(core);

  const leftFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 1.48), facePlateMat);
  leftFin.position.set(-0.52, 0.05, 0);
  leftFin.rotation.z = 0.045;
  consoleGroup.add(leftFin);

  const rightFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.75, 1.48), facePlateMat);
  rightFin.position.set(0.52, 0.05, 0);
  rightFin.rotation.z = -0.045;
  consoleGroup.add(rightFin);

  const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.35, 0.04), cyanGlowMat);
  leftStrip.position.set(-0.44, 0.04, 0.68);
  consoleGroup.add(leftStrip);

  const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.35, 0.04), purpleGlowMat);
  rightStrip.position.set(0.44, 0.04, 0.68);
  consoleGroup.add(rightStrip);

  const powerBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.05), cyanGlowMat);
  powerBar.position.set(0, 0.45, 0.68);
  consoleGroup.add(powerBar);

  // Heavy weighted magnetic plinth
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.12, 48), shellMat);
  baseRing.position.set(0, -1.52, 0);
  consoleGroup.add(baseRing);

  const baseGlow = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.022, 16, 64), cyanGlowMat);
  baseGlow.rotation.x = Math.PI / 2;
  baseGlow.position.set(0, -1.46, 0);
  consoleGroup.add(baseGlow);

  return consoleGroup;
}

function buildGamingController(): THREE.Group {
  const ctrl = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#181b2c'),
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 0.9,
  });

  const gripMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0f111a'),
    metalness: 0.4,
    roughness: 0.45,
  });

  const neonBlue = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#38bdf8'),
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 2.0,
  });

  const neonMagenta = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f472b6'),
    emissive: new THREE.Color('#db2777'),
    emissiveIntensity: 1.8,
  });

  const neonPurple = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a78bfa'),
    emissive: new THREE.Color('#7c3aed'),
    emissiveIntensity: 1.8,
  });

  const neonLime = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4ade80'),
    emissive: new THREE.Color('#16a34a'),
    emissiveIntensity: 1.8,
  });

  const center = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.28), bodyMat);
  ctrl.add(center);

  const leftGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 8, 16), gripMat);
  leftGrip.position.set(-0.56, -0.28, 0.04);
  leftGrip.rotation.z = 0.28;
  leftGrip.rotation.x = 0.18;
  ctrl.add(leftGrip);

  const rightGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.52, 8, 16), gripMat);
  rightGrip.position.set(0.56, -0.28, 0.04);
  rightGrip.rotation.z = -0.28;
  rightGrip.rotation.x = 0.18;
  ctrl.add(rightGrip);

  const touchpad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.04), bodyMat);
  touchpad.position.set(0, 0.12, 0.15);
  ctrl.add(touchpad);

  const lightbar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.05), neonBlue);
  lightbar.position.set(0, 0.24, 0.15);
  ctrl.add(lightbar);

  for (const sx of [-0.24, 0.24]) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 24), gripMat);
    stick.rotation.x = Math.PI / 2;
    stick.position.set(sx, -0.1, 0.18);
    ctrl.add(stick);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 12, 32), neonPurple);
    ring.position.set(sx, -0.1, 0.22);
    ctrl.add(ring);
  }

  const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.05), neonBlue);
  dpadH.position.set(-0.4, 0.06, 0.16);
  ctrl.add(dpadH);
  const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.05), neonBlue);
  dpadV.position.set(-0.4, 0.06, 0.16);
  ctrl.add(dpadV);

  const btnOffsets: Array<[number, number, THREE.Material]> = [
    [0.4, 0.14, neonLime],
    [0.4, -0.02, neonBlue],
    [0.32, 0.06, neonPurple],
    [0.48, 0.06, neonMagenta],
  ];
  for (const [bx, by, mat] of btnOffsets) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 16), mat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, by, 0.16);
    ctrl.add(btn);
  }

  return ctrl;
}

export function HeroCanvas3D({ focusMode = 'all' }: { focusMode?: HeroFocusMode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HeroFocusMode>(focusMode);
  const prefersReduced = Boolean(useReducedMotion());

  useEffect(() => {
    focusRef.current = focusMode;
  }, [focusMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animationFrameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;

    try {
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 560;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x050507, 0.055);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0.35, 6.4);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      roomEnv.dispose();

      scene.add(new THREE.AmbientLight(0x1e1b4b, 0.5));

      const keyLight = new THREE.DirectionalLight(0xe0e7ff, 2.4);
      keyLight.position.set(4, 6, 5);
      scene.add(keyLight);

      const purpleLight = new THREE.PointLight(0x8b5cf6, 8.0, 18);
      purpleLight.position.set(-3.5, 1.5, 2.5);
      scene.add(purpleLight);

      const cyanLight = new THREE.PointLight(0x22d3ee, 7.0, 18);
      cyanLight.position.set(3.5, -1.5, 3);
      scene.add(cyanLight);

      const magentaRim = new THREE.PointLight(0xec4899, 5.5, 15);
      magentaRim.position.set(0, 3.5, -3);
      scene.add(magentaRim);

      const rigGroup = new THREE.Group();
      scene.add(rigGroup);

      // Grounded Cyber Stage Pedestal (gives physical weight and gravity)
      const stageGroup = new THREE.Group();
      stageGroup.position.set(0, -1.78, 0);
      rigGroup.add(stageGroup);

      const stageDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 3.0, 0.12, 64),
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#090b12'),
          metalness: 0.85,
          roughness: 0.12,
          clearcoat: 1.0,
        })
      );
      stageGroup.add(stageDisc);

      const stageOuterRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.82, 0.022, 16, 96),
        new THREE.MeshStandardMaterial({
          color: 0x5e6ad2,
          emissive: 0x4f46e5,
          emissiveIntensity: 1.8,
        })
      );
      stageOuterRing.rotation.x = Math.PI / 2;
      stageOuterRing.position.y = 0.06;
      stageGroup.add(stageOuterRing);

      const stageInnerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.015, 16, 80),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 1.6,
        })
      );
      stageInnerRing.rotation.x = Math.PI / 2;
      stageInnerRing.position.y = 0.065;
      stageGroup.add(stageInnerRing);

      // 1. Futuristic Gaming Console
      const consoleObj = buildFuturisticConsole();
      consoleObj.position.set(0.6, 0.12, -0.3);
      consoleObj.rotation.set(0.08, -0.45, -0.04);
      rigGroup.add(consoleObj);

      // 2. Cinematic 3D Gaming Controller
      const controllerObj = buildGamingController();
      controllerObj.position.set(-1.15, -0.45, 1.15);
      controllerObj.rotation.set(-0.22, 0.42, 0.1);
      controllerObj.scale.setScalar(1.05);
      rigGroup.add(controllerObj);

      // 3. Floating RGB Geometric Objects
      const rgbGeos: Array<{ mesh: THREE.Mesh; basePos: [number, number, number]; speed: number }> = [];
      const geoConfigs: Array<{
        geo: THREE.BufferGeometry;
        color: number;
        pos: [number, number, number];
        speed: number;
      }> = [
        { geo: new THREE.OctahedronGeometry(0.26, 0), color: 0x22d3ee, pos: [-2.05, 1.3, -0.5], speed: 0.9 },
        { geo: new THREE.IcosahedronGeometry(0.22, 0), color: 0xa855f7, pos: [2.2, 1.4, -0.7], speed: 1.1 },
        { geo: new THREE.TetrahedronGeometry(0.24, 0), color: 0xec4899, pos: [2.0, -1.0, 0.6], speed: 0.8 },
        { geo: new THREE.TorusGeometry(0.3, 0.036, 16, 48), color: 0x38bdf8, pos: [-1.8, -1.1, -0.3], speed: 1.2 },
      ];

      for (const cfg of geoConfigs) {
        const mat = new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 1.1,
          wireframe: true,
        });
        const mesh = new THREE.Mesh(cfg.geo, mat);
        mesh.position.set(...cfg.pos);
        rigGroup.add(mesh);
        rgbGeos.push({ mesh, basePos: cfg.pos, speed: cfg.speed });
      }

      // 4. Neon Light Trails
      const trailCurve1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.0, -1.1),
        new THREE.Vector3(-1.1, 1.4, 0.4),
        new THREE.Vector3(1.1, 1.65, -0.5),
        new THREE.Vector3(2.7, -0.5, -0.9),
      ]);
      const trailGeo1 = new THREE.TubeGeometry(trailCurve1, 80, 0.02, 8, false);
      const trailMat1 = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 2.0,
        transparent: true,
        opacity: 0.75,
      });
      rigGroup.add(new THREE.Mesh(trailGeo1, trailMat1));

      const trailCurve2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.4, 1.0, -0.8),
        new THREE.Vector3(-0.6, -1.35, 0.8),
        new THREE.Vector3(1.5, -1.0, 0.2),
        new THREE.Vector3(2.5, 1.15, -1.0),
      ]);
      const trailGeo2 = new THREE.TubeGeometry(trailCurve2, 80, 0.016, 8, false);
      const trailMat2 = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.9,
        transparent: true,
        opacity: 0.65,
      });
      rigGroup.add(new THREE.Mesh(trailGeo2, trailMat2));

      // 5. Particle Effects
      const particleCount = 140;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const palette = [new THREE.Color(0x22d3ee), new THREE.Color(0xa855f7), new THREE.Color(0xec4899)];

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 9;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
        const c = palette[i % palette.length];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const particleMat = new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      // Interactive Pointer + Drag-to-Orbit state
      const pointer = { x: 0, y: 0 };
      let isDragging = false;
      let dragStartX = 0;
      let dragRotOffset = 0;

      const handlePointerDown = (e: PointerEvent) => {
        isDragging = true;
        dragStartX = e.clientX;
      };
      const handlePointerUp = () => {
        isDragging = false;
      };
      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        if (isDragging) {
          dragRotOffset += (e.clientX - dragStartX) * 0.008;
          dragStartX = e.clientX;
        }
      };

      container.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const updateFraming = (w: number, h: number) => {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h);
        const isWide = w / h > 1.25;
        rigGroup.position.x = isWide ? 1.85 : 0;
        rigGroup.position.y = isWide ? 0.35 : -0.15;
        rigGroup.scale.setScalar(isWide ? 0.76 : 0.58);
      };
      updateFraming(width, height);

      const resizeObserver = new ResizeObserver(() => {
        if (!container || !renderer) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w === 0 || h === 0) return;
        updateFraming(w, h);
      });
      resizeObserver.observe(container);

      const startTime = performance.now();
      const animate = () => {
        animationFrameId = requestAnimationFrame(animate);
        const t = (performance.now() - startTime) / 1000;
        const mode = focusRef.current;

        if (!prefersReduced) {
          const targetRotX = -pointer.y * 0.14;
          const targetRotY = pointer.x * 0.25 + dragRotOffset;
          rigGroup.rotation.x += (targetRotX - rigGroup.rotation.x) * 0.06;
          rigGroup.rotation.y += (targetRotY - rigGroup.rotation.y) * 0.06;

          // Focus mode transitions
          const consoleTargetScale = mode === 'controller' ? 0.72 : mode === 'console' ? 1.18 : 1.0;
          const ctrlTargetScale = mode === 'console' ? 0.72 : mode === 'controller' ? 1.35 : 1.05;
          consoleObj.scale.lerp(new THREE.Vector3(consoleTargetScale, consoleTargetScale, consoleTargetScale), 0.08);
          controllerObj.scale.lerp(new THREE.Vector3(ctrlTargetScale, ctrlTargetScale, ctrlTargetScale), 0.08);

          consoleObj.position.y = 0.12 + Math.sin(t * 1.1) * 0.06;
          consoleObj.rotation.y = -0.45 + Math.sin(t * 0.45) * 0.16;

          controllerObj.position.y = -0.45 + Math.cos(t * 1.4) * 0.09;
          controllerObj.rotation.z = 0.1 + Math.sin(t * 0.8) * 0.07;
          controllerObj.rotation.y = 0.42 + Math.cos(t * 0.5) * 0.15;

          for (const item of rgbGeos) {
            item.mesh.rotation.x = t * 0.5 * item.speed;
            item.mesh.rotation.y = t * 0.7 * item.speed;
            item.mesh.position.y = item.basePos[1] + Math.sin(t * item.speed) * 0.14;
          }

          particles.rotation.y = t * 0.04;
        }

        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(animationFrameId);
        container.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointermove', handlePointerMove);
        resizeObserver.disconnect();
        trailGeo1.dispose();
        trailMat1.dispose();
        trailGeo2.dispose();
        trailMat2.dispose();
        particleGeo.dispose();
        particleMat.dispose();
        envRenderTarget?.dispose();
        pmremGenerator?.dispose();
        renderer?.dispose();
        if (container) container.innerHTML = '';
      };
    } catch {
      // Fallback
    }
  }, [prefersReduced]);

  return (
    <div className="relative h-full w-full cursor-grab active:cursor-grabbing">
      <div
        className="pointer-events-none absolute inset-0 opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 65% 50%, rgba(139, 92, 246, 0.28), rgba(34, 211, 238, 0.14) 40%, rgba(5, 5, 7, 0) 72%)',
        }}
      />
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
