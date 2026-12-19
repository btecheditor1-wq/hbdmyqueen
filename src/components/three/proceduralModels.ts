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
  grad.addColorStop(0.28, 'rgba(240, 128, 168, 0.92)');
  grad.addColorStop(0.58, 'rgba(218, 90, 138, 0.35)');
  grad.addColorStop(1, 'rgba(249, 226, 234, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sculpted heart Shape shared by hero heart and floating mini hearts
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

// Subtle brushed rose-gold procedural roughness map (linear space)
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 40 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

// Subtle velvet/fondant noise texture for cake and gift box
function createVelvetNoiseTexture(baseHex: string, dotHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = dotHex;
  for (let i = 0; i < 4200; i++) {
    ctx.globalAlpha = Math.random() * 0.12;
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

  // Outer sculpted beveled rose-quartz heart
  const outerGeo = new THREE.ExtrudeGeometry(createHeartShape(1.38), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.34,
    bevelSize: 0.24,
    bevelSegments: isSoftwareGl ? 5 : 8,
    curveSegments: isSoftwareGl ? 24 : 36,
  });
  outerGeo.center();

  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0487e,
    emissive: 0x91204c,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    sheen: 0.7,
    sheenColor: new THREE.Color(0xffc7da),
    transparent: true,
    opacity: 0.96,
  });
  const outerHeart = new THREE.Mesh(outerGeo, outerMat);
  outerHeart.castShadow = !isSoftwareGl;
  group.add(outerHeart);

  // Inner glowing rose-pearl core heart
  const coreGeo = new THREE.ExtrudeGeometry(createHeartShape(0.82), {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.16,
    bevelSegments: 4,
    curveSegments: 20,
  });
  coreGeo.center();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd1e0,
    emissive: 0xf06595,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.3,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(core);

  // Brushed rose-gold orbital rings
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b8d,
    metalness: 0.9,
    roughness: 0.2,
    roughnessMap: brushedMap,
    clearcoat: 0.5,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.026, 16, 96), ringMat);
  ringA.rotation.set(Math.PI * 0.42, 0.28, 0.1);
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.018, 12, 96),
    new THREE.MeshStandardMaterial({
      color: 0xc95582,
      emissive: 0x6b1d3d,
      emissiveIntensity: 0.18,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  ringB.rotation.set(-Math.PI * 0.32, 0.55, -0.2);
  group.add(ringB);

  // Delicate pearl & rose-gold accent nodes along an orbital ring
  const orbiters = new THREE.Group();
  const orbGeo = new THREE.OctahedronGeometry(0.085, 1);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xf8e3c5,
    emissive: 0xe8a8b2,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.7,
  });
  const orbCount = 8;
  for (let i = 0; i < orbCount; i++) {
    const angle = (i / orbCount) * Math.PI * 2;
    const node = new THREE.Mesh(orbGeo, orbMat);
    node.position.set(
      Math.cos(angle) * 2.35,
      Math.sin(angle * 2) * 0.25,
      Math.sin(angle) * 2.35
    );
    node.scale.setScalar(i % 2 === 0 ? 1.15 : 0.75);
    orbiters.add(node);
  }
  group.add(orbiters);

  // Warm localized rim glow
  const glowLight = new THREE.PointLight(0xf6a8b8, 6.5, 14, 2);
  glowLight.position.set(0, 0.4, 2.2);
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
  const plumVelvet = createVelvetNoiseTexture('#d95b88', '#f5a5c2');
  const blushFondant = createVelvetNoiseTexture('#f7b5cc', '#ffffff');
  const ivoryFondant = createVelvetNoiseTexture('#fff8fa', '#f2cad8');

  const roseGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b8d,
    metalness: 0.9,
    roughness: 0.22,
    roughnessMap: brushedGold,
    clearcoat: 0.4,
  });

  // 1. Fluted pedestal cake stand (LatheGeometry, grounded at bottom-center y=0)
  const standProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.05, 0.0),
    new THREE.Vector2(1.0, 0.08),
    new THREE.Vector2(0.55, 0.2),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.32, 0.65),
    new THREE.Vector2(0.2, 0.85),
    new THREE.Vector2(0.85, 0.98),
    new THREE.Vector2(1.92, 1.04),
    new THREE.Vector2(1.96, 1.12),
    new THREE.Vector2(0.0, 1.12),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 48), roseGoldMat);
  stand.castShadow = !isSoftwareGl;
  stand.receiveShadow = !isSoftwareGl;
  group.add(stand);

  // Subtle decorative base glow ring
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 2.55, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd44d7e,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.015;
  group.add(glowRing);

  // 2. Bottom Tier (Rich Plum Velvet)
  const tier1Mat = new THREE.MeshStandardMaterial({
    map: plumVelvet,
    roughness: 0.68,
    metalness: 0.06,
  });
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.6, 0.86, 48), tier1Mat);
  tier1.position.y = 1.12 + 0.43;
  tier1.castShadow = !isSoftwareGl;
  tier1.receiveShadow = !isSoftwareGl;
  group.add(tier1);

  // Gold ribbon collar on Tier 1
  const collar1 = new THREE.Mesh(new THREE.TorusGeometry(1.59, 0.036, 12, 64), roseGoldMat);
  collar1.rotation.x = Math.PI / 2;
  collar1.position.y = 1.16;
  group.add(collar1);

  // 3. Middle Tier (Soft Blush Pink)
  const tier2Mat = new THREE.MeshStandardMaterial({
    map: blushFondant,
    roughness: 0.56,
    metalness: 0.04,
  });
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.2, 0.74, 48), tier2Mat);
  tier2.position.y = 1.98 + 0.37;
  tier2.castShadow = !isSoftwareGl;
  tier2.receiveShadow = !isSoftwareGl;
  group.add(tier2);

  // Pearl piping beads around middle tier base (InstancedMesh)
  const pearlGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5ee,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.8,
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
    dummy.scale.setScalar(0.9);
    dummy.updateMatrix();
    pearls.setMatrixAt(pi++, dummy.matrix);
  }
  for (let i = 0; i < pearlCount3; i++) {
    const a = (i / pearlCount3) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.82, 2.74, Math.sin(a) * 0.82);
    dummy.scale.setScalar(0.8);
    dummy.updateMatrix();
    pearls.setMatrixAt(pi++, dummy.matrix);
  }
  pearls.instanceMatrix.needsUpdate = true;
  pearls.computeBoundingSphere();
  group.add(pearls);

  // 4. Top Tier (Warm Ivory Cream)
  const tier3Mat = new THREE.MeshStandardMaterial({
    map: ivoryFondant,
    roughness: 0.5,
    metalness: 0.03,
  });
  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.82, 0.62, 42), tier3Mat);
  tier3.position.y = 2.72 + 0.31;
  tier3.castShadow = !isSoftwareGl;
  tier3.receiveShadow = !isSoftwareGl;
  group.add(tier3);

  // Rose gold rim crown accent on top tier
  const topTrim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.025, 12, 48), roseGoldMat);
  topTrim.rotation.x = Math.PI / 2;
  topTrim.position.y = 3.33;
  group.add(topTrim);

  // Delicate rosebud rosettes around tier 2 ledge
  const roseGeo = new THREE.TorusKnotGeometry(0.085, 0.035, 28, 6, 2, 3);
  const roseMat = new THREE.MeshStandardMaterial({
    color: 0xe6849c,
    roughness: 0.62,
    metalness: 0.05,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const rosette = new THREE.Mesh(roseGeo, roseMat);
    rosette.position.set(Math.cos(a) * 1.38, 2.02, Math.sin(a) * 1.38);
    rosette.rotation.set(Math.PI / 2, a, 0);
    rosette.scale.set(0.95, 0.95, 0.55);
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
    color: 0xffeef0,
    roughness: 0.36,
    metalness: 0.02,
    sheen: 0.3,
    sheenColor: new THREE.Color(0xf6d8ae),
  });
  const wickMat = new THREE.MeshBasicMaterial({ color: 0x221818 });
  const flameProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045, 0.04),
    new THREE.Vector2(0.06, 0.12),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.0, 0.3),
  ];
  const flameGeo = new THREE.LatheGeometry(flameProfile, 16);

  candlePositions.forEach((pos, idx) => {
    const height = idx === 0 ? 0.66 : 0.48 + (idx % 2) * 0.08;
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.05, 16), roseGoldMat);
    holder.position.set(pos.x, pos.y + 0.025, pos.z);
    group.add(holder);

    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, height, 18), waxMat);
    wax.position.set(pos.x, pos.y + 0.05 + height / 2, pos.z);
    group.add(wax);

    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), wickMat);
    wick.position.set(pos.x, pos.y + 0.05 + height + 0.025, pos.z);
    group.add(wick);

    const flameOuter = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffa852,
        transparent: true,
        opacity: 0.92,
      })
    );
    flameOuter.position.set(pos.x, pos.y + 0.05 + height + 0.045, pos.z);
    group.add(flameOuter);

    const flameInner = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6,
        transparent: true,
        opacity: 0.98,
      })
    );
    flameInner.scale.set(0.55, 0.65, 0.55);
    flameInner.position.set(pos.x, pos.y + 0.05 + height + 0.05, pos.z);
    group.add(flameInner);

    const light = new THREE.PointLight(0xffb86b, idx === 0 ? 3.2 : 1.4, 7.5, 2);
    light.position.set(pos.x, pos.y + 0.05 + height + 0.25, pos.z);
    group.add(light);

    flames.push({
      flameOuter,
      flameInner,
      light,
      baseScaleY: 1,
      phase: idx * 1.47,
      origin: new THREE.Vector3(pos.x, pos.y + 0.05 + height + 0.16, pos.z),
    });
  });

  // 6. Wish Burst glowing particle cloud (released when candles blow out)
  const burstCount = 220;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = new Float32Array(burstCount * 3);
  const burstCol = new Float32Array(burstCount * 3);
  const palette = [
    new THREE.Color(0xd44d7e),
    new THREE.Color(0xe86f96),
    new THREE.Color(0xf6b06b),
    new THREE.Color(0xb8336a),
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
    size: 0.3,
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

  // Center vertically so cake sits harmoniously in viewport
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
  const boxVelvet = createVelvetNoiseTexture('#cf4d7d', '#f295b7');

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: boxVelvet,
    roughness: 0.52,
    metalness: 0.1,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffcadc),
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d2b5,
    metalness: 0.85,
    roughness: 0.22,
    roughnessMap: brushedGold,
    clearcoat: 0.6,
    emissive: 0x5c362c,
    emissiveIntensity: 0.12,
  });

  const W = 2.45;
  const H = 1.95;
  const D = 2.45;

  // Base box
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), bodyMat);
  base.position.y = H / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  // Base rose-gold pedestal trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.12, D + 0.08), ribbonMat);
  trim.position.y = 0.06;
  group.add(trim);

  // Base cross ribbons
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, H + 0.01, 0.34), ribbonMat);
  ribX.position.y = H / 2;
  group.add(ribX);
  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.34, H + 0.01, D + 0.04), ribbonMat);
  ribZ.position.y = H / 2;
  group.add(ribZ);

  // Inner glowing light core revealed when opened
  const innerOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffe4d6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );
  innerOrb.position.y = H * 0.92;
  group.add(innerOrb);

  const innerGlow = new THREE.PointLight(0xffcbbe, 0, 12, 2);
  innerGlow.position.set(0, H + 0.5, 0.2);
  group.add(innerGlow);

  // Lid group (pivots from back edge or lifts cleanly with tilt)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, H, 0);

  const lidW = W + 0.18;
  const lidH = 0.44;
  const lidD = D + 0.18;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidD), bodyMat);
  lidMesh.position.y = lidH / 2 - 0.04;
  lidMesh.castShadow = !isSoftwareGl;
  lidGroup.add(lidMesh);

  // Lid rim band
  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.03, 0.06, lidD + 0.03), ribbonMat);
  lidRim.position.y = -0.02;
  lidGroup.add(lidRim);

  // Lid ribbons
  const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.04, lidH + 0.04, 0.36), ribbonMat);
  lidRibX.position.y = lidH / 2 - 0.04;
  lidGroup.add(lidRibX);
  const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, lidH + 0.04, lidD + 0.04), ribbonMat);
  lidRibZ.position.y = lidH / 2 - 0.04;
  lidGroup.add(lidRibZ);

  // Sculpted 6-loop satin bow on top of the lid
  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), ribbonMat);
  bowCenter.scale.set(1.1, 0.72, 1.1);
  bowCenter.position.y = lidH + 0.06;
  lidGroup.add(bowCenter);

  const loopGeo = new THREE.TorusGeometry(0.38, 0.085, 14, 32);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(Math.cos(angle) * 0.36, lidH + 0.24, Math.sin(angle) * 0.36);
    loop.rotation.set(0.55, -angle, Math.PI * 0.12);
    loop.scale.set(1.1, 0.68, 0.55);
    lidGroup.add(loop);
  }

  // Flowing ribbon tails
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, lidH + 0.04, 0.15),
      new THREE.Vector3(side * 0.42, lidH + 0.02, 0.65),
      new THREE.Vector3(side * 0.62, lidH - 0.18, 1.25),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.075, 8, false), ribbonMat);
    tail.scale.set(1, 0.28, 1);
    lidGroup.add(tail);
  }

  group.add(lidGroup);

  // Burst particle cloud inside gift
  const bCount = 180;
  const bPos = new Float32Array(bCount * 3);
  const bVel = new Float32Array(bCount * 3);
  const bCol = new Float32Array(bCount * 3);
  const pCols = [
    new THREE.Color(0xd44d7e),
    new THREE.Color(0xf49ec0),
    new THREE.Color(0xf6b06b),
    new THREE.Color(0xffffff),
  ];
  for (let i = 0; i < bCount; i++) {
    const c = pCols[i % pCols.length];
    bPos[i * 3] = (Math.random() - 0.5) * 1.2;
    bPos[i * 3 + 1] = H * 0.85;
    bPos[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
    bVel[i * 3] = (Math.random() - 0.5) * 2.4;
    bVel[i * 3 + 1] = 1.6 + Math.random() * 2.8;
    bVel[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
    bCol[i * 3] = c.r;
    bCol[i * 3 + 1] = c.g;
    bCol[i * 3 + 2] = c.b;
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  const bMat = new THREE.PointsMaterial({
    size: 0.32,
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
  // Custom cupped rose petal BufferGeometry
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
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: 0x611c36,
    emissiveIntensity: 0.14,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const tints = [
    new THREE.Color(0xe65c8c),
    new THREE.Color(0xf49ec0),
    new THREE.Color(0xc93b6f),
    new THREE.Color(0xffc9da),
    new THREE.Color(0xfff5f8),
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
      scale: 0.55 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, data };
}

export function createStarfield(): THREE.Points {
  const count = 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xd94d80),
    new THREE.Color(0xef8fb2),
    new THREE.Color(0xe8a87c),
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
    size: 0.28,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.65,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });

  const stars = new THREE.Points(geo, mat);
  return stars;
}
