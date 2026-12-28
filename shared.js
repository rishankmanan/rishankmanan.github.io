// Shared by the three Cipher site designs: the app list and the Briefing room voice demo.
window.CIPHER_APPS = [
  {id:'keyboard', n:'Cipher Keyboard', s:'Keyboard', c:'#00DDF0', shot:'keyboard', art:'briefing', t:'On-device Whisper, under your control. Nothing you say leaves the phone.', f:['On-device Whisper','Your model, your choice','No internet']},
  {id:'music', n:'Cipher Music', s:'Music', c:'#FF3D6A', shot:'music', art:'art_music', t:'Your own music, with as many queues as you want.', f:['Local files','Queues','Widgets']},
  {id:'sky', n:'Cipher Sky', s:'Sky', c:'#3D8BFF', shot:'sky', art:'art_sky', t:'Every forecast, compared live. See where the sources agree.', f:['Live source comparison','Blend','Alerts']},
  {id:'health', n:'Cipher Health', s:'Health', c:'#1FE07F', shot:'health', art:'art_health', t:'Fasting and water, tracked privately on your phone.', f:['Fasting timer','Stages','On the phone']},
  {id:'toll', n:'Cipher Toll', s:'Toll', c:'#A66BFF', shot:'toll', art:'art_toll', t:'Know the toll before you merge.', f:['Live prices','Alerts','Map']},
  {id:'comics', n:'Cipher Comics', s:'Comics', c:'#FF9418', shot:'comics', art:'art_comics', t:'Every comic file, on one shelf.', f:['Shelf','Series','Resume']},
  {id:'play', n:'Cipher Play', s:'Play', c:'#FF9418', shot:'play', art:'art_play', t:'Finally, stable widgets for all your media apps.', f:['Stable widgets','Any media app','Auto-resume']},
  {id:'clock', n:'Cipher Clock', s:'Clock', c:'#3D8BFF', shot:'clock', art:'art_clock', t:'Alarms you can trust, at the volume you set.', f:['Alarms','Stopwatch','Timers']},
  {id:'tools', n:'Cipher Tools', s:'Tools', c:'#00DDF0', shot:'tools', art:'art_tools', t:'One toolbox: battery, calculator, compass and tiles.', f:['Battery','Calculator','Compass']},
];

// Runs fn every animation frame only while el is on screen and the tab is visible (saves battery on phones).
window.whileVisible = function (el, fn) {
  let on = false, raf = 0, shown = !document.hidden;
  const loop = t => { fn(t); raf = requestAnimationFrame(loop); };
  const sync = () => { const go = on && shown; if (go && !raf) raf = requestAnimationFrame(loop); if (!go && raf) { cancelAnimationFrame(raf); raf = 0; } };
  const vio = new IntersectionObserver(es => { on = es[0].isIntersecting; sync(); }, {rootMargin: '80px'});
  vio.observe(el);
  document.addEventListener('visibilitychange', () => { shown = !document.hidden; sync(); });
};

// The Briefing room: the voice rolls across the hologram table as a waterfall.
window.briefingDemo = function (canvas, opts) {
  opts = opts || {};
  const tx = canvas.getContext('2d');
  const room = new Image(), neon = new Image();
  room.decoding = neon.decoding = 'async';
  room.src = 'briefing.webp'; neon.src = 'briefing_neon.webp';
  const Q = [[.1823,.5237],[.5035,.7396],[.8220,.5231],[.5,.3947]];   // table corners, as a share of the picture
  const crop = opts.crop || {x:.155, y:.27, w:.69, h:.50};             // zoomed in on the table
  const ROWS = 30, BANDS = 56;
  const hist = [...Array(ROWS)].map(() => new Float32Array(BANDS));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let talking = false, acc = 0, last = 0, elapsed = 0, W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = canvas.width = Math.round(canvas.clientWidth * dpr); H = canvas.height = Math.round(canvas.clientHeight * dpr); };
  const dro = new ResizeObserver(size); dro.observe(canvas); size();
  const P = (u, v) => {
    const x = (1-u)*(1-v)*Q[0][0] + u*(1-v)*Q[1][0] + u*v*Q[2][0] + (1-u)*v*Q[3][0];
    const y = (1-u)*(1-v)*Q[0][1] + u*(1-v)*Q[1][1] + u*v*Q[2][1] + (1-u)*v*Q[3][1];
    return [(x - crop.x) / crop.w * W, (y - crop.y) / crop.h * H];
  };
  const voice = (x, t) => {
    const f1 = .14 + .04*Math.sin(t*3.1), f2 = .38 + .07*Math.sin(t*2.3+1), f3 = .66 + .06*Math.sin(t*1.7+2);
    const env = Math.exp(-(((x-f1)/.07)**2)) + .75*Math.exp(-(((x-f2)/.06)**2)) + .5*Math.exp(-(((x-f3)/.05)**2)) + .06;
    const syl = Math.max(0, .6*Math.sin(t*2*Math.PI*2.1) + .55);
    return Math.min(1, env * syl * (.35 + .65*Math.abs(Math.cos(Math.PI*x/.028))**6));
  };
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    tx.clearRect(0, 0, W, H);
    if (room.complete && room.naturalWidth) {
      const iw = room.naturalWidth, ih = room.naturalHeight;
      tx.drawImage(room, crop.x*iw, crop.y*ih, crop.w*iw, crop.h*ih, 0, 0, W, H);
      if (neon.complete && neon.naturalWidth) {
        const br = .5 + .5*Math.sin(now/1000*2*Math.PI/3.6);
        tx.globalCompositeOperation = 'lighter'; tx.globalAlpha = .15 + .65*br;
        tx.drawImage(neon, crop.x*neon.naturalWidth, crop.y*neon.naturalHeight, crop.w*neon.naturalWidth, crop.h*neon.naturalHeight, 0, 0, W, H);
        tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
      }
    }
    const t = now / 1000; acc += dt * 14;
    while (acc >= 1) {
      const r = hist.pop();
      for (let b = 0; b < BANDS; b++) r[b] = talking ? voice(b/BANDS, t) : Math.max(0, .04*Math.sin(t*3 + b));
      hist.unshift(r); acc -= 1;
    }
    const peak = .13 * H / crop.h; tx.lineJoin = 'round';
    for (let k = ROWS - 1; k >= 0; k--) {
      const v = 1 - k/(ROWS-1)*.96, row = hist[k], fade = 1 - k/ROWS*.75;
      let mx = 0; tx.beginPath();
      for (let b = 0; b < BANDS; b++) {
        const [x, y] = P(.03 + b/(BANDS-1)*.94, v*.97);
        const yy = y - row[b]*peak*(1 - k/ROWS*.35); if (row[b] > mx) mx = row[b];
        b ? tx.lineTo(x, yy) : tx.moveTo(x, yy);
      }
      tx.strokeStyle = `rgba(255,${(70 + 60*mx)|0},106,${.9*fade})`;
      tx.lineWidth = (1.6 - k/ROWS) * dpr;
      if (k < 5) { tx.shadowColor = 'rgba(255,61,106,.9)'; tx.shadowBlur = 8*dpr; } else tx.shadowBlur = 0;   // glow only on the newest lines
      tx.stroke();
    }
    tx.shadowBlur = 0;
    if (talking) { elapsed += dt; if (opts.clock) { const s = elapsed|0; opts.clock.textContent = `${s/60|0}:${String(s%60).padStart(2,'0')}`; } }
  };
  if (reduce) { const once = () => { talking = true; for (let i = 0; i < ROWS; i++) frame(performance.now() + i*70); talking = false; }; room.onload = once; }
  else whileVisible(canvas, frame);
  const set = on => { talking = on; if (on) elapsed = 0; opts.onTalk && opts.onTalk(on); };
  if (opts.button) {
    const b = opts.button;
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); set(true); });
    b.addEventListener('pointerup', () => set(false)); b.addEventListener('pointercancel', () => set(false));
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } });
    b.addEventListener('keyup', () => set(false));
  }
  if (opts.loop && !reduce) {   // keeps talking on its own: 4 s of voice, a short pause, again
    let lt = 0; const cyc = () => { set(true); lt = setTimeout(() => set(false), 4000); };
    const lio = new IntersectionObserver(es => { clearInterval(lio.t); clearTimeout(lt); if (es[0].isIntersecting) { cyc(); lio.t = setInterval(cyc, 5600); } else set(false); });
    lio.observe(canvas); return {set};
  }
  const tio = new IntersectionObserver(es => { if (es[0].isIntersecting) { set(true); setTimeout(() => set(false), 4200); tio.disconnect(); } }, {threshold: .5});
  tio.observe(canvas);
  return {set};
};

// Fade-up on scroll for anything with class "reveal".
window.addEventListener('DOMContentLoaded', () => {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12});
  els.forEach(e => io.observe(e));
});
