import * as THREE from 'three/webgpu';
import { segmentSphere } from './collision.js';

const BOLT_SPEED = 520;
const BOLT_LIFE = 1.6;
const FIRE_COOLDOWN = 0.16;
const POOL_SIZE = 40;

export class Lasers {
  constructor() {
    this.group = new THREE.Group();
    this.bolts = [];

    const geo = new THREE.BoxGeometry(0.12, 0.12, 3.2);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(6, 0.7, 0.5),
    });

    for (let i = 0; i < POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);

      this.bolts.push({
        mesh,
        pos: new THREE.Vector3(),
        prev: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
      });
    }

    this.cooldown = 0;
    this.nextGun = 0;
  }

  reset() {
    for (let i = 0; i < this.bolts.length; i++) {
      this.bolts[i].life = 0;
      this.bolts[i].mesh.visible = false;
    }
    this.cooldown = 0;
  }

  fire(ship, dt, wantFire) {
    this.cooldown -= dt;
    if (!wantFire || this.cooldown > 0) return;

    let bolt = null;
    for (let i = 0; i < this.bolts.length; i++) {
      if (this.bolts[i].life <= 0) {
        bolt = this.bolts[i];
        break;
      }
    }
    if (!bolt) return;

    this.cooldown = FIRE_COOLDOWN;

    const gun = ship.guns[this.nextGun % ship.guns.length];
    this.nextGun += 1;

    bolt.pos.set(0, 0, -1.2);
    gun.localToWorld(bolt.pos);

    bolt.vel.set(0, 0, -BOLT_SPEED).add(ship.velocity);
    bolt.life = BOLT_LIFE;
    bolt.mesh.visible = true;
    bolt.mesh.position.copy(bolt.pos);
  }

  update(dt, asteroids, onHit) {
    if (dt <= 0) return;

    for (let i = 0; i < this.bolts.length; i++) {
      const bolt = this.bolts[i];
      if (bolt.life <= 0) continue;

      bolt.prev.copy(bolt.pos);
      bolt.pos.addScaledVector(bolt.vel, dt);
      bolt.life -= dt;

      let hitIndex = -1;
      let closestT = 2;

      for (let j = 0; j < asteroids.list.length; j++) {
        const asteroid = asteroids.list[j];
        if (!asteroid.alive) continue;

        const t = segmentSphere(bolt.prev, bolt.pos, asteroid.pos, asteroid.radius);
        if (t >= 0 && t < closestT) {
          closestT = t;
          hitIndex = j;
        }
      }

      if (hitIndex >= 0) {
        bolt.life = 0;
        const hitPoint = bolt.prev.clone().lerp(bolt.pos, closestT);
        onHit(hitIndex, hitPoint);
      }

      bolt.mesh.visible = bolt.life > 0;
      bolt.mesh.position.copy(bolt.pos);
    }
  }
}
