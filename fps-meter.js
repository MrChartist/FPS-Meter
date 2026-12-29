/**
 * FPS meter: how many frames a second the browser really shows on this screen.
 *
 * It listens to requestAnimationFrame, so it sees what the eye sees: any hitch on the page counts, whatever caused it.
 * It cannot show more than the screen's own rate (60 on a 60 Hz screen, 144 on a 144 Hz one).
 *
 * Browser:  <script src="fps-meter.js"></script>  then  const stop = FpsMeter.mount();
 * Node:     const { createSampler } = require('./fps-meter.js');
 *
 * MIT License, Copyright (c) 2026 MrChartist. https://github.com/MrChartist/FPS-Meter
 */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FpsMeter = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WINDOW_MS = 1000;
  const MAX_SAMPLES = 1024;

  /** Nearest-rank percentile of an ascending array; `q` in (0, 1]. */
  function percentile(sorted, q) {
    if (sorted.length === 0) return 0;
    const rank = Math.ceil(q * sorted.length);
    return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))];
  }

  /** The maths alone: feed frame times in ms, ask for a snapshot. No clock and no page of its own. */
  function createSampler(windowMs) {
    const win = Number.isFinite(windowMs) && windowMs > 0 ? windowMs : WINDOW_MS;
    let times = [], gaps = [], last = NaN, stalls = 0;
    return {
      /** False, and nothing changes, for a time that is not after the one before. */
      push(ms) {
        if (!Number.isFinite(ms) || ms <= last) return false;
        if (Number.isFinite(last)) {
          times.push(ms); gaps.push(ms - last);
          if (times.length > MAX_SAMPLES) { times.shift(); gaps.shift(); }
        }
        last = ms;
        return true;
      },
      /** Counts tasks that held the page for more than 50 ms. */
      addStalls(n) { if (Number.isFinite(n) && n > 0) stalls += Math.floor(n); },
      snapshot(nowMs) {
        const now = Number.isFinite(nowMs) ? nowMs : last;
        let old = 0;
        while (old < times.length && times[old] <= now - win) old++;
        if (old > 0) { times = times.slice(old); gaps = gaps.slice(old); }
        if (gaps.length === 0) return { fps: 0, frameMs: 0, p95Ms: 0, stalls };
        const frameMs = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        return { fps: 1000 / frameMs, frameMs, p95Ms: percentile([...gaps].sort((a, b) => a - b), 0.95), stalls };
      },
      /** Forgets the frames (after the tab was hidden); the stalls too when asked. */
      reset(stallsToo) { times = []; gaps = []; last = NaN; if (stallsToo) stalls = 0; },
    };
  }

  /** `60 fps  16.7 ms  p95 17.0  stalls 0` */
  function format(s) {
    if (s.frameMs <= 0) return `-- fps  -- ms  p95 --  stalls ${s.stalls}`;
    const fps = s.fps >= 100 ? Math.round(s.fps) : Math.round(s.fps * 10) / 10;
    return `${fps} fps  ${s.frameMs.toFixed(1)} ms  p95 ${s.p95Ms.toFixed(1)}  stalls ${s.stalls}`;
  }

  /** Measures until the returned function is called; `onUpdate(snapshot)` about four times a second. */
  function watch(onUpdate, everyMs) {
    const every = everyMs > 0 ? everyMs : 250;
    const sampler = createSampler();
    let raf = 0, told = -Infinity, observer = null;
    const frame = ts => {
      sampler.push(ts);
      if (ts - told >= every) { told = ts; onUpdate(sampler.snapshot(ts)); }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    // A hidden tab has no frames: the gap on return must not read as a hitch.
    const seen = () => { if (document.hidden) { stop(); sampler.reset(); told = -Infinity; } else start(); };
    try {
      if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
        observer = new PerformanceObserver(list => sampler.addStalls(list.getEntries().length));
        observer.observe({ entryTypes: ['longtask'] });
      }
    } catch { /* not in this browser: the stalls stay 0 */ }
    document.addEventListener('visibilitychange', seen);
    if (!document.hidden) start();
    return () => { stop(); document.removeEventListener('visibilitychange', seen); if (observer) observer.disconnect(); };
  }

  /** A small readout in the corner of any page. Returns the function that takes it away again. */
  function mount(parent) {
    const el = document.createElement('div');
    el.setAttribute('aria-label', 'Frames a second');
    el.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483647;padding:6px 12px;border-radius:14px;pointer-events:none;'
      + 'font:600 12px/1.2 ui-monospace,Menlo,Consolas,monospace;white-space:pre;color:#fff;background:rgba(20,22,28,.88)';
    el.textContent = format({ fps: 0, frameMs: 0, p95Ms: 0, stalls: 0 });
    (parent || document.body).appendChild(el);
    const stop = watch(s => { el.textContent = format(s); });
    return () => { stop(); el.remove(); };
  }

  return { createSampler, percentile, format, watch, mount };
});
