// The courier drone: the player ship. It flies with smooth acceleration toward
// either a held keyboard direction or a mouse click target, and it draws itself
// as a small vector ship with a glowing cargo light that shows how many parcels
// it is carrying.
export const DRONE_RADIUS = 14;
export const MAX_CARGO = 3;

export class Drone {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // nose points up at rest
    this.target = null; // {x, y} set by a mouse click, cleared by keys
    this.cargo = 0;
    this.invulnerableUntil = 0; // ms timestamp; brief shield after a hit
    this.thrust = 0; // 0..1, for the engine flame
    this.trail = []; // fading exhaust dots
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.target = null;
    this.cargo = 0;
    this.invulnerableUntil = 0;
    this.trail = [];
  }

  // `keys` holds the pressed movement keys; `now` is a ms timestamp.
  update(dt, keys, now, bounds) {
    const accel = 1400;
    let ax = 0;
    let ay = 0;
    if (keys.left) ax -= 1;
    if (keys.right) ax += 1;
    if (keys.up) ay -= 1;
    if (keys.down) ay += 1;
    if (ax !== 0 || ay !== 0) {
      this.target = null; // keys take over from a mouse target
      const len = Math.hypot(ax, ay);
      ax /= len;
      ay /= len;
    } else if (this.target) {
      // Steer toward the clicked point, easing off as we arrive.
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        this.target = null;
      } else {
        ax = dx / dist;
        ay = dy / dist;
      }
    }
    this.vx += ax * accel * dt;
    this.vy += ay * accel * dt;
    // Drag keeps the ship from sliding forever; a carried load makes it heavier.
    const drag = Math.pow(0.12, dt) * (1 - this.cargo * 0.06);
    this.vx *= drag;
    this.vy *= drag;
    const speed = Math.hypot(this.vx, this.vy);
    const maxSpeed = 340 - this.cargo * 22;
    if (speed > maxSpeed) {
      this.vx = (this.vx / speed) * maxSpeed;
      this.vy = (this.vy / speed) * maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft walls: bounce gently off the field edges.
    if (this.x < DRONE_RADIUS) { this.x = DRONE_RADIUS; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > bounds.w - DRONE_RADIUS) { this.x = bounds.w - DRONE_RADIUS; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < DRONE_RADIUS) { this.y = DRONE_RADIUS; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > bounds.h - DRONE_RADIUS) { this.y = bounds.h - DRONE_RADIUS; this.vy = -Math.abs(this.vy) * 0.5; }
    if (speed > 40) this.angle = Math.atan2(this.vy, this.vx);
    this.thrust = Math.min(1, speed / 300);
    // Exhaust trail behind the engine.
    this.trail.push({ x: this.x - Math.cos(this.angle) * 16, y: this.y - Math.sin(this.angle) * 16, life: 0.35 });
    for (const dot of this.trail) dot.life -= dt;
    this.trail = this.trail.filter((dot) => dot.life > 0);
    if (this.trail.length > 26) this.trail.shift();
  }

  get invulnerable() {
    return performance.now() < this.invulnerableUntil;
  }

  draw(ctx, now) {
    // Exhaust dots.
    for (const dot of this.trail) {
      ctx.globalAlpha = Math.max(0, dot.life / 0.35) * 0.55;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Blink while the post-hit shield is up.
    if (this.invulnerable && Math.floor(now / 90) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle + Math.PI / 2);
    // Engine flame.
    if (this.thrust > 0.15) {
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(-5, 12);
      ctx.lineTo(0, 12 + 10 * this.thrust + 4);
      ctx.lineTo(5, 12);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a swept dart in courier teal with a bright nose.
    ctx.fillStyle = '#19d3c5';
    ctx.strokeStyle = '#e8fffa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(11, 10);
    ctx.lineTo(4, 6);
    ctx.lineTo(0, 10);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit window.
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(0, -5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // Cargo lights: one amber dot per parcel carried, orbiting the hull.
    for (let i = 0; i < this.cargo; i++) {
      const a = (now / 500) + (i * Math.PI * 2) / MAX_CARGO;
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(a) * 21, this.y + Math.sin(a) * 21, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a5200';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}
