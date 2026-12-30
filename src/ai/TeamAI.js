import * as THREE from 'three';

export class TeamAI {
  constructor() { this.clock = 0; }

  update(dt, home, away, ball, selected) {
    this.clock += dt;
    const owner = ball.userData.owner;
    for (const player of [...home, ...away]) {
      if (player === selected) continue;
      const attacking = player.team === 0 ? 1 : -1;
      let targetX = player.number % 2 ? -15 : 15;
      let targetZ = player.team === 0 ? -23 + player.number * 4 : 23 - player.number * 4;
      if (!player.keeper && owner === player) {
        targetX = -ball.position.x * 0.25;
        targetZ = player.position.z + attacking * 18;
      } else if (!player.keeper && player.team === 1 && !owner) {
        const chaser = away.filter(candidate => !candidate.keeper).sort((a, b) =>
          a.position.distanceTo(ball.position) - b.position.distanceTo(ball.position))[0];
        if (player === chaser) { targetX = ball.position.x; targetZ = ball.position.z; }
      } else if (!player.keeper && player.team === 0 && owner?.team === 1 && player.number === 7) {
        targetX = ball.position.x; targetZ = ball.position.z;
      }
      if (player.keeper) {
        targetX = Math.max(-6, Math.min(6, ball.position.x * 0.55));
        targetZ = player.team === 0 ? -41 : 41;
      }
      const dx = targetX - player.position.x, dz = targetZ - player.position.z;
      const length = Math.hypot(dx, dz);
      const speed = player.keeper ? 4 : player.team === 1 ? 3.9 : 3.2;
      player.velocity.set(length > 0.7 ? dx / length * speed : 0, 0, length > 0.7 ? dz / length * speed : 0);
      if (length > 0.7) {
        player.rotation.y = Math.atan2(player.velocity.x, player.velocity.z);
        player.setPose('jog');
      } else player.setPose('idle');
      if (player.team === 1 && owner === player && Math.abs(ball.position.z) > 22 && Math.random() < dt * 0.65) {
        const goalDirection = player.team === 0 ? 1 : -1;
        ball.userData.velocity.set((Math.random() - 0.5) * 5, 3.2, goalDirection * 15);
        ball.userData.owner = null;
      }
    }
  }
}
