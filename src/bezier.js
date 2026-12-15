function lerp(a, b, t) {
  return a + (b - a) * t;
}

function deCasteljau(p0, p1, p2, p3, t) {
  const q0 = lerp(p0, p1, t);
  const q1 = lerp(p1, p2, t);
  const q2 = lerp(p2, p3, t);

  const r0 = lerp(q0, q1, t);
  const r1 = lerp(q1, q2, t);

  return lerp(r0, r1, t);
}

function cubicDeriv(p0, p1, p2, p3, t) {
  const inv = 1 - t;
  return 3 * (inv * inv * (p1 - p0) + 2 * inv * t * (p2 - p1) + t * t * (p3 - p2));
}

export function bezier(p0, p1, p2, p3, t, out) {
  out.set(
    deCasteljau(p0.x, p1.x, p2.x, p3.x, t),
    deCasteljau(p0.y, p1.y, p2.y, p3.y, t),
    deCasteljau(p0.z, p1.z, p2.z, p3.z, t)
  );
  return out;
}

export function bezierDerivative(p0, p1, p2, p3, t, out) {
  out.set(
    cubicDeriv(p0.x, p1.x, p2.x, p3.x, t),
    cubicDeriv(p0.y, p1.y, p2.y, p3.y, t),
    cubicDeriv(p0.z, p1.z, p2.z, p3.z, t)
  );
  return out;
}

export class BezierPath {
  constructor(points, endTangent) {
    const count = points.length;
    const tangents = [];

    for (let i = 0; i < count; i++) {
      if (i === count - 1) {
        tangents.push(endTangent.clone());
      } else if (i === 0) {
        tangents.push(points[1].clone().sub(points[0]));
      } else {
        tangents.push(points[i + 1].clone().sub(points[i - 1]).multiplyScalar(0.5));
      }
    }

    this.segments = [];
    for (let i = 0; i < count - 1; i++) {
      const p0 = points[i];
      const p3 = points[i + 1];
      const p1 = p0.clone().addScaledVector(tangents[i], 1 / 3);
      const p2 = p3.clone().addScaledVector(tangents[i + 1], -1 / 3);
      this.segments.push([p0, p1, p2, p3]);
    }
  }

  get(u, outPos, outVel) {
    const segCount = this.segments.length;
    const clamped = Math.min(Math.max(u, 0), 1);
    const scaled = clamped * segCount;
    const idx = Math.min(Math.floor(scaled), segCount - 1);
    const localT = scaled - idx;

    const seg = this.segments[idx];
    bezier(seg[0], seg[1], seg[2], seg[3], localT, outPos);
    bezierDerivative(seg[0], seg[1], seg[2], seg[3], localT, outVel).multiplyScalar(segCount);
  }
}

export function followStep(pos, vel, target, targetVel, horizon, dt) {
  if (dt <= 0) return;

  const stepT = Math.min(dt / horizon, 1);
  const p0 = pos.clone();
  const p1 = pos.clone().addScaledVector(vel, horizon / 3);
  const p3 = target.clone().addScaledVector(targetVel, horizon);
  const p2 = p3.clone().addScaledVector(targetVel, -horizon / 3);

  bezier(p0, p1, p2, p3, stepT, pos);
  bezierDerivative(p0, p1, p2, p3, stepT, vel).divideScalar(horizon);
}

export function smoothstep(t) {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
}
