'use strict';

// Coordinates are heights along the right, top and outward screen axes.
// Convert before smoothing so the beta/gamma wrap cannot move the bubble.
const Level = (() => {
  const rad = Math.PI / 180;
  const wrap = a => ((a + 90) % 180 + 180) % 180 - 90;

  function up(beta, gamma) {
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
    const b = beta * rad, g = gamma * rad;
    return [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)];
  }

  function rotate([x,y,z], angle) {
    const a = angle * rad;
    return [x * Math.cos(a) - y * Math.sin(a), y * Math.cos(a) + x * Math.sin(a), z];
  }

  function smooth(prev, next, dt) {
    if (!prev || !Number.isFinite(dt) || dt > 400) return next;
    const f = -Math.expm1(-dt / 105);
    const v = prev.map((n,i) => n + f * (next[i] - n));
    const length = Math.hypot(...v);
    if (length < .5 || Math.hypot(...prev.map((n,i) => n + next[i])) < .1) return next;
    return v.map(n => n / length);
  }

  // Prefer the edge nearest horizontal. Use hysteresis at both boundaries.
  function mode([x,y,z], previous = 'flat') {
    if (Math.abs(z) > Math.cos((previous === 'flat' ? 68 : 56) * rad)) return 'flat';
    const a = Math.abs(wrap(Math.atan2(x,y) / rad));
    if (previous === 'side' && a > 42) return 'side';
    if (previous === 'bottom' && a < 48) return 'bottom';
    return a > 45 ? 'side' : 'bottom';
  }

  function read(vector, kind, reference, angle) {
    let [x,y,z] = vector;
    const vertical = Math.abs(Math.cos(angle * rad)) < .5;
    if (kind !== 'flat') {
      const axis = ([u,v]) => Math.atan2(u,v) / rad;
      const degrees = wrap(axis(vector) - (reference ? axis(reference) : kind === 'side' ? 90 : 0));
      const side = (kind === 'side') !== vertical;
      const [right,top] = rotate(vector,angle);
      const direction = Math.sign(degrees) * Math.sign(side ? right : top);
      return {degrees: Math.abs(degrees), dx: side ? 0 : direction, dy: side ? direction : 0, side};
    }
    z = Math.abs(z);
    if (reference) {
      // Rotate the reference normal onto +Z along its shortest arc.
      const [a,b,c] = reference;
      const dot = x*a + y*b + z*Math.abs(c);
      const scale = (z + dot) / (1 + Math.abs(c));
      x -= scale*a;
      y -= scale*b;
      z = dot;
    }
    [x,y] = rotate([x,y,z], angle);
    const length = Math.hypot(x,y);
    return {degrees: Math.atan2(length,z) / rad, dx: x/(length || 1), dy: -y/(length || 1), side:false};
  }

  // Fraction of vial diameter. At 0.3° the bubble just fits the target.
  function travel(degrees) {
    return .39 * Math.tanh(degrees / 3.5);
  }
  return { up, rotate, smooth, mode, read, travel };
})();
if (typeof module !== 'undefined') module.exports = Level;
