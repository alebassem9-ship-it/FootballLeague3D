import * as THREE from 'three';

export class Stadium {
  constructor(scene) {
    this.scene = scene;
    this.crowd = [];
    this.lights = [];
    this.dummy = new THREE.Object3D();
    this.buildField();
    this.buildStands();
    this.buildFloodlights();
  }

  buildField() {
    const grass = document.createElement('canvas');
    grass.width = 1024; grass.height = 1024;
    const ctx = grass.getContext('2d');
    ctx.fillStyle = '#267a43'; ctx.fillRect(0, 0, 1024, 1024);
    for (let stripe = 0; stripe < 12; stripe++) {
      ctx.fillStyle = stripe % 2 ? 'rgba(12,70,35,.08)' : 'rgba(168,225,140,.08)';
      ctx.fillRect(stripe * 1024 / 12, 0, 1024 / 12, 1024);
    }
    for (let i = 0; i < 90000; i++) {
      ctx.fillStyle = `rgba(${20 + Math.random() * 35},${100 + Math.random() * 85},${35 + Math.random() * 35},.11)`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
    const texture = new THREE.CanvasTexture(grass);
    texture.colorSpace = THREE.SRGBColorSpace;
    const field = new THREE.Mesh(new THREE.PlaneGeometry(56, 92), new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }));
    field.rotation.x = -Math.PI / 2; field.receiveShadow = true; this.scene.add(field);
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xf0f4e7 });
    const line = (x, z, width, length) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, length), lineMaterial);
      mesh.position.set(x, 0.026, z); this.scene.add(mesh);
    };
    line(0, -45, 56, 0.16); line(0, 45, 56, 0.16);
    line(-28, 0, 0.16, 92); line(28, 0, 0.16, 92); line(0, 0, 0.13, 92);
    const circle = new THREE.Mesh(new THREE.TorusGeometry(9.15, 0.075, 6, 80), lineMaterial);
    circle.rotation.x = Math.PI / 2; circle.position.y = 0.04; this.scene.add(circle);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), lineMaterial);
    spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.045, 0); this.scene.add(spot);
    for (const z of [-45, 45]) {
      line(0, z + (z > 0 ? -5.5 : 5.5), 30, 0.12);
      line(-15, z + (z > 0 ? -5.5 : 5.5), 0.12, 11);
      line(15, z + (z > 0 ? -5.5 : 5.5), 0.12, 11);
      const goal = new THREE.Group();
      const white = new THREE.MeshStandardMaterial({ color: 0xf4f8fa, roughness: 0.32, metalness: 0.1 });
      for (const [x, y, z0, sx, sy, sz] of [[-7.3, 1.5, 0, 0.16, 3, 0.16], [7.3, 1.5, 0, 0.16, 3, 0.16], [0, 3, 0, 14.6, 0.16, 0.16], [-7.3, 1.5, z > 0 ? 3.4 : -3.4, 0.12, 3, 6.8], [7.3, 1.5, z > 0 ? 3.4 : -3.4, 0.12, 3, 6.8], [0, 3, z > 0 ? 3.4 : -3.4, 14.6, 0.12, 6.8]]) {
        const part = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), white);
        part.position.set(x, y, z0); goal.add(part);
      }
      const net = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3, 6.8, 8, 4, 8),
        new THREE.MeshBasicMaterial({ color: 0xdce8df, wireframe: true, transparent: true, opacity: 0.28 }));
      net.position.set(0, 1.5, z > 0 ? 3.4 : -3.4); net.userData.rest = net.geometry.attributes.position.array.slice(); goal.add(net);
      goal.userData.net = net;
      goal.position.z = z; goal.userData.end = z > 0 ? 1 : -1;
      this.scene.add(goal);
      (this.goals ||= []).push(goal);
    }
    for (const [x, z] of [[-27, -44], [27, -44], [-27, 44], [27, 44]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2, 8), new THREE.MeshStandardMaterial({ color: 0xfafafa }));
      pole.position.set(x, 1, z); this.scene.add(pole);
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 3), new THREE.MeshStandardMaterial({ color: 0xf5c542, side: THREE.DoubleSide }));
      flag.position.set(x + 0.28, 1.55, z); flag.rotation.z = Math.PI / 2; this.scene.add(flag);
    }
  }

  buildStands() {
    const standMaterial = new THREE.MeshStandardMaterial({ color: 0x142a3b, roughness: 0.88 });
    const tiers = [0, 1, 2];
    for (const side of [-1, 1]) {
      for (const tier of tiers) {
        const length = 104 - tier * 4;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(length, 5.4, 7), standMaterial);
        stand.position.set(0, 5 + tier * 6, side * (52 + tier * 0.8)); stand.rotation.x = side * -0.08;
        stand.receiveShadow = true; this.scene.add(stand);
        const crowdColors = [0xffd166, 0x37c99b, 0xe45e75, 0xd7e0e7, 0x5e8be8];
        const crowdGeometry = new THREE.BoxGeometry(0.3, 0.46, 0.18);
        const crowdGroups = crowdColors.map(color => {
          const mesh = new THREE.InstancedMesh(crowdGeometry, new THREE.MeshBasicMaterial({ color }), 340);
          mesh.count = 0;
          mesh.userData.fans = [];
          return mesh;
        });
        const crowdIndices = new Array(crowdGroups.length).fill(0);
        for (let i = 0; i < 340; i++) {
          const x = (Math.random() - 0.5) * length;
          const y = 7 + tier * 6 + Math.random() * 3.2;
          const z = side * (49 + tier * 0.8 + Math.random() * 5);
          const groupIndex = Math.floor(Math.random() * crowdGroups.length);
          const instanceIndex = crowdIndices[groupIndex]++;
          const fan = { x, y, z, phase: Math.random() * 8 };
          const mesh = crowdGroups[groupIndex];
          this.dummy.position.set(x, y, z);
          this.dummy.updateMatrix();
          mesh.setMatrixAt(instanceIndex, this.dummy.matrix);
          mesh.userData.fans.push(fan);
        }
        for (let i = 0; i < crowdGroups.length; i++) {
          crowdGroups[i].count = crowdIndices[i];
          crowdGroups[i].instanceMatrix.needsUpdate = true;
          this.scene.add(crowdGroups[i]);
          this.crowd.push(crowdGroups[i]);
        }
        const board = new THREE.Mesh(new THREE.BoxGeometry(length, 1.1, 0.65),
          new THREE.MeshBasicMaterial({ color: tier % 2 ? 0x91e866 : 0xd8f96f }));
        board.position.set(0, 2.5, side * 46.5); this.scene.add(board);
      }
    }
    for (const end of [-1, 1]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(7, 20, 120), standMaterial);
      stand.position.set(end * 58, 12, 0); this.scene.add(stand);
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0x101d27, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.12; this.scene.add(ground);
  }

  buildFloodlights() {
    const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x8796a2, metalness: 0.68, roughness: 0.4 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.55, 36, 8), poleMaterial);
      tower.position.set(x * 47, 18, z * 41); this.scene.add(tower);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(5, 1.4, 0.65), new THREE.MeshBasicMaterial({ color: 0xe6f4ff }));
      lamp.position.set(x * 47, 36.5, z * 41); this.scene.add(lamp);
      const light = new THREE.SpotLight(0xdcecff, 400, 105, Math.PI / 3, 0.5, 1.2);
      light.position.set(x * 47, 36, z * 41); light.target.position.set(0, 0, z * 5);
      this.scene.add(light, light.target); this.lights.push(light);
    }
    this.scene.add(new THREE.HemisphereLight(0xc6e5ff, 0x284432, 2.1));
    const sun = new THREE.DirectionalLight(0xffefd2, 2.3);
    sun.position.set(-28, 48, 30); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -65; sun.shadow.camera.right = 65; sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -65;
    this.scene.add(sun);
  }

  update(dt, time) {
    for (const group of this.crowd) {
      group.userData.fans.forEach((fan, index) => {
        this.dummy.position.set(fan.x, fan.y + Math.sin(time * 3 + fan.phase) * 0.04, fan.z);
        this.dummy.updateMatrix();
        group.setMatrixAt(index, this.dummy.matrix);
      });
      group.instanceMatrix.needsUpdate = true;
    }
    for (const goal of this.goals || []) {
      const attr = goal.userData.net.geometry.attributes.position;
      const base = goal.userData.net.userData.rest;
      for (let i = 0; i < attr.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        attr.array[i * 3 + 2] = z + Math.sin(time * 3 + x * 0.6 + y) * 0.035;
      }
      attr.needsUpdate = true;
      goal.userData.net.geometry.computeVertexNormals();
    }
  }

  setLighting(mode) {
    const day = mode === 'Day';
    const sunset = mode === 'Sunset';
    this.scene.background.set(day ? 0x92c7ed : sunset ? 0xd88657 : 0x101d32);
    this.scene.fog.color.set(day ? 0x92c7ed : sunset ? 0xd88657 : 0x101d32);
    for (const light of this.lights) light.intensity = day ? 30 : 400;
  }
}
