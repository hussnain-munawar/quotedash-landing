// The world behind the pages, drawn here: one evening and the next morning, tied to the scroll.
// Sections carry their own hour (data-hour) and how far the camera looks up (data-tilt).
// Decorative only. Without it the page keeps its own dark grade.
(function () {
  var d = document, w = window;
  var cv = d.querySelector('canvas.sky'), fx = d.querySelector('canvas.fx'), clock = d.querySelector('.clock');
  if (!cv || !cv.getContext) return;
  var g = cv.getContext('2d'), f = fx.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dark0 = g, days = [].slice.call(d.querySelectorAll('.morning canvas')), words = d.querySelector('.in-sun');
  var W, H, dpr, layers, clouds, stars, motes, sparks = [], T = 16.87, shown = 16.87, van = 0, stops = [], tilt = 0, up = 0, grow = 0, end = 1e9, route = [0, 1], dawn = d.querySelector('.sunrise'), staged = !!d.querySelector('[data-van]');
  d.documentElement.classList.add('world');

  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  var rgb = function (c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; };
  var clamp = function (n) { return n < 0 ? 0 : n > 1 ? 1 : n; };

  // hour, sky top, sky middle, horizon
  var SKY = [
    [16.87, [20, 34, 54], [92, 62, 66], [232, 138, 52]],
    [17.35, [16, 24, 46], [88, 44, 66], [214, 92, 46]],
    [18.4, [10, 17, 38], [38, 32, 66], [122, 60, 82]],
    [21.0, [5, 9, 20], [10, 18, 36], [26, 40, 64]],
    [28.5, [6, 10, 24], [14, 24, 46], [34, 48, 74]],
    [30.2, [30, 40, 70], [120, 70, 80], [236, 134, 62]],
    [31.0, [62, 92, 130], [222, 140, 80], [246, 196, 60]]
  ];
  var sky = function (h) {
    var i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    var a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
  };

  // Scenery is shaped once per screen size and only recoloured afterwards.
  var hills = function (base, amp, step) {
    var p = new Path2D(), x = -200, y = base;
    p.moveTo(x, H);
    p.lineTo(x, y);
    while (x < W + 400) { var nx = x + step * (.7 + rnd()), ny = base - rnd() * amp; p.quadraticCurveTo((x + nx) / 2, Math.min(y, ny) - amp * .35, nx, ny); x = nx; y = ny; }
    p.lineTo(x, H); p.closePath(); return p;
  };
  var town = function (base, size) {
    var p = new Path2D(), lit = [], x = -120;
    while (x < W + 300) {
      var bw = size * (1.1 + rnd() * 1.3), bh = size * (.55 + rnd() * .5), roof = size * (.3 + rnd() * .35);
      p.rect(x, base - bh, bw, bh + H);
      p.moveTo(x - 6, base - bh); p.lineTo(x + bw / 2, base - bh - roof); p.lineTo(x + bw + 6, base - bh); p.closePath();
      if (rnd() > .55) p.rect(x + bw * .7, base - bh - roof * .95, size * .12, roof * .6);
      for (var k = 0; k < 3; k++) if (rnd() > .45) lit.push([x + bw * (.14 + k * .28), base - bh * .68, size * .13, size * .17, rnd()]);
      x += bw + size * (.15 + rnd() * .5);
      if (rnd() > .6) { // a tree between houses
        var r = size * (.28 + rnd() * .22);
        p.rect(x + r * .9, base - r * 1.3, r * .18, r * 1.4);
        [[r, -1.6, r * .8], [r * .55, -1.25, r * .55], [r * 1.5, -1.3, r * .6]].forEach(function (c) { p.moveTo(x + c[0] + c[2], base + c[1] * r); p.arc(x + c[0], base + c[1] * r, c[2], 0, 7); });
        x += r * 2.3;
      }
    }
    return { p: p, lit: lit };
  };
  var poles = function (base, height, gap) {
    var p = new Path2D(), wires = new Path2D();
    for (var x = 40; x < W + 500; x += gap) {
      p.rect(x, base - height, 5, height + H); p.rect(x - 22, base - height + 8, 49, 4); p.rect(x - 16, base - height + 24, 37, 4);
      [[-20, 8], [24, 8], [-14, 24], [19, 24]].forEach(function (o) {
        wires.moveTo(x + o[0], base - height + o[1]); wires.quadraticCurveTo(x + o[0] + gap / 2, base - height + o[1] + 34, x + o[0] + gap, base - height + o[1]);
      });
    }
    return { p: p, w: wires };
  };
  var build = function () {
    dpr = Math.min(w.devicePixelRatio || 1, 1.5); W = w.innerWidth; H = w.innerHeight;
    [cv, fx].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; });
    g.setTransform(dpr, 0, 0, dpr, 0, 0); f.setTransform(dpr, 0, 0, dpr, 0, 0);
    days.forEach(function (c) { c.width = W; c.height = H; });
    seed = 7;
    var u = Math.max(46, Math.min(96, W / 16));
    layers = { far: hills(H * .8, H * .09, 190), mid: hills(H * .86, H * .07, 150), town: town(H * .9, u), poles: poles(H * .93, H * .17, Math.max(300, W / 3.2)) };
    stars = []; for (var i = 0; i < (W < 700 ? 90 : 220); i++) stars.push([rnd() * W, rnd() * H * .72, rnd() * 1.3 + .3, rnd() * 6.3]);
    clouds = []; for (var c = 0; c < 6; c++) clouds.push([rnd() * (W + 500), H * (.08 + rnd() * .42), (.6 + rnd() * .8) * Math.min(1, W / 900), 3 + rnd() * 6]);
    motes = []; for (var j = 0; j < (W < 700 ? 18 : 46); j++) motes.push([rnd() * W, rnd() * H, rnd() * 1.8 + .5, rnd() * 6.3, rnd() * .5 + .2]);
  };

  var drawVan = function (x, y, s, dark, day) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (dark > .25) { // headlights
      var beam = g.createLinearGradient(150, 0, 520, 0);
      beam.addColorStop(0, 'rgba(255,226,140,' + .55 * dark + ')'); beam.addColorStop(1, 'rgba(255,226,140,0)');
      g.fillStyle = beam; g.beginPath(); g.moveTo(150, -26); g.lineTo(520, -70); g.lineTo(520, 14); g.lineTo(150, -16); g.fill();
    }
    g.fillStyle = day ? '#F5C400' : '#17181C'; g.strokeStyle = day ? '#1C1B18' : '#F5C400'; g.lineWidth = 2; if (!day) { g.shadowColor = 'rgba(245,196,0,.55)'; g.shadowBlur = 9; }
    g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -66); g.quadraticCurveTo(0, -74, 10, -74); g.lineTo(96, -74); g.lineTo(122, -46); g.lineTo(146, -38); g.quadraticCurveTo(154, -35, 154, -26); g.lineTo(154, -12); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(8, -82); g.lineTo(92, -82); g.moveTo(14, -88); g.lineTo(98, -88); g.moveTo(20, -82); g.lineTo(20, -88); g.moveTo(80, -82); g.lineTo(80, -88); g.stroke(); // ladder on the roof
    g.fillStyle = day ? '#FFF3C9' : 'rgba(245,196,0,' + (.35 + .5 * dark) + ')'; g.beginPath(); g.moveTo(94, -66); g.lineTo(115, -44); g.lineTo(94, -44); g.fill();
    [32, 122].forEach(function (wx) {
      g.fillStyle = day ? '#F7F5EF' : '#000'; g.beginPath(); g.arc(wx, -10, 15, 0, 7); g.fill(); g.stroke();
      var a = x / 9; g.beginPath(); g.moveTo(wx - Math.cos(a) * 8, -10 - Math.sin(a) * 8); g.lineTo(wx + Math.cos(a) * 8, -10 + Math.sin(a) * 8); g.stroke();
    });
    g.restore();
  };

  // Words come first: the van and the birds fade while something to read is in front of them.
  var READ = 'p,h1,h2,h3,li,dt,dd,summary,blockquote,figcaption,table,label,.btn', seen = {}, turn = 0;
  var clear = function (key, x, y, bw, bh) {
    var s = seen[key] || (seen[key] = { a: 0, to: 0 });
    if (still || turn % 4 === 0) {
      s.to = 1;
      for (var i = 0; i < 9 && s.to; i++) {
        var e = d.elementFromPoint(x + bw * (i % 3) / 2, Math.min(H - 2, y + bh * (i / 3 | 0) / 2));
        if (e && e.closest(READ)) s.to = 0;
      }
    }
    s.a = still ? s.to : s.a + (s.to - s.a) * .2;
    return s.a;
  };

  var draw = function (now) {
    var t = now / 1000, c = sky(shown), night = clamp((shown - 17.6) / 2.4) * clamp((30.4 - shown) / 1.6), dark = clamp((shown - 17.1) / .9) * clamp((30.6 - shown) / 1);
    var lg = g.createLinearGradient(0, 0, 0, H * .93);
    lg.addColorStop(0, rgb(c[0])); lg.addColorStop(.62, rgb(c[1])); lg.addColorStop(1, rgb(c[2]));
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    if (night > .01) stars.forEach(function (s) { g.fillStyle = 'rgba(244,240,228,' + night * (.45 + .4 * Math.sin(t * 1.3 + s[3])) + ')'; g.fillRect(s[0], s[1], s[2], s[2]); });
    // sun going down, moon over the night, sun coming up
    var set = clamp((shown - 16.87) / .55), rise = clamp((shown - 29.6) / 1.4);
    var sun = shown < 24 ? (set < 1 ? [W * (.95 + .02 * set), H * ((W < 700 ? .5 : .62) + .36 * set)] : null) : (rise > 0 ? [W * .5, H * (1 - .55 * rise)] : null);
    if (sun && grow < .02) {
      var halo = g.createRadialGradient(sun[0], sun[1], 0, sun[0], sun[1], H * .55);
      halo.addColorStop(0, 'rgba(255,196,80,.55)'); halo.addColorStop(.25, 'rgba(245,150,40,.2)'); halo.addColorStop(1, 'rgba(245,150,40,0)');
      g.fillStyle = halo; g.fillRect(0, 0, W, H);
      g.fillStyle = '#FFD36A'; g.beginPath(); g.arc(sun[0], sun[1], Math.min(W, H) * .055, 0, 7); g.fill();
    }
    if (night > .2) {
      var mx = W * .955, my = H * (.3 - .1 * clamp((shown - 19) / 5)), mr = Math.min(W, H) * .032;
      var mh = g.createRadialGradient(mx, my, mr, mx, my, mr * 7); mh.addColorStop(0, 'rgba(190,210,240,' + .2 * night + ')'); mh.addColorStop(1, 'rgba(190,210,240,0)');
      g.fillStyle = mh; g.fillRect(0, 0, W, H);
      // a crescent: the outer limb, then back along a shallower curve
      g.fillStyle = 'rgba(232,236,244,' + night + ')'; g.beginPath(); g.arc(mx, my, mr, -Math.PI / 2, Math.PI / 2);
      g.bezierCurveTo(mx + mr * .75, my + mr * .65, mx + mr * .75, my - mr * .65, mx, my - mr); g.fill();
    }
    var drift = scrollY, ink = [7, 7, 9];
    // Pages that are mostly reading: the street quietens down once the words are over it.
    var hush = staged ? 1 : (W < 1100 ? .4 : 1) * (1 - .65 * clamp(scrollY / (H * .4)));
    g.save(); g.translate(0, up * H * .17);
    var layer = function (path, depth, haze) { g.save(); g.translate(-(drift * depth) % 140, 0); g.fillStyle = rgb(mix(ink, c[2], haze)); g.fill(path); g.restore(); };
    layer(layers.far, .012, .46); layer(layers.mid, .022, .25);
    layer(layers.town.p, .035, .08);
    g.save(); g.translate(-(drift * .035) % 140, 0);
    layers.town.lit.forEach(function (l) { // windows come on as it gets dark
      var on = clamp((dark - l[4] * .8) * 5) * (shown > 23 && l[4] > .3 ? clamp((29 - shown) / 4) : 1);
      if (on > 0) { g.fillStyle = 'rgba(255,200,90,' + .8 * on * hush + ')'; g.fillRect(l[0], l[1], l[2], l[3]); }
    });
    g.restore();
    g.save(); g.translate(-(drift * .08) % Math.max(300, W / 3.2), 0); g.fillStyle = '#050506'; g.fill(layers.poles.p); g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 1; g.stroke(layers.poles.w); g.restore();
    g.fillStyle = '#050506'; g.fillRect(0, H * .945, W, H);
    g.fillStyle = 'rgba(245,196,0,.28)'; for (var x = -(drift * .5) % 90; x < W; x += 90) g.fillRect(x, H * .975, 36, 2);
    var s = W < 700 ? .7 : Math.min(1.2, H / 780);
    var vx = -190 * s + (W + 380 * s) * van;
    g.globalAlpha = hush * (.12 + .88 * clear('night', vx, H * .955 - 88 * s + up * H * .17, 154 * s, 88 * s)); drawVan(vx, H * .955, s, dark); g.globalAlpha = 1;
    g.restore();
    if (sun && grow >= .02) { // the risen sun comes at the camera until it is the page
      var big = Math.min(W, H) * .055 + Math.pow(grow, 2.2) * Math.sqrt(W * W + H * H) * .62;
      g.fillStyle = 'rgb(245,196,0)'; g.beginPath(); g.arc(sun[0], sun[1], big, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(255,222,92,' + .55 * grow * clamp((dawn.getBoundingClientRect().bottom - H * .45) / (H * .55)) + ')'; // slow rays, gone again before the next words arrive
      for (var q = 0; q < 14; q++) { var an = q / 14 * 6.2832 + t * .035; g.beginPath(); g.moveTo(sun[0], sun[1]); g.arc(sun[0], sun[1], W + H, an, an + .2); g.closePath(); g.fill(); }
      g.restore();
    }
    // The words turn dark exactly where the sun is behind them.
    if (words) words.style.clipPath = 'circle(' + (grow >= .02 ? big : 0).toFixed(1) + 'px at ' + W / 2 + 'px ' + (sun ? sun[1] : 0).toFixed(1) + 'px)';
    // dust in the last of the light, fireflies later
    motes.forEach(function (m) {
      var mx = (m[0] + Math.sin(t * m[4] + m[3]) * 30 + t * 4) % W, my = (m[1] - t * 7 * m[4] + H * 40) % H;
      g.fillStyle = 'rgba(255,214,130,' + (.16 + .14 * Math.sin(t * 2 * m[4] + m[3])) + ')'; g.beginPath(); g.arc(mx, my, m[2], 0, 7); g.fill();
    });
  };

  // The same street the next morning, behind the daytime half of every page. Pale, so ink reads on it.
  var drawDay = function (now, box, c) {
    var t = now / 1000, r = box.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - H)), y = scrollY;
    g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    var lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, '#D3E3E9'); lg.addColorStop(.55, '#EEF0EA'); lg.addColorStop(1, '#F9F0D8');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    var sx = W * (.1 + .8 * p), sy = H * (.5 - .32 * Math.sin(3.14 * (.12 + .7 * p))), sr = Math.min(W, H) * .06;
    var halo = g.createRadialGradient(sx, sy, sr * .6, sx, sy, sr * 7); halo.addColorStop(0, 'rgba(255,226,120,.75)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H); g.fillStyle = '#FFE48C'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    clouds.forEach(function (k) {
      var x = (k[0] + t * k[3] + y * .02 * k[2]) % (W + 500) - 250, b = k[1], s = k[2] * 46;
      g.beginPath(); g.arc(x, b, s * .6, 0, 7); g.arc(x + s, b - s * .35, s * .85, 0, 7); g.arc(x + s * 2.1, b - s * .1, s * .65, 0, 7); g.rect(x, b - s * .1, s * 2.1, s * .65); g.fill();
    });
    var lead = (t * 26 + y * .12) % (W * 1.6) - 60;
    g.strokeStyle = 'rgba(94,90,80,' + .5 * clear('birds', lead - 10, H * .3 - 20, 190, 70) + ')'; g.lineWidth = 1.6; g.lineCap = 'round';
    for (var i = 0; i < 6; i++) { // birds, off the wires and across
      var bx = lead + i * 34, by = H * .3 + Math.abs(i - 2) * 15 + Math.sin(t + i) * 7, f = 4 + 4 * Math.sin(t * 7 + i * 2);
      g.beginPath(); g.moveTo(bx - 9, by - f); g.quadraticCurveTo(bx - 3, by - 3, bx, by); g.quadraticCurveTo(bx + 3, by - 3, bx + 9, by - f); g.stroke();
    }
    [[layers.far, .012, '#EAE6D8'], [layers.mid, .022, '#E3DDCA'], [layers.town.p, .035, '#D9D2BC']].forEach(function (l) {
      g.save(); g.translate(-(y * l[1]) % 140, 0); g.fillStyle = l[2]; g.fill(l[0]); g.restore();
    });
    g.save(); g.translate(-(y * .035) % 140, 0); g.fillStyle = '#F3ECD6'; layers.town.lit.forEach(function (l) { g.fillRect(l[0], l[1], l[2], l[3]); }); g.restore();
    g.save(); g.translate(-(y * .08) % Math.max(300, W / 3.2), 0); g.fillStyle = '#C9C1AB'; g.fill(layers.poles.p); g.strokeStyle = '#C9C1AB'; g.lineWidth = 1; g.stroke(layers.poles.w); g.restore();
    g.fillStyle = '#D0C8B1'; g.fillRect(0, H * .945, W, H);
    g.fillStyle = '#F7F5EF'; for (var x = -(y * .5) % 90; x < W; x += 90) g.fillRect(x, H * .975, 36, 2);
    var s = W < 700 ? .7 : Math.min(1.2, H / 780), vx = -190 * s + (W + 380 * s) * p;
    g.globalAlpha = clear('day', vx, H * .955 - 88 * s, 154 * s, 88 * s); drawVan(vx, H * .955, s, 0, true); g.globalAlpha = 1;
    g = dark0;
  };
  var drawDays = function (now) {
    days.forEach(function (c) {
      var box = c.parentNode, r = box.getBoundingClientRect();
      if (r.top < H && r.bottom > 0) drawDay(now, box, c);
    });
  };

  // Sparks: each spoken price flies onto its line of the quote.
  w.filmSpark = function (from, to) {
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (var i = 0; i < 26; i++) sparks.push({ x0: a.left + rnd() * a.width, y0: a.top + rnd() * a.height, x1: b.left + rnd() * b.width, y1: b.top + b.height / 2, k: -rnd() * .25, bend: (rnd() - .5) * 220 });
  };
  var trail = function (dt) {
    f.clearRect(0, 0, W, H);
    sparks = sparks.filter(function (s) { return s.k < 1; });
    sparks.forEach(function (s) {
      s.k += dt * 1.5; if (s.k < 0) return;
      var k = s.k * s.k * (3 - 2 * s.k), x = s.x0 + (s.x1 - s.x0) * k + Math.sin(k * 3.14) * s.bend, y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * 3.14) * 90;
      f.fillStyle = 'rgba(245,196,0,' + (1 - s.k * .6) + ')'; f.beginPath(); f.arc(x, y, 2.6 * (1 - s.k * .5), 0, 7); f.fill();
    });
  };

  // The clock follows the story: each scene has its hour.
  var topOf = function (e) { return e.getBoundingClientRect().top + scrollY; };
  var measure = function () {
    stops = [];
    d.querySelectorAll('[data-hour]').forEach(function (e, i) {
      if (!e.offsetHeight) return;
      var y = topOf(e), s = e.dataset;
      stops.push([i ? Math.max(1, y - H * .55) : 0, +s.hour, +s.tilt || 0]);
      if (s.hourEnd) stops.push([y + (e.offsetHeight - H) * .5, +s.hourEnd, 0]);
      // Time stands still while a scene is on screen, and runs in the cut to the next one.
      else stops.push([Math.max(2, y + e.offsetHeight - H * .85, y - H * .5), +s.hour + .02, +s.tilt || 0]);
    });
    stops.sort(function (a, b) { return a[0] - b[0]; });
    var a = d.querySelector('[data-van]'), b = d.querySelector('[data-van-end]'), day = d.querySelector('.daylight,.close,.webapp');
    end = day ? topOf(day) : 1e9;
    route = a && b ? [topOf(a) - H * .7, topOf(b) - H * .3] : [-H * .5, Math.max(H, Math.min(end, H * 5))];
  };
  var place = function () {
    var y = scrollY, i = 0;
    while (i < stops.length - 2 && y > stops[i + 1][0]) i++;
    var a = stops[i], b = stops[i + 1], k = clamp((y - a[0]) / Math.max(1, b[0] - a[0]));
    T = a[1] + (b[1] - a[1]) * k; tilt = a[2] + (b[2] - a[2]) * k;
    van = clamp((y - route[0]) / (route[1] - route[0]));
    grow = 0;
    if (dawn && dawn.offsetHeight > H * 1.2) grow = clamp(((y - topOf(dawn)) / (dawn.offsetHeight - H) - .5) / .42);
  };
  var tick = function () {
    var n = Math.floor(shown * 60 + .3) % 1440, hh = n / 60 | 0, mm = n % 60;
    clock.textContent = ((hh % 12) || 12) + ':' + (mm < 10 ? '0' : '') + mm + (hh < 12 ? ' am' : ' pm');
    clock.classList.toggle('off', scrollY < 40); clock.classList.toggle('moon', hh > 18 || hh < 6);
  };

  var last = 0, running = false;
  var loop = function (now) {
    if (d.hidden) { running = false; return; }
    requestAnimationFrame(loop);
    var dt = Math.min(.05, (now - last) / 1000 || .016);
    if (sparks.length) trail(dt); else if (f.dirty) { f.clearRect(0, 0, W, H); }
    f.dirty = sparks.length > 0;
    if (now - last < 30) return;
    last = now; turn++;
    shown += (T - shown) * .18; up += (tilt - up) * .14; tick();
    if (scrollY < end) draw(now);
    drawDays(now);
  };
  var go = function () { if (!running && !still) { running = true; requestAnimationFrame(loop); } };
  var sync = function () { place(); if (still) { shown = T; up = tilt; draw(0); drawDays(0); tick(); } };
  build(); measure(); sync(); shown = T; up = tilt; draw(0); drawDays(0); tick(); go();
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', function () { build(); measure(); sync(); if (still) draw(0); });
  addEventListener('load', function () { measure(); sync(); });
  d.addEventListener('visibilitychange', go);
})();
