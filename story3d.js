import * as THREE from 'three';
import {
  buildDetailedSumobot,
  buildDetailedMiniDrone,
  buildEsp32RfSuite,
  createFresnelFieldMaterial
} from './hardware3d.js';

function createPhoneScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (p, t) => {
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = 'rgba(244,246,249,0.6)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('21:04', 18, 28);
    ctx.fillText('4G', 214, 28);

    const isAlert = p < 0.56;
    const pulse = 0.55 + 0.45 * Math.sin(t * 7.5);
    const accent = isAlert ? `rgba(235, 98, 86, ${pulse})` : `rgba(217, 197, 160, ${0.7 + pulse * 0.3})`;

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 96, 216, 250);

    ctx.beginPath();
    if (isAlert) {
      ctx.moveTo(128, 138);
      ctx.lineTo(176, 224);
      ctx.lineTo(80, 224);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = 'bold 46px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', 128, 212);
    } else {
      ctx.arc(128, 182, 42 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f4f6f9';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', 128, 196);
    }

    ctx.fillStyle = isAlert ? '#f5988f' : '#e6d3ad';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(isAlert ? 'VIRUS WARNING' : 'HOW IT WORKS?', 128, 272);

    ctx.fillStyle = 'rgba(244,246,249,0.72)';
    ctx.font = '13px monospace';
    ctx.fillText(isAlert ? 'INCOMING THREAT...' : 'CURIOSITY IGNITED', 128, 304);

    ctx.textAlign = 'left';
    ctx.strokeStyle = isAlert ? '#e86a5e' : '#c5d6e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 22; x < 234; x += 4) {
      const y = 415 + Math.sin(x * 0.08 + t * 6.5) * (isAlert ? 22 : 12) * Math.sin((x - 22) / 212 * Math.PI);
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(197,214,230,0.5)';
    ctx.font = '12px monospace';
    ctx.fillText('6TH GRADE // ORIGIN', 56, 476);

    tex.needsUpdate = true;
  };

  draw(0, 0);
  return { texture: tex, update: draw };
}

function createTermuxScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 340;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const lines = [
    '$ termux-setup-storage',
    '$ pkg update && pkg install python git',
    'Reading package lists... Done',
    '$ git clone github.com/yt-source/demo',
    'Receiving objects: 100% (42/42), done.',
    '$ ls',
    'README.md  payload.py  utils.sh',
    '$ python3 payload.py --inspect',
    '> entering command line world...'
  ];

  const draw = (p, t) => {
    ctx.fillStyle = '#070b10';
    ctx.fillRect(0, 0, 512, 340);

    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, 0, 512, 36);
    ctx.fillStyle = '#d9c5a0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('TERMUX // ANDROID SHELL', 18, 23);
    ctx.fillStyle = '#8fa6c2';
    ctx.fillText('SESSION 01', 410, 23);

    ctx.strokeStyle = 'rgba(197,214,230,0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 508, 336);

    const visibleChars = Math.floor(p * 300);
    let remaining = visibleChars;
    ctx.font = '15px monospace';

    for (let i = 0; i < lines.length; i++) {
      if (remaining <= 0) break;
      const full = lines[i];
      const shown = full.slice(0, remaining);
      remaining -= full.length + 1;
      const y = 72 + i * 28;
      ctx.fillStyle = full.startsWith('$') ? '#d9c5a0' : (full.startsWith('>') ? '#9dd3f5' : 'rgba(244,246,249,0.82)');
      ctx.fillText(shown, 20, y);

      if (remaining <= 0 && Math.floor(t * 3) % 2 === 0) {
        const w = ctx.measureText(shown).width;
        ctx.fillStyle = '#f4f6f9';
        ctx.fillRect(22 + w, y - 13, 9, 16);
      }
    }

    tex.needsUpdate = true;
  };

  draw(0, 0);
  return { texture: tex, update: draw };
}

function createSourceCardTexture() {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 240;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (t) => {
    ctx.fillStyle = '#090e16';
    ctx.fillRect(0, 0, 360, 240);
    ctx.strokeStyle = 'rgba(217, 197, 160, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 352, 232);

    // Fake play triangle card
    ctx.fillStyle = 'rgba(232, 106, 94, 0.2)';
    ctx.fillRect(22, 24, 316, 118);
    ctx.beginPath();
    ctx.moveTo(164, 56);
    ctx.lineTo(164, 110);
    ctx.lineTo(208, 83);
    ctx.closePath();
    ctx.fillStyle = '#f0d49a';
    ctx.fill();

    // Progress bar
    const prog = (t * 0.16) % 1;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(22, 152, 316, 5);
    ctx.fillStyle = '#d9c5a0';
    ctx.fillRect(22, 152, 316 * prog, 5);

    ctx.fillStyle = '#f4f6f9';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('YOUTUBE -> GITHUB REPO', 22, 184);
    ctx.fillStyle = '#92b9e0';
    ctx.font = '13px monospace';
    ctx.fillText('python3 / termux / cli.py', 22, 208);
    tex.needsUpdate = true;
  };

  draw(0);
  return { texture: tex, update: draw };
}

function createBashPanelTexture(seed = 0) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 240;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const snippets = [
    ['#!/bin/bash', 'set -euo pipefail', 'scan_net() {', '  for p in 22 80 443; do', '    echo "checking :$p"', '  done', '}'],
    ['#!/usr/bin/env bash', 'IFS=$"\\n\\t"', 'while read -r line; do', '  parse_token "$line"', '  printf "[OK] %s\\n"', 'done < "$1"'],
    ['#!/bin/bash', 'LOG="/tmp/grey.log"', 'trap "cleanup" EXIT', 'mk_node() {', '  chmod +x "$1"', '  exec "$1" "$@"', '}'],
    ['#!/bin/bash', 'COLOR="\\033[1;33m"', 'banner() {', '  echo -e "${COLOR}DX4"', '  echo "SHELL ADDICTION"', '}']
  ];
  const lines = snippets[seed % snippets.length];

  const draw = (t) => {
    ctx.fillStyle = 'rgba(7, 11, 18, 0.92)';
    ctx.fillRect(0, 0, 320, 240);
    ctx.strokeStyle = 'rgba(155, 195, 232, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 316, 236);

    ctx.fillStyle = '#d9c5a0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`SCRIPT_0${seed + 1}.SH`, 14, 24);

    ctx.font = '14px monospace';
    const scrollOffset = ((t * 14) % 24);
    lines.forEach((ln, i) => {
      const y = 58 + i * 24 - scrollOffset * 0.15;
      ctx.fillStyle = i === 0 ? '#9dd3f5' : (ln.includes('DX4') || ln.includes('echo') ? '#e8d09f' : 'rgba(244,246,249,0.78)');
      ctx.fillText(ln, 16, y);
    });
    tex.needsUpdate = true;
  };

  draw(0);
  return { texture: tex, update: draw };
}

function createKernelLogTexture(seed = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const logs = [
    '[0.000] Linux 4.19-dx4',
    '[0.104] CPU: arm64 SMP',
    '[0.312] init: ring-0 OK',
    '[0.440] ksu: hook active',
    '[0.680] wlan: qcacld-3.0',
    '[0.810] mode: monitor ON',
    '[1.020] chroot: mounted',
    '[1.240] pty: allocated',
    '[1.580] rf24: sweep 2.4G',
    '[1.910] github: DX4GREY',
    '[2.140] status: NOMINAL'
  ];

  const draw = (t) => {
    ctx.fillStyle = '#060a10';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = seed % 2 === 0 ? 'rgba(217,197,160,0.55)' : 'rgba(138,195,240,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 504);

    ctx.fillStyle = '#d9c5a0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`KERNEL NODE 0${seed + 1}`, 20, 32);

    ctx.font = '13px monospace';
    const shift = Math.floor(t * 2.2 + seed * 2);
    for (let i = 0; i < 14; i++) {
      const ln = logs[(i + shift) % logs.length];
      ctx.fillStyle = ln.includes('DX4GREY') || ln.includes('NOMINAL') ? '#f0d49a' : 'rgba(195, 222, 245, 0.8)';
      ctx.fillText(ln, 16, 72 + i * 30);
    }
    tex.needsUpdate = true;
  };

  draw(0);
  return { texture: tex, update: draw };
}

export function createStoryFilmSystem(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const disposableTextures = [];
  const disposableMaterials = [];

  const actCenters = [
    new THREE.Vector3(0, 0, -24),     // Act 01: 6th Grade
    new THREE.Vector3(24, 2, -34),    // Act 02: 7th Grade Termux
    new THREE.Vector3(32, -1, -12),   // Act 03: COVID Shell Bash
    new THREE.Vector3(18, 3, 14),     // Act 04: Sketchware -> AIDE
    new THREE.Vector3(-20, 2, 12),    // Act 05: Early High School Linux
    new THREE.Vector3(0, 0, 0)        // Act 06: Dedication + DX4 Core + Real Hardware
  ];

  // ================= ACT 01: SMARTPHONE + GLSL WARNING DOME -> CONSTELLATION =================
  const act1 = new THREE.Group();
  act1.position.copy(actCenters[0]);
  const phoneTex = createPhoneScreenTexture();
  disposableTextures.push(phoneTex.texture);

  const phone = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 3.5, 0.17),
    new THREE.MeshPhysicalMaterial({ color: 0x1a202c, metalness: 0.92, roughness: 0.2, clearcoat: 0.9 })
  );
  // Subtle metallic rim frame & camera island bump on back
  const phoneRim = new THREE.Mesh(
    new THREE.BoxGeometry(1.84, 3.56, 0.12),
    new THREE.MeshPhysicalMaterial({ color: 0xd0dce8, metalness: 0.94, roughness: 0.18 })
  );
  const camIsland = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.72, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x10141c, metalness: 0.85, roughness: 0.2 })
  );
  camIsland.position.set(-0.42, 1.15, -0.11);
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 3.2),
    new THREE.MeshBasicMaterial({ map: phoneTex.texture })
  );
  phoneScreen.position.z = 0.092;
  phone.add(phoneRim, phoneBody, camIsland, phoneScreen);
  act1.add(phone);

  const warnDomeMat = createFresnelFieldMaterial(0xe86a5e, 1.8, 0.34);
  disposableMaterials.push(warnDomeMat);
  const warnDome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 32, 24), warnDomeMat);
  act1.add(warnDome);

  const scanRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.02, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, transparent: true, opacity: 0.42 })
  );
  scanRing1.rotation.x = Math.PI / 2;
  scanRing1.position.y = -2.05;
  act1.add(scanRing1);

  const virusParticles = [];
  const vpGeo = new THREE.OctahedronGeometry(0.14, 0);
  for (let i = 0; i < 36; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe86a5e,
      emissive: 0x6a1d17,
      emissiveIntensity: 0.85,
      metalness: 0.65,
      roughness: 0.25
    });
    const m = new THREE.Mesh(vpGeo, mat);
    act1.add(m);
    virusParticles.push({
      mesh: m,
      mat,
      angle: (i / 36) * Math.PI * 2,
      layer: (i % 5) - 2,
      speed: 0.72 + (i % 5) * 0.22,
      radiusBase: 1.65 + (i % 3) * 0.48
    });
  }
  root.add(act1);

  // ================= ACT 02: DUAL HOLOGRAPHIC DISPLAYS + FIBER CONDUITS =================
  const act2 = new THREE.Group();
  act2.position.copy(actCenters[1]);
  const termuxTex = createTermuxScreenTexture();
  const sourceTex = createSourceCardTexture();
  disposableTextures.push(termuxTex.texture, sourceTex.texture);

  const termScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 3.18),
    new THREE.MeshBasicMaterial({ map: termuxTex.texture, side: THREE.DoubleSide })
  );
  const termFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.05, 3.42, 0.12),
    new THREE.MeshPhysicalMaterial({ color: 0x202736, metalness: 0.88, roughness: 0.26 })
  );
  termFrame.position.z = -0.07;
  const termGroup = new THREE.Group();
  termGroup.add(termFrame, termScreen);
  act2.add(termGroup);

  const sourceGroup = new THREE.Group();
  const sourceScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.12),
    new THREE.MeshBasicMaterial({ map: sourceTex.texture, side: THREE.DoubleSide })
  );
  const sourceFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.38, 2.3, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x252d3e, metalness: 0.9, roughness: 0.24 })
  );
  sourceFrame.position.z = -0.06;
  sourceGroup.add(sourceFrame, sourceScreen);
  sourceGroup.position.set(-5.0, 1.35, 1.9);
  sourceGroup.rotation.y = 0.52;
  act2.add(sourceGroup);

  // 3 Curved Fiber Conduits connecting Source Card -> Termux
  const conduitColors = [0xd9c5a0, 0x8bc3f0, 0xc8d9ea];
  conduitColors.forEach((col, i) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.2, 1.2 + (i - 1) * 0.45, 1.8),
      new THREE.Vector3(-2.4, 1.9 + (i - 1) * 0.55, 2.4 + (i - 1) * 0.4),
      new THREE.Vector3(-0.8, 0.5 + (i - 1) * 0.4, 0.4)
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.025, 8, false),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45 })
    );
    act2.add(tube);
  });

  // 80 Instanced Glowing Code Packets streaming along the arc
  const packetCount = 80;
  const packetsMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.13, 0.13, 0.13),
    new THREE.MeshBasicMaterial({ color: 0xe6d4ad }),
    packetCount
  );
  const packetSeeds = Array.from({ length: packetCount }, (_, i) => ({
    offset: i / packetCount,
    spreadY: (Math.random() - 0.5) * 1.15,
    spreadZ: (Math.random() - 0.5) * 1.1,
    scale: 0.45 + Math.random() * 0.85
  }));
  act2.add(packetsMesh);
  root.add(act2);

  // ================= ACT 03: COVID CHAMBER + 4 HOLO BASH PANELS + 8-LAYER ENGINE =================
  const act3 = new THREE.Group();
  act3.position.copy(actCenters[2]);
  const cageMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 5.6, 5.6),
    new THREE.MeshBasicMaterial({ color: 0x9cb4cf, wireframe: true, transparent: true, opacity: 0.22 })
  );
  act3.add(cageMesh);

  const bashPanels = [];
  [
    { pos: [-3.4, 0.6, 1.8], ry: 0.62 },
    { pos: [3.4, -0.5, 1.6], ry: -0.62 },
    { pos: [-3.2, -0.7, -2.0], ry: 2.4 },
    { pos: [3.2, 0.8, -1.8], ry: -2.4 }
  ].forEach((cfg, i) => {
    const pTex = createBashPanelTexture(i);
    disposableTextures.push(pTex.texture);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.95),
      new THREE.MeshBasicMaterial({ map: pTex.texture, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
    );
    panel.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    panel.rotation.y = cfg.ry;
    act3.add(panel);
    bashPanels.push({ mesh: panel, tex: pTex, baseY: cfg.pos[1] });
  });

  const coreSlices = [];
  for (let i = 0; i < 8; i++) {
    const slice = new THREE.Mesh(
      new THREE.BoxGeometry(1.75 - Math.abs(i - 3.5) * 0.08, 0.16, 1.75 - Math.abs(i - 3.5) * 0.08),
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xe0e8f2 : 0x263142,
        metalness: 0.9,
        roughness: 0.2,
        emissive: i % 2 === 0 ? 0x213147 : 0x000000,
        emissiveIntensity: 0.55
      })
    );
    act3.add(slice);
    coreSlices.push({ mesh: slice, idx: i - 3.5 });
  }

  const bashRings = [1.85, 2.45, 3.05].map((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.036, 10, 72),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xd9c5a0 : 0x99c6ee, transparent: true, opacity: 0.72 })
    );
    act3.add(ring);
    return ring;
  });
  root.add(act3);

  // ================= ACT 04: SKETCHWARE BLOCKS -> AIDE CRYSTALLINE SPIRE =================
  const act4 = new THREE.Group();
  act4.position.copy(actCenters[3]);
  const blockCage = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.4, 3.4),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, wireframe: true, transparent: true, opacity: 0.48 })
  );
  act4.add(blockCage);

  const spireGroup = new THREE.Group();
  const aideSpireMat = createFresnelFieldMaterial(0x93ccf5, 1.9, 0.55);
  disposableMaterials.push(aideSpireMat);
  const aidePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.38, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e9f2,
      metalness: 0.92,
      roughness: 0.14,
      emissive: 0x3b4d66,
      emissiveIntensity: 0.7
    })
  );
  const aideShell = new THREE.Mesh(new THREE.OctahedronGeometry(1.92, 0), aideSpireMat);
  const aideUpper = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.9, 6), aidePrism.material);
  aideUpper.position.y = 1.65;
  const aideLower = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.9, 6), aidePrism.material);
  aideLower.rotation.x = Math.PI;
  aideLower.position.y = -1.65;
  spireGroup.add(aidePrism, aideShell, aideUpper, aideLower);

  const classNodes = [];
  for (let i = 0; i < 6; i++) {
    const node = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xd9c5a0 : 0x99c6ee })
    );
    spireGroup.add(node);
    classNodes.push({ mesh: node, angle: (i / 6) * Math.PI * 2 });
  }
  act4.add(spireGroup);

  const blocks = [];
  const blockGeo = new THREE.BoxGeometry(0.68, 0.42, 0.68);
  const blockColors = [0xc5d6e6, 0x7b98ba, 0xd9c5a0, 0x5c6d82];
  for (let i = 0; i < 22; i++) {
    const col = i % 3 - 1;
    const row = Math.floor(i / 3) % 3 - 1;
    const dep = Math.floor(i / 9) - 0.8;
    const mesh = new THREE.Mesh(
      blockGeo,
      new THREE.MeshPhysicalMaterial({
        color: blockColors[i % blockColors.length],
        metalness: 0.72,
        roughness: 0.28
      })
    );
    const startPos = new THREE.Vector3(col * 0.85, row * 0.7, dep * 1.1);
    const ang = (i / 22) * Math.PI * 2;
    const endPos = new THREE.Vector3(Math.cos(ang) * 3.5, Math.sin(ang * 2) * 1.8, Math.sin(ang) * 3.5);
    act4.add(mesh);
    blocks.push({ mesh, startPos, endPos, ang });
  }
  root.add(act4);

  // ================= ACT 05: LINUX AWAKENING REACTOR (CLIMAX) =================
  const act5 = new THREE.Group();
  act5.position.copy(actCenters[4]);

  const linuxPlasmaMat = createFresnelFieldMaterial(0xf0d49a, 2.2, 0.65);
  disposableMaterials.push(linuxPlasmaMat);
  const linuxCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f9,
      metalness: 0.94,
      roughness: 0.1,
      emissive: 0xd9c5a0,
      emissiveIntensity: 0.7
    })
  );
  const linuxAura = new THREE.Mesh(new THREE.SphereGeometry(1.48, 28, 22), linuxPlasmaMat);
  act5.add(linuxCore, linuxAura);

  // Vertical Energy Beam
  const beamMat = createFresnelFieldMaterial(0x8ec5f0, 2.6, 0.25);
  disposableMaterials.push(beamMat);
  const energyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 16, 20, 1, true), beamMat);
  act5.add(energyBeam);

  // 5 Counter-Rotating Accelerator Rings
  const kernelRings = [1.85, 2.52, 3.18, 3.88, 4.55].map((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.056 - i * 0.007, 14, 96),
      new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? 0xd9c5a0 : 0xd0dce8,
        metalness: 0.92,
        roughness: 0.18,
        emissive: i % 2 === 0 ? 0x6b5224 : 0x22364d,
        emissiveIntensity: 0.8
      })
    );
    act5.add(ring);
    return ring;
  });

  // 8 Orbital Terminal Monoliths with live scrolling dmesg boot logs
  const monoliths = [];
  for (let i = 0; i < 8; i++) {
    const kTex = createKernelLogTexture(i);
    disposableTextures.push(kTex.texture);
    const monGroup = new THREE.Group();
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.52, 0.1),
      new THREE.MeshPhysicalMaterial({ color: 0x1a2230, metalness: 0.9, roughness: 0.2 })
    );
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 1.44),
      new THREE.MeshBasicMaterial({ map: kTex.texture, side: THREE.DoubleSide })
    );
    scr.position.z = 0.06;
    monGroup.add(back, scr);
    act5.add(monGroup);
    monoliths.push({ mesh: monGroup, tex: kTex, angle: (i / 8) * Math.PI * 2 });
  }
  root.add(act5);

  // ================= ACT 06: REAL HARDWARE SPECIMENS ORBITING DX4 CORE =================
  const act6 = new THREE.Group();
  act6.position.copy(actCenters[5]);
  const filmSumobot = buildDetailedSumobot();
  const filmDrone = buildDetailedMiniDrone();
  const filmRfSuite = buildEsp32RfSuite();

  filmSumobot.root.scale.setScalar(0.68);
  filmDrone.root.scale.setScalar(0.72);
  filmRfSuite.root.scale.setScalar(0.72);

  const orbitTrackA = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.015, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xd9c5a0, transparent: true, opacity: 0.26 })
  );
  orbitTrackA.rotation.x = Math.PI / 2;
  orbitTrackA.position.y = -1.2;

  const orbitTrackB = new THREE.Mesh(
    new THREE.TorusGeometry(3.85, 0.015, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x8ec5f0, transparent: true, opacity: 0.24 })
  );
  orbitTrackB.rotation.x = Math.PI / 2;
  orbitTrackB.position.y = 1.45;

  act6.add(filmSumobot.root, filmDrone.root, filmRfSuite.root, orbitTrackA, orbitTrackB);
  root.add(act6);

  const acts = [act1, act2, act3, act4, act5, act6];
  acts.forEach((a) => { a.visible = false; });

  const dummy = new THREE.Object3D();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const update = (dt, actIndex, actProgress, elapsed, filmBlend) => {
    const active = filmBlend > 0.01;
    root.visible = active;
    if (!active) return;

    const p = Math.max(0, Math.min(1, actProgress));

    acts.forEach((grp, idx) => {
      grp.visible = idx === actIndex;
    });

    if (actIndex === 0) {
      phone.rotation.y = Math.sin(elapsed * 0.65) * 0.36 + p * 0.52;
      phone.rotation.x = Math.cos(elapsed * 0.5) * 0.08;
      phoneTex.update(p, elapsed);

      const expand = Math.pow(Math.max(0, (p - 0.15) / 0.85), 1.3);
      const colAlert = new THREE.Color(0xe86a5e);
      const colCurious = new THREE.Color(0xd9c5a0);
      const colMix = new THREE.Color().lerpColors(colAlert, colCurious, Math.min(1, p * 1.25));

      warnDomeMat.uniforms.uTime.value = elapsed;
      warnDomeMat.uniforms.uColor.value.copy(colMix);
      warnDomeMat.uniforms.uOpacity.value = Math.max(0.06, 0.36 - expand * 0.26);
      warnDome.scale.setScalar(1 + expand * 0.55);
      scanRing1.rotation.z = elapsed * 0.9;

      virusParticles.forEach((vp) => {
        const a = vp.angle + elapsed * vp.speed + expand * 2.5;
        const r = vp.radiusBase + expand * 2.8;
        vp.mesh.position.set(Math.cos(a) * r, vp.layer * (0.62 + expand * 1.0) + Math.sin(a * 2) * 0.3, Math.sin(a) * r);
        vp.mesh.rotation.set(elapsed * 1.4, elapsed * 1.8, 0);
        vp.mat.color.copy(colMix);
        vp.mat.emissive.copy(colMix).multiplyScalar(0.5);
      });
    } else if (actIndex === 1) {
      termuxTex.update(p, elapsed);
      sourceTex.update(elapsed);

      const start = sourceGroup.position;
      for (let i = 0; i < packetCount; i++) {
        const s = packetSeeds[i];
        const t = (s.offset + elapsed * 0.45) % 1;
        const arcY = Math.sin(t * Math.PI) * 1.85;
        dummy.position.set(
          THREE.MathUtils.lerp(start.x + 0.8, -0.3, t),
          THREE.MathUtils.lerp(start.y, 0.1, t) + arcY + s.spreadY * (1 - t),
          THREE.MathUtils.lerp(start.z, 0.25, t) + s.spreadZ * (1 - t)
        );
        dummy.rotation.set(elapsed * 2, elapsed * 1.5 + i, 0);
        dummy.scale.setScalar(s.scale * (0.4 + Math.sin(t * Math.PI) * 0.85));
        dummy.updateMatrix();
        packetsMesh.setMatrixAt(i, dummy.matrix);
      }
      packetsMesh.instanceMatrix.needsUpdate = true;
    } else if (actIndex === 2) {
      cageMesh.rotation.y = elapsed * 0.14;
      const spread = 0.22 + p * 0.92;
      coreSlices.forEach((s) => {
        s.mesh.position.y = s.idx * spread;
        s.mesh.rotation.y = elapsed * (0.4 + s.idx * 0.14) + p * 1.6;
        s.mesh.position.x = Math.sin(p * Math.PI + s.idx) * 0.35 * p;
      });
      bashPanels.forEach((bp, i) => {
        bp.tex.update(elapsed + i);
        bp.mesh.position.y = bp.baseY + Math.sin(elapsed * 0.8 + i) * 0.18;
      });
      bashRings[0].rotation.set(elapsed * 0.65, elapsed * 0.35, 0);
      bashRings[1].rotation.set(-elapsed * 0.45, Math.PI / 3 + elapsed * 0.55, 0);
      bashRings[2].rotation.set(Math.PI / 2.2, -elapsed * 0.38, elapsed * 0.25);
    } else if (actIndex === 3) {
      const morph = THREE.MathUtils.smoothstep(p, 0.2, 0.88);
      blockCage.scale.setScalar(1 + morph * 1.9);
      blockCage.material.opacity = (1 - morph) * 0.48;
      blockCage.visible = morph < 0.98;

      spireGroup.scale.setScalar(0.18 + morph * 0.98);
      spireGroup.rotation.y = elapsed * 0.72;
      aideSpireMat.uniforms.uTime.value = elapsed;
      aideSpireMat.uniforms.uPulse.value = morph * 0.5;

      classNodes.forEach((cn, i) => {
        const a = cn.angle + elapsed * 1.1;
        cn.mesh.position.set(Math.cos(a) * 2.35, Math.sin(a * 2 + i) * 0.95, Math.sin(a) * 2.35);
      });

      blocks.forEach((b) => {
        b.mesh.position.lerpVectors(b.startPos, b.endPos, morph);
        b.mesh.rotation.set(morph * b.ang + elapsed * 0.5, elapsed * 0.7, 0);
        b.mesh.scale.setScalar(1 - morph * 0.36);
      });
    } else if (actIndex === 4) {
      linuxCore.rotation.y = elapsed * 1.25;
      linuxCore.rotation.x = elapsed * 0.7;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08 + p * 0.24;
      linuxCore.scale.setScalar(pulse);
      linuxAura.scale.setScalar(pulse * 1.06);
      linuxPlasmaMat.uniforms.uTime.value = elapsed;
      linuxPlasmaMat.uniforms.uPulse.value = p * 0.6;
      beamMat.uniforms.uTime.value = elapsed;
      beamMat.uniforms.uPulse.value = p * 0.4;

      kernelRings.forEach((ring, i) => {
        const spd = 0.52 + i * 0.24 + p * 0.85;
        ring.rotation.x = elapsed * spd * (i % 2 === 0 ? 1 : -1) + i * 0.5;
        ring.rotation.y = elapsed * (spd * 0.6) + i * 0.8;
      });

      const orbR = 3.1 + p * 2.1;
      monoliths.forEach((m, i) => {
        m.tex.update(elapsed);
        const a = m.angle + elapsed * (0.62 + p * 0.65);
        m.mesh.position.set(Math.cos(a) * orbR, Math.sin(a * 2 + i) * 1.15, Math.sin(a) * orbR);
        m.mesh.lookAt(actCenters[4]);
      });
    } else if (actIndex === 5) {
      const a1 = elapsed * 0.48;
      filmSumobot.root.position.set(Math.cos(a1) * 4.1, -1.25 + Math.sin(elapsed * 1.1) * 0.08, Math.sin(a1) * 4.1);
      filmSumobot.root.rotation.y = -a1;
      filmSumobot.update(dt, elapsed, 0.15, 1.2, 0.2);

      const a2 = elapsed * 0.6 + Math.PI * 0.68;
      filmDrone.root.position.set(Math.cos(a2) * 3.85, 1.45 + Math.sin(elapsed * 2.0) * 0.2, Math.sin(a2) * 3.85);
      filmDrone.root.rotation.y = -a2;
      filmDrone.root.rotation.z = Math.sin(elapsed * 1.3) * 0.12;
      filmDrone.update(dt, elapsed, 0.08, 1.3, 0.15);

      const a3 = elapsed * 0.42 + Math.PI * 1.35;
      filmRfSuite.root.position.set(Math.cos(a3) * 4.05, 0.15 + Math.cos(elapsed * 1.4) * 0.16, Math.sin(a3) * 4.05);
      filmRfSuite.root.rotation.y = -a3 + 0.4;
      filmRfSuite.update(dt, elapsed, 0.18, 1.15, 0.25);
    }
  };

  const getCameraPose = (actIndex, actProgress, aspect, elapsed) => {
    const p = Math.max(0, Math.min(1, actProgress));
    const aspectPad = aspect < 1
      ? Math.min(1.26, 1.0 + (1 - aspect) * 0.42)
      : (aspect > 2.0 ? 0.94 : 1.0);
    const center = actCenters[actIndex] || actCenters[0];
    camLook.copy(center);

    if (actIndex === 0) {
      const ang = -0.35 + p * 0.9;
      const dist = (7.4 - p * 1.4) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.5 - p * 0.3, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 1) {
      const ang = -0.7 + p * 1.15;
      const dist = 8.9 * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.9 + Math.sin(p * Math.PI) * 1.1, center.z + Math.cos(ang) * dist);
      camLook.set(center.x - 1.2, center.y + 0.25, center.z);
    } else if (actIndex === 2) {
      const ang = -0.4 + p * 2.1;
      const dist = (9.8 - p * 1.2) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 1.8 - p * 1.0, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 3) {
      const ang = 0.65 - p * 1.3;
      const dist = (9.2 - p * 1.5) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 1.3 + Math.cos(p * Math.PI) * 0.6, center.z + Math.cos(ang) * dist);
    } else if (actIndex === 4) {
      const ang = p * 2.6;
      const dist = (11.4 - p * 1.6) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.5 + p * 3.1, center.z + Math.cos(ang) * dist);
    } else {
      const ang = elapsed * 0.22 - 0.4;
      const dist = (8.2 + p * 2.6) * aspectPad;
      camPos.set(center.x + Math.sin(ang) * dist, center.y + 0.95 + p * 0.85, center.z + Math.cos(ang) * dist);
    }

    return { pos: camPos, lookAt: camLook };
  };

  const dispose = () => {
    disposableTextures.forEach((t) => t.dispose());
    disposableMaterials.forEach((m) => m.dispose());
    filmSumobot.dispose();
    filmDrone.dispose();
    filmRfSuite.dispose();
    scene.remove(root);
  };

  return {
    group: root,
    update,
    getCameraPose,
    getActCenter: (i) => actCenters[i] || actCenters[0],
    dispose
  };
}
