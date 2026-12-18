import { test } from 'node:test';
import assert from 'node:assert/strict';
import Level from '../level.js';

const {up, mode, read, smooth, travel} = Level;
const near = (actual, expected) => assert.ok(Math.abs(actual-expected) < 1e-7, actual+' ≠ '+expected);

test('missing or invalid readings never imply level', () => {
  for (const bad of [null,undefined,NaN,Infinity,'0']) {
    assert.equal(up(0,bad),null);
    assert.equal(up(bad,0),null);
  }
});

test('first frame, settling and wrap-around stay finite', () => {
  const a = up(89,-65), b = up(0,0);
  assert.deepEqual(smooth(a,a,NaN),a);
  assert.deepEqual(smooth(null,a,0),a);
  const blend = smooth(a,b,16);
  assert.ok(blend[2] > a[2] && blend[2] < 1);
  near(Math.hypot(...blend),1);
  assert.deepEqual(smooth(a,b,500),b);
  assert.ok(smooth(up(179,0),up(-179,0),20)[2] < -.99);
});

test('flat bubble points uphill at each screen rotation', () => {
  for (const [angle,x,y] of [[0,1,0],[90,0,-1],[180,-1,0],[270,0,1]]) {
    const r = read(up(0,-12),'flat',null,angle);
    near(r.degrees,12);
    near(r.dx,x);
    near(r.dy,y);
  }
  near(read(up(10,0),'flat',null,0).dy,-1);
  near(read(up(30,30),'flat',null,0).degrees,Math.acos(.75)*180/Math.PI);
});

test('zero measures angular separation and survives screen rotation', () => {
  const ref = up(21,15);
  for (const angle of [0,90,180,270]) {
    near(read(ref,'flat',ref,angle).degrees,0);
    near(read(up(31,15),'flat',ref,angle).degrees,10);
  }
});

test('edge angle follows the lower edge even with rotation lock', () => {
  const v = up(5,-90);
  assert.equal(mode(v),'side');
  const r = read(v,'side',null,0);
  near(r.degrees,5);
  near(r.dy,-1);
  const rotated = read(v,'side',null,90);
  assert.equal(rotated.side,false);
  near(rotated.dx,-1);
  near(read(up(10,-90),'side',v,90).degrees,5);
  near(read(up(5,90),'side',null,0).dy,-1);
  near(read(up(90,20),'bottom',null,0).degrees,0);
  near(read(up(87,90),'bottom',null,0).dx,-1);
});

test('mode selection has hysteresis near both boundaries', () => {
  assert.equal(mode(up(62,0),'flat'),'flat');
  assert.equal(mode(up(70,0),'flat'),'bottom');
  assert.equal(mode(up(62,0),'bottom'),'bottom');
  assert.equal(mode(up(55,0),'bottom'),'flat');
  assert.equal(mode(up(44,90),'bottom'),'bottom');
  assert.equal(mode(up(46,90),'side'),'side');
  assert.equal(mode(up(51,90),'side'),'bottom');
});

test('bubble stays inside the vial and fits the center near zero', () => {
  near(travel(0),0);
  assert.ok(travel(.3)+.095 <= .13);
  assert.ok(travel(.4)+.095 > .13);
  assert.ok(travel(180)+.095 < .5);
});
