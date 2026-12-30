import * as THREE from 'three';

export class Player {
  constructor(scene, { x, z, color, number, team, keeper = false }) {
    this.scene = scene; this.team = team; this.number = number; this.keeper = keeper;
    this.position = new THREE.Vector3(x, 0, z);
    this.velocity = new THREE.Vector3();
    this.rotation = { y: team === 0 ? Math.PI : 0 };
    this.stamina = 1; this.pose = 'idle'; this.phase = Math.random() * 8;
    this.group = new THREE.Group(); scene.add(this.group);
    const jersey = new THREE.MeshStandardMaterial({ color: keeper ? 0xf5c542 : color, roughness: 0.68 });
    const skin = new THREE.MeshStandardMaterial({ color: team === 0 ? 0xb77750 : 0x86573d, roughness: 0.8 });
    const shorts = new THREE.MeshStandardMaterial({ color: team === 0 ? 0xf1f5f6 : 0x212b42 });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0xe8edf0 });
    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 4, 8), jersey);
    this.torso.position.y = 1.35; this.group.add(this.torso);
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), skin); this.head.position.y = 2.1; this.group.add(this.head);
    this.hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.43), new THREE.MeshStandardMaterial({ color: number % 2 ? 0x38251b : 0x17191c }));
    this.hair.position.y = 2.2; this.group.add(this.hair);
    this.arms = []; this.legs = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.55, 3, 7), jersey);
      arm.position.set(side * 0.5, 1.35, 0.02); arm.rotation.z = side * -0.18; this.group.add(arm); this.arms.push(arm);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.54, 3, 8), shorts);
      leg.position.set(side * 0.2, 0.52, 0); this.group.add(leg); this.legs.push(leg);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.33, 8), limbMat);
      sock.position.set(side * 0.2, 0.18, 0); this.group.add(sock);
    }
    const numberMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.38), new THREE.MeshBasicMaterial({ map: this.makeNumber(number), transparent: true, side: THREE.DoubleSide }));
    numberMesh.position.set(0, 1.38, -0.428); this.group.add(numberMesh);
    this.group.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
    this.sync();
  }

  makeNumber(value) {
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.font = 'bold 45px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(String(value), 32, 34);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }

  sync() {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotation.y;
  }

  setPose(pose) { this.pose = pose; }

  animate(dt) {
    this.phase += dt * (this.pose === 'sprint' ? 13 : 8);
    const moving = this.pose === 'jog' || this.pose === 'sprint';
    const stride = moving ? Math.sin(this.phase) * (this.pose === 'sprint' ? 0.8 : 0.52) : 0;
    this.legs[0].rotation.x = stride; this.legs[1].rotation.x = -stride;
    this.arms[0].rotation.x = -stride * 0.55; this.arms[1].rotation.x = stride * 0.55;
    this.torso.position.y = 1.35 + (moving ? Math.abs(Math.sin(this.phase * 2)) * 0.055 : Math.sin(this.phase * 0.8) * 0.018);
    if (this.pose === 'kick') {
      this.legs[1].rotation.x = -1.1;
      this.pose = 'idle';
    }
    this.stamina = Math.min(1, this.stamina + dt * 0.025);
    if (this.pose === 'sprint') this.stamina = Math.max(0, this.stamina - dt * 0.055);
  }
}

export function makeBall(scene) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18),
    new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.48 }));
  ball.position.y = 0.5; ball.castShadow = true;
  const patchMaterial = new THREE.MeshBasicMaterial({ color: 0x15212b });
  for (let i = 0; i < 5; i++) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), patchMaterial);
    patch.position.set(Math.cos(i * Math.PI * 0.4) * 0.39, Math.sin(i * Math.PI * 0.4) * 0.39, 0.3);
    patch.lookAt(patch.position.clone().multiplyScalar(2)); ball.add(patch);
  }
  ball.userData.velocity = new THREE.Vector3();
  ball.userData.spin = 0; ball.userData.owner = null;
  scene.add(ball);
  return ball;
}
