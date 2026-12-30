/*
  A real, working depth-aware simulation used by MOCK_AI=1 and by the /dev/stage gallery.

  This is not a stub: it exercises the whole tutor runtime contract (onDepth, onControl,
  onReset, event, ready) and morphs continuously across the depth ladder rather than
  swapping scenes. It doubles as the reference for what Phase B output should look like.
*/
export const MOCK_SIMULATION_BODY = `<style>
  html, body { height: 100%; margin: 0; }
  #stage { height: 100%; display: flex; flex-direction: column;
           font-family: var(--font-sans); color: var(--fg); background: var(--bg); }
  canvas { flex: 1; min-height: 0; width: 100%; display: block; }
  .readout { display: flex; gap: 16px; padding: 8px 12px; font-family: var(--font-mono);
             font-size: 12px; color: var(--fg-muted); border-top: 1px solid var(--line); }
  .readout b { color: var(--fg); font-weight: 500; }
  #predict { position: absolute; inset: 0; display: flex; flex-direction: column;
             align-items: center; justify-content: center; gap: 12px;
             background: color-mix(in srgb, var(--bg) 88%, transparent); }
  #predict p { margin: 0; max-width: 34ch; text-align: center; font-size: 14px; }
  #predict div { display: flex; gap: 8px; }
  #predict button { font: inherit; font-size: 13px; padding: 8px 14px; cursor: pointer;
                    border: 1px solid var(--line); border-radius: var(--radius);
                    background: var(--surface); color: var(--fg); }
  #predict button:hover { border-color: var(--accent); color: var(--accent); }
  #wrap { position: relative; flex: 1; min-height: 0; display: flex; }
  @media (prefers-reduced-motion: reduce) { canvas { --still: 1; } }
</style>
<div id="stage">
  <div id="wrap">
    <canvas id="c" aria-label="A travelling wave whose amplitude and frequency you control"></canvas>
    <div id="predict">
      <p id="pq">If you double the frequency, what happens to the wavelength?</p>
      <div>
        <button data-v="up">It grows</button>
        <button data-v="same">Unchanged</button>
        <button data-v="down">It shrinks</button>
      </div>
    </div>
  </div>
  <div class="readout" id="ro"></div>
</div>
<script>
(function () {
  var c = document.getElementById('c'), ctx = c.getContext('2d');
  var ro = document.getElementById('ro'), predict = document.getElementById('predict');
  var depth = 5, amp = 0.6, freq = 1.0, t = 0, raf = null, revealed = false;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function size() {
    var r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.max(1, r.width * d); c.height = Math.max(1, r.height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  new ResizeObserver(size).observe(c);

  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  function draw() {
    var r = c.getBoundingClientRect(), w = r.width, h = r.height, mid = h / 2;
    ctx.clearRect(0, 0, w, h);

    // depth >= 10: a baseline. depth >= 14: a real grid + axis labels.
    if (depth >= 14) {
      ctx.strokeStyle = css('--grid') || 'rgba(128,128,128,.2)'; ctx.lineWidth = 1;
      for (var gx = 0; gx <= w; gx += w / 8) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
    }
    if (depth >= 10) {
      ctx.strokeStyle = css('--line') || '#888'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();
    }

    var A = amp * (h * 0.32), k = freq * 2 * Math.PI / (w / 2);
    ctx.strokeStyle = css('--accent') || '#5b8cff';
    ctx.lineWidth = depth >= 18 ? 2 : 3;
    ctx.beginPath();
    for (var x = 0; x <= w; x++) {
      var y = mid - A * Math.sin(k * x - t);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    // depth >= 18: show the wavelength measurement directly on the scene.
    if (depth >= 18 && freq > 0) {
      var lambda = (w / 2) / freq;
      ctx.strokeStyle = css('--warn') || '#e0a030'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(20, h - 24); ctx.lineTo(20 + lambda, h - 24); ctx.stroke();
      ctx.fillStyle = css('--warn') || '#e0a030';
      ctx.font = '11px ' + (css('--font-mono') || 'monospace');
      ctx.fillText('λ', 20 + lambda / 2 - 3, h - 30);
    }

    // depth >= 25: the actual expression driving every pixel above.
    if (depth >= 25) {
      ctx.fillStyle = css('--fg-muted') || '#888';
      ctx.font = '12px ' + (css('--font-mono') || 'monospace');
      ctx.fillText('y(x,t) = A·sin(kx − ωt)', 20, 26);
    }
  }

  function loop() {
    if (!reduce && revealed) t += 0.04 * freq;
    draw();
    raf = requestAnimationFrame(loop);
  }

  function fmt() {
    var parts = ['A <b>' + amp.toFixed(2) + '</b>', 'f <b>' + freq.toFixed(2) + '</b>'];
    if (depth >= 18) parts.push('λ <b>' + (freq > 0 ? (1 / freq).toFixed(2) : '∞') + '</b>');
    if (depth >= 25) parts.push('ω <b>' + (2 * Math.PI * freq).toFixed(2) + '</b>');
    ro.innerHTML = parts.join('');
  }

  predict.addEventListener('click', function (e) {
    var v = e.target && e.target.getAttribute('data-v');
    if (!v) return;
    tutor.event('predicted', { value: v, correct: v === 'down' });
    revealed = true;
    predict.style.display = 'none';
  });

  tutor.onDepth(function (d) { depth = d; fmt(); });
  tutor.onControl(function (m) {
    if (m.id === 'amplitude') amp = Number(m.value);
    if (m.id === 'frequency') {
      var prev = freq; freq = Number(m.value);
      if (prev < 2 && freq >= 2) tutor.event('discovered', { what: 'wavelength shrinks as frequency rises' });
    }
    fmt();
  });
  tutor.onReset(function () {
    amp = 0.6; freq = 1.0; t = 0; revealed = false;
    predict.style.display = ''; fmt();
  });

  size(); fmt(); loop();
  tutor.ready();
})();
</script>`;
