import * as THREE from 'three';
import { Stadium } from './Stadium.js';
import { Player, makeBall } from '../entities/Player.js';
import { TeamAI } from '../ai/TeamAI.js';
import { Input } from './Input.js';

const FIELD = { width: 56, length: 92 };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class Game {
  constructor(container, ui, audio) {
    this.container = container;
    this.ui = ui;
    this.audio = audio;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x91c5e8);
    this.scene.fog = new THREE.Fog(0x91c5e8, 95, 210);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.camera.position.set(0, 42, 69);
    this.cameraTarget = new THREE.Vector3();
    this.input = new Input(ui);
    this.stadium = new Stadium(this.scene);
    this.ball = makeBall(this.scene);
    this.players = [];
    this.home = [];
    this.away = [];
    this.ai = new TeamAI();
    this.score = [0, 0];
    this.matchSeconds = 0;
    this.duration = 120;
    this.active = false;
    this.paused = false;
    this.goalPause = 0;
    this.goalPending = false;
    this.selected = null;
    this.lastFrame = 0;
    this.setupTeams();
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  setupTeams() {
    const homePositions = [[-21, -25], [-7, -27], [7, -27], [21, -25], [-13, -6], [13, -6], [0, -3]];
    const awayPositions = [[-21, 25], [-7, 27], [7, 27], [21, 25], [-13, 6], [13, 6], [0, 3]];
    homePositions.forEach(([x, z], i) => {
      const player = new Player(this.scene, { x, z, color: 0x17c981, number: i + 1, team: 0, keeper: i === 0 });
      this.players.push(player); this.home.push(player);
    });
    awayPositions.forEach(([x, z], i) => {
      const player = new Player(this.scene, { x, z, color: 0xf05e71, number: i + 1, team: 1, keeper: i === 0 });
      this.players.push(player); this.away.push(player);
    });
    this.selected = this.home[6];
  }

  run() {
    const frame = time => {
      requestAnimationFrame(frame);
      const dt = Math.min((time - this.lastFrame) / 1000 || 0, 0.04);
      this.lastFrame = time;
      if (this.active && !this.paused) this.update(dt);
      this.stadium.update(dt, time / 1000);
      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(frame);
  }

  startMatch() {
    this.audio.unlock();
    this.duration = (Number(this.ui.settings.duration) || 2) * 60;
    this.stadium.setLighting(this.ui.settings.lighting);
    const quality = this.ui.settings.graphics;
    this.renderer.shadowMap.enabled = quality !== 'Low';
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'Low' ? 1 : quality === 'Medium' ? 1.25 : 1.65));
    this.resize();
    this.active = true; this.paused = false;
    this.matchSeconds = 0; this.score = [0, 0];
    this.goalPending = false;
    this.ui.showMatch();
    this.resetPositions();
    this.ui.setScore(0, 0);
  }

  resetPositions() {
    const positions = [[-21, -25], [-7, -27], [7, -27], [21, -25], [-13, -6], [13, -6], [0, -3]];
    for (const player of this.players) {
      const origin = positions[player.number - 1];
      player.position.set(origin[0], 0, player.team === 0 ? origin[1] : -origin[1]);
      player.velocity.set(0, 0, 0);
      player.setPose('idle');
    }
    this.ball.position.set(0, 0.55, 0);
    this.ball.userData.velocity.set(0, 0, 0);
    this.ball.userData.spin = 0;
    this.selected = this.home[6];
  }

  pause() {
    if (!this.active) return;
    this.paused = true;
    this.ui.showPause();
  }

  resume() {
    this.audio.unlock();
    this.paused = false;
    this.ui.showMatch();
  }

  returnToMenu() {
    this.active = false; this.paused = false;
    this.ui.showMenu();
  }

  update(dt) {
    if (this.goalPause > 0) {
      this.goalPause -= dt;
      this.moveBall(dt);
      return;
    }
    this.matchSeconds += dt;
    if (this.matchSeconds >= this.duration) {
      this.active = false;
      this.ui.showResult(this.score, () => this.startMatch(), () => this.returnToMenu());
      return;
    }
    const controlled = this.selected;
    this.input.refresh();
    const direction = this.input.direction;
    if (controlled) {
      const speed = this.input.sprinting ? 9.5 : 6.2;
      controlled.velocity.x = direction.x * speed;
      controlled.velocity.z = -direction.y * speed;
      if (direction.lengthSq() > 0.01) {
        controlled.rotation.y = Math.atan2(direction.x, -direction.y);
        controlled.setPose(this.input.sprinting ? 'sprint' : 'jog');
      } else {
        controlled.velocity.multiplyScalar(0.88);
        controlled.setPose('idle');
      }
      if (this.input.consume('pass')) this.kick(controlled, false);
      if (this.input.consume('through')) this.kick(controlled, true);
      if (this.input.consume('shoot')) this.kick(controlled, true, 1.2);
      if (this.input.consume('tackle')) this.tackle(controlled);
      if (this.input.consume('switch')) this.switchPlayer();
    }
    this.ai.update(dt, this.home, this.away, this.ball, this.selected);
    for (const player of this.players) {
      player.position.x += player.velocity.x * dt;
      player.position.z += player.velocity.z * dt;
      player.position.x = clamp(player.position.x, -FIELD.width / 2 + 1, FIELD.width / 2 - 1);
      player.position.z = clamp(player.position.z, -FIELD.length / 2 + 1, FIELD.length / 2 - 1);
      player.animate(dt);
      player.sync();
    }
    this.moveBall(dt);
    this.checkGoal();
    this.ui.setClock(this.matchSeconds);
    this.ui.updateRadar(this.players, this.ball, this.selected);
    if (this.selected) this.ui.setStamina(this.selected.stamina);
    const owner = this.ball.userData.owner;
    this.ui.setPossession(owner?.team === 0 || (!owner && this.selected &&
      Math.hypot(this.ball.position.x - this.selected.position.x, this.ball.position.z - this.selected.position.z) < 2.5));
    this.updateCamera(dt);
  }

  moveBall(dt) {
    const velocity = this.ball.userData.velocity;
    velocity.y -= 11 * dt;
    velocity.x += -velocity.z * this.ball.userData.spin * dt;
    velocity.z += velocity.x * this.ball.userData.spin * dt;
    this.ball.position.addScaledVector(velocity, dt);
    if (this.ball.position.y < 0.48) {
      this.ball.position.y = 0.48;
      if (Math.abs(velocity.y) > 1) velocity.y *= -0.28;
      else velocity.y = 0;
      velocity.x *= 0.985; velocity.z *= 0.985;
    }
    velocity.multiplyScalar(Math.max(0, 1 - dt * (this.ball.position.y > 0.7 ? 0.16 : 0.38)));
    this.ball.rotation.x += velocity.z * dt * 1.4;
    this.ball.rotation.z -= velocity.x * dt * 1.4;
    for (const player of this.players) {
      if (player.keeper) continue;
      const dx = this.ball.position.x - player.position.x;
      const dz = this.ball.position.z - player.position.z;
      if (dx * dx + dz * dz < 1.4 && this.ball.position.y < 1.6) {
        this.ball.userData.owner = player;
        if (player === this.selected && this.input.direction.lengthSq() > 0.1) {
          this.ball.position.x = player.position.x + Math.sin(player.rotation.y) * 1.15;
          this.ball.position.z = player.position.z + Math.cos(player.rotation.y) * 1.15;
          velocity.set(player.velocity.x * 0.7, 0.3, player.velocity.z * 0.7);
        } else if (player.team === 1) {
          velocity.set(0, 0.2, -player.team * 2 - 2);
        }
      }
    }
  }

  kick(player, lofted, power = 1) {
    const owner = this.ball.userData.owner;
    const distanceToBall = Math.hypot(this.ball.position.x - player.position.x, this.ball.position.z - player.position.z);
    if ((owner && owner !== player) || (!owner && distanceToBall > 2.5)) return;
    const velocity = this.ball.userData.velocity;
    const forward = player.team === 0 ? 1 : -1;
    const targetZ = forward * (FIELD.length / 2 + 4);
    let targetX = -this.ball.position.x * 0.18;
    if (!lofted) {
      const teammates = (player.team === 0 ? this.home : this.away).filter(candidate => candidate !== player);
      const forward = new THREE.Vector2(0, player.team === 0 ? 1 : -1);
      const teammate = teammates.sort((a, b) => {
        const score = candidate => {
          const offset = new THREE.Vector2(candidate.position.x - this.ball.position.x, candidate.position.z - this.ball.position.z);
          const distance = Math.max(offset.length(), 1);
          return offset.normalize().dot(forward) * 3 - distance * 0.015;
        };
        return score(b) - score(a);
      })[0];
      if (teammate) { targetX = teammate.position.x - this.ball.position.x; }
    }
    const dx = targetX - this.ball.position.x;
    const dz = targetZ - this.ball.position.z;
    const length = Math.hypot(dx, dz) || 1;
    const speed = lofted ? 16 : 11;
    velocity.set(dx / length * speed * power, lofted ? 5.5 * power : 1.2, dz / length * speed * power);
    this.ball.userData.spin = clamp(this.input.curve, -1, 1) * 0.7;
    this.input.curve = 0;
    this.ball.userData.owner = null;
    player.setPose('kick');
    this.audio.kick();
  }

  tackle(player) {
    player.setPose('tackle');
    const rival = this.away.find(candidate => Math.hypot(candidate.position.x - player.position.x, candidate.position.z - player.position.z) < 3.5);
    if (rival && Math.hypot(this.ball.position.x - rival.position.x, this.ball.position.z - rival.position.z) < 4) {
      this.ball.userData.velocity.set(player.velocity.x * 1.5, 1.8, player.velocity.z * 1.5);
      this.audio.kick();
    }
  }

  switchPlayer() {
    const nearest = this.home.filter(player => !player.keeper).sort((a, b) =>
      Math.hypot(a.position.x - this.ball.position.x, a.position.z - this.ball.position.z) -
      Math.hypot(b.position.x - this.ball.position.x, b.position.z - this.ball.position.z))[0];
    if (nearest) this.selected = nearest;
  }

  checkGoal() {
    if (this.goalPending) return;
    if (Math.abs(this.ball.position.x) < 7.4 && Math.abs(this.ball.position.z) > FIELD.length / 2 - 1 && this.ball.position.y < 3.4) {
      const side = this.ball.position.z > 0 ? 0 : 1;
      this.goalPending = true;
      this.score[side]++;
      this.audio.goal();
      this.ui.setScore(...this.score);
      this.ui.toast('GOAL!', side === 0 ? 'HOME TEAM' : 'AWAY TEAM');
      this.goalPause = 1.4;
      this.ball.userData.velocity.multiplyScalar(0.1);
      setTimeout(() => {
        if (this.active) this.resetPositions();
        this.goalPending = false;
      }, 1400);
    }
  }

  updateCamera(dt) {
    const target = this.ball.position;
    const tele = this.ui.settings.camera === 'Tele';
    const desired = new THREE.Vector3(target.x * (tele ? 0.25 : 0.42), (tele ? 49 : 38) + Math.abs(target.z) * 0.05, target.z + (tele ? 68 : 55));
    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 1.6));
    this.cameraTarget.lerp(new THREE.Vector3(target.x * 0.4, 0, target.z * 0.55), 1 - Math.exp(-dt * 2));
    this.camera.lookAt(this.cameraTarget);
  }

  resize() {
    const width = this.container.clientWidth || innerWidth;
    const height = this.container.clientHeight || innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
