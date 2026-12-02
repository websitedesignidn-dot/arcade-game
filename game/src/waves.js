// Wave tuning for Comet Courier: each wave raises the delivery quota, the
// number of rocks in the field and how fast they fly. The numbers stay readable
// — a new player learns the loop on wave 1 and the field keeps getting busier.
export function waveConfig(wave) {
  return {
    // Parcels to deliver before the next wave starts.
    quota: 3 + wave,
    // Rocks drifting at once (the field tops up to this count).
    debrisCount: 4 + wave * 2,
    // Rock speed range in px/s.
    debrisSpeedMin: 70 + wave * 12,
    debrisSpeedMax: 130 + wave * 18,
    // Seconds between new rock spawns while the field is topping up.
    spawnInterval: Math.max(0.35, 0.9 - wave * 0.07),
    // Seconds between new parcel spawns.
    parcelInterval: Math.max(1.4, 2.4 - wave * 0.1),
  };
}
