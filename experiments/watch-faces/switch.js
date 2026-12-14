/* =========================================================
   The power switch for the theme music.
   A thin armored plate with an orange rocker key: PLAY on the left, STOP on the right.
   body.nw-on = music playing: PLAY side pressed, ON light glowing, current running.
   drawPowerSwitch(id) returns the SVG; id keeps gradient names unique.
   ========================================================= */

function drawPowerSwitch(id) {
  const plate = "104,21 456,21 470,35 470,85 456,99 104,99 90,85 90,35";
  const traces = "M100 60H136l6-6H178 M100 72H160 M382 54H420l6 6H460 M400 72H460 M120 40v12 M440 70v10";
  return `
<svg class="nw-svg" viewBox="0 15 560 90" aria-hidden="true">
  <defs>
    <linearGradient id="${id}metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6d7a45"/><stop offset=".5" stop-color="#55612f"/><stop offset="1" stop-color="#3c4521"/>
    </linearGradient>
    <linearGradient id="${id}key" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e2692a"/><stop offset="1" stop-color="#b44a12"/>
    </linearGradient>
    <linearGradient id="${id}pressL" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".5" stop-color="#000" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}pressR" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".5" stop-color="#000" stop-opacity="0"/>
    </linearGradient>
    <pattern id="${id}haz" width="10" height="8" patternUnits="userSpaceOnUse" patternTransform="skewX(-40)">
      <rect width="5" height="8" fill="#9ba56b"/>
    </pattern>
    <filter id="${id}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>
  <text class="nw-label" x="40" y="58" text-anchor="middle">ON</text>
  <text class="nw-label" x="520" y="58" text-anchor="middle">OFF</text>
  <polygon points="${plate}" fill="url(#${id}metal)" stroke="#262c14" stroke-width="2.5"/>
  <rect x="106" y="24" width="348" height="8" fill="url(#${id}haz)" opacity=".85"/>
  <rect x="106" y="88" width="348" height="8" fill="url(#${id}haz)" opacity=".85"/>
  <path d="${traces}" fill="none" stroke="#3a4320" stroke-width="2"/>
  <path class="nw-current" d="${traces}" fill="none" stroke="#53c8ff" stroke-width="2.5" stroke-linecap="round"/>
  <path class="nw-out" d="M95 30H0M95 90H0M465 30H560M465 90H560"/>
  <path class="nw-current" d="M95 30H0M95 90H0M465 30H560M465 90H560" fill="none" stroke="#53c8ff" stroke-width="2" stroke-linecap="round"/>
  <rect class="nw-onbar" x="24" y="68" width="32" height="6" rx="2"/>
  <rect class="nw-offbar" x="504" y="68" width="32" height="6" rx="2"/>
  <rect class="nw-warm" x="182" y="32" width="196" height="56" rx="12" fill="#ff7a1a" filter="url(#${id}blur)"/>
  <rect x="184" y="34" width="192" height="52" rx="10" fill="#0d0f08" stroke="#2c3218" stroke-width="2"/>
  <g class="nw-key">
    <rect x="191" y="41" width="178" height="38" rx="7" fill="url(#${id}key)"/>
    <rect class="nw-pressL" x="191" y="41" width="178" height="38" rx="7" fill="url(#${id}pressL)"/>
    <rect class="nw-pressR" x="191" y="41" width="178" height="38" rx="7" fill="url(#${id}pressR)"/>
    <path d="M199 43H361" stroke="#ffb07a" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>
    <text class="nw-keytext" x="204" y="69">PLAY</text>
    <text class="nw-keytext" x="356" y="69" text-anchor="end">STOP</text>
  </g>
</svg>`;
}

/* A short mechanical click, made in the browser (no sound file) */
let nwClickCtx;
function switchClick(on) {
  try {
    nwClickCtx = nwClickCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = nwClickCtx, t = ctx.currentTime;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 4);
    const src = ctx.createBufferSource(); src.buffer = noise;
    const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = on ? 2400 : 1800; band.Q.value = 1.2;
    const gain = ctx.createGain(); gain.gain.value = 0.35;
    src.connect(band).connect(gain).connect(ctx.destination); src.start(t);
    const osc = ctx.createOscillator(), g2 = ctx.createGain();
    osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);
    g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g2).connect(ctx.destination); osc.start(t); osc.stop(t + 0.09);
  } catch (e) { /* no sound available: the switch still works */ }
}
