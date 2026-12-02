// All on-screen text for Comet Courier: the HUD (score top-center, lives
// top-left, wave top-right), the title screen, the pause note and the game-over
// screen with the final score. Big and high-contrast so it reads at a glance,
// even shrunk onto a contact sheet.
export function drawHud(ctx, state) {
  const w = state.bounds.w;
  ctx.textBaseline = 'alphabetic';
  // Score, top-center.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${state.score}`, w / 2, 38);
  // Delivery combo, just under the score while it is hot.
  if (state.combo > 1) {
    ctx.fillStyle = '#ffc93c';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, w / 2, 62);
  }
  // Lives, top-left: one little drone per life.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 32);
  for (let i = 0; i < state.lives; i++) {
    drawLifeIcon(ctx, 76 + i * 30, 24);
  }
  // Wave number, top-right, with the delivery quota as a progress count.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, w - 16, 32);
  ctx.fillStyle = '#9fd8d2';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`DELIVERED ${state.deliveredThisWave}/${state.quota}`, w - 16, 54);
  // Cargo hold, bottom-left: how many parcels are on board.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`CARGO ${state.cargo}/3`, 16, state.bounds.h - 16);
  if (state.muted) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b93a7';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('MUTED (M)', w - 16, state.bounds.h - 16);
  }
}

function drawLifeIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#19d3c5';
  ctx.strokeStyle = '#e8fffa';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, bounds, now) {
  dim(ctx, bounds);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#19d3c5';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('COMET COURIER', bounds.w / 2, 150);
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Deliver the parcels. Dodge the rocks.', bounds.w / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('WASD / ARROW KEYS to fly  —  or CLICK where to go', bounds.w / 2, 268);
  ctx.fillText('Grab glowing parcels, then fly them into the DOCK', bounds.w / 2, 300);
  ctx.fillText('A full hold of 3 pays a +100 bonus. One rock costs a life.', bounds.w / 2, 332);
  ctx.fillText('P pauses  •  M mutes  •  3 lives per run', bounds.w / 2, 364);
  // Kept steady (not blinking) so a screenshot always shows the prompt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', bounds.w / 2, 448);
  ctx.fillStyle = '#8b93a7';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('An original arcade game — no network, no downloads.', bounds.w / 2, 520);
}

export function drawGameOver(ctx, bounds, state, now) {
  dim(ctx, bounds);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('GAME OVER', bounds.w / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score}`, bounds.w / 2, 250);
  ctx.fillStyle = '#9fd8d2';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You reached WAVE ${state.wave} and delivered ${state.deliveredTotal} parcels`, bounds.w / 2, 296);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffc93c';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('NEW BEST SCORE!', bounds.w / 2, 336);
  } else {
    ctx.fillStyle = '#8b93a7';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Best this session: ${state.best}`, bounds.w / 2, 336);
  }
  // Kept steady (not blinking) so a screenshot always shows the prompt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', bounds.w / 2, 420);
}

export function drawPaused(ctx, bounds) {
  dim(ctx, bounds);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', bounds.w / 2, bounds.h / 2 - 10);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', bounds.w / 2, bounds.h / 2 + 32);
}

function dim(ctx, bounds) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, bounds.w, bounds.h);
}
