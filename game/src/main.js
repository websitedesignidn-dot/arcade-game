// Comet Courier: pilot a courier drone through a debris field, collect glowing
// parcels and deliver them to the moving dock. Each wave raises the delivery
// quota and the debris; three lives per run. Keyboard (WASD / arrows) and mouse
// (click to fly there) both work. Everything is drawn on one canvas with plain
// 2D shapes — no libraries, no network, no files beyond this game folder.
//
// Game states: 'title' -> 'playing' -> 'gameover' (R or click restarts).
// P pauses while playing; M mutes the synth sounds.
import { Drone, MAX_CARGO } from './drone.js';
import { DebrisField } from './debris.js';
import { ParcelRun } from './parcels.js';
import { waveConfig } from './waves.js';
import { CourierAudio } from './audio.js';
import { drawHud, drawTitle, drawGameOver, drawPaused } from './hud.js';

export const FIELD = { w: 960, h: 600 };
const START_LIVES = 3;

// Seeded random so a run is reproducible from a seed when one is given.
function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rand = makeRandom((Math.random() * 0xffffffff) >>> 0);
    this.drone = new Drone(FIELD.w / 2, FIELD.h / 2 + 120);
    this.debris = new DebrisField();
    this.parcels = new ParcelRun();
    this.audio = new CourierAudio();
    this.state = 'title';
    this.score = 0;
    this.best = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.deliveredTotal = 0;
    this.paused = false;
    this.keys = { left: false, right: false, up: false, down: false };
    this.stars = this.makeStars();
    this.flash = 0; // red edge flash after a hit, 0..1
    this.floaters = []; // rising score popups
    this.last = performance.now();
    this.statusEl = document.getElementById('status');
    this.bindInput();
  }

  makeStars() {
    const stars = [];
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: this.rand() * FIELD.w,
        y: this.rand() * FIELD.h,
        r: 0.5 + this.rand() * 1.6,
        twinkle: this.rand() * Math.PI * 2,
      });
    }
    return stars;
  }

  config() {
    return waveConfig(this.wave);
  }

  startRun() {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.deliveredTotal = 0;
    this.drone.reset(FIELD.w / 2, FIELD.h / 2 + 120);
    // Spawn shield: the first rocks are already inbound, so the courier gets
    // a couple of seconds to get moving before any hit can land.
    this.drone.invulnerableUntil = performance.now() + 2500;
    this.debris.reset();
    this.parcels.reset();
    this.floaters = [];
    this.flash = 0;
    this.state = 'playing';
    this.paused = false;
    this.announce('Run started. Wave 1. Collect parcels and deliver them to the dock.');
  }

  announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 1 });
  }

  bindInput() {
    const keyMap = {
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
    };
    window.addEventListener('keydown', (event) => {
      this.audio.unlock();
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      const dir = keyMap[event.code];
      if (dir) {
        this.keys[dir] = true;
        return;
      }
      if (event.code === 'Enter' || event.code === 'Space') {
        if (this.state === 'title') this.startRun();
        return;
      }
      if (event.code === 'KeyR') {
        if (this.state === 'gameover') this.startRun();
        return;
      }
      if (event.code === 'KeyP') {
        if (this.state === 'playing') {
          this.paused = !this.paused;
          this.announce(this.paused ? 'Paused.' : 'Resumed.');
        }
        return;
      }
      if (event.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.announce(muted ? 'Sound muted.' : 'Sound on.');
      }
    });
    window.addEventListener('keyup', (event) => {
      const dir = keyMap[event.code];
      if (dir) this.keys[dir] = false;
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      this.audio.unlock();
      const p = this.toField(event.clientX, event.clientY);
      if (this.state === 'title') {
        this.startRun();
        return;
      }
      if (this.state === 'gameover') {
        this.startRun();
        return;
      }
      if (this.state === 'playing' && !this.paused) this.drone.target = p;
    });
    window.addEventListener('blur', () => {
      this.keys = { left: false, right: false, up: false, down: false };
    });
  }

  // Convert a window pointer position into field coordinates.
  toField(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.w, rect.height / FIELD.h);
    const ox = (rect.width - FIELD.w * scale) / 2;
    const oy = (rect.height - FIELD.h * scale) / 2;
    return {
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    };
  }

  update(dt) {
    // These decay even on the title / game-over screens, so a hit flash or a
    // score popup never freezes mid-air once play stops.
    this.flash = Math.max(0, this.flash - dt * 2.5);
    for (const floater of this.floaters) floater.life -= dt * 0.9;
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.state !== 'playing' || this.paused) return;
    const now = performance.now();
    const config = this.config();
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;
    this.drone.update(dt, this.keys, now, FIELD);
    this.debris.update(dt, FIELD, config, this.drone, this.rand);
    this.parcels.update(dt, FIELD, config, this.rand, now);

    // Pick up a parcel when the drone touches one and the hold is not full.
    const parcel = this.parcels.touchedParcel(this.drone);
    if (parcel && this.drone.cargo < MAX_CARGO) {
      this.parcels.takeParcel(parcel);
      this.drone.cargo += 1;
      this.score += 10;
      this.audio.pickup();
      this.addFloater(parcel.x, parcel.y - 14, '+10', '#ffc93c');
    }

    // Deliver at the dock: bank every parcel on board for points.
    if (this.drone.cargo > 0 && this.parcels.atDock(this.drone)) {
      const count = this.drone.cargo;
      const points = ParcelRun.deliveryPoints(count);
      this.drone.cargo = 0;
      this.score += points;
      this.combo += 1;
      this.comboTimer = 8;
      this.deliveredTotal += count;
      this.parcels.deliveredThisWave += count;
      if (count >= MAX_CARGO) this.audio.bigDelivery();
      else this.audio.deliver();
      this.addFloater(this.parcels.dock.x, this.parcels.dock.y - 44, `+${points}`, '#ffc93c');
      this.announce(`Delivered ${count} parcel${count > 1 ? 's' : ''} for ${points} points. Score ${this.score}.`);
      // Wave complete: more rocks, faster rocks, a fresh quota.
      if (this.parcels.deliveredThisWave >= this.config().quota) {
        this.wave += 1;
        this.parcels.deliveredThisWave = 0;
        this.audio.waveClear();
        this.addFloater(FIELD.w / 2, 120, `WAVE ${this.wave}`, '#19d3c5');
        this.announce(`Wave ${this.wave}. The debris field is busier now.`);
      }
    }

    // A rock hit costs a life and scatters the cargo; the drone gets a brief shield.
    if (!this.drone.invulnerable) {
      const rock = this.debris.hitDrone(this.drone);
      if (rock) {
        this.debris.remove(rock);
        this.lives -= 1;
        this.drone.cargo = 0;
        this.combo = 0;
        this.flash = 1;
        this.audio.hit();
        this.drone.invulnerableUntil = now + 1800;
        this.addFloater(this.drone.x, this.drone.y - 24, 'HIT!', '#ff5d5d');
        this.announce(`Hit! ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left.`);
        if (this.lives <= 0) this.endRun();
      }
    }
  }

  endRun() {
    this.state = 'gameover';
    if (this.score > this.best) this.best = this.score;
    this.audio.gameOver();
    this.announce(`Game over. Final score ${this.score}. Press R to fly again.`);
  }

  draw(now) {
    const ctx = this.ctx;
    const scale = Math.min(this.canvas.width / FIELD.w, this.canvas.height / FIELD.h);
    const ox = (this.canvas.width - FIELD.w * scale) / 2;
    const oy = (this.canvas.height - FIELD.h * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070b1a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    // Deep-space backdrop: a dark gradient and twinkling stars.
    const bg = ctx.createLinearGradient(0, 0, 0, FIELD.h);
    bg.addColorStop(0, '#0b1030');
    bg.addColorStop(1, '#070b1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, FIELD.w, FIELD.h);
    for (const star of this.stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(now / 700 + star.twinkle));
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Faint nebula blobs for depth.
    ctx.fillStyle = 'rgba(64, 48, 140, 0.16)';
    ctx.beginPath();
    ctx.arc(180, 130, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 96, 110, 0.16)';
    ctx.beginPath();
    ctx.arc(800, 470, 150, 0, Math.PI * 2);
    ctx.fill();

    if (this.state === 'title') {
      // Park the drone in a clear corner for the title screen so it never
      // sits behind the start prompt; startRun resets it to centre field.
      const dx = this.drone.x;
      const dy = this.drone.y;
      this.drone.x = 150;
      this.drone.y = 470;
      this.drone.draw(ctx, now);
      this.drone.x = dx;
      this.drone.y = dy;
      this.parcels.draw(ctx, now);
      drawTitle(ctx, FIELD, now);
    } else {
      this.parcels.draw(ctx, now);
      this.debris.draw(ctx);
      this.drone.draw(ctx, now);
      for (const floater of this.floaters) {
        ctx.globalAlpha = Math.max(0, floater.life);
        ctx.fillStyle = floater.color;
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(floater.text, floater.x, floater.y - (1 - floater.life) * 30);
      }
      ctx.globalAlpha = 1;
      drawHud(ctx, {
        bounds: FIELD,
        score: this.score,
        lives: this.lives,
        wave: this.wave,
        quota: this.config().quota,
        deliveredThisWave: this.parcels.deliveredThisWave,
        cargo: this.drone.cargo,
        combo: this.combo,
        muted: this.audio.muted,
      });
      if (this.state === 'gameover') {
        drawGameOver(ctx, FIELD, {
          score: this.score,
          wave: this.wave,
          deliveredTotal: this.deliveredTotal,
          best: this.best,
        }, now);
      } else if (this.paused) {
        drawPaused(ctx, FIELD);
      }
    }
    // Red flash frame after a hit.
    if (this.flash > 0) {
      ctx.strokeStyle = `rgba(255, 60, 60, ${this.flash * 0.9})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, FIELD.w, FIELD.h);
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.draw(now);
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.floor(window.innerWidth * dpr);
      this.canvas.height = Math.floor(window.innerHeight * dpr);
    };
    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame((t) => {
      this.last = t;
      this.frame(t);
    });
  }
}

// Debug handle for automated play-testing: exposes the live state (not a
// cheat — the game itself never reads it). Screenshots are driven through the
// real keyboard/mouse handlers above.
function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  window.__courier = game;
  game.start();
}

boot();
