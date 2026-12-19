import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ExperienceStep } from '../../types/birthday';
import {
  createBirthdayCakeGroup,
  createGiftBoxGroup,
  createGlowSpriteTexture,
  createRosePetalField,
  createRoyalHeartGroup,
  createStarfield,
} from './proceduralModels';

interface RoyalSceneCanvasProps {
  step: ExperienceStep;
  giftOpened: boolean;
  wishMade: boolean;
  celebrationPulse: number;
  isAdminRoute?: boolean;
}

// Pre-allocated math helpers (Zero GC in render loop)
const _dummy = new THREE.Object3D();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0, 0);
const _bgColorTarget = new THREE.Color();

interface FireworkBurst {
  points: THREE.Points;
  vel: Float32Array;
  age: number;
  maxAge: number;
}

const STEP_BG_COLORS: Record<ExperienceStep, number> = {
  opening: 0xfae6ee,
  intro: 0xf7dae6,
  exp01: 0xf6d3e1,
  exp02: 0xfae3ec,
  exp03: 0xf5d0df,
  exp04: 0xfce7ef,
  exp05: 0xf8dce7,
  exp06: 0xf6d4e2,
  exp07: 0xf4ccdc,
  voicenote: 0xf9dde8,
  rating: 0xfce5ee,
};

export function RoyalSceneCanvas({
  step,
  giftOpened,
  wishMade,
  celebrationPulse,
  isAdminRoute = false,
}: RoyalSceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    step,
    giftOpened,
    wishMade,
    celebrationPulse,
    isAdminRoute,
    lastPulse: celebrationPulse,
    lastWish: wishMade,
  });

  stateRef.current.step = step;
  stateRef.current.giftOpened = giftOpened;
  stateRef.current.wishMade = wishMade;
  stateRef.current.celebrationPulse = celebrationPulse;
  stateRef.current.isAdminRoute = isAdminRoute;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL via GPU renderer string (strictly for rendering cost)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfae6ee);
    scene.fog = new THREE.FogExp2(0xfae6ee, 0.024);

    // Mandatory studio environment reflections (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 0.6, 8.8);

    // Warm / Soft Rose 3-point luxury lighting rig
    const hemiLight = new THREE.HemisphereLight(0xfff7fa, 0xe8b5c8, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1eb, 1.95);
    keyLight.position.set(5.5, 8.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf06595, 1.05);
    rimLight.position.set(-5.0, 4.0, -5.5);
    scene.add(rimLight);

    // Ambient atmosphere
    const stars = createStarfield();
    scene.add(stars);

    const petalField = createRosePetalField(isSoftwareGl ? 48 : 80);
    scene.add(petalField.mesh);

    // Hero 3D Assemblies
    const heartRig = createRoyalHeartGroup(isSoftwareGl);
    scene.add(heartRig.group);

    const cakeRig = createBirthdayCakeGroup(isSoftwareGl);
    cakeRig.group.visible = false;
    scene.add(cakeRig.group);

    const giftRig = createGiftBoxGroup(isSoftwareGl);
    giftRig.group.visible = false;
    scene.add(giftRig.group);

    // Fireworks pool for Experience 07 & Rating celebration
    const fireworksGroup = new THREE.Group();
    scene.add(fireworksGroup);
    const activeBursts: FireworkBurst[] = [];
    const sparkSprite = createGlowSpriteTexture();
    const fireworkPalette = [
      new THREE.Color(0xd43d75),
      new THREE.Color(0xa82558),
      new THREE.Color(0xe69a4e),
      new THREE.Color(0xf272a2),
      new THREE.Color(0xffffff),
    ];

    function spawnFireworkBurst(ox: number, oy: number, oz: number) {
      const count = 90;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const vel = new Float32Array(count * 3);
      const primary = fireworkPalette[Math.floor(Math.random() * fireworkPalette.length)];
      const secondary = fireworkPalette[Math.floor(Math.random() * fireworkPalette.length)];

      for (let i = 0; i < count; i++) {
        pos[i * 3] = ox;
        pos[i * 3 + 1] = oy;
        pos[i * 3 + 2] = oz;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 1.8 + Math.random() * 2.8;
        vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        vel[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
        vel[i * 3 + 2] = Math.cos(phi) * speed * 0.6;
        const c = i % 3 === 0 ? secondary : primary;
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        size: 0.3,
        map: sparkSprite,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        blending: THREE.NormalBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(geo, mat);
      fireworksGroup.add(points);
      activeBursts.push({
        points,
        vel,
        age: 0,
        maxAge: 2.2 + Math.random() * 0.9,
      });
    }

    function triggerWishParticles() {
      const posAttr = cakeRig.wishBurstPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const origin = cakeRig.flames[i % cakeRig.flames.length].origin;
        posAttr.setXYZ(i, origin.x, origin.y, origin.z);
        const angle = Math.random() * Math.PI * 2;
        const spread = 0.5 + Math.random() * 2.2;
        cakeRig.wishBurstVelocities[i * 3] = Math.cos(angle) * spread;
        cakeRig.wishBurstVelocities[i * 3 + 1] = 1.4 + Math.random() * 2.8;
        cakeRig.wishBurstVelocities[i * 3 + 2] = Math.sin(angle) * spread;
      }
      posAttr.needsUpdate = true;
      cakeRig.wishBurstAlpha = 1;
    }

    // Gentle pointer parallax
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Respect prefers-reduced-motion gracefully across all browsers
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let fireworkTimer = 0.4;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext | null;
        if (!gl || typeof gl.fenceSync !== 'function' || typeof gl.getSyncParameter !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += prefersReduced ? dt * 0.2 : dt;

      const s = stateRef.current;

      // Trigger wish particle burst when wish transitions false -> true
      if (s.wishMade && !s.lastWish) {
        triggerWishParticles();
      }
      s.lastWish = s.wishMade;

      // Trigger celebration burst on click pulse
      if (s.celebrationPulse !== s.lastPulse) {
        s.lastPulse = s.celebrationPulse;
        spawnFireworkBurst(-2.2, 2.2, -3);
        spawnFireworkBurst(2.4, 2.6, -4);
        spawnFireworkBurst(0, 3.0, -3.5);
      }

      // Smooth pointer parallax
      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.tx, 3.5, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.ty, 3.5, dt);

      // Smooth background & fog transition
      const bgHex = s.isAdminRoute ? 0xf8e6ed : STEP_BG_COLORS[s.step];
      _bgColorTarget.setHex(bgHex);
      (scene.background as THREE.Color).lerp(_bgColorTarget, Math.min(1, dt * 2.4));
      (scene.fog as THREE.FogExp2).color.copy(scene.background as THREE.Color);

      // Visibility & choreography per step
      const showHeart =
        s.isAdminRoute ||
        s.step === 'opening' ||
        s.step === 'exp01' ||
        s.step === 'exp07' ||
        s.step === 'voicenote' ||
        s.step === 'rating';
      const showCake = s.step === 'intro' || s.step === 'exp06';
      const showGift = s.step === 'exp03';

      heartRig.group.visible = showHeart;
      cakeRig.group.visible = showCake;
      giftRig.group.visible = showGift;

      const isMobile = (container.clientWidth || window.innerWidth) < 768;

      if (s.isAdminRoute) {
        _targetCam.set(0, 0.5, 11.5);
        _targetLook.set(0, 0, 0);
        heartRig.group.scale.setScalar(THREE.MathUtils.damp(heartRig.group.scale.x, 0.45, 3, dt));
        heartRig.group.position.set(4.5, 1.5, -5);
      } else if (s.step === 'opening') {
        _targetCam.set(pointer.x * 0.6, 0.35 - pointer.y * 0.35, isMobile ? 10.6 : 8.4);
        _targetLook.set(0, 0.1, 0);
        heartRig.group.position.set(
          THREE.MathUtils.damp(heartRig.group.position.x, 0, 3, dt),
          THREE.MathUtils.damp(heartRig.group.position.y, isMobile ? 1.05 : 0.25, 3, dt),
          THREE.MathUtils.damp(heartRig.group.position.z, -1.6, 3, dt)
        );
        heartRig.group.scale.setScalar(
          THREE.MathUtils.damp(heartRig.group.scale.x, isMobile ? 0.72 : 1.05, 3, dt)
        );
      } else if (s.step === 'intro') {
        _targetCam.set(pointer.x * 0.55, 1.45 - pointer.y * 0.25, isMobile ? 10.4 : 8.4);
        _targetLook.set(isMobile ? 0 : -1.1, 0.2, 0);
        cakeRig.group.position.x = THREE.MathUtils.damp(
          cakeRig.group.position.x,
          isMobile ? 0 : 1.85,
          3.2,
          dt
        );
        cakeRig.group.position.y = THREE.MathUtils.damp(
          cakeRig.group.position.y,
          isMobile ? -2.65 : -2.05,
          3.2,
          dt
        );
        cakeRig.group.scale.setScalar(
          THREE.MathUtils.damp(cakeRig.group.scale.x, isMobile ? 0.72 : 1.0, 3.2, dt)
        );
      } else if (s.step === 'exp01') {
        _targetCam.set(pointer.x * 0.85, 0.45 - pointer.y * 0.4, isMobile ? 10.2 : 7.6);
        _targetLook.set(isMobile ? 0 : -0.6, 0.1, 0);
        heartRig.group.position.set(
          THREE.MathUtils.damp(heartRig.group.position.x, isMobile ? 0 : 1.9, 3, dt),
          THREE.MathUtils.damp(heartRig.group.position.y, isMobile ? 1.1 : 0.15, 3, dt),
          THREE.MathUtils.damp(heartRig.group.position.z, -0.5, 3, dt)
        );
        heartRig.group.scale.setScalar(
          THREE.MathUtils.damp(heartRig.group.scale.x, isMobile ? 0.75 : 1.12, 3, dt)
        );
      } else if (s.step === 'exp03') {
        _targetCam.set(pointer.x * 0.7, 1.3 - pointer.y * 0.3, isMobile ? 9.8 : 7.6);
        _targetLook.set(0, 0.25, 0);
        giftRig.group.position.y = THREE.MathUtils.damp(
          giftRig.group.position.y,
          isMobile ? -1.45 : -1.15,
          3,
          dt
        );
        giftRig.group.scale.setScalar(
          THREE.MathUtils.damp(giftRig.group.scale.x, isMobile ? 0.78 : 0.96, 3, dt)
        );
      } else if (s.step === 'exp06') {
        _targetCam.set(pointer.x * 0.6, 1.65 - pointer.y * 0.3, isMobile ? 9.5 : 7.2);
        _targetLook.set(0, 0.3, 0);
        cakeRig.group.position.x = THREE.MathUtils.damp(cakeRig.group.position.x, 0, 3.2, dt);
        cakeRig.group.position.y = THREE.MathUtils.damp(
          cakeRig.group.position.y,
          isMobile ? -2.35 : -1.9,
          3.2,
          dt
        );
        cakeRig.group.scale.setScalar(
          THREE.MathUtils.damp(cakeRig.group.scale.x, isMobile ? 0.78 : 1.05, 3.2, dt)
        );
      } else if (s.step === 'exp07' || s.step === 'voicenote' || s.step === 'rating') {
        _targetCam.set(pointer.x * 0.65, 0.45 - pointer.y * 0.35, isMobile ? 11.2 : 9.2);
        _targetLook.set(0, 0.2, 0);
        heartRig.group.position.set(
          THREE.MathUtils.damp(heartRig.group.position.x, 0, 3, dt),
          THREE.MathUtils.damp(
            heartRig.group.position.y,
            s.step === 'exp07' ? 1.45 : s.step === 'voicenote' ? 1.9 : 2.1,
            3,
            dt
          ),
          THREE.MathUtils.damp(heartRig.group.position.z, -2.5, 3, dt)
        );
        heartRig.group.scale.setScalar(
          THREE.MathUtils.damp(heartRig.group.scale.x, s.step === 'exp07' ? 0.95 : 0.78, 3, dt)
        );
      } else {
        _targetCam.set(pointer.x * 0.45, 0.3 - pointer.y * 0.25, 9.2);
        _targetLook.set(0, 0, 0);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, 3.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, 3.0, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, 3.0, dt);
      _currentLook.lerp(_targetLook, Math.min(1, dt * 3.0));
      camera.lookAt(_currentLook);

      // Animate Heart Rig
      if (heartRig.group.visible) {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(elapsed * 2.2)), 6) * 0.045;
        heartRig.core.scale.setScalar(beat * 1.02);
        heartRig.group.rotation.y = elapsed * 0.36;
        heartRig.group.rotation.z = Math.sin(elapsed * 0.6) * 0.05;
        heartRig.ringA.rotation.z = elapsed * 0.3;
        heartRig.ringB.rotation.z = -elapsed * 0.22;
        heartRig.orbiters.rotation.y = -elapsed * 0.42;
        heartRig.glowLight.intensity = 5.6 + Math.sin(elapsed * 2.2) * 1.1;
      }

      // Animate Cake Rig
      if (cakeRig.group.visible) {
        cakeRig.group.rotation.y = elapsed * 0.22;
        const candlesLit = s.step === 'intro' || !s.wishMade;
        for (const f of cakeRig.flames) {
          const target = candlesLit ? 1 : 0;
          f.baseScaleY = THREE.MathUtils.damp(f.baseScaleY, target, 4.5, dt);
          const flicker = 1 + Math.sin(elapsed * 14 + f.phase) * 0.14 + Math.cos(elapsed * 9 + f.phase) * 0.08;
          const sY = Math.max(0.001, f.baseScaleY * flicker);
          const sXZ = Math.max(0.001, f.baseScaleY * (0.94 + Math.sin(elapsed * 11 + f.phase) * 0.08));
          f.flameOuter.scale.set(sXZ, sY, sXZ);
          f.flameInner.scale.set(sXZ * 0.55, sY * 0.65, sXZ * 0.55);
          f.flameOuter.visible = f.baseScaleY > 0.02;
          f.flameInner.visible = f.baseScaleY > 0.02;
          f.flameOuter.rotation.z = Math.sin(elapsed * 7 + f.phase) * 0.08;
          f.light.intensity = f.baseScaleY * (1.8 + Math.sin(elapsed * 12 + f.phase) * 0.4);
        }

        if (cakeRig.wishBurstAlpha > 0.01) {
          cakeRig.wishBurstAlpha = Math.max(0, cakeRig.wishBurstAlpha - dt * 0.28);
          const mat = cakeRig.wishBurstPoints.material as THREE.PointsMaterial;
          mat.opacity = cakeRig.wishBurstAlpha;
          const posAttr = cakeRig.wishBurstPoints.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            let x = posAttr.getX(i) + cakeRig.wishBurstVelocities[i * 3] * dt;
            let y = posAttr.getY(i) + cakeRig.wishBurstVelocities[i * 3 + 1] * dt;
            let z = posAttr.getZ(i) + cakeRig.wishBurstVelocities[i * 3 + 2] * dt;
            cakeRig.wishBurstVelocities[i * 3 + 1] -= dt * 0.5;
            posAttr.setXYZ(i, x, y, z);
          }
          posAttr.needsUpdate = true;
        }
      }

      // Animate Gift Box Rig
      if (giftRig.group.visible) {
        const targetOpen = s.giftOpened ? 1 : 0;
        giftRig.openProgress = THREE.MathUtils.damp(giftRig.openProgress, targetOpen, 2.8, dt);
        const op = giftRig.openProgress;

        giftRig.group.rotation.y = s.giftOpened
          ? THREE.MathUtils.damp(giftRig.group.rotation.y, 0.22 + Math.sin(elapsed * 0.5) * 0.12, 2.5, dt)
          : elapsed * 0.35;

        giftRig.lidGroup.position.y = 1.98 + op * 1.48;
        giftRig.lidGroup.position.z = -op * 0.72;
        giftRig.lidGroup.rotation.x = -op * 0.62;
        giftRig.lidGroup.rotation.z = op * 0.12;

        giftRig.innerGlow.intensity = op * (9.5 + Math.sin(elapsed * 3.5) * 1.8);
        const orbMat = giftRig.innerOrb.material as THREE.MeshBasicMaterial;
        orbMat.opacity = op * 0.78;
        giftRig.innerOrb.scale.setScalar(0.6 + op * 1.35 + Math.sin(elapsed * 3) * 0.08);
        giftRig.innerOrb.position.y = 1.85 + op * 0.55;

        const bMat = giftRig.burstPoints.material as THREE.PointsMaterial;
        bMat.opacity = op > 0.04 ? Math.min(1, op * 1.15) : 0;
        if (op > 0.04) {
          const bPos = giftRig.burstPoints.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < bPos.count; i++) {
            let x = bPos.getX(i) + giftRig.burstVel[i * 3] * dt * 0.55;
            let y = bPos.getY(i) + giftRig.burstVel[i * 3 + 1] * dt * 0.55;
            let z = bPos.getZ(i) + giftRig.burstVel[i * 3 + 2] * dt * 0.55;
            if (y > 5.8) {
              x = (Math.random() - 0.5) * 1.1;
              y = 1.85;
              z = (Math.random() - 0.5) * 1.1;
            }
            bPos.setXYZ(i, x, y, z);
          }
          bPos.needsUpdate = true;
        }
      }

      // Ambient stars drift
      stars.rotation.y = elapsed * 0.018;
      stars.rotation.x = Math.sin(elapsed * 0.05) * 0.04;

      // Ambient floating rose petals
      const pCount = petalField.data.length;
      for (let i = 0; i < pCount; i++) {
        const p = petalField.data[i];
        p.x += (p.vx + Math.sin(elapsed * 0.8 + p.phase) * 0.22) * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        if (p.y < -7.5) {
          p.y = 7.5;
          p.x = (Math.random() - 0.5) * 20;
        }
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.rx, p.ry, p.rz);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalField.mesh.setMatrixAt(i, _dummy.matrix);
      }
      petalField.mesh.instanceMatrix.needsUpdate = true;

      // Finale fireworks
      if (s.step === 'exp07' && !s.isAdminRoute) {
        fireworkTimer -= dt;
        if (fireworkTimer <= 0) {
          fireworkTimer = 0.85 + Math.random() * 0.65;
          spawnFireworkBurst(
            (Math.random() - 0.5) * 8.5,
            1.4 + Math.random() * 3.0,
            -3.5 - Math.random() * 3.5
          );
        }
      }

      for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.age += dt;
        if (b.age >= b.maxAge) {
          fireworksGroup.remove(b.points);
          b.points.geometry.dispose();
          (b.points.material as THREE.Material).dispose();
          activeBursts.splice(i, 1);
          continue;
        }
        const progress = b.age / b.maxAge;
        const posAttr = b.points.geometry.attributes.position as THREE.BufferAttribute;
        for (let j = 0; j < posAttr.count; j++) {
          const vx = b.vel[j * 3] * (1 - dt * 0.65);
          const vy = b.vel[j * 3 + 1] * (1 - dt * 0.65) - dt * 1.15;
          const vz = b.vel[j * 3 + 2] * (1 - dt * 0.65);
          b.vel[j * 3] = vx;
          b.vel[j * 3 + 1] = vy;
          b.vel[j * 3 + 2] = vz;
          posAttr.setXYZ(
            j,
            posAttr.getX(j) + vx * dt,
            posAttr.getY(j) + vy * dt,
            posAttr.getZ(j) + vz * dt
          );
        }
        posAttr.needsUpdate = true;
        (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - progress * progress);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      for (const b of activeBursts) {
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
      }
      envTex.dispose();
      sparkSprite.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(232,111,150,0.22) 0%, rgba(251,235,240,0.95) 55%, #F5D5E2 100%)',
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 w-full h-full pointer-events-none"
    />
  );
}
