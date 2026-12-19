import * as THREE from 'three';

// Shared procedural soft-glow sprite texture (SRGBColorSpace, zero external 404s)
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.24, 'rgba(244, 116, 166, 0.96)');
  grad.addColorStop(0.56, 'rgba(212, 61, 117, 0.36)');
  grad.addColorStop(1, 'rgba(251, 233, 240, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sculpted heart Shape shared by hero heart and orbiting mini 3D hearts
function createHeartShape(scale = 1): THREE.Shape {
  const s = scale;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.85 * s);
  shape.bezierCurveTo(-0.1 * s, -0.78 * s, -1.05 * s, -0.15 * s, -1.05 * s, 0.42 * s);
  shape.bezierCurveTo(-1.05 * s, 0.95 * s, -0.45 * s, 1.15 * s, 0, 0.62 * s);
  shape.bezierCurveTo(0.45 * s, 1.15 * s, 1.05 * s, 0.95 * s, 1.05 * s, 0.42 * s);
  shape.bezierCurveTo(1.05 * s, -0.15 * s, 0.1 * s, -0.78 * s, 0, -0.85 * s);
  return shape;
}

// Subtle brushed champagne-gold procedural roughness map (linear space)
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#363636';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 34 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

// Subtle satin/fondant micro-texture for cake tiers and velvet gift box
function createVelvetNoiseTexture(baseHex: string, dotHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = dotHex;
  for (let i = 0; i < 4200; i++) {
    ctx.globalAlpha = Math.random() * 0.14;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface RoyalHeartRig {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  orbiters: THREE.Group;
  glowLight: THREE.PointLight;
}

export function createRoyalHeartGroup(isSoftwareGl: boolean): RoyalHeartRig {
  const group = new THREE.Group();
  const brushedMap = createBrushedMetalTexture();

  // Outer sculpted glossy ruby-rose crystal heart
  const outerGeo = new THREE.ExtrudeGeometry(createHeartShape(1.42), {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.36,
    bevelSize: 0.25,
    bevelSegments: isSoftwareGl ? 5 : 9,
    curveSegments: isSoftwareGl ? 24 : 38,
  });
  outerGeo.center();

  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0xd93872,
    emissive: 0x871744,
    emissiveIntensity: 0.28,
    roughness: 0.11,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffd2e2),
    transparent: true,
    opacity: 0.96,
  });
  const outerHeart = new THREE.Mesh(outerGeo, outerMat);
  outerHeart.castShadow = !isSoftwareGl;
  group.add(outerHeart);

  // Inner glowing pearl-pink heart core
  const coreGeo = new THREE.ExtrudeGeometry(createHeartShape(0.84), {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.16,
    bevelSegments: 4,
    curveSegments: 22,
  });
  coreGeo.center();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd6e6,
    emissive: 0xf46098,
    emissiveIntensity: 0.78,
    roughness: 0.18,
    metalness: 0.32,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  // Dual halo rings: champagne gold + berry rose
  const champagneMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6be9e,
    metalness: 0.92,
    roughness: 0.18,
    roughnessMap: brushedMap,
    clearcoat: 0.6,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.028, 16, 108), champagneMat);
  ringA.rotation.set(Math.PI * 0.42, 0.28, 0.1);
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.92, 0.02, 14, 108),
    new THREE.MeshPhysicalMaterial({
      color: 0xc93b72,
      emissive: 0x6b1438,
      emissiveIntensity: 0.22,
      metalness: 0.84,
      roughness: 0.22,
      clearcoat: 0.5,
    })
  );
  ringB.rotation.set(-Math.PI * 0.34, 0.58, -0.22);
  group.add(ringB);

  // Orbiting mini 3D extruded hearts + pearl beads for signature luxury charm
  const orbiters = new THREE.Group();
  const miniHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.14), {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  });
  miniHeartGeo.center();

  const miniHeartMat = new THREE.MeshPhysicalMaterial({
    color: 0xff8bb4,
    emissive: 0xb82e66,
    emissiveIntensity: 0.38,
    roughness: 0.16,
    metalness: 0.28,
    clearcoat: 0.9,
  });
  const pearlGeo = new THREE.SphereGeometry(0.068, 14, 14);
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f5,
    emissive: 0xf4c6d4,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.18,
    clearcoat: 0.95,
  });

  const orbCount = 10;
  for (let i = 0; i < orbCount; i++) {
    const angle = (i / orbCount) * Math.PI * 2;
    const isHeart = i % 2 === 0;
    const radius = isHeart ? 2.48 : 2.9;
    const node = new THREE.Mesh(
      isHeart ? miniHeartGeo : pearlGeo,
      isHeart ? miniHeartMat : pearlMat
    );
    node.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle * 2) * 0.38,
      Math.sin(angle) * radius
    );
    node.rotation.y = -angle + Math.PI / 2;
    node.scale.setScalar(isHeart ? 1.15 : 1.0);
    orbiters.add(node);
  }
  group.add(orbiters);

  // Warm rose-pearl localized rim glow
  const glowLight = new THREE.PointLight(0xffb4cc, 7.2, 15, 2);
  glowLight.position.set(0, 0.5, 2.4);
  group.add(glowLight);

  return { group, core, ringA, ringB, orbiters, glowLight };
}

export interface CandleFlameRig {
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  light: THREE.PointLight;
  baseScaleY: number;
  phase: number;
  origin: THREE.Vector3;
}

export interface BirthdayCakeRig {
  group: THREE.Group;
  flames: CandleFlameRig[];
  wishBurstPoints: THREE.Points;
  wishBurstVelocities: Float32Array;
  wishBurstAlpha: number;
  glowRing: THREE.Mesh;
}

export function createBirthdayCakeGroup(isSoftwareGl: boolean): BirthdayCakeRig {
  const group = new THREE.Group();
  const brushedGold = createBrushedMetalTexture();
  const berryVelvet = createVelvetNoiseTexture('#d13f78', '#f59ebe');
  const macaronPink = createVelvetNoiseTexture('#f6a6c3', '#fff4f8');
  const creamPearl = createVelvetNoiseTexture('#fff9fb', '#f3c6d7');

  const champagneGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6be9e,
    metalness: 0.92,
    roughness: 0.2,
    roughnessMap: brushedGold,
    clearcoat: 0.55,
  });

  // 1. Fluted pedestal cake stand (LatheGeometry, grounded at y=0)
  const standProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.08, 0.0),
    new THREE.Vector2(1.02, 0.08),
    new THREE.Vector2(0.55, 0.2),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.32, 0.65),
    new THREE.Vector2(0.2, 0.85),
    new THREE.Vector2(0.86, 0.98),
    new THREE.Vector2(1.94, 1.04),
    new THREE.Vector2(1.98, 1.12),
    new THREE.Vector2(0.0, 1.12),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 48), champagneGoldMat);
  stand.castShadow = !isSoftwareGl;
  stand.receiveShadow = !isSoftwareGl;
  group.add(stand);

  // Decorative base aura ring
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 2.65, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd43d75,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.015;
  group.add(glowRing);

  // 2. Bottom Tier (Rich Berry Satin)
  const tier1Mat = new THREE.MeshPhysicalMaterial({
    map: berryVelvet,
    roughness: 0.58,
    metalness: 0.06,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffb5cf),
  });
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.6, 0.86, 48), tier1Mat);
  tier1.position.y = 1.12 + 0.43;
  tier1.castShadow = !isSoftwareGl;
  tier1.receiveShadow = !isSoftwareGl;
  group.add(tier1);

  // Gold ribbon collar on Tier 1
  const collar1 = new THREE.Mesh(new THREE.TorusGeometry(1.59, 0.038, 12, 64), champagneGoldMat);
  collar1.rotation.x = Math.PI / 2;
  collar1.position.y = 1.16;
  group.add(collar1);

  // 3. Middle Tier (Macaron Blush Pink)
  const tier2Mat = new THREE.MeshPhysicalMaterial({
    map: macaronPink,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.25,
  });
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.2, 0.74, 48), tier2Mat);
  tier2.position.y = 1.98 + 0.37;
  tier2.castShadow = !isSoftwareGl;
  tier2.receiveShadow = !isSoftwareGl;
  group.add(tier2);

  // Glossy strawberry glaze drip crown on middle tier
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe64980,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const glazeBand = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.042, 12, 60), glazeMat);
  glazeBand.rotation.x = Math.PI / 2;
  glazeBand.position.y = 2.7;
  group.add(glazeBand);

  // Pearl piping beads (InstancedMesh)
  const pearlGeo = new THREE.SphereGeometry(0.056, 10, 10);
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8f4,
    roughness: 0.2,
    metalness: 0.14,
    clearcoat: 0.9,
  });
  const pearlCount1 = 28;
  const pearlCount2 = 22;
  const pearlCount3 = 16;
  const pearls = new THREE.InstancedMesh(pearlGeo, pearlMat, pearlCount1 + pearlCount2 + pearlCount3);
  const dummy = new THREE.Object3D();
  let pi = 0;
  for (let i = 0; i < pearlCount1; i++) {
    const a = (i / pearlCount1) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.56, 1.99, Math.sin(a) * 1.56);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    pearls.setMatrixAt(pi++, dummy.matrix);
  }
  for (let i = 0; i < pearlCount2; i++) {
    const a = (i / pearlCount2) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.18, 2.0, Math.sin(a) * 1.18);
    dummy.scale.setScalar(0.92);
    dummy.updateMatrix();
    pearls.setMatrixAt(pi++, dummy.matrix);
  }
  for (let i = 0; i < pearlCount3; i++) {
    const a = (i / pearlCount3) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.82, 2.74, Math.sin(a) * 0.82);
    dummy.scale.setScalar(0.84);
    dummy.updateMatrix();
    pearls.setMatrixAt(pi++, dummy.matrix);
  }
  pearls.instanceMatrix.needsUpdate = true;
  pearls.computeBoundingSphere();
  group.add(pearls);

  // 4. Top Tier (Warm Pearl Ivory)
  const tier3Mat = new THREE.MeshPhysicalMaterial({
    map: creamPearl,
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.18,
  });
  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.82, 0.62, 42), tier3Mat);
  tier3.position.y = 2.72 + 0.31;
  tier3.castShadow = !isSoftwareGl;
  tier3.receiveShadow = !isSoftwareGl;
  group.add(tier3);

  // Champagne-gold crown rim on top tier
  const topTrim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.028, 12, 48), champagneGoldMat);
  topTrim.rotation.x = Math.PI / 2;
  topTrim.position.y = 3.33;
  group.add(topTrim);

  // Delicate rosebud rosettes around tier 2 ledge
  const roseGeo = new THREE.TorusKnotGeometry(0.088, 0.036, 28, 6, 2, 3);
  const roseMat = new THREE.MeshPhysicalMaterial({
    color: 0xe66494,
    roughness: 0.48,
    metalness: 0.06,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xffd0e0),
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const rosette = new THREE.Mesh(roseGeo, roseMat);
    rosette.position.set(Math.cos(a) * 1.38, 2.02, Math.sin(a) * 1.38);
    rosette.rotation.set(Math.PI / 2, a, 0);
    rosette.scale.set(0.98, 0.98, 0.56);
    group.add(rosette);
  }

  // 5. Realistic Tapered Wax Candles + Flickering Layered Flames
  const flames: CandleFlameRig[] = [];
  const candlePositions = [
    new THREE.Vector3(0, 3.34, 0),
    new THREE.Vector3(0.42, 3.34, 0.14),
    new THREE.Vector3(-0.42, 3.34, 0.14),
    new THREE.Vector3(0.24, 3.34, -0.38),
    new THREE.Vector3(-0.24, 3.34, -0.38),
  ];

  const waxMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeef4,
    roughness: 0.32,
    metalness: 0.02,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xf6d8ae),
  });
  const wickMat = new THREE.MeshBasicMaterial({ color: 0x221818 });
  const flameProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.048, 0.045),
    new THREE.Vector2(0.064, 0.125),
    new THREE.Vector2(0.034, 0.23),
    new THREE.Vector2(0.0, 0.32),
  ];
  const flameGeo = new THREE.LatheGeometry(flameProfile, 16);

  candlePositions.forEach((pos, idx) => {
    const height = idx === 0 ? 0.68 : 0.48 + (idx % 2) * 0.09;
    const holder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.078, 0.055, 16),
      champagneGoldMat
    );
    holder.position.set(pos.x, pos.y + 0.027, pos.z);
    group.add(holder);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, height, 18), waxMat);
    wax.position.set(pos.x, pos.y + 0.055 + height / 2, pos.z);
    group.add(wax);

    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), wickMat);
    wick.position.set(pos.x, pos.y + 0.055 + height + 0.025, pos.z);
    group.add(wick);

    const flameOuter = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({
        color: 0xff9f45,
        transparent: true,
        opacity: 0.94,
      })
    );
    flameOuter.position.set(pos.x, pos.y + 0.055 + height + 0.045, pos.z);
    group.add(flameOuter);

    const flameInner = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6,
        transparent: true,
        opacity: 0.98,
      })
    );
    flameInner.scale.set(0.56, 0.66, 0.56);
    flameInner.position.set(pos.x, pos.y + 0.055 + height + 0.05, pos.z);
    group.add(flameInner);

    const light = new THREE.PointLight(0xffb466, idx === 0 ? 3.5 : 1.5, 7.8, 2);
    light.position.set(pos.x, pos.y + 0.055 + height + 0.25, pos.z);
    group.add(light);

    flames.push({
      flameOuter,
      flameInner,
      light,
      baseScaleY: 1,
      phase: idx * 1.47,
      origin: new THREE.Vector3(pos.x, pos.y + 0.055 + height + 0.16, pos.z),
    });
  });

  // 6. Vivid Wish Burst particle fountain (NormalBlending so it pops against pink)
  const burstCount = 260;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = new Float32Array(burstCount * 3);
  const burstCol = new Float32Array(burstCount * 3);
  const palette = [
    new THREE.Color(0xd43d75),
    new THREE.Color(0xf06595),
    new THREE.Color(0xe69a4e),
    new THREE.Color(0xa82558),
    new THREE.Color(0xffffff),
  ];
  for (let i = 0; i < burstCount; i++) {
    const c = palette[i % palette.length];
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = 3.9;
    burstPos[i * 3 + 2] = 0;
    burstCol[i * 3] = c.r;
    burstCol[i * 3 + 1] = c.g;
    burstCol[i * 3 + 2] = c.b;
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute('color', new THREE.BufferAttribute(burstCol, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.34,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const wishBurstPoints = new THREE.Points(burstGeo, burstMat);
  wishBurstPoints.frustumCulled = false;
  group.add(wishBurstPoints);

  group.position.y = -2.0;

  return {
    group,
    flames,
    wishBurstPoints,
    wishBurstVelocities: burstVel,
    wishBurstAlpha: 0,
    glowRing,
  };
}

export interface GiftBoxRig {
  group: THREE.Group;
  lidGroup: THREE.Group;
  innerGlow: THREE.PointLight;
  innerOrb: THREE.Mesh;
  burstPoints: THREE.Points;
  burstVel: Float32Array;
  openProgress: number;
}

export function createGiftBoxGroup(isSoftwareGl: boolean): GiftBoxRig {
  const group = new THREE.Group();
  const brushedGold = createBrushedMetalTexture();
  const boxVelvet = createVelvetNoiseTexture('#d93b77', '#f799be');

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: boxVelvet,
    roughness: 0.42,
    metalness: 0.14,
    clearcoat: 0.35,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffd0e2),
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d2ae,
    metalness: 0.9,
    roughness: 0.18,
    roughnessMap: brushedGold,
    clearcoat: 0.72,
    emissive: 0x6b3d2b,
    emissiveIntensity: 0.14,
  });

  const W = 2.48;
  const H = 1.98;
  const D = 2.48;

  // Base box
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), bodyMat);
  base.position.y = H / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  // Pedestal trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.13, D + 0.08), ribbonMat);
  trim.position.y = 0.065;
  group.add(trim);

  // Base cross ribbons
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, H + 0.01, 0.36), ribbonMat);
  ribX.position.y = H / 2;
  group.add(ribX);
  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, H + 0.01, D + 0.04), ribbonMat);
  ribZ.position.y = H / 2;
  group.add(ribZ);

  // Inner glowing heart aura revealed when opened
  const innerOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe4ec,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );
  innerOrb.position.y = H * 0.94;
  group.add(innerOrb);

  const innerGlow = new THREE.PointLight(0xffcbda, 0, 14, 2);
  innerGlow.position.set(0, H + 0.6, 0.25);
  group.add(innerGlow);

  // Lid group
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, H, 0);

  const lidW = W + 0.2;
  const lidH = 0.45;
  const lidD = D + 0.2;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidD), bodyMat);
  lidMesh.position.y = lidH / 2 - 0.04;
  lidMesh.castShadow = !isSoftwareGl;
  lidGroup.add(lidMesh);

  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.03, 0.065, lidD + 0.03), ribbonMat);
  lidRim.position.y = -0.02;
  lidGroup.add(lidRim);

  const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.04, lidH + 0.04, 0.38), ribbonMat);
  lidRibX.position.y = lidH / 2 - 0.04;
  lidGroup.add(lidRibX);
  const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.38, lidH + 0.04, lidD + 0.04), ribbonMat);
  lidRibZ.position.y = lidH / 2 - 0.04;
  lidGroup.add(lidRibZ);

  // Sculpted 6-loop couture satin bow
  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), ribbonMat);
  bowCenter.scale.set(1.12, 0.74, 1.12);
  bowCenter.position.y = lidH + 0.07;
  lidGroup.add(bowCenter);

  const loopGeo = new THREE.TorusGeometry(0.4, 0.09, 14, 34);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(Math.cos(angle) * 0.38, lidH + 0.25, Math.sin(angle) * 0.38);
    loop.rotation.set(0.55, -angle, Math.PI * 0.12);
    loop.scale.set(1.12, 0.7, 0.56);
    lidGroup.add(loop);
  }

  // Flowing ribbon tails
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, lidH + 0.04, 0.15),
      new THREE.Vector3(side * 0.44, lidH + 0.02, 0.68),
      new THREE.Vector3(side * 0.66, lidH - 0.19, 1.28),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.08, 8, false), ribbonMat);
    tail.scale.set(1, 0.28, 1);
    lidGroup.add(tail);
  }

  group.add(lidGroup);

  // Vivid spark burst inside gift (NormalBlending for pink sky)
  const bCount = 220;
  const bPos = new Float32Array(bCount * 3);
  const bVel = new Float32Array(bCount * 3);
  const bCol = new Float32Array(bCount * 3);
  const pCols = [
    new THREE.Color(0xd43d75),
    new THREE.Color(0xf272a2),
    new THREE.Color(0xe69a4e),
    new THREE.Color(0xa82558),
    new THREE.Color(0xffffff),
  ];
  for (let i = 0; i < bCount; i++) {
    const c = pCols[i % pCols.length];
    bPos[i * 3] = (Math.random() - 0.5) * 1.2;
    bPos[i * 3 + 1] = H * 0.85;
    bPos[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
    bVel[i * 3] = (Math.random() - 0.5) * 2.7;
    bVel[i * 3 + 1] = 1.8 + Math.random() * 3.0;
    bVel[i * 3 + 2] = (Math.random() - 0.5) * 2.7;
    bCol[i * 3] = c.r;
    bCol[i * 3 + 1] = c.g;
    bCol[i * 3 + 2] = c.b;
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  const bMat = new THREE.PointsMaterial({
    size: 0.35,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(bGeo, bMat);
  burstPoints.frustumCulled = false;
  group.add(burstPoints);

  group.position.y = -1.25;

  return {
    group,
    lidGroup,
    innerGlow,
    innerOrb,
    burstPoints,
    burstVel: bVel,
    openProgress: 0,
  };
}

export interface PetalField {
  mesh: THREE.InstancedMesh;
  data: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    vrx: number;
    vry: number;
    scale: number;
    phase: number;
  }[];
}

export function createRosePetalField(count: number): PetalField {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.2);
  shape.bezierCurveTo(-0.18, -0.1, -0.22, 0.14, -0.05, 0.24);
  shape.bezierCurveTo(0, 0.21, 0, 0.21, 0.05, 0.24);
  shape.bezierCurveTo(0.22, 0.14, 0.18, -0.1, 0, -0.2);

  const geo = new THREE.ShapeGeometry(shape, 10);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const cup = (px * px + py * py) * 1.15;
    posAttr.setZ(i, cup);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.04,
    side: THREE.DoubleSide,
    emissive: 0x6b183a,
    emissiveIntensity: 0.16,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const tints = [
    new THREE.Color(0xe6548a),
    new THREE.Color(0xf69ac0),
    new THREE.Color(0xc42c68),
    new THREE.Color(0xffc9da),
    new THREE.Color(0xfff4f8),
  ];

  const data: PetalField['data'] = [];
  for (let i = 0; i < count; i++) {
    mesh.setColorAt(i, tints[i % tints.length]);
    data.push({
      x: (Math.random() - 0.5) * 20,
      y: (Math.random() - 0.5) * 14,
      z: (Math.random() - 0.5) * 14 - 1,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.22 - Math.random() * 0.34,
      vz: (Math.random() - 0.5) * 0.16,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      vrx: (Math.random() - 0.5) * 0.85,
      vry: (Math.random() - 0.5) * 0.65,
      scale: 0.58 + Math.random() * 0.68,
      phase: Math.random() * Math.PI * 2,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, data };
}

export function createStarfield(): THREE.Points {
  const count = 950;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xd43d75),
    new THREE.Color(0xf08ab0),
    new THREE.Color(0xe6a165),
  ];

  for (let i = 0; i < count; i++) {
    const r = 10 + Math.random() * 34;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi) - 6;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.3,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });

  return new THREE.Points(geo, mat);
}
