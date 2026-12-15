import * as THREE from 'three/webgpu';

const DURATION = 0.6;
const MAX_EXPLOSIONS = 12;

export class Explosions {
  constructor() {
    this.group = new THREE.Group();
    this.list = [];
    this.cursor = 0;

    const geo = new THREE.IcosahedronGeometry(1, 2);

    for (let i = 0; i < MAX_EXPLOSIONS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(6, 2.5, 0.6),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);

      this.list.push({
        mesh,
        timeLeft: 0,
        size: 1,
      });
    }
  }

  spawn(position, size) {
    const exp = this.list[this.cursor];
    this.cursor = (this.cursor + 1) % this.list.length;

    exp.mesh.position.copy(position);
    exp.size = size;
    exp.timeLeft = DURATION;
    exp.mesh.visible = true;
  }

  update(dt) {
    for (let i = 0; i < this.list.length; i++) {
      const exp = this.list[i];
      if (exp.timeLeft <= 0) continue;

      exp.timeLeft -= dt;
      const ratio = Math.max(exp.timeLeft / DURATION, 0);
      exp.mesh.scale.setScalar(exp.size * (1.5 - ratio));
      exp.mesh.material.opacity = ratio;

      if (exp.timeLeft <= 0) {
        exp.mesh.visible = false;
      }
    }
  }

  clear() {
    for (let i = 0; i < this.list.length; i++) {
      this.list[i].timeLeft = 0;
      this.list[i].mesh.visible = false;
    }
  }
}
