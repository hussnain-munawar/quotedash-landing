// Camera moves for every page. Without this file, or with reduced motion, the page is the same page standing still.
(function () {
  var d = document, w = window;
  // The header stays, and its underline is how far through the evening you are.
  var top = d.querySelector('.top'), line = d.querySelector('.reel-line');
  var head = function () {
    top.classList.toggle('stuck', w.scrollY > 4);
    line.style.transform = 'scaleX(' + (w.scrollY / Math.max(1, d.documentElement.scrollHeight - w.innerHeight)).toFixed(4) + ')';
  };
  addEventListener('scroll', head, { passive: true }); head();
  // Long guides: the contents list follows the reading.
  var toc = [].slice.call(d.querySelectorAll('.toc a'));
  if (toc.length && w.IntersectionObserver) {
    var here = new IntersectionObserver(function (l) {
      l.forEach(function (e) { if (e.isIntersecting) toc.forEach(function (a) { a.classList.toggle('here', a.hash === '#' + e.target.id); }); });
    }, { rootMargin: '-12% 0px -70% 0px' });
    d.querySelectorAll('.prose h2[id]').forEach(function (h) { here.observe(h); });
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !w.IntersectionObserver) return;
  d.documentElement.classList.add('roll');
  var wide = matchMedia('(min-width: 900px) and (min-height: 720px)');
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -3% 0px' });
  d.querySelectorAll('[data-rise]').forEach(function (x) { seen.observe(x); });
  var lit = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); lit.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  d.querySelectorAll('[data-lit]').forEach(function (x) { lit.observe(x); });

  // Drawings are tied to the scroll, not to a timer: each is finished by the time it reaches the middle of the
  // screen, however fast the visitor moves. Anything on the first screen draws itself instead.
  var arts = [].slice.call(d.querySelectorAll('[data-art]')).map(function (e) {
    e.style.setProperty('--q', 0);
    var first = e.getBoundingClientRect().top < w.innerHeight * .8 && w.scrollY < 10;
    return { e: e, q: 0, first: first, rate: +e.dataset.rate || (first ? .6 : 2.4) };
  }), then = 0, drawing = false;
  var pencil = function (now) {
    var dt = Math.min(.05, (now - then) / 1000), h = w.innerHeight, busy = false; then = now;
    var foot = w.scrollY + h > d.documentElement.scrollHeight - 40;
    arts = arts.filter(function (a) {
      var r = a.e.getBoundingClientRect(), t = a.first || foot ? 1 : Math.max(0, Math.min(1, (h * .94 - r.top) / (h * .3 + Math.min(r.height, h) / 2)));
      if (t <= a.q) return true;
      a.q = Math.min(t, a.q + dt * a.rate); busy = true;
      a.e.style.setProperty('--q', a.q.toFixed(3));
      a.e.classList.toggle('go', a.q > .1); a.e.classList.toggle('in', a.q > .66);
      return a.q < 1;
    });
    drawing = busy; if (busy) requestAnimationFrame(pencil);
  };
  var draw = function () { if (!drawing && arts.length) { drawing = true; then = performance.now(); requestAnimationFrame(pencil); } };
  addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw); draw();

  var hero = d.querySelector('.hero'), bits = hero ? [].slice.call(hero.querySelectorAll('[data-at]')) : [];
  var says = [].slice.call(d.querySelectorAll('.says>li')), reel = d.querySelector('.reel');
  // A trade's example: the words light and the lines land as you scroll past them.
  var trade = d.querySelector('.trade'), words = [], rows = [];
  if (trade) {
    var said = trade.querySelector('blockquote');
    said.innerHTML = said.textContent.split(' ').map(function (x) { return '<i>' + x + '</i>'; }).join(' ');
    words = [].slice.call(said.children); rows = [].slice.call(trade.querySelectorAll('.lines tr'));
  }
  var part = function (list, k) { list.forEach(function (x, i) { x.classList.toggle('on', (i + .5) / list.length <= k); }); };
  var scenes = [].slice.call(d.querySelectorAll('[data-scene]')), moved = false;
  if (reel) ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(function (n) { reel.addEventListener(n, function () { moved = true; }, { passive: true }); });
  var clamp = function (n) { return Math.max(0, Math.min(1, n)); };
  var frame = function () {
    queued = false;
    var h = w.innerHeight;
    scenes.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (s.classList.contains('sunrise')) d.querySelector('main').style.setProperty('--dim', clamp(r.top / h).toFixed(2));
      if (r.bottom < 0 || r.top > h) return;
      // A pinned scene runs while it fills the screen; the others while they cross it.
      var pinned = s.dataset.scene === 'hold' || wide.matches && s.dataset.scene === 'pin';
      var p = clamp(pinned ? -r.top / (r.height - h) : (h - r.top) / (h + r.height * .35));
      s.style.setProperty('--p', p.toFixed(3));
      if (s.classList.contains('site-job')) says.forEach(function (x, i) {
        var b = x.getBoundingClientRect();
        x.classList.toggle('now', wide.matches ? i === Math.min(says.length - 1, Math.floor(p * says.length)) : b.top < h * .75 && b.bottom > h * .1);
        if (x.classList.contains('now')) x.classList.add('seen');
      });
      if (s === trade) { var k = (h * .82 - r.top) / (h * .72); part(words, k); part(rows, k - .06); }
      // The shot tracks along the styles until the visitor takes hold of the reel.
      if (reel && !moved && s.classList.contains('styles')) reel.scrollLeft = clamp((h - r.top) / (h + r.height) * 1.5 - .3) * (reel.scrollWidth - reel.clientWidth);
    });
  };
  var queued = false, ask = function () { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  ask();
  if (!hero) return;
  // Opening shot: the quote makes itself as the words are said, once, then stays finished.
  var told = 0, last = 0, timer = 0;
  var done = function () {
    clearInterval(timer); hero.classList.remove('telling');
    if (!hero.classList.contains('playing')) bits.forEach(function (x) { x.classList.remove('on'); });
  };
  var tell = function () {
    var now = Date.now();
    // Scrolling on means the visitor wants the result: hurry to it.
    told += (now - last) * (w.scrollY > 60 ? 9 : 2.7); last = now;
    bits.forEach(function (x) {
      if (told < +x.dataset.at || x.classList.contains('on')) return;
      x.classList.add('on');
      if (w.filmSpark && x.matches('tr.item') && w.scrollY < 60) {
        var said = hero.querySelectorAll('.said i.on');
        if (said.length) w.filmSpark(said[said.length - 1], x);
      }
    });
    if (told > 11600) done();
  };
  hero.classList.add('telling');
  var opening = new IntersectionObserver(function (list) {
    if (!list[0].isIntersecting) return;
    opening.disconnect();
    setTimeout(function () { if (hero.classList.contains('telling')) { last = Date.now(); timer = setInterval(tell, 60); } }, wide.matches ? 700 : 100);
  }, { threshold: .25 });
  opening.observe(hero.querySelector('.said'));
  // The spoken example lights its own words, so it takes over from the opening shot.
  var btn = d.querySelector('.playbtn');
  if (btn) btn.addEventListener('click', function () {
    if (hero.classList.contains('playing')) return;
    done(); bits.forEach(function (x) { x.classList.remove('on'); });
  }, true);
  // Money counts up as it comes into frame, and lands on the exact figure the page already shows.
  var count = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      count.unobserve(e.target);
      var node = e.target.firstChild, text = node.textContent, to = parseFloat(text.replace(/[^\d.]/g, '')), start = Date.now();
      var run = setInterval(function () {
        var k = Math.min(1, (Date.now() - start) / 1400), v = to * (1 - Math.pow(1 - k, 3));
        node.textContent = k < 1 ? 'A$' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : text;
        if (k === 1) clearInterval(run);
      }, 40);
    });
  }, { threshold: .6 });
  d.querySelectorAll('.owed .big').forEach(function (x) { count.observe(x); });

  // The styles stand in an arc and turn to the camera as they pass.
  var arc = function () {
    var mid = w.innerWidth / 2;
    [].forEach.call(reel.children, function (li) {
      var r = li.getBoundingClientRect(), off = Math.max(-1.3, Math.min(1.3, (r.left + r.width / 2 - mid) / mid));
      li.firstElementChild.style.transform = 'perspective(1200px) rotateY(' + (-off * 28).toFixed(1) + 'deg) scale(' + (1.06 - Math.abs(off) * .14).toFixed(3) + ')';
    });
  };
  if (reel) { reel.addEventListener('scroll', arc, { passive: true }); arc(); }
  ask();
})();
