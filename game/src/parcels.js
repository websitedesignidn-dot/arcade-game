// Parcels and the delivery dock. Parcels glow on the field waiting to be
// picked up; the dock is a ring station that drifts slowly around the field,
// and flying into it while carrying parcels banks them for points.
import { MAX_CARGO } from './drone.js';

export const PARCEL_RADIUS = 13;
export const DOCK_RADIUS = 34;

export class ParcelRun {
  constructor() {
    this.parcels = [];
    this.spawnTimer = 1;
    this.dock = { x: 700, y: 150, t: 0 };
    this.deliveredThisWave = 0;
  }

  reset() {
    this.parcels = [];
    this.spawnTimer = 0.8;
    this.dock = { x: 700, y: 150, t: 0 };
    this.deliveredThisWave = 0;
  }

  spawnParcel(bounds, rand) {
    // Keep parcels away from the very edges so they stay reachable.
    const m = 70;
    this.parcels.push({
      x: m + rand() * (bounds.w - m * 2),
      y: m + rand() * (bounds.h - m * 2),
      age: 0,
      life: 14, // seconds before a parcel blinks out uncollected
      phase: rand() * Math.PI * 2,
    });
  }

  update(dt, bounds, config, rand, now) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.parcels.length < 3) {
      this.spawnParcel(bounds, rand);
      this.spawnTimer = config.parcelInterval;
    }
    for (const parcel of this.parcels) {
      parcel.age += dt;
      parcel.phase += dt * 3;
    }
    this.parcels = this.parcels.filter((parcel) => parcel.age < parcel.life);
    // The dock drifts on a slow Lissajous path, never sitting in one place.
    this.dock.t += dt;
    const t = this.dock.t * 0.11;
    this.dock.x = bounds.w / 2 + Math.sin(t) * (bounds.w / 2 - 120);
    this.dock.y = bounds.h / 2 + Math.sin(t * 1.7 + 1.3) * (bounds.h / 2 - 110);
  }

  // First parcel the drone touches, or null.
  touchedParcel(drone) {
    for (const parcel of this.parcels) {
      const dx = parcel.x - drone.x;
      const dy = parcel.y - drone.y;
      const rr = PARCEL_RADIUS + 14;
      if (dx * dx + dy * dy < rr * rr) return parcel;
    }
    return null;
  }

  takeParcel(parcel) {
    const i = this.parcels.indexOf(parcel);
    if (i !== -1) this.parcels.splice(i, 1);
  }

  atDock(drone) {
    const dx = this.dock.x - drone.x;
    const dy = this.dock.y - drone.y;
    const rr = DOCK_RADIUS + 12;
    return dx * dx + dy * dy < rr * rr;
  }

  // Points for banking `count` parcels at once. A full hold pays a bonus,
  // so the risk of carrying three is worth more than three safe singles.
  static deliveryPoints(count) {
    return 50 * count + (count >= MAX_CARGO ? 100 : 0);
  }

  draw(ctx, now) {
    // Delivery dock: a rotating dashed ring with a glowing core and a DOCK label.
    ctx.save();
    ctx.translate(this.dock.x, this.dock.y);
    const pulse = 0.6 + 0.4 * Math.sin(now / 350);
    ctx.strokeStyle = `rgba(255, 201, 60, ${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -now / 40;
    ctx.beginPath();
    ctx.arc(0, 0, DOCK_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 201, 60, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, DOCK_RADIUS - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc93c';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOCK', 0, 0);
    ctx.restore();

    // Parcels: glowing amber crates with a pulsing halo and a blinking
    // warning when they are about to expire.
    for (const parcel of this.parcels) {
      const fading = parcel.life - parcel.age < 3 && Math.floor(now / 150) % 2 === 0;
      if (fading) continue;
      const glow = 0.55 + 0.35 * Math.sin(parcel.phase);
      ctx.save();
      ctx.translate(parcel.x, parcel.y);
      ctx.fillStyle = `rgba(255, 201, 60, ${glow * 0.25})`;
      ctx.beginPath();
      ctx.arc(0, 0, PARCEL_RADIUS + 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(Math.sin(parcel.phase * 0.5) * 0.25);
      ctx.fillStyle = '#ffc93c';
      ctx.strokeStyle = '#7a5200';
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.strokeStyle = '#7a5200';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    }
  }
}
