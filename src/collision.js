export function spheresOverlap(posA, radA, posB, radB) {
  const dx = posA.x - posB.x;
  const dy = posA.y - posB.y;
  const dz = posA.z - posB.z;
  const sum = radA + radB;
  return dx * dx + dy * dy + dz * dz < sum * sum;
}

export function segmentSphere(start, end, center, radius) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dz = end.z - start.z;

  const fx = start.x - center.x;
  const fy = start.y - center.y;
  const fz = start.z - center.z;

  const a = dx * dx + dy * dy + dz * dz;
  const b = 2 * (fx * dx + fy * dy + fz * dz);
  const c = fx * fx + fy * fy + fz * fz - radius * radius;

  if (c <= 0) return 0;
  if (a === 0) return -1;

  const disc = b * b - 4 * a * c;
  if (disc < 0) return -1;

  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t >= 0 && t <= 1) {
    return t;
  }
  return -1;
}
