/* أدوات مشتركة: القائمة، الحركات، البراندنج، الطباعة */
(function () {
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  window.UI = {
    $: $, $$: $$,
    qs: function (name) { return new URLSearchParams(location.search).get(name); },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    },
    toast: function (msg) {
      var t = $('#toast');
      if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
      t.textContent = msg; t.classList.add('show');
      clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('show'); }, 2600);
    },
    arDate: function (d) {
      try { return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); }
      catch (e) { return String(d).slice(0, 10); }
    },
    fillBrand: function () {
      var s = Store.settings();
      $$('[data-brand="name"]').forEach(function (el) { el.textContent = s.teacherName; });
      $$('[data-brand="title"]').forEach(function (el) { el.textContent = s.teacherTitle; });
      $$('[data-brand="school"]').forEach(function (el) { el.textContent = s.school; });
      $$('[data-brand="phone"]').forEach(function (el) { el.textContent = s.phone; el.href = 'tel:' + s.phone; });
      $$('[data-brand="wa"]').forEach(function (el) { el.href = 'https://wa.me/' + s.whatsapp; });
      $$('[data-brand="photo"]').forEach(function (el) {
        if (el.tagName !== 'IMG') return;
        el.onerror = function () {
          if (this.dataset.fb) { this.style.display = 'none'; return; }
          this.dataset.fb = '1';
          this.src = 'photo.jpg';
        };
        el.src = s.photo || 'assets/photo.jpg';
      });
      $$('[data-brand="year"]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
      $$('[data-print-brand]').forEach(function (el) {
        el.innerHTML =
          '<div class="pb-top"><div><b>' + UI.esc(s.teacherName) + ' — ' + UI.esc(s.teacherTitle) + '</b>' +
          '<span>' + UI.esc(s.school) + ' · ' + UI.esc(s.subject) + '</span></div>' +
          '<div class="pb-phone">' + UI.esc(s.phone) + '</div></div>';
      });
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mt = $('.menu-toggle'), nav = $('.nav');
    if (mt && nav) mt.addEventListener('click', function () { nav.classList.toggle('open'); });

    // تفعيل رابط الصفحة الحالية
    var here = location.pathname.split('/').pop() || 'index.html';
    $$('.nav a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('?')[0];
      if (href === here) a.classList.add('active');
    });

    // حركات الظهور
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      $$('.reveal').forEach(function (el) { io.observe(el); });
    } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

    // أزرار الطباعة
    $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
  });
})();

/* ============ طبقة الحركة والتفاعل (التصميم الجديد) ============ */
(function () {
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* مراقب الظهور — قابل لإعادة الاستخدام للعناصر المضافة بعد التحميل */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        var el = e.target;
        var d = el.getAttribute('data-delay');
        if (d) el.style.transitionDelay = d + 'ms';
        el.classList.add('in');
        io.unobserve(el);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }) : null;

  window.__observeReveals = function (root) {
    var els = $$('.reveal:not(.in)', root || document);
    if (!io) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    els.forEach(function (el, i) {
      if (!el.hasAttribute('data-delay') && i < 8) el.setAttribute('data-delay', String(i * 70));
      io.observe(el);
    });
  };

  /* عدّاد الأرقام — بيعدّ الأرقام الصحيحة بس مرة واحدة، والقيم المركّبة زي 24/7 بتفضل زي ما هي */
  function countUp(el) {
    if (reduce || el.__countDone) return;
    if (el.__countTarget === undefined) {
      var raw = (el.textContent || '').trim();
      var m = raw.match(/^([\d٠-٩]+)$/);
      var target = m ? parseInt(m[1].replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10) : NaN;
      if (!m || !isFinite(target) || target < 2) { el.__countDone = true; return; }
      el.__countTarget = target;
    }
    var goal = el.__countTarget, start = null, dur = 900;
    if (el.__countGuard) clearTimeout(el.__countGuard);
    function finish() {
      if (el.__countDone) return;
      el.__countDone = true;
      if (el.__countGuard) { clearTimeout(el.__countGuard); el.__countGuard = null; }
      el.textContent = String(goal);
    }
    function step(ts) {
      if (el.__countDone) return;
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = String(Math.round(goal * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step); else finish();
    }
    /* لو الحركة ما اشتغلتش (تبويب مخفي، متصفح وقّف rAF، جهاز بطيء) القيمة النهائية بتظهر على طول */
    el.__countGuard = setTimeout(finish, dur + 400);
    if (window.requestAnimationFrame) requestAnimationFrame(step); else finish();
  }
  window.__countStats = function () { $$('.hero-stat b, .stat-num').forEach(countUp); };

  document.addEventListener('DOMContentLoaded', function () {
    /* شريط تقدم القراءة */
    var bar = document.createElement('div');
    bar.id = 'scrollbar';
    document.body.appendChild(bar);

    var header = $('.site-header');
    function onScroll() {
      var h = document.documentElement;
      var max = (h.scrollHeight - h.clientHeight) || 1;
      var p = Math.min(h.scrollTop / max, 1);
      bar.style.transform = 'scaleX(' + p + ')';
      if (header) header.classList.toggle('scrolled', h.scrollTop > 12);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* إضاءة تتبع الماوس على الكروت */
    if (!reduce) {
      document.addEventListener('mousemove', function (ev) {
        var card = ev.target.closest && ev.target.closest('.card, .hero-stat, .step, .part');
        if (!card) return;
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
        card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
      }, { passive: true });
    }

    window.__observeReveals(document);

    /* شريط التقنيات في الصفحة الرئيسية */
    if (/index\.html$|^\/$|^$/.test(location.pathname.split('/').pop() || '')) {
      var hero = $('.hero');
      if (hero) {
        var words = ['Python', 'HTML', 'CSS', 'JavaScript', 'Scratch', 'Flowgorithm', 'Artificial Intelligence', 'Machine Learning', 'Algorithm', 'Database', 'Networks', 'Problem Solving'];
        var one = words.map(function (w) { return '<span>' + w + '</span>'; }).join('');
        var box = document.createElement('div');
        box.className = 'marquee';
        box.setAttribute('aria-hidden', 'true');
        box.innerHTML = '<div class="marquee-track">' + one + one + '</div>';
        hero.insertAdjacentElement('afterend', box);
      }
    }

    /* عدّادات الإحصائيات بعد ما تُرسم */
    setTimeout(window.__countStats, 350);
  });
})();

/* ============ خلفية متحركة + نافذة الكود ============ */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* طبقة الخلفية (هالات + شبكة) زي المرجع */
  function mountBg() {
    if (document.querySelector('.bg-fx')) return;
    var d = document.createElement('div');
    d.className = 'bg-fx';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<div class="aurora a1"></div><div class="aurora a2"></div><div class="aurora a3"></div><div class="grid"></div>';
    document.body.insertBefore(d, document.body.firstChild);
  }

  var CODE = [
    'import torch',
    'from torch import nn',
    '',
    'class ZaherNet(nn.Module):',
    '    def __init__(self, inputs=128):',
    '        super().__init__()',
    '        self.layers = nn.Sequential(',
    '            nn.Linear(inputs, 256),',
    '            nn.GELU(),',
    '            nn.Dropout(0.2),',
    '            nn.Linear(256, 64),',
    '            nn.GELU(),',
    '            nn.Linear(64, 3),',
    '        )',
    '',
    '    def forward(self, x):',
    '        return self.layers(x)'
  ];

  function esc(s) {
    return s.replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; });
  }
  function hl(line) {
    var re = /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(import|from|class|def|return|self|super|True|False|None|for|in|if|else|elif|while|with|as|pass|lambda|and|or|not)\b|\b(\d+(?:\.\d+)?)\b/g;
    var out = '', last = 0, m;
    while ((m = re.exec(line))) {
      out += esc(line.slice(last, m.index));
      var cls = m[1] ? 'tk-comment' : m[2] ? 'tk-string' : m[3] ? 'tk-key' : 'tk-num';
      out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    return out + esc(line.slice(last));
  }

  function initCode() {
    var win = document.getElementById('codeWindow');
    var host = document.getElementById('codeLines');
    if (!win || !host) return;
    var statusEl = document.getElementById('codeStatus');
    var btn = win.querySelector('[data-code-toggle]');

    var rows = CODE.map(function (line, i) {
      var row = document.createElement('div');
      row.className = 'cw-row';
      var num = document.createElement('span');
      num.className = 'cw-num';
      num.textContent = String(i + 1);
      var txt = document.createElement('span');
      txt.className = 'cw-text';
      row.appendChild(num); row.appendChild(txt);
      host.appendChild(row);
      return txt;
    });

    function paintAll() {
      CODE.forEach(function (line, i) { rows[i].innerHTML = hl(line) || '&nbsp;'; });
    }

    if (reduce) {
      paintAll();
      if (statusEl) statusEl.textContent = 'الكود جاهز — الحركة متوقفة حسب إعدادات الجهاز';
      if (btn) btn.style.display = 'none';
      return;
    }

    var li = 0, ci = 0, playing = true, timer = null, visible = true;
    var CARET = '<span class="cw-caret"></span>';

    function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }
    function schedule(ms) {
      clearTimer();
      if (!playing || !visible) return;
      timer = setTimeout(tick, ms);
    }
    function reset() {
      li = 0; ci = 0;
      rows.forEach(function (r) { r.innerHTML = ''; });
      if (statusEl) statusEl.textContent = 'جاري الكتابة والتشغيل…';
    }
    function tick() {
      timer = null;
      if (!playing || !visible) return;
      if (li >= CODE.length) {
        if (statusEl) statusEl.textContent = 'تم التشغيل — بدون أخطاء ✔';
        setTimeout(function () { if (playing && visible) { reset(); schedule(120); } }, 2800);
        return;
      }
      var line = CODE[li];
      if (ci < line.length) {
        ci = Math.min(line.length, ci + 2);
        rows[li].innerHTML = hl(line.slice(0, ci)) + CARET;
        schedule(16);
      } else {
        rows[li].innerHTML = hl(line) || '&nbsp;';
        li++; ci = 0;
        schedule(85);
      }
    }
    function setPlaying(on) {
      playing = on;
      if (btn) { btn.textContent = on ? '⏸' : '▶'; btn.setAttribute('aria-pressed', String(!on)); }
      if (on) schedule(60); else clearTimer();
    }

    if (btn) btn.addEventListener('click', function () { setPlaying(!playing); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && playing) schedule(40); else clearTimer();
      }, { threshold: 0.05 }).observe(win);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearTimer(); else if (playing && visible) schedule(120);
    });

    schedule(500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mountBg(); initCode(); });
  } else { mountBg(); initCode(); }
})();

/* ============ شبكة عصبية متحركة في خلفية الهيرو ============ */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function init() {
    var cv = document.getElementById('heroNeural');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var host = cv.parentElement;
    var W = 0, H = 0, dpr = 1, nodes = [], edges = [], pulses = [], raf = null, visible = true, mouse = { x: 0, y: 0 };
    var COLORS = ['rgba(200,220,255,.55)', 'rgba(46,107,255,.85)', 'rgba(255,122,24,.85)', 'rgba(255,51,85,.8)'];

    function size() {
      var r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build() {
      var count = Math.min(72, Math.max(26, Math.round((W * H) / 24000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        var roll = Math.random();
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.16,
          vy: (Math.random() - 0.5) * 0.16,
          r: 1.4 + Math.random() * 1.4,
          c: roll > 0.9 ? COLORS[2] : roll > 0.84 ? COLORS[1] : roll > 0.81 ? COLORS[3] : COLORS[0],
          p: Math.random() * Math.PI * 2
        });
      }
      edges = [];
      for (var a = 0; a < nodes.length; a++) {
        for (var b = a + 1; b < nodes.length; b++) {
          var dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y;
          if (dx * dx + dy * dy < 155 * 155) edges.push([a, b]);
        }
      }
      pulses = [];
      for (var k = 0; k < Math.min(9, Math.max(3, edges.length >> 5)); k++) spawnPulse(true);
    }
    function spawnPulse(anywhere) {
      if (!edges.length) return;
      var e = edges[(Math.random() * edges.length) | 0];
      pulses.push({ e: e, t: anywhere ? Math.random() : 0, sp: 0.0035 + Math.random() * 0.004 });
    }
    function draw(ts) {
      ctx.clearRect(0, 0, W, H);
      var ox = mouse.x * 10, oy = mouse.y * 6;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
      }
      ctx.lineWidth = 1;
      for (var j = 0; j < edges.length; j++) {
        var a = nodes[edges[j][0]], b = nodes[edges[j][1]];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var alpha = Math.max(0, 1 - d / 155) * 0.42;
        ctx.strokeStyle = 'rgba(140,170,220,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(a.x + ox, a.y + oy);
        ctx.lineTo(b.x + ox, b.y + oy);
        ctx.stroke();
      }
      for (var m = 0; m < nodes.length; m++) {
        var nd = nodes[m];
        var tw = 0.55 + 0.45 * Math.sin((ts || 0) / 900 + nd.p);
        ctx.fillStyle = nd.c;
        ctx.globalAlpha = tw;
        ctx.beginPath();
        ctx.arc(nd.x + ox, nd.y + oy, nd.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (var p = pulses.length - 1; p >= 0; p--) {
        var pu = pulses[p];
        pu.t += pu.sp;
        if (pu.t >= 1) { pulses.splice(p, 1); spawnPulse(false); continue; }
        var na = nodes[pu.e[0]], nb = nodes[pu.e[1]];
        var px = na.x + (nb.x - na.x) * pu.t + ox;
        var py = na.y + (nb.y - na.y) * pu.t + oy;
        var g = ctx.createRadialGradient(px, py, 0, px, py, 9);
        g.addColorStop(0, 'rgba(180,210,255,.95)');
        g.addColorStop(1, 'rgba(120,165,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    function loop(ts) {
      raf = null;
      if (!visible) return;
      draw(ts);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && visible && !reduce) raf = requestAnimationFrame(loop); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    size();
    window.addEventListener('resize', function () { stop(); size(); draw(0); start(); });
    if (reduce) { draw(0); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.02 }).observe(cv);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    if (window.matchMedia && window.matchMedia('(hover:hover)').matches) {
      host.parentElement.addEventListener('mousemove', function (e) {
        var r = host.parentElement.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) / r.width - 0.5;
        mouse.y = (e.clientY - r.top) / r.height - 0.5;
      }, { passive: true });
    }
    draw(0); start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
