// Voice Invoice & Estimate Maker site script. Every page works without it.
(function () {
  var d = document;
  // Put the buttons in the same order for keyboards and screen readers as on screen.
  if (d.documentElement.classList.contains('web-first')) {
    d.querySelectorAll('.btns').forEach(function (b) {
      var w = b.querySelector('.web'), p = b.querySelector('.play');
      if (w && p) b.insertBefore(w, p);
    });
  }
  d.addEventListener('click', function (e) {
    var m = d.querySelector('.menu[open]');
    if (m && (!m.contains(e.target) || e.target.closest('.menu a'))) m.open = false;
  });
  d.addEventListener('keydown', function (e) {
    var m = d.querySelector('.menu[open]');
    if (e.key === 'Escape' && m) { m.open = false; m.querySelector('summary').focus(); }
  });

  // Hero quote: same prices, each country's currency and tax.
  var MARKETS = {
    AU: { cur: 'A$', tax: 'GST 10%', rate: 0.10, lab: 'Labour' },
    NZ: { cur: 'NZ$', tax: 'GST 15%', rate: 0.15, lab: 'Labour' },
    CA: { cur: 'CA$', tax: 'HST 13% (Ontario)', rate: 0.13, lab: 'Labour' },
    UK: { cur: '\u00a3', tax: 'VAT 20%', rate: 0.20, lab: 'Labour' },
    US: { cur: '$', tax: 'Sales tax 8% (example)', rate: 0.08, lab: 'Labor' }
  };
  var fmt = function (n) { return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var paper = d.querySelector('.paper[data-sub]');
  if (paper && paper.querySelector('.tabs')) {
    var sub = +paper.dataset.sub;
    var pick = function (k) {
      var m = MARKETS[k], tax = Math.round(sub * m.rate * 100) / 100;
      paper.querySelector('.taxname').textContent = m.tax;
      paper.querySelector('.tax').textContent = fmt(tax);
      paper.querySelector('.grand').textContent = m.cur + fmt(sub + tax);
      paper.querySelector('.lab').textContent = m.lab;
      paper.querySelectorAll('.tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === k); });
    };
    paper.querySelector('.tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.dataset.m); });
    var reg = ((navigator.language || '').split('-')[1] || '').toUpperCase();
    reg = reg === 'GB' ? 'UK' : reg;
    if (MARKETS[reg] && reg !== 'AU') pick(reg);
  }

  // Play the example out loud: each line lands on the quote as it is said.
  var hero = d.querySelector('.hero'), btn = d.querySelector('.playbtn');
  if (hero && btn) {
    btn.hidden = false;
    var audio, timer;
    var bits = [].slice.call(hero.querySelectorAll('[data-at]'));
    var stop = function () {
      hero.classList.remove('playing'); clearInterval(timer);
      bits.forEach(function (x) { x.classList.remove('on'); });
      btn.setAttribute('aria-label', 'Play the example');
      if (audio) { audio.pause(); audio.currentTime = 0; }
    };
    btn.addEventListener('click', function () {
      if (hero.classList.contains('playing')) return stop();
      audio = audio || new Audio('/assets/spoken-job.mp3');
      audio.onended = function () { setTimeout(stop, 1200); };
      audio.play().then(function () {
        hero.classList.add('playing'); btn.setAttribute('aria-label', 'Stop the example');
        timer = setInterval(function () {
          var t = audio.currentTime * 1000;
          bits.forEach(function (x) { if (t >= +x.dataset.at) x.classList.add('on'); });
        }, 60);
      }).catch(stop);
    });
  }

  // Calculators
  d.querySelectorAll('form.calc').forEach(function (f) {
    var v = function (n) { return Math.max(0, parseFloat(f.elements[n].value) || 0); };
    var out = function (n, s) { f.querySelector('[data-out=' + n + ']').textContent = s; };
    // The answer as a picture: cost against what you keep, or billed hours against the rest of the week.
    var pic = d.createElement('div'); pic.className = 'calcbar'; pic.setAttribute('aria-hidden', 'true'); pic.innerHTML = '<i></i><b></b>'; f.appendChild(pic);
    var share = function (n, a, b) { n = Math.max(0, Math.min(100, n)); pic.firstChild.style.width = n + '%'; pic.firstChild.textContent = n > 12 ? a : ''; pic.lastChild.textContent = n < 88 ? b : ''; };
    var run = f.dataset.calc === 'markup' ? function () {
      var cost = v('cost'), price = cost * (1 + v('markup') / 100);
      out('price', fmt(price)); out('profit', fmt(price - cost));
      share(price ? cost / price * 100 : 100, 'Your cost', 'You keep');
      out('margin', (price ? (price - cost) / price * 100 : 0).toFixed(1) + '%');
    } : function () {
      var hours = Math.max(0, 52 - v('off')) * v('hours'), need = v('pay') + v('costs');
      var base = hours ? need / hours : 0;
      share(need ? v('pay') / need * 100 : 0, 'Your pay', 'Business');
      out('hours', fmt(Math.round(hours)).slice(0, -3));
      out('even', fmt(base)); out('rate', fmt(base * (1 + v('profit') / 100)));
    };
    f.addEventListener('input', run);
    f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  });

  // Copy buttons under message templates
  if (navigator.clipboard) d.querySelectorAll('.copy').forEach(function (c) {
    var b = d.createElement('button');
    b.type = 'button'; b.className = 'btn slim copybtn'; b.textContent = 'Copy this message';
    b.onclick = function () {
      navigator.clipboard.writeText(c.textContent.trim()).then(function () {
        b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy this message'; }, 2000);
      });
    };
    c.after(b);
  });
})();
