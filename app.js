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
        if (el.tagName === 'IMG') { el.src = s.photo || 'photo.jpg'; el.onerror = function () { this.style.display = 'none'; }; }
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
