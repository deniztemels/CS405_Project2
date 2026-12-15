import * as THREE from 'three/webgpu';

const ASTEROID_COUNT = 150;
const ZERO_MATRIX = new THREE.Matrix4().makeScale(0, 0, 0);

const tmpMatrix = new THREE.Matrix4();
const tmpSpin = new THREE.Quaternion();

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function createRockGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const posAttr = geo.attributes.position;
  const vertex = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    vertex.fromBufferAttribute(posAttr, i);
    const bump =
      1 +
      0.15 * Math.sin(3 * vertex.x + 1.3) * Math.sin(4 * vertex.y + 0.7) +
      0.08 * Math.sin(7 * vertex.z + 2.1);
    vertex.multiplyScalar(bump);
    posAttr.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  geo.computeVertexNormals();
  return geo;
}

export class Asteroids {
  constructor(textures) {
    const material = new THREE.MeshStandardMaterial({
      map: textures.rockColor,
      normalMap: textures.rockNormal,
      roughnessMap: textures.rockRough,
    });

    this.geometry = createRockGeometry();
    this.mesh = new THREE.InstancedMesh(this.geometry, material, ASTEROID_COUNT);
    this.mesh.frustumCulled = false;
    this.list = [];
  }

  reset() {
    this.list = [];
    const tint = new THREE.Color();

    for (let i = 0; i < ASTEROID_COUNT; i++) {
      const corridorSpread = Math.random() < 0.4 ? 0.35 : 1;
      const baseSize = 2 + Math.random() * Math.random() * 11;

      const scale = new THREE.Vector3(
        baseSize * randomRange(0.8, 1.25),
        baseSize * randomRange(0.7, 1.15),
        baseSize * randomRange(0.8, 1.3)
      );

      const isMoving = Math.random() < 0.45;
      const vel = isMoving
        ? new THREE.Vector3(randomRange(-7, 7), randomRange(-5, 5), randomRange(-4, 4))
        : new THREE.Vector3();

      const euler = new THREE.Euler(randomRange(0, 6), randomRange(0, 6), randomRange(0, 6));
      const axis = new THREE.Vector3(
        randomRange(-1, 1),
        randomRange(-1, 1),
        randomRange(-1, 1)
      ).normalize();

      const asteroid = {
        pos: new THREE.Vector3(
          randomRange(-95, 95) * corridorSpread,
          randomRange(-60, 60) * corridorSpread,
          -230 - i * 23 + randomRange(-10, 10)
        ),
        vel,
        scale,
        quat: new THREE.Quaternion().setFromEuler(euler),
        axis,
        spin: randomRange(0.15, 1.3),
        radius: 1.05 * Math.max(scale.x, scale.y, scale.z),
        alive: true,
      };

      tint.setHSL(randomRange(0.02, 0.11), randomRange(0.1, 0.5), randomRange(0.6, 0.9));
      this.mesh.setColorAt(i, tint);
      this.list.push(asteroid);
    }

    this.mesh.instanceColor.needsUpdate = true;
    this.update(0);
  }

  update(dt) {
    for (let i = 0; i < this.list.length; i++) {
      const asteroid = this.list[i];
      if (!asteroid.alive) {
        this.mesh.setMatrixAt(i, ZERO_MATRIX);
        continue;
      }

      asteroid.pos.addScaledVector(asteroid.vel, dt);
      tmpSpin.setFromAxisAngle(asteroid.axis, asteroid.spin * dt);
      asteroid.quat.premultiply(tmpSpin);

      tmpMatrix.compose(asteroid.pos, asteroid.quat, asteroid.scale);
      this.mesh.setMatrixAt(i, tmpMatrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
