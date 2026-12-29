# FPS Meter

**How many frames a second does your browser really show?** Open one page and read one big number.
It also tells you whether the motion is even, and what may be holding it back.

One page and one 5 KB script. Nothing to install, no dependencies, and nothing you measure leaves your computer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/fps-meter-dark.png">
  <img alt="The FPS meter: 60 frames a second in large figures, a line of the last 30 seconds, the frame times, and a moving test chart" src="docs/fps-meter-light.png">
</picture>

## Try it

**On your computer:** [download the files](https://github.com/MrChartist/FPS-Meter/archive/refs/heads/main.zip), unzip them and open `index.html`.

**On any website:** open the browser's console there (F12, then Console) and paste this. A small readout appears in the corner until you reload.

```js
const s = document.createElement('script');
s.src = 'https://cdn.jsdelivr.net/gh/MrChartist/FPS-Meter@main/fps-meter.js';
s.onload = () => FpsMeter.mount();
document.head.append(s);
```

Some websites block scripts from elsewhere. There the console shows an error and nothing else happens.

## Read the numbers

| Figure | What it tells you |
|---|---|
| **Frames a second** | How often the page could change its picture in the last second. Higher is smoother |
| **One frame** | The average time from one picture to the next |
| **Slowest 5%** | One frame in twenty took this long or longer. Close to "One frame" is even, far above it is a stutter |
| **Highest so far** | The best this page has reached since you opened it |
| **Stalls** | How often something held the page for more than 50 ms. Only Chrome, Edge and their relatives can count this; Safari and Firefox always show 0 |

What a smooth page shows depends on the screen, because no page can show more than the screen does:

| Your screen | Frames a second | One frame |
|---|---|---|
| 60 Hz | 60 | 16.7 ms |
| 120 Hz | 120 | 8.3 ms |
| 144 Hz | 144 | 6.9 ms |
| 165 Hz | 165 | 6.1 ms |
| 240 Hz | 240 | 4.2 ms |

### Why the average is not enough

Both strips below are "60 frames a second". Only one of them feels like it. That is why the meter shows the slowest 5% beside the average.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/even-and-uneven-dark.svg">
  <img alt="Two strips of twelve frames in 200 milliseconds. In the even one every frame takes 16.7 ms. In the uneven one most take 8.3 ms, one takes 50 and one 66.7. Both average 60 frames a second" src="docs/even-and-uneven-light.svg">
</picture>

### Use the test chart

Begin with **Light**, then press **Heavy**, which draws 30 times as much.

- The number stays the same: your computer has room to spare.
- It drops on Heavy only: drawing is the limit, not the screen.
- It is low on **Still** too: something else is holding it back. See the next part.

## Stuck at 60 on a faster screen?

Go through these in order.

1. **The screen is not set to its full rate.** Windows 11: Settings > System > Display > Advanced display. Mac: System Settings > Displays > Refresh rate.
2. **You are in Safari.** It keeps pages near 60 on 120 Hz iPhones, iPads and Macs unless you
   [switch off one setting](https://www.macrumors.com/how-to/enable-smoother-120hz-browsing-in-safari/), "Prefer Page Rendering Updates near 60fps", and restart it.
3. **Battery saving is on,** in the system or in the browser (Chrome: Settings > Performance > Energy Saver). Plug in and try again.
4. **The browser does not use the graphics card.** Chrome: Settings > System > "Use graphics acceleration when available". `chrome://gpu` shows what is in use.
5. **Two screens with different rates.** Move the window to the faster one, or unplug the slower one for a moment.

## Put it on your own page

```html
<script src="fps-meter.js"></script>
<script>
  const stop = FpsMeter.mount();   // a small readout in the corner; stop() takes it away
</script>
```

Or draw it yourself:

```js
const stop = FpsMeter.watch(({ fps, frameMs, p95Ms, stalls }) => {
  document.title = `${Math.round(fps)} fps`;
});
```

In React, `watch` returns its own clean-up:

```jsx
const [now, setNow] = useState(null);
useEffect(() => FpsMeter.watch(setNow), []);
```

| Call | What it does |
|---|---|
| `mount(parent?)` | Shows the readout in the corner. Returns a function that removes it |
| `watch(onUpdate, everyMs = 250)` | Calls `onUpdate({ fps, frameMs, p95Ms, stalls })` about four times a second. Returns a function that stops it |
| `createSampler(windowMs = 1000)` | The arithmetic alone, for tests or Node: `push(ms)`, `addStalls(n)`, `snapshot()`, `reset()` |
| `format(snapshot)` | `60 fps  16.7 ms  p95 17.0  stalls 0` |
| `percentile(sorted, q)` | Nearest-rank percentile of an ascending list |

For a live website, keep a copy of `fps-meter.js` with your own files, or put a commit id in place of `@main` in the link above, so that a later change here cannot reach your visitors.

## How it works, and what it cannot see

The browser calls a page once for every picture it is about to show (`requestAnimationFrame`). The meter notes the time of each call and works from the last second of them. While the tab is hidden it stops, so coming back does not count as a stutter.

- It measures the whole page, not one part of it. Whatever causes a hitch, it shows.
- It sees when the page was asked for a picture, not when the screen lit up. Scrolling and some CSS animations can stay smooth while the page itself is busy, and the other way round.
- It does not say how long the graphics card worked.

For those, use the Performance panel in your browser's developer tools.

## Work on it

There is no build step. Change a file, reload `index.html`, and run the tests with `npm test` (Node 18 or newer, no packages to install).

| File | What is in it |
|---|---|
| `fps-meter.js` | The meter: arithmetic, `watch` and `mount` |
| `index.html` | The page with the big number and the test chart |
| `test/` | Tests of the arithmetic at 60, 120, 144 and 160 frames a second, with stutters and with bad input |

Found a wrong number? [Open an issue](https://github.com/MrChartist/FPS-Meter/issues) with your browser, your screen's rate and what the meter showed.

## License

[MIT](LICENSE). Use it, change it and share it, also in paid work. Keep the copyright line.
