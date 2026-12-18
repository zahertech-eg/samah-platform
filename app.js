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

  /* عدّاد الأرقام */
  function countUp(el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^([\d٠-٩]+)(.*)$/);
    if (!m || reduce) return;
    var target = parseInt(m[1].replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10);
    if (!isFinite(target) || target < 2) return;
    var suffix = m[2] || '', start = null, dur = 1100;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = '0' + suffix;
    requestAnimationFrame(step);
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
