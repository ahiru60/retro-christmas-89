// Real CC0 PBR Texture Loader + Photorealistic Procedural Alpha/Glow Maps
import * as THREE from 'three';

const loader = new THREE.TextureLoader();

export function loadPBRMaterial(folder, { repeat = [1, 1], roughness = 1.0, metalness = 0.0, color = 0xffffff, normalScale = 1.0 } = {}) {
  const map = loader.load(`./assets/textures/${folder}/Diffuse.jpg`);
  const normalMap = loader.load(`./assets/textures/${folder}/nor_gl.jpg`);
  const roughnessMap = loader.load(`./assets/textures/${folder}/Rough.jpg`);

  map.colorSpace = THREE.SRGBColorSpace;
  [map, normalMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
  });

  return new THREE.MeshStandardMaterial({
    color,
    map,
    normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap,
    roughness,
    metalness
  });
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

// High-detail realistic pine bough texture with alpha needles for photorealistic Christmas tree!
export function createPineBranchTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Draw main woody stem + side twigs + hundreds of layered pine needles
  function drawTwig(x0, y0, angle, length, thickness, depth) {
    const x1 = x0 + Math.cos(angle) * length;
    const y1 = y0 + Math.sin(angle) * length;

    // Needles along twig
    const steps = Math.floor(length / 3.2);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;

      [-1, 1].forEach((side) => {
        const needleAngle = angle + side * (0.55 + Math.random() * 0.42);
        const needleLen = (24 + Math.random() * 26) * (1 - t * 0.35) * (depth === 0 ? 1.0 : 0.78);
        const nx = px + Math.cos(needleAngle) * needleLen;
        const ny = py + Math.sin(needleAngle) * needleLen;

        const g = 34 + Math.floor(Math.random() * 44);
        const r = Math.floor(g * (0.42 + Math.random() * 0.15));
        const b = Math.floor(g * (0.45 + Math.random() * 0.18));
        ctx.strokeStyle = `rgb(${r},${g},${b})`;
        ctx.lineWidth = 2.0 + Math.random() * 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      });
    }

    // Woody center stem
    ctx.strokeStyle = '#3b2516';
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Recursive side branchlets
    if (depth < 1) {
      const subCount = 5;
      for (let s = 1; s <= subCount; s++) {
        const st = s / (subCount + 0.5);
        const sx = x0 + (x1 - x0) * st;
        const sy = y0 + (y1 - y0) * st;
        const subLen = length * (0.46 - st * 0.22);
        drawTwig(sx, sy, angle - 0.62, subLen, thickness * 0.55, depth + 1);
        drawTwig(sx, sy, angle + 0.62, subLen, thickness * 0.55, depth + 1);
      }
    }
  }

  drawTwig(256, 485, -Math.PI / 2, 430, 7, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCurtainTexture() {
  const { canvas, ctx } = makeCanvas(256, 512);
  for (let x = 0; x < 256; x++) {
    const fold = Math.sin((x / 256) * Math.PI * 10) * 0.5 + 0.5;
    const soft = Math.sin((x / 256) * Math.PI * 26) * 0.08;
    const v = Math.floor(72 + (fold + soft) * 44);
    ctx.fillStyle = `rgb(${Math.max(0, v - 14)}, ${Math.min(255, v + 14)}, ${Math.min(255, v + 18)})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBlindsWindowTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 220, 25, 256, 256, 310);
  grad.addColorStop(0, '#dcfcf8');
  grad.addColorStop(0.42, '#5ec4c6');
  grad.addColorStop(1, '#0e3640');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal venetian blinds
  ctx.fillStyle = 'rgba(8, 36, 44, 0.28)';
  for (let y = 0; y < 512; y += 11) {
    ctx.fillRect(0, y, 512, 3.5);
  }

  // Window sash frame
  ctx.fillStyle = '#152e36';
  ctx.fillRect(248, 0, 16, 512);
  ctx.fillRect(0, 232, 512, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(innerColor = '#fff9e6', midColor = '#ff9848') {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.22, midColor);
  grad.addColorStop(0.58, 'rgba(255, 115, 45, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
