// The debris field: tumbling rocks that drift across the playfield. New rocks
// spawn at the edges aimed roughly at the drone, so standing still is never
// safe — even an idle courier gets hunted down within a few seconds.
export class DebrisField {
  constructor() {
    this.rocks = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.rocks = [];
    this.spawnTimer = 0;
  }

  // Pick a point just outside one edge of the field.
  edgePoint(bounds, rand) {
    const side = Math.floor(rand() * 4);
    const m = 30;
    if (side === 0) return { x: -m, y: rand() * bounds.h };
    if (side === 1) return { x: bounds.w + m, y: rand() * bounds.h };
    if (side === 2) return { x: rand() * bounds.w, y: -m };
    return { x: rand() * bounds.w, y: bounds.h + m };
  }

  spawn(bounds, config, drone, rand) {
    const p = this.edgePoint(bounds, rand);
    // Aim at the drone with a spread, so rocks converge on the player.
    const dx = drone.x - p.x;
    const dy = drone.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const aim = Math.atan2(dy, dx) + (rand() - 0.5) * 0.7;
    const speed = config.debrisSpeedMin + rand() * (config.debrisSpeedMax - config.debrisSpeedMin);
    const r = 10 + rand() * 16;
    this.rocks.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(aim) * speed,
      vy: Math.sin(aim) * speed,
      r,
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 2.4,
      // Craggy outline: fixed offsets so the rock keeps its shape while spinning.
      bumps: Array.from({ length: 9 }, () => 0.75 + rand() * 0.5),
    });
  }

  update(dt, bounds, config, drone, rand) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.rocks.length < config.debrisCount) {
      this.spawn(bounds, config, drone, rand);
      this.spawnTimer = config.spawnInterval;
    }
    for (const rock of this.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
    }
    // Drop rocks that have drifted far past the far edge.
    this.rocks = this.rocks.filter(
      (rock) => rock.x > -90 && rock.x < bounds.w + 90 && rock.y > -90 && rock.y < bounds.h + 90,
    );
  }

  // First rock touching the drone, or null. The caller decides the consequence.
  hitDrone(drone) {
    for (const rock of this.rocks) {
      const dx = rock.x - drone.x;
      const dy = rock.y - drone.y;
      const rr = rock.r * 0.82 + 12;
      if (dx * dx + dy * dy < rr * rr) return rock;
    }
    return null;
  }

  remove(rock) {
    const i = this.rocks.indexOf(rock);
    if (i !== -1) this.rocks.splice(i, 1);
  }

  draw(ctx) {
    for (const rock of this.rocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);
      ctx.fillStyle = '#8a6f5c';
      ctx.strokeStyle = '#e8c9a8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < rock.bumps.length; i++) {
        const a = (i / rock.bumps.length) * Math.PI * 2;
        const rr = rock.r * rock.bumps[i];
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // A darker crater so the rock reads at a glance.
      ctx.fillStyle = '#6b5344';
      ctx.beginPath();
      ctx.arc(-rock.r * 0.25, rock.r * 0.1, rock.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
