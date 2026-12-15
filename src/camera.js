import * as THREE from 'three/webgpu';
import { BezierPath, bezier, followStep, smoothstep } from './bezier.js';

const CHASE_OFFSET = new THREE.Vector3(0, 3, 12);
const CHASE_LOOK = new THREE.Vector3(0, 1.5, -30);
const COCKPIT_OFFSET = new THREE.Vector3(0, 0.95, -1.1);
const COCKPIT_LOOK = new THREE.Vector3(0, 0.85, -40);
const WORLD_UP = new THREE.Vector3(0, 1, 0);

const INTRO_DURATION = 6;
const SWITCH_DURATION = 1;
const RETURN_DURATION = 1.6;

const lookMat = new THREE.Matrix4();
const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export class CameraRig {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.lookVel = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();

    this.mode = 'intro';
    this.view = 'chase';
    this.t = 0;

    this.ctrlPoints = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];
    this.startLook = new THREE.Vector3();
  }

  startIntro(ship) {
    const shipPos = ship.root.position;
    const waypoints = [
      new THREE.Vector3(70, 35, -110),
      new THREE.Vector3(-55, 20, -45),
      new THREE.Vector3(-38, 9, 30),
      CHASE_OFFSET.clone(),
    ];
    for (let i = 0; i < waypoints.length; i++) {
      waypoints[i].add(shipPos);
    }

    this.introPath = new BezierPath(waypoints, new THREE.Vector3(0, -1, -6));
    this.mode = 'intro';
    this.view = 'chase';
    this.t = 0;

    this.introPath.get(0, this.pos, this.vel);
    this.vel.set(0, 0, 0);
    this.look.copy(shipPos).add(new THREE.Vector3(0, 1, 0));
    this.lookVel.set(0, 0, 0);
    this.updateRotation();
  }

  switchView(ship) {
    if (this.mode === 'intro') return;

    this.view = this.view === 'chase' ? 'cockpit' : 'chase';

    const shipPos = ship.root.position;
    const relVel = this.vel.clone().sub(ship.velocity);

    this.ctrlPoints[0].copy(this.pos).sub(shipPos);
    this.ctrlPoints[1].copy(this.ctrlPoints[0]).addScaledVector(relVel, SWITCH_DURATION / 3);
    this.startLook.copy(this.look).sub(shipPos);

    this.t = 0;
    this.mode = 'switch';
  }

  getViewTarget(ship, view, outPos, outLook) {
    const shipPos = ship.root.position;
    if (view === 'chase') {
      outPos.copy(CHASE_OFFSET);
      outLook.copy(CHASE_LOOK);
    } else {
      ship.hull.localToWorld(outPos.copy(COCKPIT_OFFSET)).sub(shipPos);
      ship.hull.localToWorld(outLook.copy(COCKPIT_LOOK)).sub(shipPos);
    }
  }

  update(dt, ship) {
    if (dt <= 0) return;

    const shipPos = ship.root.position;
    const prevPos = this.pos.clone();

    if (this.mode === 'intro') {
      this.t = Math.min(this.t + dt / INTRO_DURATION, 1);
      this.introPath.get(this.t, this.pos, this.vel);
      this.vel.divideScalar(INTRO_DURATION);
      if (this.t >= 1) {
        this.mode = 'chase';
      }
    } else if (this.mode === 'chase') {
      const targetPos = shipPos.clone().add(CHASE_OFFSET);
      const targetLook = shipPos.clone().add(CHASE_LOOK);
      followStep(this.pos, this.vel, targetPos, ship.velocity, 0.4, dt);
      followStep(this.look, this.lookVel, targetLook, ship.velocity, 0.22, dt);
    } else if (this.mode === 'cockpit') {
      ship.hull.localToWorld(this.pos.copy(COCKPIT_OFFSET));
      ship.hull.localToWorld(this.look.copy(COCKPIT_LOOK));
      this.vel.copy(this.pos).sub(prevPos).divideScalar(dt);
    } else if (this.mode === 'switch') {
      this.t = Math.min(this.t + dt / SWITCH_DURATION, 1);

      const targetLook = new THREE.Vector3();
      this.getViewTarget(ship, this.view, this.ctrlPoints[3], targetLook);
      this.ctrlPoints[2].copy(this.ctrlPoints[3]);

      bezier(
        this.ctrlPoints[0],
        this.ctrlPoints[1],
        this.ctrlPoints[2],
        this.ctrlPoints[3],
        this.t,
        this.pos
      ).add(shipPos);

      this.look.lerpVectors(this.startLook, targetLook, smoothstep(this.t)).add(shipPos);
      this.vel.copy(this.pos).sub(prevPos).divideScalar(dt);

      if (this.t >= 1) {
        this.mode = this.view;
      }
    }

    if (this.mode !== 'chase') {
      this.lookVel.copy(ship.velocity);
    }

    this.updateRotation();
  }

  updateRotation() {
    lookMat.lookAt(this.pos, this.look, WORLD_UP);
    this.quaternion.setFromRotationMatrix(lookMat);
  }

  apply(camera) {
    camera.position.copy(this.pos);
    camera.quaternion.copy(this.quaternion);
  }
}

export class GodCamera {
  constructor() {
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.yaw = 0;
    this.pitch = 0;

    this.ctrlPoints = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];
    this.startQuat = new THREE.Quaternion();
    this.t = 0;
  }

  enter(camera) {
    this.pos.copy(camera.position);
    tmpEuler.setFromQuaternion(camera.quaternion, 'YXZ');
    this.yaw = tmpEuler.y;
    this.pitch = tmpEuler.x;
    this.vel.set(0, 0, 0);
    this.quaternion.copy(camera.quaternion);
  }

  fly(dt, input) {
    this.yaw -= input.mouseDX * 0.003;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - input.mouseDY * 0.003));
    tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.quaternion.setFromEuler(tmpEuler);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.quaternion);
    const dir = new THREE.Vector3();

    if (input.isDown('KeyW')) dir.add(forward);
    if (input.isDown('KeyS')) dir.sub(forward);
    if (input.isDown('KeyD')) dir.add(right);
    if (input.isDown('KeyA')) dir.sub(right);
    if (input.isDown('KeyE')) dir.y += 1;
    if (input.isDown('KeyQ')) dir.y -= 1;

    const moveSpeed = input.isDown('ShiftLeft', 'ShiftRight') ? 200 : 40;
    this.vel.copy(dir.normalize()).multiplyScalar(moveSpeed);
    this.pos.addScaledVector(this.vel, dt);
  }

  startReturn(rig) {
    this.ctrlPoints[0].copy(this.pos);
    this.ctrlPoints[1].copy(this.pos).addScaledVector(this.vel, RETURN_DURATION / 3);
    this.ctrlPoints[3].copy(rig.pos);
    this.ctrlPoints[2].copy(rig.pos).addScaledVector(rig.vel, -RETURN_DURATION / 3);
    this.startQuat.copy(this.quaternion);
    this.t = 0;
  }

  updateReturn(dt, rig) {
    this.t = Math.min(this.t + dt / RETURN_DURATION, 1);
    bezier(
      this.ctrlPoints[0],
      this.ctrlPoints[1],
      this.ctrlPoints[2],
      this.ctrlPoints[3],
      this.t,
      this.pos
    );
    this.quaternion.slerpQuaternions(this.startQuat, rig.quaternion, smoothstep(this.t));
    return this.t >= 1;
  }

  apply(camera) {
    camera.position.copy(this.pos);
    camera.quaternion.copy(this.quaternion);
  }
}
