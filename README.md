# FPS meter

How many frames a second your browser really shows on your screen, with a moving test chart that can be made heavier.
One page and one small file, nothing to install.

## Use it

Open `index.html` in a browser. The big number is what you get now.

| Figure | What it says |
|---|---|
| Frames a second | How often the picture changed in the last second. Higher is smoother |
| One frame | The average time between two pictures: 16.7 ms is 60 a second, 8.3 is 120, 6.3 is 160 |
| Slowest 5% | A frame in twenty takes this long or longer. Far above the average means stutter |
| Stalls | How often the page was held for more than 50 ms (Chrome and Edge count them; other browsers may show 0) |

**It cannot show more than your screen can.** A 60 Hz screen stops at 60. To see 120 or 144, the screen must have that rate
and it must be switched on in the system's display settings. Some laptops and phones also slow down to save the battery.

## Put it on your own page

```html
<script src="fps-meter.js"></script>
<script>
  const stop = FpsMeter.mount();   // a small readout in the corner; call stop() to take it away
</script>
```

Or draw it yourself: `FpsMeter.watch(({ fps, frameMs, p95Ms, stalls }) => { ... })`.

## A link to share

GitHub can serve the page: Settings > Pages > "Deploy from a branch", branch `main`, folder `/ (root)`.

## Tests

`npm test` (Node 18 or newer, no packages).
