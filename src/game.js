import * as THREE from 'three/webgpu';
import { createPlanet, createSky, createSun } from './world.js';
import { Ship, SHIP_RADIUS } from './ship.js';
import { Asteroids } from './asteroids.js';
import { Lasers } from './lasers.js';
import { Explosions } from './explosions.js';
import { CameraRig, GodCamera } from './camera.js';
import { createPostFX } from './postfx.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { spheresOverlap } from './collision.js';

const MIN_SPEED = 22;
const MAX_SPEED = 60;
const START_SPEED = 34;
const STEER_SPEED = 34;
const BOUND_X = 85;
const BOUND_Y = 55;

const PLANET_RADIUS = 380;
const PLANET_POS = new THREE.Vector3(0, 0, -4400);
const WIN_RADIUS = PLANET_RADIUS * 1.5;
const SUN_DIR = new THREE.Vector3(0.9, 0.3, -0.35).normalize();

async function loadTexture(loader, file, isColor, maxAniso) {
  const tex = await loader.loadAsync('./textures/' + file);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  return tex;
}

async function loadTextures(renderer) {
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.getMaxAnisotropy ? Math.min(8, renderer.getMaxAnisotropy()) : 8;

  const textures = {
    planet: await loadTexture(loader, 'planet_earth_daymap.jpg', true, maxAniso),
    sky: await loadTexture(loader, 'sky_stars_milky_way.jpg', true, maxAniso),
    skyEnv: await loadTexture(loader, 'sky_stars_milky_way.jpg', true, maxAniso),
    metalColor: await loadTexture(loader, 'metal_color.jpg', true, maxAniso),
    metalNormal: await loadTexture(loader, 'metal_normal.jpg', false, maxAniso),
    metalRough: await loadTexture(loader, 'metal_roughness.jpg', false, maxAniso),
    metalMetal: await loadTexture(loader, 'metal_metalness.jpg', false, maxAniso),
    rockColor: await loadTexture(loader, 'rock_color.jpg', true, maxAniso),
    rockNormal: await loadTexture(loader, 'rock_normal.jpg', false, maxAniso),
    rockRough: await loadTexture(loader, 'rock_roughness.jpg', false, maxAniso),
  };

  textures.planet.wrapT = THREE.ClampToEdgeWrapping;
  textures.skyEnv.mapping = THREE.EquirectangularReflectionMapping;

  return textures;
}

export class Game {
  constructor(container) {
    this.container = container;
    this.state = 'start';
    this.stateBeforeGod = 'playing';
    this.lastTime = null;

    this.steer = new THREE.Vector2();
    this.speed = START_SPEED;
    this.lives = 3;
    this.score = 0;
    this.hitTimer = 0;
    this.time = 0;
    this.distance = 0;
  }

  async init() {
    this.renderer = new THREE.WebGPURenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.container.appendChild(this.renderer.domElement);
    await this.renderer.init();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.3, 9000);

    const textures = await loadTextures(this.renderer);

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.5);
    sunLight.position.copy(SUN_DIR);
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(sunLight);
    this.scene.add(ambientLight);

    this.sky = createSky(textures.sky);
    this.sun = createSun();
    this.scene.add(this.sky);
    this.scene.add(this.sun);

    this.planetTilt = new THREE.Group();
    this.planetTilt.position.copy(PLANET_POS);
    this.planetTilt.rotation.z = 0.4;
    this.planet = createPlanet(textures.planet, PLANET_RADIUS, SUN_DIR);
    this.planetTilt.add(this.planet);
    this.scene.add(this.planetTilt);

    this.ship = new Ship(textures);
    this.asteroids = new Asteroids(textures);
    this.lasers = new Lasers();
    this.explosions = new Explosions();

    this.scene.add(this.ship.root);
    this.scene.add(this.asteroids.mesh);
    this.scene.add(this.lasers.group);
    this.scene.add(this.explosions.group);

    this.rig = new CameraRig();
    this.god = new GodCamera();
    this.post = createPostFX(this.renderer, this.scene, this.camera);
    this.input = new Input(this.renderer.domElement);
    this.hud = new Hud();

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.restart();
    this.setState('start');
    document.getElementById('loading').textContent = '';

    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  setState(nextState) {
    this.state = nextState;
    this.hud.show(nextState);
  }

  restart() {
    this.asteroids.reset();
    this.lasers.reset();
    this.explosions.clear();
    this.ship.reset();

    this.steer.set(0, 0);
    this.speed = START_SPEED;
    this.lives = 3;
    this.score = 0;
    this.hitTimer = 0;
    this.time = 0;
    this.post.flash.value = 0;

    this.ship.root.updateMatrixWorld(true);
    this.rig.startIntro(this.ship);
  }

  handleKeys() {
    const input = this.input;
    const state = this.state;

    if (input.wasPressed('Enter') && state === 'start') {
      this.restart();
      this.setState('intro');
    }

    if (input.wasPressed('KeyR') && state !== 'start') {
      this.restart();
      this.setState('intro');
      return;
    }

    if (input.wasPressed('KeyP')) {
      if (state === 'playing') {
        this.setState('paused');
      } else if (state === 'paused') {
        this.setState('playing');
      }
    }

    if (input.wasPressed('KeyG')) {
      if (state === 'playing' || state === 'paused' || state === 'intro') {
        this.stateBeforeGod = state;
        this.god.enter(this.camera);
        this.setState('god');
      } else if (state === 'god') {
        this.god.startReturn(this.rig);
        this.setState('godReturn');
      }
    }

    if (input.wasPressed('KeyC') && state === 'playing') {
      this.rig.switchView(this.ship);
    }
  }

  frame(now) {
    const realDt = this.lastTime === null ? 0 : Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.handleKeys();

    const simActive =
      this.state === 'intro' ||
      this.state === 'playing' ||
      this.state === 'gameover' ||
      this.state === 'win';
    const dt = simActive ? realDt : 0;

    if (this.state === 'playing') {
      this.updateShip(dt);
    }

    const speedRatio = (this.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
    this.ship.animate(dt, this.steer.x, this.steer.y, speedRatio);
    this.ship.root.updateMatrixWorld(true);

    if (this.state === 'playing') {
      this.lasers.fire(this.ship, dt, this.input.isDown('Space'));
    }

    this.asteroids.update(dt);
    this.lasers.update(dt, this.asteroids, (asteroidIdx, hitPoint) => {
      this.onLaserHit(asteroidIdx, hitPoint);
    });
    this.explosions.update(dt);
    this.planet.rotation.y += dt * 0.012;

    if (this.hitTimer > 0) {
      this.hitTimer = Math.max(0, this.hitTimer - dt);
    }

    if (this.state !== 'gameover') {
      const blinkVisible = this.hitTimer <= 0 || Math.floor(this.hitTimer * 10) % 2 === 0;
      this.ship.hull.visible = blinkVisible;
    }

    this.post.flash.value = Math.max(0, this.post.flash.value - dt * 2);
    this.distance = Math.max(0, this.ship.root.position.distanceTo(PLANET_POS) - WIN_RADIUS);

    this.rig.update(dt, this.ship);
    if (this.state === 'intro' && this.rig.mode !== 'intro') {
      this.setState('playing');
    }

    if (this.state === 'god') {
      this.god.fly(realDt, this.input);
      this.god.apply(this.camera);
    } else if (this.state === 'godReturn') {
      const finished = this.god.updateReturn(realDt, this.rig);
      this.god.apply(this.camera);
      if (finished) {
        this.setState(this.stateBeforeGod);
      }
    } else {
      this.rig.apply(this.camera);
    }

    this.sky.position.copy(this.camera.position);
    this.sun.position.copy(this.camera.position).addScaledVector(SUN_DIR, 5000);

    this.hud.update(this);
    this.post.pipeline.render();
    this.input.endFrame();
  }

  updateShip(dt) {
    const input = this.input;
    const shipPos = this.ship.root.position;

    if (input.isDown('KeyW')) {
      this.speed += 20 * dt;
    }
    if (input.isDown('KeyS')) {
      this.speed -= 20 * dt;
    }
    this.speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, this.speed));

    let moveX = 0;
    if (input.isDown('ArrowRight')) moveX += 1;
    if (input.isDown('ArrowLeft')) moveX -= 1;

    let moveY = 0;
    if (input.isDown('ArrowUp')) moveY += 1;
    if (input.isDown('ArrowDown')) moveY -= 1;

    const damping = 1 - Math.exp(-6 * dt);
    this.steer.x += (moveX * STEER_SPEED - this.steer.x) * damping;
    this.steer.y += (moveY * STEER_SPEED - this.steer.y) * damping;

    shipPos.x += this.steer.x * dt;
    shipPos.y += this.steer.y * dt;
    shipPos.z -= this.speed * dt;

    if (Math.abs(shipPos.x) > BOUND_X) {
      shipPos.x = Math.sign(shipPos.x) * BOUND_X;
      this.steer.x = 0;
    }
    if (Math.abs(shipPos.y) > BOUND_Y) {
      shipPos.y = Math.sign(shipPos.y) * BOUND_Y;
      this.steer.y = 0;
    }

    this.ship.velocity.set(this.steer.x, this.steer.y, -this.speed);
    this.time += dt;

    if (this.hitTimer <= 0) {
      for (let i = 0; i < this.asteroids.list.length; i++) {
        const asteroid = this.asteroids.list[i];
        if (!asteroid.alive) continue;
        if (spheresOverlap(shipPos, SHIP_RADIUS, asteroid.pos, asteroid.radius)) {
          this.onShipHit(asteroid);
          break;
        }
      }
    }

    if (shipPos.distanceTo(PLANET_POS) < WIN_RADIUS) {
      this.endGame(true);
    }
  }

  onLaserHit(index, hitPoint) {
    const asteroid = this.asteroids.list[index];
    asteroid.alive = false;
    this.explosions.spawn(asteroid.pos, asteroid.radius);
    this.explosions.spawn(hitPoint, 2);

    if (this.state === 'playing') {
      this.score += 1;
    }
  }

  onShipHit(asteroid) {
    asteroid.alive = false;
    this.explosions.spawn(asteroid.pos, asteroid.radius);
    this.lives -= 1;
    this.post.flash.value = 1;
    this.hitTimer = 2;

    if (this.lives <= 0) {
      this.explosions.spawn(this.ship.root.position, 8);
      this.ship.root.visible = false;
      this.endGame(false);
    }
  }

  endGame(won) {
    this.ship.velocity.set(0, 0, 0);
    this.steer.set(0, 0);
    this.hitTimer = 0;
    this.hud.end(won, this.score, this.time);
    this.setState(won ? 'win' : 'gameover');
  }
}
