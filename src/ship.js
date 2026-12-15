import * as THREE from 'three/webgpu';

export const SHIP_RADIUS = 2.3;

export class Ship {
  constructor(textures) {
    this.root = new THREE.Group();
    this.hull = new THREE.Group();
    this.root.add(this.hull);

    const metalMat = new THREE.MeshStandardMaterial({
      map: textures.metalColor,
      normalMap: textures.metalNormal,
      roughnessMap: textures.metalRough,
      metalnessMap: textures.metalMetal,
      metalness: 0.5,
      roughness: 1,
      envMap: textures.skyEnv,
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x112233,
      metalness: 1,
      roughness: 0.05,
      envMap: textures.skyEnv,
      envMapIntensity: 2,
    });

    const flameMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.6, 1.8, 5),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const bodyGeo = new THREE.CylinderGeometry(0.5, 0.85, 4.4, 16).rotateX(-Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, metalMat);

    const noseGeo = new THREE.ConeGeometry(0.5, 1.6, 16).rotateX(-Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, metalMat);
    nose.position.z = -3;

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), glassMat);
    cockpit.scale.set(0.8, 0.6, 1.7);
    cockpit.position.set(0, 0.42, -1);

    this.hull.add(body);
    this.hull.add(nose);
    this.hull.add(cockpit);

    const flameGeo = new THREE.ConeGeometry(0.26, 1, 12, 1, true)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.5);

    const mainFlame = new THREE.Mesh(flameGeo, flameMat);
    mainFlame.position.z = 2.2;
    mainFlame.scale.set(1.8, 1.8, 1);
    this.hull.add(mainFlame);

    this.flames = [{ mesh: mainFlame, baseLength: 2.2 }];
    this.guns = [];

    const sides = [-1, 1];
    for (let i = 0; i < sides.length; i++) {
      const side = sides[i];

      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.6), metalMat);
      wing.position.set(side * 2.1, -0.1, 0.5);
      this.hull.add(wing);

      const engineGeo = new THREE.CylinderGeometry(0.26, 0.34, 1.8, 12).rotateX(-Math.PI / 2);
      const engine = new THREE.Mesh(engineGeo, metalMat);
      engine.position.set(side * 1.4, 0, -0.3);
      wing.add(engine);

      const sideFlame = new THREE.Mesh(flameGeo, flameMat);
      sideFlame.position.z = 0.9;
      engine.add(sideFlame);

      this.flames.push({ mesh: sideFlame, baseLength: 1.4 });
      this.guns.push(engine);
    }

    this.velocity = new THREE.Vector3();
    this.time = 0;
  }

  reset() {
    this.root.position.set(0, 0, 0);
    this.velocity.set(0, 0, 0);
    this.hull.rotation.set(0, 0, 0);
    this.root.visible = true;
    this.hull.visible = true;
  }

  animate(dt, vx, vy, speedRatio) {
    this.time += dt;
    const blend = 1 - Math.exp(-6 * dt);

    const targetRoll = -vx * 0.018;
    const targetPitch = vy * 0.012;
    this.hull.rotation.z += (targetRoll - this.hull.rotation.z) * blend;
    this.hull.rotation.x += (targetPitch - this.hull.rotation.x) * blend;

    for (let i = 0; i < this.flames.length; i++) {
      const flame = this.flames[i];
      const flicker = 0.85 + 0.15 * Math.sin(this.time * 40 + i * 2);
      flame.mesh.scale.z = flame.baseLength * (0.6 + 0.9 * speedRatio) * flicker;
    }
  }
}
