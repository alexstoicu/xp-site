/* =========================================================
   The circuit board behind the page. Always visible; pulses run while
   the theme music plays.
   Chips of different shapes and sizes, with traces running out of
   their pins; some traces carry a moving pulse of light.
   Text boxes sit on top and hide the board behind them.
   The power switch is wired in: two lines come in from a chip on
   the left, two lines go out to a chip on the right.
   The layout is random but repeatable (same seed = same board).
   ========================================================= */

function drawBoard(svg, switchSelector) {
  // Repeatable random numbers (mulberry32)
  let seed = 7;
  const rnd = () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const pick = a => a[Math.floor(rnd() * a.length)];

  const W = document.documentElement.clientWidth;
  const H = document.documentElement.scrollHeight;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.height = H + "px";

  // 0. The switch's lines (page coordinates). Its viewBox is "0 15 560 90"; lines at y 30 and 90.
  //    One chip left of the boxes feeds it, one chip right of the boxes takes its output.
  const sw = document.querySelector(switchSelector + " svg");
  const colL = W / 2 - 410, colR = W / 2 + 410;
  let wired = [], lane = null;
  const chips = [];
  if (sw) {
    const r = sw.getBoundingClientRect(), k = r.width / 560, top = r.top + window.scrollY;
    const y1 = top + (30 - 15) * k, y2 = top + (90 - 15) * k;
    lane = [y1 - 40, y2 + 40];                           // keep random chips out of this band
    const h = (y2 - y1) + 36, cy = (y1 + y2) / 2;
    [[-1, r.left + 4 * k], [1, r.right - 4 * k]].forEach(([dir, sx]) => {
      const room = dir < 0 ? colL : W - colR;           // free space beside the boxes
      if (room < 110) return;                            // too narrow (phones): no wiring
      const w = 56, cx = dir < 0 ? colL / 2 : colR + room / 2;
      const chip = { x: cx - w / 2, y: cy - h / 2, w, h, shape: "square", skip: dir < 0 ? "right" : "left" };
      chips.push(chip);
      const edge = dir < 0 ? chip.x + w : chip.x;
      [y1, y2].forEach(y => wired.push({ dir, d: dir < 0
        ? `M${edge.toFixed(1)} ${y.toFixed(1)}H${sx.toFixed(1)}`      // in: chip -> switch
        : `M${sx.toFixed(1)} ${y.toFixed(1)}H${edge.toFixed(1)}`,     // out: switch -> chip
        edge, y }));
    });
  }

  // 1. Place chips without overlapping
  const target = chips.length + Math.round(W * H / 70000);
  for (let tries = 0; chips.length < target && tries < target * 30; tries++) {
    const shape = pick(["square", "square", "long", "tall", "small", "small"]);
    const size = { square: [40 + rnd() * 50, 0], long: [90 + rnd() * 70, 26 + rnd() * 14],
                   tall: [28 + rnd() * 12, 70 + rnd() * 50], small: [16 + rnd() * 14, 10 + rnd() * 8] }[shape];
    const w = size[0], h = size[1] || w;
    const x = 20 + rnd() * (W - w - 40), y = 20 + rnd() * (H - h - 40);
    const m = 45;
    if (chips.some(c => x < c.x + c.w + m && x + w + m > c.x && y < c.y + c.h + m && y + h + m > c.y)) continue;
    if (lane && y < lane[1] && y + h > lane[0]) continue;
    chips.push({ x, y, w, h, shape });
  }

  // 2. Traces from the pins: out, a 45-degree bend, out again, end in a via (a small ring)
  let traces = "", pins = "", vias = "", pulses = "";
  const pulseList = [];
  chips.forEach(c => {
    const step = c.shape === "small" ? 6 : 12;
    const sides = [
      { n: Math.floor(c.w / step) - 1, at: i => [c.x + step * (i + 1), c.y], d: [0, -1] },
      { n: Math.floor(c.w / step) - 1, at: i => [c.x + step * (i + 1), c.y + c.h], d: [0, 1] },
      { n: Math.floor(c.h / step) - 1, at: i => [c.x, c.y + step * (i + 1)], d: [-1, 0], side: "left" },
      { n: Math.floor(c.h / step) - 1, at: i => [c.x + c.w, c.y + step * (i + 1)], d: [1, 0], side: "right" }
    ].filter(sd => sd.side !== c.skip);
    sides.forEach(s => {
      const bend = rnd() < 0.5 ? 1 : -1;              // all traces on one side bend the same way
      const a = 15 + rnd() * 40, b = 10 + rnd() * 40;
      for (let i = 0; i < s.n; i++) {
        const [px, py] = s.at(i), [dx, dy] = s.d;
        pins += `M${px} ${py}l${dx * 4} ${dy * 4}`;
        if (rnd() < 0.45) continue;                     // not every pin is wired
        const c2 = 20 + rnd() * (rnd() < 0.2 ? 400 : 120);
        const x1 = px + dx * (a + i * 2), y1 = py + dy * (a + i * 2);
        const x2 = x1 + dx * b + (dy ? bend * b : 0), y2 = y1 + dy * b + (dx ? bend * b : 0);
        const x3 = x2 + dx * c2, y3 = y2 + dy * c2;
        const d = `M${px.toFixed(1)} ${py.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}`;
        traces += d;
        vias += `<circle cx="${x3.toFixed(1)}" cy="${y3.toFixed(1)}" r="2.5"/>`;
        if (rnd() < 0.12) pulseList.push(d);
      }
    });
  });

  // 2b. The switch's wiring: straight lines, pins on the chips, current always moving
  let bus = "", pads = "", busPulses = "";
  wired.forEach((wl, n) => {
    bus += wl.d;
    pads += `<path d="M${wl.edge.toFixed(1)} ${(wl.y - 4).toFixed(1)}v8"/>`;
    busPulses += `<path class="cb-pulse" d="${wl.d}" style="animation-duration:${(1.8 + (n % 2) * 0.5).toFixed(1)}s;animation-delay:${(-n * 0.3).toFixed(1)}s"/>`;
  });

  // 3. Moving pulses of light along some traces (at most 70, for speed)
  pulseList.slice(0, 70).forEach(d => {
    const dur = (2 + rnd() * 4).toFixed(1), delay = (-rnd() * 6).toFixed(1);
    pulses += `<path class="cb-pulse" d="${d}" style="animation-duration:${dur}s;animation-delay:${delay}s"/>`;
  });

  // 4. Chip bodies, drawn last so they sit on top of their own traces
  const bodies = chips.map(c => {
    const r = c.shape === "small" ? 2 : 4;
    const dot = c.shape === "small" ? "" : `<circle class="cb-dot" cx="${c.x + 8}" cy="${c.y + 8}" r="2.5"/>`;
    const core = c.shape === "square"
      ? `<rect class="cb-core" x="${c.x + c.w * 0.25}" y="${c.y + c.h * 0.25}" width="${c.w * 0.5}" height="${c.h * 0.5}" rx="2"/>` : "";
    return `<rect class="cb-chip" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${r}"/>${core}${dot}`;
  }).join("");

  svg.innerHTML =
    `<path class="cb-trace" d="${traces}"/><path class="cb-pin" d="${pins}"/>` +
    `<g class="cb-via">${vias}</g>${pulses}${bodies}` +
    `<path class="cb-bus" d="${bus}"/><g class="cb-pad">${pads}</g>${busPulses}`;
}
