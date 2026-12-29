const test = require('node:test');
const assert = require('node:assert/strict');
const { createSampler, percentile, format } = require('../fps-meter.js');

const feed = (s, hz, ms, from = 0) => { for (let k = 0; k * 1000 / hz <= ms; k++) s.push(from + k * 1000 / hz); };

for (const hz of [60, 120, 144, 160]) {
  test(`${hz} even frames a second read as ${hz}`, () => {
    const s = createSampler(); feed(s, hz, 3000);
    const r = s.snapshot();
    assert.ok(Math.abs(r.fps - hz) < 0.01, String(r.fps));
    assert.ok(Math.abs(r.frameMs - 1000 / hz) < 0.001);
  });
}

test('only the last second counts', () => {
  const s = createSampler(); feed(s, 30, 2000); feed(s, 120, 2000, 2010);
  assert.ok(Math.abs(s.snapshot().fps - 120) < 0.5);
});

test('one frame in ten that takes three times as long shows in the slowest 5%, not in the middle', () => {
  const s = createSampler(); let t = 0;
  for (let k = 0; k < 100; k++) { t += k % 10 === 9 ? 30 : 10; s.push(t); }
  assert.equal(s.snapshot().p95Ms, 30);
});

test('a time that does not go forward changes nothing', () => {
  const s = createSampler(); s.push(10); s.push(20);
  assert.equal(s.push(20), false); assert.equal(s.push(5), false); assert.equal(s.push(NaN), false);
  assert.equal(s.snapshot().frameMs, 10);
});

test('nothing measured yet is a dash, never a number', () => {
  const s = createSampler();
  assert.equal(format(s.snapshot()), '-- fps  -- ms  p95 --  stalls 0');
  s.push(1); assert.equal(s.snapshot().fps, 0);
});

test('stalls are counted, and kept when the tab was hidden', () => {
  const s = createSampler(); s.addStalls(2); s.addStalls(-1); s.addStalls(NaN); s.reset();
  assert.equal(s.snapshot().stalls, 2);
  s.reset(true); assert.equal(s.snapshot().stalls, 0);
});

test('percentile is the nearest rank', () => {
  assert.equal(percentile([], 0.95), 0); assert.equal(percentile([7], 0.95), 7);
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2); assert.equal(percentile([1, 2, 3, 4], 1), 4);
});
