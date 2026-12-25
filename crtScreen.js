// Animated 80s/90s CRT Television Screen Renderer (CanvasTexture)
import * as THREE from 'three';

export class RetroCRTScreen {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 384;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    this.channel = 1; // 1 = Retro Holiday Wish, 2 = Cozy Pixel Fireplace, 3 = Midnight Sleigh Broadcast
    this.staticTimer = 0;

    this.wish = {
      to: 'DEAR FRIEND',
      from: 'RETRO 89',
      msg: 'MERRY CHRISTMAS! MAY WARM LIGHTS & RETRO JOY FILL YOUR HEART!'
    };

    // Snowflakes for channels 1 & 3
    this.flakes = Array.from({ length: 55 }, () => ({
      x: Math.random() * 512,
      y: Math.random() * 384,
      speed: 25 + Math.random() * 45,
      size: 2 + Math.floor(Math.random() * 3)
    }));

    // Embers for fireplace channel 2
    this.embers = Array.from({ length: 30 }, () => ({
      x: 150 + Math.random() * 210,
      y: 260 + Math.random() * 70,
      vy: 30 + Math.random() * 55,
      vx: (Math.random() - 0.5) * 28,
      life: Math.random()
    }));

    this.scrollX = 512;
  }

  setWish({ to, from, msg }) {
    if (to) this.wish.to = to.toUpperCase();
    if (from) this.wish.from = from.toUpperCase();
    if (msg) this.wish.msg = msg.toUpperCase();
    this.scrollX = 512;
    this.channel = 1;
    this.staticTimer = 0.25;
  }

  nextChannel() {
    this.channel = (this.channel % 3) + 1;
    this.staticTimer = 0.32;
    return this.channel;
  }

  getGlowColor() {
    if (this.staticTimer > 0) return 0xcce8ff;
    if (this.channel === 1) return 0x4de2ff;
    if (this.channel === 2) return 0xff7b33;
    return 0x7b8cff;
  }

  update(time, dt) {
    const ctx = this.ctx;
    const W = 512;
    const H = 384;

    if (this.staticTimer > 0) {
      this.staticTimer -= dt;
      this.drawStatic(ctx, W, H);
      this.texture.needsUpdate = true;
      return;
    }

    if (this.channel === 1) {
      this.drawChannel1HolidaySpecial(ctx, W, H, time, dt);
    } else if (this.channel === 2) {
      this.drawChannel2Fireplace(ctx, W, H, time, dt);
    } else {
      this.drawChannel3MidnightSleigh(ctx, W, H, time, dt);
    }

    // Authentic CRT scanlines & curved glass vignette
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 2);
    }

    // Subtle VHS tracking bar
    const trackY = ((time * 38) % (H + 60)) - 30;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fillRect(0, trackY, W, 14);

    // Channel OSD indicator in top-right
    ctx.fillStyle = '#38e89e';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`CH 0${this.channel}`, W - 18, 30);

    // Vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    this.texture.needsUpdate = true;
  }

  drawStatic(ctx, W, H) {
    ctx.fillStyle = '#101218';
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 6) {
      for (let x = 0; x < W; x += 8) {
        const v = Math.floor(Math.random() * 255);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 8, 6);
      }
    }
    ctx.fillStyle = '#38e89e';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`TUNING CH 0${this.channel}...`, W / 2, H / 2);
  }

  drawChannel1HolidaySpecial(ctx, W, H, time, dt) {
    // Deep 80s synthwave night gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c0824');
    bg.addColorStop(0.55, '#251042');
    bg.addColorStop(1, '#091529');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Synthwave scrolling grid floor
    ctx.strokeStyle = 'rgba(57, 229, 255, 0.38)';
    ctx.lineWidth = 1.5;
    const horizon = 238;
    const offset = (time * 40) % 24;
    for (let i = 0; i < 8; i++) {
      const y = horizon + i * 20 + offset * 0.7;
      if (y < H) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }
    for (let x = -220; x <= W + 220; x += 56) {
      ctx.beginPath(); ctx.moveTo(W / 2, horizon); ctx.lineTo(x, H); ctx.stroke();
    }

    // Glowing retro pixel Christmas Tree in center
    const cx = W / 2;
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(cx - 12, 225, 24, 26);

    const tiers = [
      { y: 182, w: 120, h: 48 },
      { y: 144, w: 94, h: 44 },
      { y: 112, w: 66, h: 38 },
      { y: 86,  w: 38, h: 32 }
    ];
    tiers.forEach((t) => {
      ctx.fillStyle = '#188a55';
      ctx.beginPath();
      ctx.moveTo(cx, t.y);
      ctx.lineTo(cx - t.w / 2, t.y + t.h);
      ctx.lineTo(cx + t.w / 2, t.y + t.h);
      ctx.closePath();
      ctx.fill();
    });

    // Blinking pixel ornaments
    const bulbs = [
      [-32, 214], [0, 210], [34, 216],
      [-24, 178], [16, 174], [-10, 146], [14, 148], [0, 118]
    ];
    const bulbColors = ['#ff3b5c', '#ffd166', '#39e5ff', '#ff4fd8', '#38e89e'];
    bulbs.forEach(([bx, by], i) => {
      const pulse = Math.sin(time * 4.5 + i * 1.1) > -0.2;
      ctx.fillStyle = pulse ? bulbColors[i % bulbColors.length] : '#293241';
      ctx.fillRect(cx + bx - 4, by - 4, 8, 8);
    });

    // Star topper
    ctx.fillStyle = Math.sin(time * 6) > 0 ? '#ffe66d' : '#ffb347';
    ctx.fillRect(cx - 6, 74, 12, 12);
    ctx.fillRect(cx - 2, 68, 4, 24);
    ctx.fillRect(cx - 12, 78, 24, 4);

    // Falling snow
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const f of this.flakes) {
      f.y += f.speed * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      ctx.fillRect(f.x, f.y, f.size, f.size);
    }

    // Retro neon header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff3b5c';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('MERRY CHRISTMAS!', W / 2 + 2, 46);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('MERRY CHRISTMAS!', W / 2, 44);

    // Recipient line
    ctx.fillStyle = '#39e5ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`TO: ${this.wish.to}`, W / 2, 286);

    // Scrolling retro marquee box for custom wish
    ctx.fillStyle = 'rgba(10, 12, 24, 0.82)';
    ctx.fillRect(0, 300, W, 42);
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(W, 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 342); ctx.lineTo(W, 342); ctx.stroke();

    const tickerText = `★ ${this.wish.msg}  —  FROM: ${this.wish.from} ★   `;
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'left';
    const textW = ctx.measureText(tickerText).width;
    this.scrollX -= 92 * dt;
    if (this.scrollX < -textW) this.scrollX = W + 20;
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(tickerText, this.scrollX, 328);

    // VHS REC / Date stamp
    ctx.fillStyle = '#38e89e';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('PLAY ▶  DEC 25 1989', 16, 368);
  }

  drawChannel2Fireplace(ctx, W, H, time, dt) {
    // Cozy 16-bit retro brick fireplace
    ctx.fillStyle = '#241410';
    ctx.fillRect(0, 0, W, H);

    // Brick surround
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 10; col++) {
        const bx = col * 56 + (row % 2 === 0 ? 0 : -28);
        const by = row * 32;
        ctx.fillStyle = (row + col) % 3 === 0 ? '#6e2c21' : '#572219';
        ctx.fillRect(bx + 2, by + 2, 52, 28);
      }
    }

    // Dark firebox opening
    ctx.fillStyle = '#120806';
    ctx.fillRect(88, 108, 336, 232);

    // Warm fire glow
    const flicker = 0.88 + Math.sin(time * 13) * 0.12;
    const glow = ctx.createRadialGradient(256, 275, 18, 256, 250, 175 * flicker);
    glow.addColorStop(0, 'rgba(255, 220, 110, 0.92)');
    glow.addColorStop(0.45, 'rgba(255, 95, 25, 0.65)');
    glow.addColorStop(1, 'rgba(18, 8, 6, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(88, 108, 336, 232);

    // Pixel flames
    for (let i = 0; i < 11; i++) {
      const fx = 148 + i * 21;
      const fh = 55 + Math.sin(time * 9 + i * 1.4) * 28 + Math.cos(time * 15 + i) * 14;
      ctx.fillStyle = '#ff4d1a';
      ctx.fillRect(fx, 308 - fh, 18, fh);
      ctx.fillStyle = '#ffae2b';
      ctx.fillRect(fx + 3, 308 - fh * 0.72, 12, fh * 0.72);
      ctx.fillStyle = '#fff199';
      ctx.fillRect(fx + 5, 308 - fh * 0.4, 8, fh * 0.4);
    }

    // Firewood logs
    ctx.fillStyle = '#3b2012';
    ctx.fillRect(140, 298, 230, 24);
    ctx.fillStyle = '#522e1b';
    ctx.fillRect(160, 286, 185, 16);

    // Rising embers
    for (const e of this.embers) {
      e.y -= e.vy * dt;
      e.x += e.vx * dt;
      if (e.y < 120) {
        e.y = 290;
        e.x = 155 + Math.random() * 200;
      }
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(e.x, e.y, 4, 4);
    }

    // Mantelpiece + cute pixel stocking
    ctx.fillStyle = '#4a2b18';
    ctx.fillRect(50, 82, 412, 28);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(360, 106, 24, 34);
    ctx.fillRect(360, 134, 36, 16);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(358, 104, 28, 10);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ YULE LOG COZY HEARTH ★', W / 2, 48);
  }

  drawChannel3MidnightSleigh(ctx, W, H, time, dt) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070b24');
    bg.addColorStop(0.7, '#1a1f4d');
    bg.addColorStop(1, '#263869');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Giant retro moon
    ctx.fillStyle = '#ffe599';
    ctx.beginPath();
    ctx.arc(360, 125, 58, 0, Math.PI * 2);
    ctx.fill();

    // Animated Santa sleigh silhouette flying across the sky
    const sx = ((time * 75) % (W + 180)) - 90;
    const sy = 120 + Math.sin(time * 2.5) * 14;
    ctx.fillStyle = '#090d1f';
    // Sleigh
    ctx.fillRect(sx, sy, 34, 16);
    ctx.fillRect(sx - 6, sy + 16, 44, 4);
    // Reindeer silhouettes
    ctx.fillRect(sx + 54, sy + 2, 16, 10);
    ctx.fillRect(sx + 78, sy - 2, 16, 10);
    // Rudolph glowing red nose!
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(sx + 94, sy, 5, 5);

    // Snowy hills
    ctx.fillStyle = '#d9ecff';
    ctx.beginPath();
    ctx.arc(130, 410, 190, Math.PI, 0);
    ctx.arc(390, 420, 210, Math.PI, 0);
    ctx.fill();

    // Snowfall
    ctx.fillStyle = '#ffffff';
    for (const f of this.flakes) {
      f.y += f.speed * 1.15 * dt;
      f.x -= 14 * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      if (f.x < 0) f.x = W;
      ctx.fillRect(f.x, f.y, f.size, f.size);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('PEACE ON EARTH', W / 2, 298);
    ctx.fillStyle = '#39e5ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`HAPPY HOLIDAYS, ${this.wish.to}!`, W / 2, 334);
  }
}
