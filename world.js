import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStoryFilmSystem } from './story3d.js';
import {
  buildEsp32RfSuite,
  buildDetailedMiniDrone,
  buildDetailedSumobot
} from './hardware3d.js';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06080c);

  const makePanel = (w, h, color, pos, lookAt) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  makePanel(22, 5, 0xffffff, [0, 10, 0], [0, 0, 0]);
  makePanel(16, 12, 0x8fb8e6, [-12, 2.5, 4], [0, 0, 0]);
  makePanel(14, 10, 0xeed4a2, [12, 1.5, -3], [0, 0, 0]);
  makePanel(16, 6, 0x566882, [0, -3.5, 12], [0, 1, 0]);
  makePanel(20, 12, 0xd8e5f5, [0, 4.5, -13], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function createNebulaTexture(innerHex, midHex) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 8, cx, cx, cx);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(1, 'rgba(6, 8, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNebulaSkyDome() {
  // One-time procedural equirectangular canvas texture (zero per-pixel fBM cost at runtime)
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Deep obsidian vertical gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#04060b');
  baseGrad.addColorStop(0.5, '#070c14');
  baseGrad.addColorStop(1, '#04060a');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft galactic steel-blue and champagne-gold nebula washes
  const puffs = [
    { x: 0.22, y: 0.46, r: 0.28, c0: 'rgba(42, 74, 118, 0.34)', c1: 'rgba(18, 30, 52, 0)' },
    { x: 0.56, y: 0.52, r: 0.34, c0: 'rgba(34, 62, 102, 0.3)', c1: 'rgba(12, 22, 38, 0)' },
    { x: 0.82, y: 0.44, r: 0.26, c0: 'rgba(54, 84, 126, 0.28)', c1: 'rgba(16, 26, 44, 0)' },
    { x: 0.38, y: 0.48, r: 0.2, c0: 'rgba(168, 138, 92, 0.16)', c1: 'rgba(52, 42, 28, 0)' },
    { x: 0.72, y: 0.54, r: 0.22, c0: 'rgba(188, 158, 108, 0.14)', c1: 'rgba(52, 42, 28, 0)' },
    { x: 0.12, y: 0.6, r: 0.18, c0: 'rgba(66, 98, 142, 0.2)', c1: 'rgba(16, 26, 44, 0)' }
  ];
  puffs.forEach((p) => {
    const gx = p.x * w;
    const gy = p.y * h;
    const gr = p.r * w;
    const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, gr);
    g.addColorStop(0, p.c0);
    g.addColorStop(1, p.c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  // Fine distant dust stars baked into sky dome
  for (let i = 0; i < 420; i++) {
    const sx = ((i * 233) % 1024);
    const sy = ((i * 157 + (i % 7) * 31) % 512);
    const alpha = 0.12 + (i % 5) * 0.08;
    const size = i % 11 === 0 ? 1.8 : 1.0;
    ctx.fillStyle = i % 9 === 0
      ? `rgba(232, 212, 168, ${alpha})`
      : `rgba(205, 224, 246, ${alpha})`;
    ctx.fillRect(sx, sy, size, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;

  const geo = new THREE.SphereGeometry(85, 28, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false
  });
  return { mesh: new THREE.Mesh(geo, mat), mat, texture: tex };
}

function buildShaderStarfield(count, minR, maxR, baseSize) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color(0xf6f8fc),
    new THREE.Color(0xaed0f5),
    new THREE.Color(0xf0d8a8),
    new THREE.Color(0x8fa7c4)
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = minR + Math.random() * (maxR - minR);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.78;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 5;

    const col = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = baseSize * (0.65 + Math.pow(Math.random(), 2.2) * 1.9);
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uOpacity: { value: 0.92 }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.62 + 0.38 * sin(uTime * 1.85 + aPhase * 3.0);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (220.0 / max(2.0, -mvPos.z)), 1.5, 18.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 26.0);
        float halo = exp(-d * d * 7.0) * 0.48;
        float alpha = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.5), alpha);
      }
    `
  });

  return { points: new THREE.Points(geo, mat), mat };
}

function buildWarpStreaks(count = 160) {
  const positions = new Float32Array(count * 6);
  const colors = new Float32Array(count * 6);
  const seeds = [];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3.6 + Math.random() * 19;
    const z = (Math.random() - 0.5) * 60 - 12;
    const speed = 8 + Math.random() * 18;
    const isGold = i % 5 === 0;
    const col = new THREE.Color(isGold ? 0xd9c5a0 : 0xaad0f5);
    seeds.push({ angle, radius, z, speed });

    const b = i * 6;
    colors[b] = col.r * 0.15;
    colors[b + 1] = col.g * 0.15;
    colors[b + 2] = col.b * 0.15;
    colors[b + 3] = col.r;
    colors[b + 4] = col.g;
    colors[b + 5] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const lines = new THREE.LineSegments(geo, mat);
  return { lines, mat, posAttr: geo.attributes.position, seeds };
}

function createExtrudedShapeMesh(shape, depth, bevelSize, material) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 24
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function tagPartGroup(group, partKey, partLabel, partDetail) {
  group.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.userData = { partKey, partLabel, partDetail };
    }
  });
}

function createAccretionHaloMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uOpacity: { value: 0.34 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float ring = smoothstep(0.78, 0.82, r) * (1.0 - smoothstep(0.92, 0.99, r));
        float scan = 0.45 + 0.55 * sin(r * 48.0 - uTime * 3.2);
        float sweep = 0.5 + 0.5 * sin(a * 3.0 - uTime * 1.4);
        vec3 col = mix(vec3(0.55, 0.78, 0.96), vec3(0.88, 0.78, 0.58), sweep);
        float alpha = ring * (0.35 + 0.65 * scan) * (0.55 + 0.45 * sweep) * (uOpacity + uPulse * 0.42);
        gl_FragColor = vec4(col * (1.1 + uPulse * 0.8), clamp(alpha, 0.0, 0.9));
      }
    `
  });
}

function createConduitMaterial(colorHex = 0xd9c5a0, speed = 1.6) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSpeed: { value: speed },
      uPulse: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uSpeed;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        float packet = pow(max(0.0, sin((vUv.x * 6.28318 * 2.0) - uTime * uSpeed * 2.5)), 8.0);
        float base = 0.18;
        float alpha = clamp(base + packet * 0.82 + uPulse * 0.35, 0.0, 1.0);
        gl_FragColor = vec4(uColor * (1.0 + packet * 1.3 + uPulse * 0.8), alpha);
      }
    `
  });
}

function buildMiniProbe(accentHex = 0xd9c5a0) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe7f2, metalness: 0.92, roughness: 0.18, clearcoat: 0.7 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d2532, metalness: 0.85, roughness: 0.28 });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });

  const pod = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), bodyMat);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 24), darkMat);
  collar.rotation.x = Math.PI / 2;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glowMat);
  beacon.position.y = 0.16;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.28, 6), bodyMat);
  antenna.position.y = 0.08;

  const wingGeo = new THREE.BoxGeometry(0.28, 0.015, 0.11);
  const wingL = new THREE.Mesh(wingGeo, darkMat);
  wingL.position.x = -0.24;
  const wingR = wingL.clone();
  wingR.position.x = 0.24;
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.018), glowMat);
  trimL.position.set(-0.24, 0, 0);
  const trimR = trimL.clone();
  trimR.position.x = 0.24;

  g.add(pod, collar, beacon, antenna, wingL, wingR, trimL, trimR);
  return g;
}

function buildDx4Sculpture() {
  const root = new THREE.Group();

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce2ea,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.78,
    clearcoatRoughness: 0.15,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8d2df,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    emissive: 0x000000,
    emissiveIntensity: 0
  });

  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d121a,
    metalness: 0.48,
    roughness: 0.3,
    transparent: true,
    opacity: 0.78,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12
  });

  const fiberMat = new THREE.MeshBasicMaterial({
    color: 0xaed4f5,
    transparent: true,
    opacity: 0.78
  });

  const goldFiberMat = new THREE.MeshBasicMaterial({
    color: 0xd9c5a0,
    transparent: true,
    opacity: 0.85
  });

  const orbitalMat = new THREE.MeshBasicMaterial({
    color: 0xbac7d6,
    transparent: true,
    opacity: 0.38
  });

  const warmOrbitalMat = new THREE.MeshBasicMaterial({
    color: 0xd9c5a0,
    transparent: true,
    opacity: 0.38
  });

  // 1. Frosted Obsidian Backing Disc
  const backingGroup = new THREE.Group();
  const backingDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.76, 1.76, 0.08, 64),
    discMat
  );
  backingDisc.rotation.x = Math.PI / 2;
  backingGroup.add(backingDisc);
  tagPartGroup(backingGroup, 'backing', 'Obsidian Backing Plate', 'Frosted dark disc anchoring the layered DX4GREY monogram.');
  root.add(backingGroup);

  // 3. Outer Ring + 24 Hex Micro-Bolts + 72 Radial Vernier Ticks (layer: 'ring')
  const ringGroup = new THREE.Group();
  const outerRingMat = primaryMat.clone();
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.145, 28, 96), outerRingMat);
  ringGroup.add(outerRing);

  const innerTrimMat = accentMat.clone();
  const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.026, 16, 96), innerTrimMat);
  innerTrim.position.z = 0.09;
  const innerTrimBack = innerTrim.clone();
  innerTrimBack.position.z = -0.09;
  const fiberChannel = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.018, 10, 96), fiberMat);
  fiberChannel.position.z = 0.138;
  const fiberChannelBack = fiberChannel.clone();
  fiberChannelBack.position.z = -0.138;
  ringGroup.add(innerTrim, innerTrimBack, fiberChannel, fiberChannelBack);

  // 24 InstancedMesh Hex Bolts
  const boltCount = 24;
  const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.34, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xd9c5a0, metalness: 0.94, roughness: 0.22 });
  const bolts = new THREE.InstancedMesh(boltGeo, boltMat, boltCount);
  const dObj = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    dObj.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0);
    dObj.rotation.set(0, 0, a);
    dObj.updateMatrix();
    bolts.setMatrixAt(i, dObj.matrix);
  }
  ringGroup.add(bolts);

  // 72 InstancedMesh Radial Vernier Compass Ticks
  const tickCount = 72;
  const tickGeo = new THREE.BoxGeometry(0.07, 0.012, 0.02);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xc5d6e6, transparent: true, opacity: 0.72 });
  const ticks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r = isMajor ? 2.1 : 2.08;
    dObj.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.02);
    dObj.rotation.set(0, 0, a);
    dObj.scale.set(isMajor ? 1.8 : 0.85, isMajor ? 1.5 : 1.0, 1);
    dObj.updateMatrix();
    ticks.setMatrixAt(i, dObj.matrix);
  }
  ringGroup.add(ticks);

  tagPartGroup(ringGroup, 'ring', 'Outer Ring & Vernier Bezel', 'Precision titanium boundary carrying 24 hex micro-bolts and 72 compass ticks.');
  root.add(ringGroup);

  // 4. Central X Beams with recessed fiber strips (layer: 'x')
  const xGroup = new THREE.Group();
  const xMat = primaryMat.clone();
  const makeBar = (len, thick, depth) => {
    const s = new THREE.Shape();
    const hw = len / 2;
    const hh = thick / 2;
    const c = 0.028;
    s.moveTo(-hw + c, -hh);
    s.lineTo(hw - c, -hh);
    s.lineTo(hw, -hh + c);
    s.lineTo(hw, hh - c);
    s.lineTo(hw - c, hh);
    s.lineTo(-hw + c, hh);
    s.lineTo(-hw, hh - c);
    s.lineTo(-hw, -hh + c);
    s.closePath();
    return createExtrudedShapeMesh(s, depth, 0.022, xMat);
  };

  const beamA = makeBar(3.15, 0.3, 0.22);
  beamA.rotation.z = Math.PI / 4;
  const beamB = makeBar(3.15, 0.3, 0.22);
  beamB.rotation.z = -Math.PI / 4;

  const stripGeo = new THREE.BoxGeometry(2.68, 0.024, 0.02);
  const stripA = new THREE.Mesh(stripGeo, goldFiberMat);
  stripA.rotation.z = Math.PI / 4;
  stripA.position.z = 0.14;
  const stripB = stripA.clone();
  stripB.rotation.z = -Math.PI / 4;

  xGroup.add(beamA, beamB, stripA, stripB);
  tagPartGroup(xGroup, 'x', 'Central X Intersection', 'Primary structural axis where software architecture meets silicon hardware.');
  root.add(xGroup);

  // 5. Integrated D & 4 (layer: 'd4')
  const d4Group = new THREE.Group();
  const d4Mat = accentMat.clone();

  const makeSegment = (len, thick, depth) => {
    const s = new THREE.Shape();
    const hw = len / 2;
    const hh = thick / 2;
    s.moveTo(-hw, -hh);
    s.lineTo(hw, -hh);
    s.lineTo(hw, hh);
    s.lineTo(-hw, hh);
    s.closePath();
    return createExtrudedShapeMesh(s, depth, 0.018, d4Mat);
  };

  // Left geometric D
  const dVert = makeSegment(0.14, 0.92, 0.16);
  dVert.position.set(-1.32, 0, 0);
  const dTop = makeSegment(0.64, 0.135, 0.16);
  dTop.position.set(-1.07, 0.22, 0);
  dTop.rotation.z = -0.68;
  const dBot = makeSegment(0.64, 0.135, 0.16);
  dBot.position.set(-1.07, -0.22, 0);
  dBot.rotation.z = 0.68;
  d4Group.add(dVert, dTop, dBot);

  // Right geometric 4
  const fStem = makeSegment(0.14, 0.9, 0.16);
  fStem.position.set(1.3, 0, 0);
  const fCross = makeSegment(0.62, 0.135, 0.16);
  fCross.position.set(1.07, -0.02, 0);
  const fDiag = makeSegment(0.6, 0.135, 0.16);
  fDiag.position.set(1.06, 0.21, 0);
  fDiag.rotation.z = 0.72;
  d4Group.add(fStem, fCross, fDiag);
  tagPartGroup(d4Group, 'd4', 'Integrated D & 4 Glyphs', 'Identity and lived experience locked directly inside the monogram frame.');
  root.add(d4Group);

  // 6. Top & Bottom Chevrons (layer: 'chevrons')
  const chevronsGroup = new THREE.Group();
  const chevMat = accentMat.clone();
  const makeChevron = (dir) => {
    const cg = new THREE.Group();
    const l = makeSegment(0.74, 0.135, 0.16);
    l.position.set(-0.24, 0, 0);
    l.rotation.z = dir * -Math.PI / 4;
    const r = makeSegment(0.74, 0.135, 0.16);
    r.position.set(0.24, 0, 0);
    r.rotation.z = dir * Math.PI / 4;
    cg.add(l, r);
    cg.position.set(0, dir * 1.18, 0);
    return cg;
  };
  const chevTop = makeChevron(1);
  const chevBot = makeChevron(-1);
  chevTop.traverse((o) => { if (o.isMesh) o.material = chevMat; });
  chevBot.traverse((o) => { if (o.isMesh) o.material = chevMat; });
  chevronsGroup.add(chevTop, chevBot);
  tagPartGroup(chevronsGroup, 'chevrons', 'Directional Chevrons', 'Bidirectional flow linking kernel and userspace, transmit and receive.');
  root.add(chevronsGroup);

  // 7. Dual Articulated Gyroscopic Gimbal Rings + Orbital Data Conduits (layer: 'orbitals')
  const orbitalGroup = new THREE.Group();
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.022, 10, 128), orbitalMat);
  ringA.rotation.x = Math.PI * 0.38;
  ringA.rotation.y = Math.PI * 0.12;
  const podA1 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), fiberMat);
  podA1.position.set(2.68, 0, 0);
  const podA2 = podA1.clone();
  podA2.position.set(-2.68, 0, 0);
  ringA.add(podA1, podA2);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.16, 0.018, 10, 128), warmOrbitalMat);
  ringB.rotation.x = -Math.PI * 0.32;
  ringB.rotation.y = -Math.PI * 0.22;
  const podB1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), goldFiberMat);
  podB1.position.set(0, 3.16, 0);
  const podB2 = podB1.clone();
  podB2.position.set(0, -3.16, 0);
  ringB.add(podB1, podB2);

  // 2 curved energy/data conduit tubes
  const conduitMatA = createConduitMaterial(0x8ec5f0, 1.8);
  const conduitMatB = createConduitMaterial(0xd9c5a0, 1.4);
  const makeConduitCurve = (rad, tilt) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a * 2) * tilt, Math.sin(a) * rad));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  };
  const conduitA = new THREE.Mesh(new THREE.TubeGeometry(makeConduitCurve(2.42, 0.72), 96, 0.016, 8, true), conduitMatA);
  const conduitB = new THREE.Mesh(new THREE.TubeGeometry(makeConduitCurve(2.92, -0.58), 96, 0.014, 8, true), conduitMatB);
  conduitB.rotation.y = Math.PI * 0.5;

  const meridianCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.62, 2),
    new THREE.MeshBasicMaterial({
      color: 0x99b3d0,
      wireframe: true,
      transparent: true,
      opacity: 0.065
    })
  );

  const coreHaloMat = createAccretionHaloMaterial();
  const coreHalo = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), coreHaloMat);
  coreHalo.position.z = -0.04;

  orbitalGroup.add(ringA, ringB, conduitA, conduitB, meridianCage, coreHalo);
  tagPartGroup(orbitalGroup, 'orbitals', 'Gyro Gimbals & Data Conduits', 'Articulated orbital rings carrying animated pulse telemetry conduits.');
  root.add(orbitalGroup);

  // 8. Upgraded Keplerian Titanium Ring Belt (320 mixed shards + motes)
  const shardCount = 320;
  const shardGeo = new THREE.OctahedronGeometry(0.052, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xd2deea,
    metalness: 0.88,
    roughness: 0.24,
    emissive: 0x1e2c40,
    emissiveIntensity: 0.42
  });
  const ringBelt = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const shardData = [];
  for (let i = 0; i < shardCount; i++) {
    shardData.push({
      angle: Math.random() * Math.PI * 2,
      radius: 2.65 + Math.random() * 1.45,
      yOff: (Math.random() - 0.5) * 0.42,
      speed: 0.12 + Math.random() * 0.24,
      scale: 0.35 + Math.pow(Math.random(), 1.6) * 1.45,
      spin: Math.random() * Math.PI * 2
    });
  }
  const beltGroup = new THREE.Group();
  beltGroup.rotation.x = Math.PI * 0.42;
  beltGroup.rotation.z = -0.22;
  beltGroup.add(ringBelt);
  root.add(beltGroup);

  // 9. 3 Sleek Miniature Orbital Tech Probes
  const satGroup = new THREE.Group();
  const sat1 = buildMiniProbe(0x8ec5f0);
  const sat2 = buildMiniProbe(0xd9c5a0);
  const sat3 = buildMiniProbe(0xc5d6e6);
  satGroup.add(sat1, sat2, sat3);
  root.add(satGroup);

  // Layer registry for explode & per-part highlight
  const partMap = {
    ring: { group: ringGroup, mats: [outerRingMat, innerTrimMat], baseZ: 0, explodeZ: -1.18 },
    x: { group: xGroup, mats: [xMat], baseZ: 0, explodeZ: 0.35 },
    d4: { group: d4Group, mats: [d4Mat], baseZ: 0, explodeZ: 1.62 },
    chevrons: { group: chevronsGroup, mats: [chevMat], baseZ: 0, explodeZ: 2.42 },
    backing: { group: backingGroup, mats: [discMat], baseZ: -0.24, explodeZ: -2.18 },
    orbitals: { group: orbitalGroup, mats: [], baseZ: 0, explodeZ: 0 }
  };

  const metalMats = [outerRingMat, innerTrimMat, xMat, d4Mat, chevMat];

  const applyMaterialMode = (mode) => {
    metalMats.forEach((m) => {
      m.wireframe = false;
      if (mode === 'obsidian') {
        m.color.setHex(0x1e2530);
        m.metalness = 0.88;
        m.roughness = 0.14;
        m.clearcoat = 1.0;
        m.clearcoatRoughness = 0.08;
      } else if (mode === 'wireframe') {
        m.color.setHex(0xd4e2f2);
        m.metalness = 0.45;
        m.roughness = 0.35;
        m.wireframe = true;
      } else {
        m.color.setHex(m === outerRingMat || m === xMat ? 0xdce2ea : 0xc5d0de);
        m.metalness = 0.92;
        m.roughness = 0.18;
        m.clearcoat = 0.78;
        m.clearcoatRoughness = 0.15;
      }
      m.needsUpdate = true;
    });
    discMat.visible = mode !== 'wireframe';
    backingDisc.visible = mode !== 'wireframe';
    orbitalMat.opacity = mode === 'wireframe' ? 0.62 : 0.38;
    warmOrbitalMat.opacity = mode === 'wireframe' ? 0.56 : 0.38;
    meridianCage.material.opacity = mode === 'wireframe' ? 0.16 : 0.065;
    shardMat.wireframe = mode === 'wireframe';
  };

  applyMaterialMode('titanium');

  return {
    root,
    partMap,
    ringA,
    ringB,
    conduitA,
    conduitB,
    conduitMatA,
    conduitMatB,
    coreHalo,
    coreHaloMat,
    meridianCage,
    ringBelt,
    beltGroup,
    shardData,
    satellites: [sat1, sat2, sat3],
    applyMaterialMode
  };
}

function buildGpuSignalWave() {
  const geo = new THREE.PlaneGeometry(36, 20, 110, 64);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFreq: { value: 1.0 },
      uRippleAge: { value: 99 },
      uRippleStrength: { value: 0 },
      uOpacity: { value: 0.45 },
      uPointerXZ: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uFreq;
      uniform float uRippleAge;
      uniform float uRippleStrength;
      uniform vec2 uPointerXZ;
      uniform float uPointerActive;
      varying vec2 vLocalXZ;
      varying float vElev;
      varying float vPtrGlow;
      void main() {
        vec3 pos = position;
        float x = pos.x;
        float z = pos.z;
        float wt = uTime * (0.7 + uFreq * 0.45);
        float y =
          sin(x * (0.34 * uFreq) + wt) * 0.48 +
          cos(z * (0.42 * uFreq) - wt * 0.8) * 0.32 +
          sin((x + z) * (0.24 * uFreq) + wt * 0.65) * 0.22;

        // Subtle 2.4 GHz carrier ridges
        float carrier = exp(-pow(sin(x * 0.52 + wt * 0.3), 2.0) * 6.0) * 0.34;
        y += carrier;

        // Cursor-reactive luminous mound & ripple
        float ptrDist = length(vec2(x, z) - uPointerXZ);
        float ptrEnv = exp(-ptrDist * ptrDist * 0.085) * uPointerActive;
        y += (0.58 + 0.32 * sin(ptrDist * 2.2 - uTime * 5.2)) * ptrEnv;
        vPtrGlow = ptrEnv;

        if (uRippleStrength > 0.001) {
          float d = length(vec2(x, z));
          float ripR = uRippleAge * 8.2;
          float env = exp(-pow(d - ripR, 2.0) * 0.34);
          y += sin((d - ripR) * 3.4) * 1.25 * env * uRippleStrength;
        }

        pos.y = y;
        vLocalXZ = vec2(x, z);
        vElev = y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vLocalXZ;
      varying float vElev;
      varying float vPtrGlow;
      void main() {
        vec2 grid = abs(fract(vLocalXZ * 0.65 - 0.5) - 0.5) / max(fwidth(vLocalXZ * 0.65), vec2(0.002));
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        float rad = length(vLocalXZ / vec2(17.5, 9.8));
        float fade = 1.0 - smoothstep(0.45, 1.0, rad);

        float normY = clamp((vElev + 0.8) / 2.0, 0.0, 1.0);
        vec3 lowCol = vec3(0.18, 0.28, 0.42);
        vec3 midCol = vec3(0.62, 0.78, 0.94);
        vec3 peakCol = vec3(0.92, 0.81, 0.62);
        vec3 col = mix(lowCol, midCol, smoothstep(0.0, 0.6, normY));
        col = mix(col, peakCol, smoothstep(0.62, 1.0, normY));
        col = mix(col, vec3(0.95, 0.84, 0.62), clamp(vPtrGlow * 0.85, 0.0, 0.85));

        float fill = 0.08 * normY + 0.14 * vPtrGlow;
        float alpha = (line * (0.48 + normY * 0.52 + vPtrGlow * 0.7) + fill) * fade * min(1.0, uOpacity + vPtrGlow * 0.28);
        gl_FragColor = vec4(col * (0.85 + normY * 0.65 + vPtrGlow * 0.5), clamp(alpha, 0.0, 0.94));
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);

  // Subtle 48-bar 3D RF Spectrum Analyzer Horizon
  const barCount = 48;
  const barGeo = new THREE.BoxGeometry(0.28, 1.0, 0.28);
  barGeo.translate(0, 0.5, 0);
  const barMat = new THREE.MeshBasicMaterial({
    color: 0xa6c8eb,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const bars = new THREE.InstancedMesh(barGeo, barMat, barCount);
  bars.position.set(0, -0.35, -7.2);

  const group = new THREE.Group();
  group.add(mesh, bars);
  group.position.set(0, -3.5, -2.5);

  return { group, mat, bars, barMat, barCount };
}

export function createSpatialWorld(canvas) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobileScreen = () => window.innerWidth <= 640;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06080c);
  scene.fog = new THREE.FogExp2(0x06080c, 0.022);
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 0.2, 9.2);

  // Post-processing pipeline with graceful fallback
  let composer = null;
  let bloomPass = null;
  let bloomEnabled = !reducedMotion;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.44,
      0.52,
      0.76
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch {
    composer = null;
    bloomPass = null;
  }

  const getViewportTier = () => {
    const w = window.innerWidth;
    if (w <= 640) return 'mobile';
    if (w <= 960) return 'tablet';
    return 'desktop';
  };

  const getVisibleHalfExtents = (targetZ, camZ) => {
    const dist = Math.max(1, camZ - targetZ);
    const vHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const hHalf = vHalf * camera.aspect;
    return { dist, vHalf, hHalf };
  };

  // Multi-layer custom GLSL anti-aliased starfield (1800 stars across 3 shells)
  const starsNear = buildShaderStarfield(420, 11, 26, 0.48);
  const starsMid = buildShaderStarfield(680, 26, 46, 0.42);
  const starsFar = buildShaderStarfield(700, 46, 76, 0.38);
  scene.add(starsNear.points, starsMid.points, starsFar.points);

  const updateCameraProjection = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    if (aspect < 1) {
      camera.fov = Math.min(68, Math.max(40, 40 / Math.max(0.56, Math.pow(aspect, 0.62))));
    } else if (h <= 500) {
      camera.fov = 44;
    } else {
      camera.fov = aspect > 2.0 ? 36 : 40;
    }
    camera.updateProjectionMatrix();

    const pr = Math.min(window.devicePixelRatio || 1, isMobileScreen() ? 1.4 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
    starsNear.mat.uniforms.uPixelRatio.value = pr;
    starsMid.mat.uniforms.uPixelRatio.value = pr;
    starsFar.mat.uniforms.uPixelRatio.value = pr;
  };
  updateCameraProjection();

  // Procedural deep-space nebula sky-dome
  const skyDome = createNebulaSkyDome();
  scene.add(skyDome.mesh);

  // Soft deep-space nebula sprites
  const nebulaTexBlue = createNebulaTexture('rgba(92, 138, 192, 0.22)', 'rgba(34, 54, 84, 0.08)');
  const nebulaTexWarm = createNebulaTexture('rgba(217, 197, 160, 0.14)', 'rgba(72, 60, 44, 0.05)');
  const nebulae = [
    { pos: [-11, 5.5, -24], scale: 28, tex: nebulaTexBlue, drift: 0.14 },
    { pos: [12, -3.5, -28], scale: 32, tex: nebulaTexWarm, drift: -0.11 },
    { pos: [2, 8, -34], scale: 36, tex: nebulaTexBlue, drift: 0.08 },
    { pos: [-9, -6, -30], scale: 26, tex: nebulaTexBlue, drift: -0.09 }
  ].map((n) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: n.tex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false
    }));
    sp.position.set(n.pos[0], n.pos[1], n.pos[2]);
    sp.scale.set(n.scale, n.scale * 0.75, 1);
    scene.add(sp);
    return { sprite: sp, baseX: n.pos[0], baseY: n.pos[1], drift: n.drift };
  });

  // Hyperspace warp streak system
  const warpStreaks = buildWarpStreaks(160);
  if (!reducedMotion) scene.add(warpStreaks.lines);

  // Lighting
  const keyLight = new THREE.DirectionalLight(0xf3f6fa, 1.55);
  keyLight.position.set(5, 8, 9);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd9c5a0, 1.35);
  rimLight.position.set(-8, 2.5, -5);
  scene.add(rimLight);

  const coolFill = new THREE.DirectionalLight(0x88aad0, 0.85);
  coolFill.position.set(7, -4, -6);
  scene.add(coolFill);

  const pointerLight = new THREE.PointLight(0xdbe8f8, 2.2, 22, 1.4);
  pointerLight.position.set(0, 1, 5);
  scene.add(pointerLight);

  // Main DX4 Sculpture
  const sculpture = buildDx4Sculpture();
  scene.add(sculpture.root);

  // Studio hardware specimens container
  const studioRoot = new THREE.Group();
  studioRoot.visible = false;
  const rfsuite = buildEsp32RfSuite();
  const drone = buildDetailedMiniDrone();
  const sumobot = buildDetailedSumobot();
  rfsuite.root.visible = false;
  drone.root.visible = false;
  sumobot.root.visible = false;
  studioRoot.add(rfsuite.root, drone.root, sumobot.root);
  scene.add(studioRoot);

  const studioModels = {
    rfsuite,
    drone,
    sumobot
  };

  // Real-time 3D 6-Act Origin Film system
  const storyFilm = createStoryFilmSystem(scene);
  storyFilm.group.visible = false;

  // Expanding 3D shockwave pool (supports exact hit position & quaternion)
  const shockwaves = [];
  const spawnShockwave = (color = 0xd9c5a0, originGroup = sculpture.root, hitPos = null, scaleStart = 1.0) => {
    const baseRadius = hitPos ? 0.28 : 1.85;
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(baseRadius, hitPos ? 0.022 : 0.03, 12, 72),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false })
    );
    if (hitPos) {
      mesh.position.copy(hitPos);
      mesh.lookAt(camera.position);
    } else if (originGroup) {
      mesh.position.copy(originGroup.position);
      mesh.rotation.copy(originGroup.rotation);
    }
    mesh.scale.setScalar(scaleStart);
    scene.add(mesh);
    shockwaves.push({ mesh, age: 0, duration: hitPos ? 0.95 : 1.45, maxExpand: hitPos ? 6.5 : 3.2 });
  };

  // Shooting comet streak
  const cometGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-3.6, 0.95, 0)
  ]);
  const cometMat = new THREE.LineBasicMaterial({ color: 0xe6effa, transparent: true, opacity: 0 });
  const comet = new THREE.Line(cometGeo, cometMat);
  scene.add(comet);
  let cometTimer = 2.8;
  let cometActive = false;
  let cometAge = 0;
  const cometStart = new THREE.Vector3();
  const cometDir = new THREE.Vector3();

  // GPU-driven 2.4 GHz RF Signal Wave terrain + Analyzer Horizon
  const wave = buildGpuSignalWave();
  scene.add(wave.group);

  // Stage anchors with cached rects (zero per-frame getBoundingClientRect)
  const heroStageEl = document.querySelector('.hero-stage');
  const studioStageEl = document.querySelector('.studio-stage');
  const cachedRects = { hero: null, studio: null };

  const snapshotRect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  };

  const refreshStageRects = () => {
    cachedRects.hero = snapshotRect(heroStageEl);
    cachedRects.studio = snapshotRect(studioStageEl);
  };
  refreshStageRects();

  let stageResizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    stageResizeObserver = new ResizeObserver(() => refreshStageRects());
    if (heroStageEl) stageResizeObserver.observe(heroStageEl);
    if (studioStageEl) stageResizeObserver.observe(studioStageEl);
  }

  const getStageWorldPos = (rectKey, targetZ, camZ) => {
    const rect = cachedRects[rectKey];
    if (!rect) return null;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (rect.width < 20 || rect.height < 20) return null;
    if (rect.bottom < 0 || rect.top > h) return null;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const ndcX = THREE.MathUtils.clamp((cx / w) * 2 - 1, -0.85, 0.85);
    const ndcY = THREE.MathUtils.clamp(-(cy / h) * 2 + 1, -0.78, 0.78);
    const { vHalf, hHalf } = getVisibleHalfExtents(targetZ, camZ);
    const x = ndcX * hHalf;
    const y = ndcY * vHalf + 0.08;
    const stageWorldW = (rect.width / w) * hHalf * 2;
    const stageWorldH = (rect.height / h) * vHalf * 2;
    const fitScale = THREE.MathUtils.clamp(Math.min(stageWorldW, stageWorldH) / 7.1, 0.36, 1.12);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(fitScale)) return null;
    return { x, y, fitScale };
  };

  // Interactive state
  let scrollProgress = 0;
  let lastScrollProgress = 0;
  let scrollVelocity = 0;
  let activeSection = 'hero';
  let activeStudioModel = 'dx4';
  let cameraPreset = 'orbit';
  let autoSpin = true;
  let zoomTarget = 1.0;
  let zoomCurrent = 1.0;
  let materialMode = 'titanium';
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let waveFreqTarget = 1.0;
  let waveFreqCurrent = 1.0;
  let warpTarget = 1.0;
  let warpCurrent = 1.0;
  let highlightedPart = null;
  let hoveredPart = null;
  let lockedInspect = null;
  let rippleAge = 99;
  let rippleStrength = 0;
  let actionAge = 99;
  let actionBoost = 0;
  let inspectCallback = null;
  let explodeChangeCallback = null;
  let zoomChangeCallback = null;
  let lastInspectKey = '';

  // Cursor-projected point on RF wave plane (reused, zero allocations)
  const wavePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 3.4);
  const waveHit = new THREE.Vector3();
  const pointerWaveXZ = new THREE.Vector2(0, 0);
  let pointerWaveActive = 0;
  let pointerWaveTarget = 0;

  // Real-time 3D Film playback state
  let filmActive = false;
  let filmBlend = 0;
  let filmAct = 0;
  let filmActProgress = 0;
  const filmLookCurrent = new THREE.Vector3(0, 0, -1.2);
  const normalCamTarget = new THREE.Vector3();
  const normalLookTarget = new THREE.Vector3(0, 0, -1.2);

  // Pointer & drag rotation state
  let pointerX = 0;
  let pointerY = 0;
  let lastClientX = 0;
  let lastClientY = 0;
  let dragActive = false;
  let downX = 0;
  let downY = 0;
  let lastDragX = 0;
  let lastDragY = 0;
  let spinYaw = 0;
  let spinPitch = 0;
  let velYaw = 0;
  let velPitch = 0;

  // Raycaster for Studio + Hero inspection & RF wave interaction
  const raycaster = new THREE.Raycaster();
  const ndcPointer = new THREE.Vector2();

  const clearHoverState = () => {
    if (heroStageEl) heroStageEl.classList.remove('is-hovering-part');
    if (studioStageEl) studioStageEl.classList.remove('is-hovering-part');
    hoveredPart = null;
    if (!lockedInspect && lastInspectKey !== '') {
      lastInspectKey = '';
      if (inspectCallback) inspectCallback(null);
    }
  };

  const getActiveInspectTarget = () => {
    if (activeSection === 'hero') return { el: heroStageEl, rect: cachedRects.hero, obj: sculpture.root, allowLock: false };
    if (activeSection === 'studio') {
      const obj = activeStudioModel === 'dx4' ? sculpture.root : studioModels[activeStudioModel]?.root;
      return { el: studioStageEl, rect: cachedRects.studio, obj, allowLock: true };
    }
    return null;
  };

  const updateInspection = (clientX, clientY) => {
    if (dragActive || filmActive) {
      clearHoverState();
      return;
    }

    const ctx = getActiveInspectTarget();
    if (!ctx || !ctx.rect || !ctx.obj) {
      clearHoverState();
      return;
    }

    const r = ctx.rect;
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) {
      clearHoverState();
      return;
    }

    ndcPointer.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ndcPointer.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    raycaster.setFromCamera(ndcPointer, camera);

    const hits = raycaster.intersectObject(ctx.obj, true);
    const hit = hits.find((h) => h.object?.userData?.partLabel);
    if (hit) {
      const { partKey, partLabel, partDetail } = hit.object.userData;
      const isDx4 = activeSection === 'hero' || activeStudioModel === 'dx4';
      hoveredPart = isDx4 ? (partKey || null) : null;
      if (ctx.el) ctx.el.classList.add('is-hovering-part');
      if (inspectCallback && !lockedInspect) {
        const key = `${activeSection}:${activeStudioModel}:${partKey}:${partLabel}`;
        lastInspectKey = key;
        inspectCallback({
          label: partLabel,
          detail: partDetail || '',
          x: clientX - r.left,
          y: clientY - r.top,
          locked: false,
          inStudio: activeSection === 'studio'
        });
      }
    } else {
      clearHoverState();
    }
  };

  const updateWavePointer = (clientX, clientY) => {
    if (filmActive) {
      pointerWaveTarget = 0;
      return;
    }
    ndcPointer.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    ndcPointer.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    raycaster.setFromCamera(ndcPointer, camera);
    wavePlane.constant = -curWaveY;
    if (raycaster.ray.intersectPlane(wavePlane, waveHit)) {
      pointerWaveXZ.set(
        THREE.MathUtils.clamp(waveHit.x, -17.5, 17.5),
        THREE.MathUtils.clamp(waveHit.z + 2.5, -9.8, 9.8)
      );
      pointerWaveTarget = 1.0;
    } else {
      pointerWaveTarget = 0;
    }
  };

  const onPointerMove = (e) => {
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    if (e.pointerType !== 'touch') {
      pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      updateWavePointer(e.clientX, e.clientY);
      updateInspection(e.clientX, e.clientY);
    }

    if (dragActive) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      velYaw = dx * 0.011;
      velPitch = dy * 0.0085;
      spinYaw += velYaw;
      spinPitch = Math.max(-1.08, Math.min(1.08, spinPitch + velPitch));
    }
  };

  const onPointerLeaveWindow = () => {
    pointerWaveTarget = 0;
    clearHoverState();
  };

  const canStartDrag = (target) => {
    if (!target) return false;
    if (target.closest('button, a, input, textarea, select, .glass-card, .project-card, .studio-dock, .studio-toolbar, .stage-quick-bar, .site-nav, .modal-dialog, .mobile-nav, .cert-showcase')) {
      return false;
    }
    return true;
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!canStartDrag(e.target)) return;
    if (e.pointerType === 'touch' && !e.target.closest('[data-drag-stage]')) return;
    dragActive = true;
    downX = e.clientX;
    downY = e.clientY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
  };

  const onPointerUp = (e) => {
    if (!dragActive) return;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    dragActive = false;

    // Treat clean tap/click (< 6px) inside Studio/Hero stage as direct 3D interaction
    if (moved < 6 && !filmActive) {
      const ctx = getActiveInspectTarget();
      if (!ctx || !ctx.rect || !ctx.obj) return;
      const r = ctx.rect;
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;

      ndcPointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      ndcPointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObject(ctx.obj, true);
      const hit = hits.find((h) => h.object?.userData?.partLabel);

      if (hit && ctx.allowLock) {
        const { partKey, partLabel, partDetail } = hit.object.userData;
        lockedInspect = {
          partKey: activeStudioModel === 'dx4' ? (partKey || null) : null,
          label: partLabel,
          detail: partDetail || ''
        };
        if (inspectCallback) {
          inspectCallback({
            label: partLabel,
            detail: partDetail || '',
            x: e.clientX - r.left,
            y: e.clientY - r.top,
            locked: true,
            inStudio: true
          });
        }
        spawnShockwave(0xd9c5a0, null, hit.point, 0.85);
        rippleAge = 0;
        rippleStrength = Math.max(rippleStrength, 0.72);
      } else {
        if (ctx.allowLock && lockedInspect) {
          lockedInspect = null;
          lastInspectKey = '';
          if (inspectCallback) inspectCallback(null);
        }
        rippleAge = 0;
        rippleStrength = Math.max(rippleStrength, 0.85);
        spawnShockwave(0x8ec5f0, ctx.obj);
      }
    }
  };

  const onDoubleClick = (e) => {
    if (filmActive || !canStartDrag(e.target)) return;
    if (!e.target.closest('[data-drag-stage]')) return;
    const nextExplode = explodeTarget > 0.3 ? 0 : 0.72;
    explodeTarget = nextExplode;
    if (explodeChangeCallback) explodeChangeCallback(Math.round(nextExplode * 100));
    const origin = (activeSection === 'studio' && activeStudioModel !== 'dx4') ? studioRoot : sculpture.root;
    spawnShockwave(nextExplode > 0 ? 0xd9c5a0 : 0x8ec5f0, origin);
    rippleAge = 0;
    rippleStrength = 1;
  };

  const onWheel = (e) => {
    if (filmActive || activeSection !== 'studio') return;
    if (!(e.ctrlKey || e.shiftKey)) return;
    if (!studioStageEl || !cachedRects.studio) return;
    const r = cachedRects.studio;
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    zoomTarget = THREE.MathUtils.clamp(zoomTarget + delta, 0.72, 1.45);
    if (zoomChangeCallback) zoomChangeCallback(Math.round(zoomTarget * 100));
  };

  const onResize = () => {
    updateCameraProjection();
    refreshStageRects();
  };

  const onScrollRects = () => {
    refreshStageRects();
  };

  let lastNow = performance.now();
  const onVisibilityChange = () => {
    if (!document.hidden) {
      lastNow = performance.now();
      refreshStageRects();
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('dblclick', onDoubleClick);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScrollRects, { passive: true });
  document.addEventListener('pointerleave', onPointerLeaveWindow, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onResize, { passive: true });
  }

  const getTargetTransform = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isTiny = w <= 420;
    const isCompactHeight = h <= 540 && w > h;
    const tier = getViewportTier();
    const isNarrow = tier !== 'desktop';

    const getBgMetrics = (z, camZ, desktopScale, narrowRatio) => {
      const { hHalf, vHalf } = getVisibleHalfExtents(z, camZ);
      const sideX = Math.min(4.2, Math.max(2.15, hHalf * 0.44));
      const narrowScale = THREE.MathUtils.clamp(Math.min(hHalf, vHalf) * narrowRatio, 0.36, 0.72);
      const scale = isNarrow ? narrowScale : Math.min(desktopScale, THREE.MathUtils.clamp(hHalf * 0.145, 0.62, desktopScale));
      return { sideX, scale };
    };

    if (activeSection === 'about') {
      const z = isNarrow ? -3.1 : -1.1;
      const camZ = isNarrow ? 10.6 : 9.6;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.9, 0.125);
      return isNarrow
        ? { x: 0, y: tier === 'mobile' ? 2.0 : 1.8, z, scale, camZ, waveY: -4.4, waveOpacity: 0.24 }
        : { x: sideX, y: 0.2, z, scale, camZ, waveY: -3.8, waveOpacity: 0.28 };
    }
    if (activeSection === 'story') {
      const z = isNarrow ? -4.2 : -2.0;
      const camZ = isNarrow ? 10.2 : 9.2;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.88, 0.13);
      return isNarrow
        ? { x: 0, y: 1.45, z, scale, camZ, waveY: -3.6, waveOpacity: 0.34 }
        : { x: sideX, y: 0.32, z, scale, camZ, waveY: -3.2, waveOpacity: 0.42 };
    }
    if (activeSection === 'work') {
      const z = isNarrow ? -4.4 : -2.4;
      const camZ = isNarrow ? 10.8 : 10.0;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.76, 0.115);
      return isNarrow
        ? { x: 0, y: 0.95, z, scale, camZ, waveY: -3.2, waveOpacity: 0.38 }
        : { x: sideX, y: 0.24, z, scale, camZ, waveY: -3.2, waveOpacity: 0.44 };
    }
    if (activeSection === 'studio') {
      const z = tier === 'mobile' ? -0.5 : (tier === 'tablet' ? -0.1 : 0.35);
      const baseCamZ = tier === 'mobile' ? 9.8 : (tier === 'tablet' ? 9.1 : (isCompactHeight ? 9.3 : 8.5));
      const pos = getStageWorldPos('studio', z, baseCamZ);
      const fallbackScale = isTiny ? 0.48 : (tier === 'mobile' ? 0.56 : (tier === 'tablet' ? 0.76 : 0.96));
      return {
        x: pos ? pos.x : 0,
        y: pos ? pos.y : (tier === 'mobile' ? 0.35 : 0.18),
        z,
        scale: pos ? pos.fitScale : fallbackScale,
        camZ: baseCamZ,
        waveY: tier === 'mobile' ? -3.4 : -3.0,
        waveOpacity: 0.54
      };
    }
    if (activeSection === 'certs') {
      const z = isNarrow ? -4.5 : -2.8;
      const camZ = isNarrow ? 10.8 : 10.4;
      const { sideX, scale } = getBgMetrics(z, camZ, 0.68, 0.112);
      return isNarrow
        ? { x: 0, y: 1.15, z, scale, camZ, waveY: -3.6, waveOpacity: 0.26 }
        : { x: -sideX, y: 0.15, z, scale, camZ, waveY: -3.4, waveOpacity: 0.3 };
    }
    if (activeSection === 'signal') {
      const z = isNarrow ? -2.8 : -2.4;
      const camZ = isNarrow ? 10.4 : 9.8;
      const { scale } = getBgMetrics(z, camZ, 0.76, 0.12);
      return isNarrow
        ? { x: 0, y: 1.4, z, scale, camZ, waveY: -2.7, waveOpacity: 0.42 }
        : { x: 0, y: 1.1, z, scale, camZ, waveY: -2.65, waveOpacity: 0.48 };
    }
    const z = tier === 'mobile' ? -0.6 : 0.1;
    const camZ = tier === 'mobile' ? 10.0 : (tier === 'tablet' ? 9.6 : (isCompactHeight ? 9.6 : 9.2));
    const pos = getStageWorldPos('hero', z, camZ);
    const { hHalf } = getVisibleHalfExtents(z, camZ);
    const fallbackX = isNarrow ? 0 : Math.min(2.8, hHalf * 0.34);
    const fallbackScale = isTiny ? 0.48 : (tier === 'mobile' ? 0.56 : (tier === 'tablet' ? 0.74 : 0.92));
    return {
      x: pos ? pos.x : fallbackX,
      y: pos ? pos.y : (isNarrow ? 1.25 : 0.12),
      z,
      scale: pos ? pos.fitScale : fallbackScale,
      camZ,
      waveY: tier === 'mobile' ? -3.9 : -3.4,
      waveOpacity: 0.38
    };
  };

  const applyStudioMaterial = (mode) => {
    sculpture.applyMaterialMode(mode);
    Object.values(studioModels).forEach((m) => m.applyMaterialMode(mode));
  };

  const initTgt = getTargetTransform();
  let curX = initTgt.x;
  let curY = initTgt.y;
  let curZ = initTgt.z;
  let curScale = initTgt.scale;
  let curCamZ = initTgt.camZ;
  let curWaveY = initTgt.waveY;
  let curWaveOp = initTgt.waveOpacity;

  const dummy = new THREE.Object3D();
  let elapsed = 0;
  let disposed = false;
  let rafId = 0;

  const animate = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const motionScale = reducedMotion ? 0.2 : 1.0;

    // Scroll velocity & warp boost
    const rawVel = (scrollProgress - lastScrollProgress) / dt;
    lastScrollProgress = scrollProgress;
    scrollVelocity += (rawVel - scrollVelocity) * Math.min(1, dt * 6);
    warpCurrent += (warpTarget - warpCurrent) * Math.min(1, dt * 3.5);
    zoomCurrent += (zoomTarget - zoomCurrent) * Math.min(1, dt * 4.8);
    const warpSpeed = warpCurrent + Math.min(2.6, Math.abs(scrollVelocity) * 2.4);

    elapsed += dt * motionScale;

    if (!dragActive) {
      spinYaw += velYaw;
      spinPitch = Math.max(-1.08, Math.min(1.08, spinPitch + velPitch));
      velYaw *= Math.exp(-4.2 * dt);
      velPitch *= Math.exp(-4.2 * dt);
    }

    // Signature model action envelope (0 -> 1 -> 0 over 2.4s)
    if (actionAge < 2.4) {
      actionAge += dt;
      const p = Math.min(1, actionAge / 2.4);
      actionBoost = Math.sin(p * Math.PI) * (1 - p * 0.2);
    } else {
      actionBoost = 0;
    }

    // Film mode blend
    filmBlend += ((filmActive ? 1 : 0) - filmBlend) * Math.min(1, dt * 3.8);
    storyFilm.update(dt, filmAct, filmActProgress, elapsed, filmBlend);

    // Chapter transforms
    const tgt = getTargetTransform();
    const k = Math.min(1, dt * 4.4);
    curX += (tgt.x - curX) * k;
    curY += (tgt.y - curY) * k;
    curZ += (tgt.z - curZ) * k;
    curScale += (tgt.scale - curScale) * k;
    curCamZ += (tgt.camZ - curCamZ) * k;
    curWaveY += (tgt.waveY - curWaveY) * k;
    curWaveOp += (tgt.waveOpacity - curWaveOp) * k;

    // Determine which centerpiece is shown
    const inStudioSpecimen = !filmActive && activeSection === 'studio' && activeStudioModel !== 'dx4';
    const showDx4InFilm = filmActive && filmAct === 5;
    const showDx4Normal = !filmActive && !inStudioSpecimen;

    sculpture.root.visible = showDx4InFilm || showDx4Normal;
    studioRoot.visible = inStudioSpecimen;

    // Camera preset rotation offsets for Studio
    let presetYaw = 0;
    let presetPitch = 0;
    let presetZoom = 1.0;
    if (!filmActive && activeSection === 'studio') {
      if (cameraPreset === 'macro') {
        presetZoom = 1.28;
        presetPitch = 0.08;
      } else if (cameraPreset === 'top') {
        presetPitch = 0.88;
        presetZoom = 0.96;
      } else if (cameraPreset === 'side') {
        presetYaw = Math.PI * 0.5;
        presetPitch = 0.05;
      }
    }

    const activeScaleBoost = !filmActive && activeSection === 'studio' ? zoomCurrent * presetZoom : 1.0;
    const useAutoMotion = autoSpin && (!filmActive && activeSection === 'studio' ? cameraPreset === 'orbit' : true);
    const autoYaw = useAutoMotion ? Math.sin(elapsed * 0.35) * 0.18 : 0;
    const specimenIdleYaw = (inStudioSpecimen && useAutoMotion) ? elapsed * 0.18 : 0;
    const rotFollow = Math.min(1, dt * (dragActive ? 15 : 8.5));

    const targetRotY = spinYaw + presetYaw + pointerX * (useAutoMotion ? 0.24 : 0.08) + autoYaw + (inStudioSpecimen ? specimenIdleYaw : scrollProgress * 0.85);
    const targetRotX = spinPitch + presetPitch - pointerY * (useAutoMotion ? 0.16 : 0.06) + (useAutoMotion ? Math.cos(elapsed * 0.28) * 0.05 : 0);

    if (showDx4InFilm) {
      sculpture.root.position.set(0, Math.sin(elapsed * 0.9) * 0.14, 0);
      sculpture.root.scale.lerp(new THREE.Vector3(1.02, 1.02, 1.02), Math.min(1, dt * 4));
      sculpture.root.rotation.y += (elapsed * 0.26 - sculpture.root.rotation.y) * Math.min(1, dt * 4);
      sculpture.root.rotation.x += (0.06 - sculpture.root.rotation.x) * Math.min(1, dt * 4);
    } else if (showDx4Normal) {
      sculpture.root.position.set(curX, curY + (useAutoMotion ? Math.sin(elapsed * 0.9) * 0.11 : 0), curZ);
      sculpture.root.scale.setScalar(curScale * activeScaleBoost);
      sculpture.root.rotation.y += (targetRotY - sculpture.root.rotation.y) * rotFollow;
      sculpture.root.rotation.x += (targetRotX - sculpture.root.rotation.x) * rotFollow;
    }

    if (inStudioSpecimen) {
      const specimenScale = activeStudioModel === 'drone' ? 1.05 : (activeStudioModel === 'sumobot' ? 1.0 : 1.12);
      studioRoot.position.set(curX, curY + (useAutoMotion ? Math.sin(elapsed * 0.95) * 0.08 : 0), curZ);
      studioRoot.scale.setScalar(curScale * specimenScale * activeScaleBoost);
      studioRoot.rotation.y += (targetRotY - studioRoot.rotation.y) * rotFollow;
      studioRoot.rotation.x += ((targetRotX + 0.22) - studioRoot.rotation.x) * rotFollow;

      Object.entries(studioModels).forEach(([key, model]) => {
        model.root.visible = key === activeStudioModel;
        if (model.root.visible) {
          model.update(dt, elapsed, explodeCurrent, waveFreqCurrent, rippleStrength, actionBoost);
        }
      });
    }

    // DX4 core animations (with Resonance Surge actionBoost)
    const energyPulse = Math.min(1, rippleStrength + actionBoost);
    sculpture.ringA.rotation.z = elapsed * (0.22 + actionBoost * 0.9) * warpCurrent;
    sculpture.ringB.rotation.z = -elapsed * (0.16 + actionBoost * 0.75) * warpCurrent;
    sculpture.conduitA.rotation.y = elapsed * (0.28 + actionBoost * 1.1) * warpCurrent;
    sculpture.conduitB.rotation.x = -elapsed * (0.22 + actionBoost * 0.95) * warpCurrent;
    sculpture.conduitMatA.uniforms.uTime.value = elapsed;
    sculpture.conduitMatB.uniforms.uTime.value = elapsed;
    sculpture.conduitMatA.uniforms.uPulse.value = energyPulse;
    sculpture.conduitMatB.uniforms.uPulse.value = energyPulse;
    sculpture.coreHaloMat.uniforms.uTime.value = elapsed;
    sculpture.coreHaloMat.uniforms.uPulse.value = energyPulse;
    sculpture.coreHalo.scale.setScalar(1 + explodeCurrent * 0.26 + energyPulse * 0.26);
    sculpture.meridianCage.rotation.y = -elapsed * 0.08 * warpCurrent;
    sculpture.meridianCage.rotation.x = elapsed * 0.05 * warpCurrent;

    // Explode layers smoothly along Z
    explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 5.8);
    const activeHighlight = (lockedInspect && lockedInspect.partKey) || hoveredPart || highlightedPart;
    const partKeys = Object.keys(sculpture.partMap);
    for (let i = 0; i < partKeys.length; i++) {
      const key = partKeys[i];
      const part = sculpture.partMap[key];
      const desiredZ = part.baseZ + part.explodeZ * explodeCurrent;
      part.group.position.z += (desiredZ - part.group.position.z) * Math.min(1, dt * 7.2);

      const isHi = activeHighlight === key || (activeHighlight === 'monochrome' && key !== 'orbitals' && key !== 'backing');
      const hiColor = activeHighlight === 'monochrome' ? 0xc5d6e6 : 0xd9c5a0;
      const hiTarget = isHi ? (activeHighlight === 'monochrome' ? 0.28 : 0.44) : 0;
      part.mats.forEach((m) => {
        if (!m.emissive) return;
        m.emissive.setHex(hiColor);
        m.emissiveIntensity += (hiTarget - m.emissiveIntensity) * Math.min(1, dt * 8);
      });
    }

    // Keplerian instanced titanium ring belt (centrifugal flare on fast drag spin)
    const dragFlare = Math.min(0.45, Math.abs(velYaw) * 4.5);
    const beltExpand = 1 + explodeCurrent * 0.34 + dragFlare + actionBoost * 0.28;
    const beltSpeed = warpCurrent + dragFlare * 2.2 + actionBoost * 1.8;
    for (let i = 0; i < sculpture.shardData.length; i++) {
      const s = sculpture.shardData[i];
      const a = s.angle + elapsed * s.speed * beltSpeed;
      const r = s.radius * beltExpand;
      dummy.position.set(Math.cos(a) * r, s.yOff, Math.sin(a) * r);
      dummy.rotation.set(s.spin + elapsed * 0.7, s.spin + elapsed * 0.5, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      sculpture.ringBelt.setMatrixAt(i, dummy.matrix);
    }
    sculpture.ringBelt.instanceMatrix.needsUpdate = true;

    // 3 Orbiting Tech Probes
    const [sat1, sat2, sat3] = sculpture.satellites;
    const t1 = elapsed * 0.52 * warpCurrent;
    sat1.position.set(Math.cos(t1) * 3.15, Math.sin(t1) * 1.4, Math.sin(t1) * 2.2);
    sat1.rotation.set(elapsed * 0.6, -t1 + Math.PI * 0.5, 0);

    const t2 = -elapsed * 0.42 * warpCurrent + 2.1;
    sat2.position.set(Math.cos(t2) * 3.55, Math.cos(t2) * 1.8, Math.sin(t2) * 1.8);
    sat2.rotation.set(-elapsed * 0.5, t2, 0.25);

    const t3 = elapsed * 0.34 * warpCurrent + 4.1;
    sat3.position.set(Math.sin(t3) * 2.85, Math.cos(t3) * 2.6, Math.cos(t3) * 1.6);
    sat3.rotation.set(elapsed * 0.8, elapsed * 0.5, 0);

    // Expanding 3D shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += dt;
      const p = sw.age / sw.duration;
      if (p >= 1) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        shockwaves.splice(i, 1);
      } else {
        const s = 1 + p * (sw.maxExpand || 3.2);
        sw.mesh.scale.set(s, s, s);
        sw.mesh.material.opacity = (1 - p) * 0.85;
      }
    }

    // Shooting comet streak
    if (!reducedMotion) {
      if (!cometActive) {
        cometTimer -= dt;
        if (cometTimer <= 0) {
          cometActive = true;
          cometAge = 0;
          cometStart.set((Math.random() - 0.5) * 18 + 8, 6 + Math.random() * 6, -18 - Math.random() * 14);
          cometDir.set(-14 - Math.random() * 6, -4 - Math.random() * 3, 2);
        }
      } else {
        cometAge += dt;
        const cp = cometAge / 1.35;
        if (cp >= 1) {
          cometActive = false;
          cometMat.opacity = 0;
          cometTimer = 4.2 + Math.random() * 5.0;
        } else {
          comet.position.copy(cometStart).addScaledVector(cometDir, cp);
          cometMat.opacity = Math.sin(cp * Math.PI) * 0.75;
        }
      }
    }

    // Deep-space sky dome (slow rotation), shader stars & warp streaks
    skyDome.mesh.rotation.y = elapsed * 0.008;
    const filmWarpBoost = filmActive && filmAct === 4 ? 2.8 : (filmActive ? 1.15 : 1.0);
    starsNear.mat.uniforms.uTime.value = elapsed;
    starsMid.mat.uniforms.uTime.value = elapsed;
    starsFar.mat.uniforms.uTime.value = elapsed;
    starsNear.points.rotation.y += dt * 0.025 * warpSpeed * filmWarpBoost;
    starsNear.points.rotation.x = pointerY * 0.05;
    starsMid.points.rotation.y -= dt * 0.014 * warpSpeed * filmWarpBoost;
    starsMid.points.rotation.x = pointerY * 0.03;
    starsFar.points.rotation.y += dt * 0.008 * warpSpeed * filmWarpBoost;

    if (!reducedMotion) {
      const streakFactor = Math.max(0, (warpSpeed * filmWarpBoost) - 1.15);
      warpStreaks.mat.opacity = THREE.MathUtils.lerp(
        warpStreaks.mat.opacity,
        Math.min(0.68, streakFactor * 0.28),
        Math.min(1, dt * 4)
      );
      if (warpStreaks.mat.opacity > 0.01) {
        const stretch = 0.8 + streakFactor * 2.4;
        const pArr = warpStreaks.posAttr.array;
        for (let i = 0; i < warpStreaks.seeds.length; i++) {
          const sd = warpStreaks.seeds[i];
          sd.z += dt * sd.speed * (0.7 + streakFactor * 1.4);
          if (sd.z > 16) sd.z = -46;
          const x = Math.cos(sd.angle) * sd.radius;
          const y = Math.sin(sd.angle) * sd.radius * 0.72;
          const b = i * 6;
          pArr[b] = x;
          pArr[b + 1] = y;
          pArr[b + 2] = sd.z - stretch;
          pArr[b + 3] = x;
          pArr[b + 4] = y;
          pArr[b + 5] = sd.z;
        }
        warpStreaks.posAttr.needsUpdate = true;
      }
    }

    // Gentle nebula drift
    nebulae.forEach((n) => {
      n.sprite.position.x = n.baseX + Math.sin(elapsed * 0.08) * 1.8 * n.drift + pointerX * 0.9;
      n.sprite.position.y = n.baseY + Math.cos(elapsed * 0.07) * 1.1 * n.drift + pointerY * 0.6;
    });

    // Dynamic pointer light
    pointerLight.position.x += (pointerX * 6 - pointerLight.position.x) * Math.min(1, dt * 4);
    pointerLight.position.y += (pointerY * 4 + 1.5 - pointerLight.position.y) * Math.min(1, dt * 4);

    // GPU-driven 2.4 GHz RF Signal Wave + Analyzer Horizon
    waveFreqCurrent += (waveFreqTarget - waveFreqCurrent) * Math.min(1, dt * 4);
    if (rippleAge < 3.6) {
      rippleAge += dt;
      rippleStrength = Math.max(0, 1 - rippleAge / 3.6);
    } else {
      rippleStrength = 0;
    }

    pointerWaveActive += (pointerWaveTarget - pointerWaveActive) * Math.min(1, dt * 6);
    wave.group.position.y = curWaveY;
    wave.mat.uniforms.uTime.value = elapsed;
    wave.mat.uniforms.uFreq.value = waveFreqCurrent;
    wave.mat.uniforms.uRippleAge.value = rippleAge;
    wave.mat.uniforms.uRippleStrength.value = rippleStrength;
    wave.mat.uniforms.uOpacity.value = curWaveOp;
    wave.mat.uniforms.uPointerXZ.value.copy(pointerWaveXZ);
    wave.mat.uniforms.uPointerActive.value = pointerWaveActive;

    const showBars = !filmActive && (activeSection === 'studio' || activeSection === 'work');
    wave.bars.visible = showBars;
    if (showBars) {
      const wf = waveFreqCurrent;
      for (let i = 0; i < wave.barCount; i++) {
        const f = i / wave.barCount;
        const p1 = Math.exp(-Math.pow((f - 0.24) * 10, 2)) * (1.2 + 0.6 * Math.sin(elapsed * 2.8 * wf + i));
        const p2 = Math.exp(-Math.pow((f - 0.56) * 9, 2)) * (1.4 + 0.55 * Math.cos(elapsed * 2.1 * wf + i * 0.6));
        const p3 = Math.exp(-Math.pow((f - ((elapsed * 0.14 * wf) % 1)) * 18, 2)) * 1.1;
        const hVal = Math.max(0.14, (p1 + p2 + p3 + 0.18 + rippleStrength * 0.85) * 1.15);
        dummy.position.set((i - wave.barCount * 0.5) * 0.44, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, hVal, 1);
        dummy.updateMatrix();
        wave.bars.setMatrixAt(i, dummy.matrix);
      }
      wave.bars.instanceMatrix.needsUpdate = true;
    }

    wave.group.visible = !(filmActive && filmAct < 4);

    // Camera positioning
    if (filmBlend > 0.01) {
      const pose = storyFilm.getCameraPose(filmAct, filmActProgress, camera.aspect, elapsed);
      const camLerp = Math.min(1, dt * (filmActive ? 4.4 : 3.2));
      camera.position.lerp(pose.pos, camLerp);
      filmLookCurrent.lerp(pose.lookAt, camLerp);
      camera.lookAt(filmLookCurrent);
    } else {
      normalCamTarget.set(pointerX * 0.32, pointerY * 0.2 + 0.12, curCamZ);
      camera.position.lerp(normalCamTarget, Math.min(1, dt * 3.4));
      filmLookCurrent.lerp(normalLookTarget, Math.min(1, dt * 3.4));
      camera.lookAt(filmLookCurrent);
    }

    if (composer && bloomEnabled) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  rafId = requestAnimationFrame(animate);

  return {
    setScrollProgress(progress, sectionId) {
      scrollProgress = Math.max(0, Math.min(1, Number(progress) || 0));
      if (sectionId) activeSection = sectionId;
    },
    setExplode(amount) {
      explodeTarget = Math.max(0, Math.min(1, Number(amount) || 0));
    },
    setWaveFrequency(freq) {
      waveFreqTarget = Math.max(0.4, Math.min(2.4, Number(freq) || 1.0));
    },
    setWarpBoost(amount) {
      warpTarget = Math.max(0.2, Math.min(3.5, Number(amount) || 1.0));
    },
    setZoom(val) {
      zoomTarget = Math.max(0.72, Math.min(1.45, Number(val) || 1.0));
    },
    setStudioModel(key) {
      const valid = ['dx4', 'rfsuite', 'drone', 'sumobot'];
      activeStudioModel = valid.includes(key) ? key : 'dx4';
      hoveredPart = null;
      lockedInspect = null;
      actionAge = 99;
      actionBoost = 0;
      lastInspectKey = '';
      if (inspectCallback) inspectCallback(null);
      velYaw += 0.03;
    },
    setAutoSpin(enabled) {
      autoSpin = Boolean(enabled);
    },
    triggerModelAction() {
      actionAge = 0;
      rippleAge = 0;
      rippleStrength = 1;
      const origin = (!filmActive && activeSection === 'studio' && activeStudioModel !== 'dx4')
        ? studioRoot
        : sculpture.root;
      if (activeStudioModel === 'dx4' || activeSection !== 'studio') {
        spawnShockwave(0xd9c5a0, origin);
        spawnShockwave(0x8ec5f0, origin, null, 0.72);
        velYaw += 0.075;
      } else if (activeStudioModel === 'rfsuite') {
        spawnShockwave(0x8ec5f0, origin);
        spawnShockwave(0xd9c5a0, origin, null, 0.6);
      } else if (activeStudioModel === 'drone') {
        spawnShockwave(0x7ef2c2, origin, null, 0.85);
      } else if (activeStudioModel === 'sumobot') {
        spawnShockwave(0xffb74d, origin);
      }
    },
    setCameraPreset(preset) {
      const valid = ['orbit', 'macro', 'top', 'side'];
      cameraPreset = valid.includes(preset) ? preset : 'orbit';
      if (preset === 'orbit') {
        velYaw *= 0.2;
      } else {
        spinYaw = 0;
        spinPitch = 0;
        velYaw = 0;
        velPitch = 0;
      }
    },
    setBloomEnabled(enabled) {
      bloomEnabled = Boolean(enabled);
    },
    onInspectPart(cb) {
      inspectCallback = typeof cb === 'function' ? cb : null;
    },
    onExplodeChange(cb) {
      explodeChangeCallback = typeof cb === 'function' ? cb : null;
    },
    onZoomChange(cb) {
      zoomChangeCallback = typeof cb === 'function' ? cb : null;
    },
    setMaterialMode(mode) {
      materialMode = ['titanium', 'obsidian', 'wireframe'].includes(mode) ? mode : 'titanium';
      applyStudioMaterial(materialMode);
    },
    highlightPart(partKey) {
      highlightedPart = partKey || null;
    },
    pulseRipple() {
      rippleAge = 0;
      rippleStrength = 1;
      velYaw += 0.038;
      const origin = (!filmActive && activeSection === 'studio' && activeStudioModel !== 'dx4')
        ? studioRoot
        : sculpture.root;
      spawnShockwave(0xd9c5a0, origin);
    },
    setFilmMode(active) {
      filmActive = Boolean(active);
      if (filmActive) {
        dragActive = false;
      }
    },
    setFilmPlayback(actIndex, actProgress) {
      filmAct = Math.max(0, Math.min(5, Math.floor(actIndex) || 0));
      filmActProgress = Math.max(0, Math.min(1, Number(actProgress) || 0));
    },
    resetRotation() {
      spinYaw = 0;
      spinPitch = 0;
      velYaw = 0;
      velPitch = 0;
      explodeTarget = 0;
      waveFreqTarget = 1.0;
      warpTarget = 1.0;
      zoomTarget = 1.0;
      cameraPreset = 'orbit';
      materialMode = 'titanium';
      applyStudioMaterial('titanium');
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScrollRects);
      document.removeEventListener('pointerleave', onPointerLeaveWindow);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (stageResizeObserver) stageResizeObserver.disconnect();
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onResize);
      }
      skyDome.texture.dispose();
      nebulaTexBlue.dispose();
      nebulaTexWarm.dispose();
      Object.values(studioModels).forEach((m) => m.dispose());
      storyFilm.dispose();
      if (composer) composer.dispose();
      renderer.dispose();
    }
  };
}
