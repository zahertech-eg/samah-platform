/* طبقة قسم الصف الأول الثانوي (تدريب) — بتشتغل مع store.js في كل صفحات المنصة */
(function () {
  var CSS = [
    '.nav a.grade-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.2);',
    'background:rgba(255,255,255,.07);color:#eaf0ff;font-size:13px;font-weight:800;white-space:nowrap;flex-shrink:0}',
    '.grade-chip:hover{background:rgba(46,107,255,.22);border-color:rgba(46,107,255,.6)}',
    '.grade-chip .dot{width:7px;height:7px;border-radius:50%;background:var(--gold);box-shadow:0 0 10px var(--gold)}',
    'body.practice-mode .grade-chip{background:linear-gradient(120deg,rgba(255,122,24,.28),rgba(255,51,85,.18));border-color:rgba(255,122,24,.6)}',
    '.practice-strip{background:linear-gradient(90deg,rgba(255,122,24,.16),rgba(255,51,85,.12));border-bottom:1px solid rgba(255,122,24,.35);',
    'color:#ffd9b0;font-size:12.5px;padding:8px 0;position:relative;z-index:5}',
    '.practice-strip .container{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;text-align:center}',
    '.practice-strip b{color:#fff}',
    '.practice-note{margin:10px auto 0;max-width:560px;font-size:12.5px;color:#ffd9b0;background:rgba(255,122,24,.1);',
    'border:1px solid rgba(255,122,24,.32);border-radius:12px;padding:8px 12px}',
    '.exam-top .row{flex-wrap:wrap;gap:8px}',
    '.timer{font-weight:800;font-size:13.5px;color:var(--green-800);background:rgba(20,140,80,.1);border:1px solid rgba(20,140,80,.3);',
    'border-radius:999px;padding:4px 12px;font-variant-numeric:tabular-nums}',
    '.timer.warn{color:#a33;background:rgba(200,40,40,.12);border-color:rgba(200,40,40,.35);animation:pulseWarn 1s infinite}',
    '.timer.over{color:#fff;background:#b02a2a;border-color:#b02a2a}',
    '@keyframes pulseWarn{0%,100%{opacity:1}50%{opacity:.55}}',
    '.opt-notes{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}',
    '.opt-notes li{font-size:13px;line-height:1.7;padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.02)}',
    '.opt-notes li.ok{border-color:rgba(20,140,80,.45);background:rgba(20,140,80,.08)}',
    '.opt-notes li.no{border-color:rgba(200,60,60,.35);background:rgba(200,60,60,.06)}',
    '.plan-fix{display:grid;gap:8px}',
    '.plan-step{font-size:13.5px;line-height:1.8;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.02)}',
    '.plan-step a{color:var(--gold-2);font-weight:700}',
    '.grade-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px}',
    '.grade-card{position:relative;border-radius:20px;padding:22px;border:1px solid var(--line);background:linear-gradient(160deg,rgba(21,36,66,.9),rgba(5,7,15,.9));overflow:hidden}',
    '.grade-card h3{color:#fff;font-size:20px;margin:10px 0 6px}',
    '.grade-card p{color:var(--muted);font-size:13.5px;line-height:1.8}',
    '.grade-card .grade-tag{display:inline-block;font-size:11.5px;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:.3px}',
    '.grade-card.g2 .grade-tag{background:rgba(46,107,255,.2);color:#9dbcff;border:1px solid rgba(46,107,255,.45)}',
    '.grade-card.g1 .grade-tag{background:rgba(255,122,24,.18);color:#ffc18a;border:1px solid rgba(255,122,24,.5)}',
    '.grade-card .grade-meta{display:flex;gap:14px;flex-wrap:wrap;margin:14px 0;font-size:12.5px;color:var(--muted)}',
    '.grade-card .grade-meta b{color:#fff;display:block;font-size:16px}',
    '.grade-card.active{border-color:var(--gold);box-shadow:0 0 0 1px rgba(255,190,80,.35),0 18px 40px rgba(0,0,0,.35)}',
    '.grade-card .active-flag{position:absolute;top:14px;left:14px;font-size:11px;font-weight:800;color:#05070f;background:var(--gold);padding:3px 9px;border-radius:999px}',
    '.grade-sep{display:flex;align-items:center;gap:14px;margin:28px 0 10px;color:var(--muted);font-size:12.5px}',
    '.grade-sep:before,.grade-sep:after{content:"";height:1px;background:var(--line);flex:1}',
    '@media(min-width:721px){.header-inner{gap:10px}.header-inner .nav{gap:2px}.header-inner .nav a{padding:7px 9px;font-size:13.5px}.header-inner .nav a.grade-chip{padding:7px 11px;font-size:13px}}',
    '@media(max-width:720px){.grade-chip{font-size:11.5px;padding:6px 10px}.timer{font-size:12px;padding:3px 9px}',
    '.practice-strip{font-size:11.5px;padding:5px 0;line-height:1.65}.practice-strip .container{gap:4px}',
    '.practice-strip .ico{display:none}.practice-strip a{display:none}}'
  ].join('\n');

  function $(s, r) { return (r || document).querySelector(s); }
  function E(s) { return (window.UI && UI.esc) ? UI.esc(s) : String(s == null ? '' : s); }

  function injectCSS() {
    if ($('#g1-style')) return;
    var st = document.createElement('style');
    st.id = 'g1-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function gradeChip() {
    var link = document.querySelector('.nav a[href="grades.html"]');
    if (!link) return;
    var info = Store.gradeInfo();
    link.classList.add('grade-chip');
    link.title = 'القسم الحالي: ' + info.name + ' — دوس لتغيير الصف';
    link.innerHTML = '<span class="dot"></span>الصفوف · ' + E(info.short || info.name);
  }

  function practiceStrip() {
    if (!Store.isPractice() || $('.practice-strip')) return;
    var header = $('.site-header');
    if (!header) return;
    var d = document.createElement('div');
    d.className = 'practice-strip no-print';
    d.innerHTML = '<div class="container"><span class="ico">🎓</span><span><b>قسم تدريبي — الصف الأول الثانوي.</b> ' +
      'المحتوى ده تدريب من المنصة على نمط كيريو وTOFAS، <b>مش الامتحان الرسمي</b>، والمنصة <b>مش تابعة لوزارة التربية والتعليم</b>.</span>' +
      '<a href="help.html" style="color:#ffd9b0;text-decoration:underline">اعرف الفرق</a></div>';
    header.insertAdjacentElement('afterend', d);
  }

  function heroText() {
    if (!Store.isPractice()) return;
    var eb = $('.eyebrow');
    if (eb && /الصف الثاني/.test(eb.textContent)) {
      eb.textContent = 'Programming & AI · الصف الأول الثانوي · قسم تدريبي 2026–2027';
    }
  }

  function boot() {
    if (!window.Store) return;
    Store.init();
    injectCSS();
    if (Store.isPractice()) document.body.classList.add('practice-mode');
    gradeChip();
    practiceStrip();
    heroText();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.G1 = {
    setGrade: function (id) { Store.setGrade(id); location.reload(); },
    practiceNote: function () {
      return '<p class="practice-note">تدريب من المنصة — مش الامتحان الرسمي، ومش تابع لوزارة التربية والتعليم.</p>';
    }
  };
})();
