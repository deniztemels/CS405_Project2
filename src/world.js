import * as THREE from 'three/webgpu';
import {
  texture,
  positionLocal,
  normalize,
  atan,
  asin,
  vec2,
  fract,
  fwidth,
  select,
  normalWorld,
  dot,
  smoothstep,
  mix,
  uniform,
} from 'three/tsl';

export function sphUV() {
  const dir = normalize(positionLocal);
  const u = atan(dir.z.negate(), dir.x).div(2 * Math.PI).add(0.5);
  const v = asin(dir.y.clamp(-1, 1)).div(Math.PI).add(0.5);

  const uShifted = fract(u.add(0.5)).sub(0.5);
  const uClean = select(fwidth(u).lessThan(fwidth(uShifted).add(0.000001)), u, uShifted);

  return vec2(uClean, v);
}

export function createPlanet(map, radius, sunDir) {
  const material = new THREE.MeshStandardNodeMaterial({
    roughness: 0.8,
    metalness: 0,
  });

  const nDotL = dot(normalWorld, uniform(sunDir));
  const dayFactor = smoothstep(-0.15, 0.2, nDotL);
  material.colorNode = texture(map, sphUV()).mul(mix(0.12, 1.0, dayFactor));

  const geo = new THREE.SphereGeometry(radius, 128, 64);
  return new THREE.Mesh(geo, material);
}

export function createSky(map) {
  const material = new THREE.MeshBasicMaterial({
    map,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5500, 64, 32), material);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return sky;
}

export function createSun() {
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(20, 16, 10),
    depthWrite: false,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(250, 32, 16), material);
  sun.frustumCulled = false;
  return sun;
}
