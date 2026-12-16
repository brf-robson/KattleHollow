import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  roofAlbedo: THREE.CanvasTexture;
  meadowAlbedo: THREE.CanvasTexture;
  meadowBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  rugAlbedo: THREE.CanvasTexture;
  awningAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowHalo: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Warm timber plank albedo + matching bump map
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wctx = woodCanvas.getContext('2d')!;
  wctx.fillStyle = '#8b5e3c';
  wctx.fillRect(0, 0, 256, 256);

  const woodBumpCanvas = document.createElement('canvas');
  woodBumpCanvas.width = 256;
  woodBumpCanvas.height = 256;
  const wbctx = woodBumpCanvas.getContext('2d')!;
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 256);

  const plankCount = 6;
  const plankH = 256 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const toneShift = (i % 2 === 0 ? 12 : -9) + ((i * 17) % 13) - 6;
    const r = Math.min(255, Math.max(0, 152 + toneShift));
    const g = Math.min(255, Math.max(0, 104 + Math.round(toneShift * 0.7)));
    const b = Math.min(255, Math.max(0, 68 + Math.round(toneShift * 0.5)));
    wctx.fillStyle = `rgb(${r},${g},${b})`;
    wctx.fillRect(0, y + 1, 256, plankH - 2);

    wctx.fillStyle = '#533521';
    wctx.fillRect(0, y, 256, 2);
    wbctx.fillStyle = '#2a2a2a';
    wbctx.fillRect(0, y, 256, 2);

    for (let s = 0; s < 14; s++) {
      const sy = y + 4 + ((s * 7 + i * 11) % Math.max(4, plankH - 8));
      wctx.fillStyle = s % 2 === 0 ? 'rgba(62,36,20,0.16)' : 'rgba(225,180,136,0.13)';
      wctx.fillRect(0, sy, 256, 1.5);
      wbctx.fillStyle = s % 2 === 0 ? 'rgba(90,90,90,0.4)' : 'rgba(165,165,165,0.35)';
      wbctx.fillRect(0, sy, 256, 1.5);
    }
  }

  const woodAlbedo = new THREE.CanvasTexture(woodCanvas);
  woodAlbedo.colorSpace = THREE.SRGBColorSpace;
  woodAlbedo.wrapS = THREE.RepeatWrapping;
  woodAlbedo.wrapT = THREE.RepeatWrapping;
  woodAlbedo.repeat.set(2, 2);
  woodAlbedo.anisotropy = aniso;

  const woodBump = new THREE.CanvasTexture(woodBumpCanvas);
  woodBump.wrapS = THREE.RepeatWrapping;
  woodBump.wrapT = THREE.RepeatWrapping;
  woodBump.repeat.set(2, 2);
  woodBump.anisotropy = aniso;

  // 2. Cedar roof shingle albedo
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 256;
  roofCanvas.height = 256;
  const rfCtx = roofCanvas.getContext('2d')!;
  rfCtx.fillStyle = '#633d2d';
  rfCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 8;
  const rowH = 256 / rows;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = ((r * 13 + c * 7) % 18) - 9;
      rfCtx.fillStyle = `rgb(${102 + shade}, ${63 + Math.round(shade * 0.7)}, ${47 + Math.round(shade * 0.5)})`;
      rfCtx.fillRect(c * colW + offset + 1, r * rowH + 1, colW - 2, rowH - 3);
      rfCtx.fillStyle = 'rgba(40, 22, 15, 0.35)';
      rfCtx.fillRect(c * colW + offset, (r + 1) * rowH - 2, colW, 2);
    }
  }
  const roofAlbedo = new THREE.CanvasTexture(roofCanvas);
  roofAlbedo.colorSpace = THREE.SRGBColorSpace;
  roofAlbedo.wrapS = THREE.RepeatWrapping;
  roofAlbedo.wrapT = THREE.RepeatWrapping;
  roofAlbedo.repeat.set(3, 3);
  roofAlbedo.anisotropy = aniso;

  // 3. Hand-painted meadow texture (neutral bright white-tinted grain multiplied by vertexColors)
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = 256;
  meadowCanvas.height = 256;
  const mctx = meadowCanvas.getContext('2d')!;
  mctx.fillStyle = '#f4f4f0';
  mctx.fillRect(0, 0, 256, 256);

  const meadowBumpCanvas = document.createElement('canvas');
  meadowBumpCanvas.width = 256;
  meadowBumpCanvas.height = 256;
  const mbctx = meadowBumpCanvas.getContext('2d')!;
  mbctx.fillStyle = '#808080';
  mbctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const w = 6 + (i % 10);
    const h = 3 + (i % 5);
    mctx.fillStyle = i % 2 === 0 ? 'rgba(218, 226, 206, 0.28)' : 'rgba(255, 252, 240, 0.22)';
    mctx.fillRect(x, y, w, h);
    mbctx.fillStyle = i % 2 === 0 ? 'rgba(105, 105, 105, 0.35)' : 'rgba(155, 155, 155, 0.35)';
    mbctx.fillRect(x, y, w, h);
  }
  const meadowAlbedo = new THREE.CanvasTexture(meadowCanvas);
  meadowAlbedo.colorSpace = THREE.SRGBColorSpace;
  meadowAlbedo.wrapS = THREE.RepeatWrapping;
  meadowAlbedo.wrapT = THREE.RepeatWrapping;
  meadowAlbedo.repeat.set(18, 18);
  meadowAlbedo.anisotropy = aniso;

  const meadowBump = new THREE.CanvasTexture(meadowBumpCanvas);
  meadowBump.wrapS = THREE.RepeatWrapping;
  meadowBump.wrapT = THREE.RepeatWrapping;
  meadowBump.repeat.set(18, 18);
  meadowBump.anisotropy = aniso;

  // 4. Stone micro-relief bump texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 128;
  stoneCanvas.height = 128;
  const sctx = stoneCanvas.getContext('2d')!;
  sctx.fillStyle = '#787878';
  sctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) {
    const x = (i * 47) % 128;
    const y = (i * 83) % 128;
    const rad = 8 + (i % 9);
    sctx.fillStyle = i % 2 === 0 ? 'rgba(200,200,200,0.28)' : 'rgba(45,45,45,0.28)';
    sctx.beginPath();
    sctx.arc(x, y, rad, 0, Math.PI * 2);
    sctx.fill();
  }
  const stoneBump = new THREE.CanvasTexture(stoneCanvas);
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.anisotropy = aniso;

  // 5. Woven porch rug texture
  const rugCanvas = document.createElement('canvas');
  rugCanvas.width = 256;
  rugCanvas.height = 192;
  const rctx = rugCanvas.getContext('2d')!;
  rctx.fillStyle = '#c46f4e';
  rctx.fillRect(0, 0, 256, 192);
  rctx.strokeStyle = '#ead8b8';
  rctx.lineWidth = 10;
  rctx.strokeRect(14, 14, 228, 164);
  rctx.strokeStyle = '#6f8b6c';
  rctx.lineWidth = 5;
  rctx.strokeRect(28, 28, 200, 136);
  rctx.fillStyle = '#e7c278';
  for (let dx = 64; dx <= 192; dx += 64) {
    rctx.beginPath();
    rctx.moveTo(dx, 70);
    rctx.lineTo(dx + 18, 96);
    rctx.lineTo(dx, 122);
    rctx.lineTo(dx - 18, 96);
    rctx.closePath();
    rctx.fill();
  }
  const rugAlbedo = new THREE.CanvasTexture(rugCanvas);
  rugAlbedo.colorSpace = THREE.SRGBColorSpace;
  rugAlbedo.anisotropy = aniso;

  // 6. Soft radial contact shadow disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(22, 16, 12, 0.72)');
  grad.addColorStop(0.55, 'rgba(22, 16, 12, 0.34)');
  grad.addColorStop(1, 'rgba(22, 16, 12, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 7. Warm lantern / firelight radial glow halo
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d')!;
  const gGrad = gctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  gGrad.addColorStop(0, 'rgba(255, 222, 156, 0.9)');
  gGrad.addColorStop(0.35, 'rgba(255, 178, 88, 0.38)');
  gGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
  gctx.fillStyle = gGrad;
  gctx.fillRect(0, 0, 128, 128);
  const glowHalo = new THREE.CanvasTexture(glowCanvas);
  glowHalo.colorSpace = THREE.SRGBColorSpace;

  // 8. Striped canvas awning texture for Woodland Trading Stall
  const awningCanvas = document.createElement('canvas');
  awningCanvas.width = 256;
  awningCanvas.height = 128;
  const actx = awningCanvas.getContext('2d')!;
  const stripeW = 32;
  for (let i = 0; i < 8; i++) {
    actx.fillStyle = i % 2 === 0 ? '#c96242' : '#f4e6cf';
    actx.fillRect(i * stripeW, 0, stripeW, 128);
  }
  actx.fillStyle = 'rgba(40, 22, 14, 0.12)';
  actx.fillRect(0, 108, 256, 20);
  const awningAlbedo = new THREE.CanvasTexture(awningCanvas);
  awningAlbedo.colorSpace = THREE.SRGBColorSpace;
  awningAlbedo.anisotropy = aniso;

  return {
    woodAlbedo,
    woodBump,
    roofAlbedo,
    meadowAlbedo,
    meadowBump,
    stoneBump,
    rugAlbedo,
    awningAlbedo,
    contactShadow,
    glowHalo,
    dispose: () => {
      woodAlbedo.dispose();
      woodBump.dispose();
      roofAlbedo.dispose();
      meadowAlbedo.dispose();
      meadowBump.dispose();
      stoneBump.dispose();
      rugAlbedo.dispose();
      awningAlbedo.dispose();
      contactShadow.dispose();
      glowHalo.dispose();
    },
  };
}
