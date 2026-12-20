/* واجهة الامتحان: عرض السؤال، التنقل، التقرير، المراجعة */
(function () {
  var st = null, res = null, rightPool = {};

  function el(id) { return document.getElementById(id); }
  function E(s) { return UI.esc(s); }

  function scopeLabel() {
    if (st.scope === 'lesson') { var l = Store.lesson(st.lesson); return l ? ('اختبار درس ' + l.code + ' — ' + l.title) : 'اختبار درس'; }
    if (st.scope === 'unit') { var u = Store.unit(st.unit); return u ? ('امتحان وحدة ' + u.code + ' — ' + u.title) : 'امتحان وحدة'; }
    if (st.scope === 'weak') return 'امتحان على أضعف الأجزاء عندك';
    return 'امتحان شامل — ' + st.questions.length + ' سؤال';
  }

  function typeOf(q) { return Exam.TYPE_LABEL[q.type] || q.type; }

  function renderQuestion() {
    var q = st.questions[st.idx], a = st.answers[q.id], h = '';
    h += '<div class="q-card"><div class="q-head"><span class="q-type">' + E(typeOf(q)) + '</span>' +
      '<span class="q-num">سؤال ' + (st.idx + 1) + ' من ' + st.questions.length + '</span></div>' +
      '<div class="q-prompt">' + E(q.prompt) + '</div>';

    if (q.type === 'mcq' || q.type === 'tf') {
      h += '<div class="opts">' + q.options.map(function (o, i) {
        return '<label class="opt' + (a === i ? ' selected' : '') + '"><input type="radio" name="opt" value="' + i + '"' + (a === i ? ' checked' : '') + '><span class="t">' + E(o) + '</span></label>';
      }).join('') + '</div>';
    } else if (q.type === 'multi') {
      a = Array.isArray(a) ? a : [];
      h += '<div class="opts">' + q.options.map(function (o, i) {
        return '<label class="opt' + (a.indexOf(i) !== -1 ? ' selected' : '') + '"><input type="checkbox" name="opt" value="' + i + '"' + (a.indexOf(i) !== -1 ? ' checked' : '') + '><span class="t">' + E(o) + '</span></label>';
      }).join('') + '</div>';
    } else if (q.type === 'fill') {
      h += '<input type="text" id="fillInput" placeholder="اكتب الإجابة هنا" value="' + E(a || '') + '" style="font-size:17px">';
    } else if (q.type === 'match') {
      if (!rightPool[q.id]) rightPool[q.id] = Exam.shuffle(q.pairs.map(function (p) { return p.r; }));
      a = Array.isArray(a) ? a : [];
      h += q.pairs.map(function (p, i) {
        return '<div class="match-row"><div><b>' + E(p.l) + '</b></div><select data-mi="' + i + '"><option value="">— اختار —</option>' +
          rightPool[q.id].map(function (r) { return '<option value="' + E(r) + '"' + (a[i] === r ? ' selected' : '') + '>' + E(r) + '</option>'; }).join('') +
          '</select></div>';
      }).join('');
    } else if (q.type === 'order') {
      var seq = st.order[q.id];
      h += '<ul class="order-list">' + seq.map(function (orig, pos) {
        return '<li class="order-item"><span class="t">' + E(q.items[orig]) + '</span><span class="mv">' +
          '<button data-od="up" data-pos="' + pos + '" aria-label="لأعلى">▲</button>' +
          '<button data-od="down" data-pos="' + pos + '" aria-label="لأسفل">▼</button></span></li>';
      }).join('') + '</ul>';
    }
    h += '</div>';
    el('qArea').innerHTML = h;
    bind(q);
    updateChrome();
  }

  function bind(q) {
    var area = el('qArea');
    area.querySelectorAll('input[name=opt]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (q.type === 'multi') {
          var cur = Array.isArray(st.answers[q.id]) ? st.answers[q.id].slice() : [];
          var v = Number(inp.value);
          var at = cur.indexOf(v);
          if (inp.checked && at === -1) cur.push(v);
          if (!inp.checked && at !== -1) cur.splice(at, 1);
          st.answers[q.id] = cur;
        } else {
          st.answers[q.id] = Number(inp.value);
        }
        area.querySelectorAll('.opt').forEach(function (l) {
          var i = l.querySelector('input');
          l.classList.toggle('selected', i.checked);
        });
        updateChrome();
      });
    });
    var fill = el('fillInput');
    if (fill) fill.addEventListener('input', function () { st.answers[q.id] = fill.value; updateChrome(); });
    area.querySelectorAll('select[data-mi]').forEach(function (s) {
      s.addEventListener('change', function () {
        var cur = Array.isArray(st.answers[q.id]) ? st.answers[q.id].slice() : [];
        cur[Number(s.dataset.mi)] = s.value;
        st.answers[q.id] = cur;
        updateChrome();
      });
    });
    area.querySelectorAll('button[data-od]').forEach(function (b) {
      b.addEventListener('click', function () {
        var seq = st.order[q.id], pos = Number(b.dataset.pos);
        var to = b.dataset.od === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= seq.length) return;
        var t = seq[pos]; seq[pos] = seq[to]; seq[to] = t;
        renderQuestion();
      });
    });
  }

  function updateChrome() {
    var total = st.questions.length, done = st.questions.filter(function (q) { return Exam.answered(q); }).length;
    el('counter').textContent = 'سؤال ' + (st.idx + 1) + ' من ' + total;
    el('answeredCount').textContent = 'جاوبت ' + done + ' من ' + total;
    el('progressBar').style.width = Math.round(done / total * 100) + '%';
    el('navGrid').innerHTML = st.questions.map(function (q, i) {
      var cls = Exam.answered(q) ? 'answered' : '';
      if (st.flags[q.id]) cls += ' flagged';
      if (i === st.idx) cls += ' current';
      return '<button class="' + cls + '" data-go="' + i + '">' + (i + 1) + '</button>';
    }).join('');
    el('navGrid').querySelectorAll('button[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { st.idx = Number(b.dataset.go); renderQuestion(); });
    });
    el('btnPrev').disabled = st.idx === 0;
    el('btnNext').disabled = st.idx === total - 1;
    el('btnFlag').textContent = st.flags[st.questions[st.idx].id] ? '⚑ شيل العلامة' : '⚑ علّم للمراجعة';
  }

  var tickTimer = null;

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s2 = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s2 < 10 ? '0' : '') + s2;
  }

  function ensureTimerEl() {
    var box = document.querySelector('.exam-top .row');
    var t = el('timer');
    if (!t && box) {
      t = document.createElement('span');
      t.id = 'timer';
      t.className = 'timer';
      t.hidden = true;
      box.appendChild(t);
    }
    return t;
  }

  function startTimer() {
    stopTimer();
    var t = ensureTimerEl();
    if (!t) return;
    if (!st.limitSec) { t.hidden = true; return; }
    t.hidden = false;
    function paint() {
      var left = Exam.remaining();
      if (left == null) return;
      t.textContent = '⏱ الوقت المتبقي ' + fmtTime(left);
      t.classList.toggle('warn', left <= 60);
      t.classList.toggle('over', left <= 10);
      if (left <= 0) {
        stopTimer();
        st.timeUp = true;
        finish();
      }
    }
    paint();
    tickTimer = setInterval(paint, 1000);
  }

  function stopTimer() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }

  function finish() {
    var unanswered = st.questions.filter(function (q) { return !Exam.answered(q); }).length;
    if (unanswered && !st.timeUp && !confirm('فيه ' + unanswered + ' سؤال من غير إجابة. تحب تسلّم كده؟')) return;
    stopTimer();
    res = Exam.grade();
    Exam.save(res);
    el('examRoot').style.display = 'none';
    renderReport();
  }

  function barClass(p) { return p >= 80 ? 'ok' : (p >= 70 ? 'warn' : 'bad'); }
  function tagFor(p) {
    if (p >= 95) return '<span class="tag ok">قوي</span>';
    if (p >= 80) return '<span class="tag ok">ناجح</span>';
    if (p >= 70) return '<span class="tag warn">ضعيف</span>';
    return '<span class="tag bad">خطر</span>';
  }

  function renderReport() {
    var pct = res.pct;
    var units = Object.keys(res.byUnit).map(function (id) {
      var u = Store.unit(id) || { code: '', title: id };
      var p = Math.round(res.byUnit[id].got / res.byUnit[id].total * 100);
      return { label: 'وحدة ' + u.code + ': ' + u.title, p: p };
    }).sort(function (a, b) { return a.p - b.p; });
    var lessons = Object.keys(res.byLesson).map(function (id) {
      var l = Store.lesson(id) || { code: '', title: id };
      var p = Math.round(res.byLesson[id].got / res.byLesson[id].total * 100);
      return { label: l.code + ' — ' + l.title, p: p, id: id };
    }).sort(function (a, b) { return a.p - b.p; });
    var types = Object.keys(res.byType).map(function (t) {
      var p = Math.round(res.byType[t].got / res.byType[t].total * 100);
      return { label: Exam.TYPE_LABEL[t] || t, p: p };
    }).sort(function (a, b) { return a.p - b.p; });

    function bars(arr) {
      return arr.map(function (x) {
        return '<div class="bar-row"><div><div style="display:flex;justify-content:space-between;gap:8px"><span>' + E(x.label) + '</span>' + tagFor(x.p) + '</div>' +
          '<div class="bar"><i class="' + barClass(x.p) + '" style="width:' + x.p + '%"></i></div></div><div style="text-align:left;font-weight:800">' + x.p + '%</div></div>';
      }).join('');
    }

    var weak = Exam.weakLessons(res, 3);
    var weakUnits = Exam.weakByUnit(res, 2);
    var used = Math.round((Date.now() - (st.startedAt || Date.now())) / 1000);
    var h = '<div class="report">' +
      '<div style="text-align:center;margin-bottom:18px">' +
      '<div class="score-ring" style="--p:' + pct + '"><div><b>' + pct + '%</b><small>' + Math.round(res.sum) + ' من ' + res.count + ' صح</small></div></div>' +
      '<h2 style="color:var(--green-800);margin-bottom:4px">تقرير مستواك</h2>' +
      '<p style="color:var(--muted);margin:0">' + E(scopeLabel()) + '</p>' +
      '<p style="color:var(--muted);margin:6px 0 0;font-size:13px">الوقت المستغرق: ' + fmtTime(used) +
      (st.limitSec ? (' من ' + fmtTime(st.limitSec) + (st.timeUp ? ' — خلص الوقت' : '')) : '') + '</p>' +
      (Store.isPractice() ? '<p class="practice-note">ده تقرير تدريب من المنصة، مش نتيجة امتحان رسمي ومش تابع لوزارة التربية والتعليم.</p>' : '') +
      '</div>';

    if (lessons.length && lessons[0].p < 100) {
      h += '<div class="expl" style="margin-bottom:16px"><b>ذاكر ده الأول:</b> ' + E(lessons[0].label) + ' — ' + lessons[0].p + '%</div>';
    }
    h += '<h3 style="color:var(--green-800);font-size:16px;margin:16px 0 8px">حسب الوحدة</h3><div class="bars">' + bars(units) + '</div>';
    h += '<h3 style="color:var(--green-800);font-size:16px;margin:18px 0 8px">حسب الدرس</h3><div class="bars">' + bars(lessons) + '</div>';
    h += '<h3 style="color:var(--green-800);font-size:16px;margin:18px 0 8px">حسب نوع السؤال</h3><div class="bars">' + bars(types) + '</div>';
    h += '<h3 style="color:var(--green-800);font-size:16px;margin:18px 0 8px">خطة علاجية مختصرة</h3><div class="plan-fix">' +
      (weak.length ? weak.map(function (id, i) {
        var l = Store.lesson(id) || { code: '', title: id };
        var p = Math.round(res.byLesson[id].got / res.byLesson[id].total * 100);
        return '<div class="plan-step"><b>خطوة ' + (i + 1) + ':</b> ارجع لدرس ' + E(l.code + ' — ' + l.title) + ' (' + p + '%)، ' +
          'اقرا Study Notes، وبعدها حل اختبار الدرس. <a href="lesson.html?id=' + encodeURIComponent(id) + '">افتح الدرس</a></div>';
      }).join('') : '<div class="plan-step">مفيش نقطة ضعف واضحة في الاختبار ده. جرّب امتحان شامل أو مستوى أصعب.</div>') +
      (weakUnits.length ? '<div class="plan-step"><b>راجع الوحدة:</b> ' + weakUnits.map(function (w) {
        var u = Store.unit(w.unitId) || { code: '', title: w.unitId };
        return E('وحدة ' + u.code + ' (' + w.pct + '%)');
      }).join(' · ') + '</div>' : '') +
      '<div class="plan-step"><b>وللخطة الأسبوعية:</b> <a href="plan.html">افتح «خطتي»</a> وحدد تاريخ الامتحان.</div>' +
      '</div>';

    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px" class="no-print">' +
      '<button class="btn btn-gold" id="btnWeak">اختبر نفسك في أضعف الأجزاء</button>' +
      '<button class="btn btn-green" id="btnReview">راجع كل الأسئلة</button>' +
      '<button class="btn btn-ghost" data-print>اطبع التقرير</button>' +
      '<a class="btn btn-soft" href="index.html">الرئيسية</a></div>';
    h += '<p style="font-size:12.5px;color:var(--muted);margin-top:14px">النتيجة محفوظة على جهازك في لوحة التحكم (تبويب النتائج).</p>';
    h += '</div>';

    el('reportArea').style.display = 'block';
    el('reportArea').innerHTML = h;
    el('btnWeak').addEventListener('click', function () {
      start({ scope: 'weak', lessons: weak, count: 25, limitSec: st.limitSec, title: 'امتحان أضعف الأجزاء' });
    });
    el('btnReview').addEventListener('click', function () { el('reportArea').style.display = 'none'; renderReview(); });
    el('reportArea').querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
  }

  function answerText(q, a) {
    if (a == null || (Array.isArray(a) && !a.length)) return '<i style="color:var(--bad)">من غير إجابة</i>';
    if (q.type === 'mcq' || q.type === 'tf') return E(q.options[a] || '');
    if (q.type === 'multi') return a.map(function (i) { return E(q.options[i]); }).join(' · ');
    if (q.type === 'fill') return E(a);
    if (q.type === 'match') return q.pairs.map(function (p, i) { return E(p.l) + ' → ' + E(a[i] || '—'); }).join(' · ');
    if (q.type === 'order') return (st.order[q.id] || []).map(function (i) { return E(q.items[i]); }).join(' ← ');
    return E(String(a));
  }
  function correctText(q) {
    if (q.type === 'mcq' || q.type === 'tf') return E(q.options[q.correct[0]]);
    if (q.type === 'multi') return q.correct.map(function (i) { return E(q.options[i]); }).join(' · ');
    if (q.type === 'fill') return E((q.answers || [])[0] || '');
    if (q.type === 'match') return q.pairs.map(function (p) { return E(p.l) + ' → ' + E(p.r); }).join(' · ');
    if (q.type === 'order') return q.items.map(E).join(' ← ');
    return '';
  }

  function renderReview() {
    var h = '<div class="report"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">' +
      '<h2 style="color:var(--green-800);margin:0">مراجعة الأسئلة</h2>' +
      '<div style="display:flex;gap:8px" class="no-print"><button class="btn btn-ghost btn-sm" data-print>اطبع المراجعة</button>' +
      '<button class="btn btn-soft btn-sm" id="backReport">رجوع للتقرير</button></div></div>';
    h += res.per.map(function (r, i) {
      var good = r.score >= 1;
      return '<div class="review-item"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">' +
        '<b>' + (i + 1) + '. ' + E(r.q.prompt) + '</b>' +
        '<span class="tag ' + (good ? 'ok' : 'bad') + '">' + (good ? 'صح' : (r.score > 0 ? 'جزئي' : 'غلط')) + '</span></div>' +
        '<div class="ans">إجابتك: <b>' + answerText(r.q, r.a) + '</b></div>' +
        (!good ? '<div class="ans">الإجابة الصحيحة: <b>' + correctText(r.q) + '</b></div>' : '') +
        (r.q.explanation ? '<div class="expl">' + E(r.q.explanation) + '</div>' : '') +
        ((r.q.optionNotes && r.q.optionNotes.length) ? '<ul class="opt-notes">' + r.q.optionNotes.map(function (note, oi) {
          var label = (r.q.type === 'mcq' || r.q.type === 'multi' || r.q.type === 'tf') ? (r.q.options[oi] || ('اختيار ' + (oi + 1))) : ('عنصر ' + (oi + 1));
          var ok = (r.q.correct || []).indexOf(oi) !== -1;
          return '<li class="' + (ok ? 'ok' : 'no') + '"><b>' + E(label) + ':</b> ' + E(note) + '</li>';
        }).join('') + '</ul>' : '') + '</div>';
    }).join('');
    h += '</div>';
    el('reviewArea').style.display = 'block';
    el('reviewArea').innerHTML = h;
    el('backReport').addEventListener('click', function () { el('reviewArea').style.display = 'none'; el('reportArea').style.display = 'block'; });
    el('reviewArea').querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function start(opts) {
    Exam.init(opts);
    st = Exam.state;
    el('examRoot').style.display = 'block';
    el('reportArea').style.display = 'none';
    el('reviewArea').style.display = 'none';
    el('examTitle').textContent = scopeLabel();
    el('examSub').textContent = st.questions.length + ' سؤال · بيتصحح فورًا · تقرير بمستواك في الآخر';
    el('crumbs').innerHTML = '<a href="index.html" style="color:var(--gold-2)">الرئيسية</a> / <span>امتحان</span>';
    if (!st.questions.length) {
      el('qArea').innerHTML = '<div class="q-card"><p>مفيش أسئلة في النطاق ده. ضيف أسئلة من لوحة التحكم الأول.</p></div>';
      return;
    }
    renderQuestion();
    startTimer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('DOMContentLoaded', function () {
    Store.init(); UI.fillBrand();
    var p = new URLSearchParams(location.search);
    var mins = Number(p.get('minutes') || 0);
    start({
      scope: p.get('scope') || 'all',
      unit: p.get('unit'), lesson: p.get('lesson'),
      lessons: (p.get('lessons') || '').split(',').filter(Boolean),
      count: Number(p.get('count') || 25),
      limitSec: mins > 0 ? mins * 60 : 0,
      title: p.get('title') || 'امتحان'
    });
    el('btnNext').addEventListener('click', function () { if (st.idx < st.questions.length - 1) { st.idx++; renderQuestion(); } });
    el('btnPrev').addEventListener('click', function () { if (st.idx > 0) { st.idx--; renderQuestion(); } });
    el('btnFlag').addEventListener('click', function () {
      var id = st.questions[st.idx].id;
      st.flags[id] = !st.flags[id];
      updateChrome();
    });
    el('btnFinish').addEventListener('click', finish);
    el('btnPrintSheet').addEventListener('click', function () {
      var h = '<div class="report"><h2 style="color:var(--green-800)">ورقة أسئلة — ' + E(scopeLabel()) + '</h2>' +
        '<p style="color:var(--muted);font-size:13px">اكتب إجابتك في المكان المخصص، والتصحيح من المنصة بعد ما تخلص.</p>';
      st.questions.forEach(function (q, i) {
        h += '<div class="review-item"><b>' + (i + 1) + '. ' + E(q.prompt) + '</b><div style="font-size:12.5px;color:var(--muted)">(' + E(typeOf(q)) + ')</div>';
        if (q.type === 'mcq' || q.type === 'multi') {
          h += '<ol type="a" style="margin:6px 0 0;padding-inline-start:1.4rem">' + q.options.map(function (o) { return '<li>' + E(o) + '</li>'; }).join('') + '</ol>';
        } else if (q.type === 'tf') {
          h += '<div>☐ صح &nbsp;&nbsp; ☐ غلط</div>';
        } else if (q.type === 'fill') {
          h += '<div>الإجابة: ..............................................</div>';
        } else if (q.type === 'match') {
          h += '<ul style="margin:6px 0 0">' + q.pairs.map(function (p2) { return '<li>' + E(p2.l) + ' ← ..........................</li>'; }).join('') + '</ul>';
        } else if (q.type === 'order') {
          h += '<ol style="margin:6px 0 0">' + Exam.shuffle(q.items).map(function (it) { return '<li>' + E(it) + '</li>'; }).join('') + '</ol><div style="font-size:12px;color:var(--muted)">رتّبهم بكتابة الأرقام جنب كل عنصر.</div>';
        }
        h += '</div>';
      });
      h += '</div>';
      el('printSheet').innerHTML = h;
      document.body.classList.add('sheet-mode');
      window.print();
      var clear = function () { document.body.classList.remove('sheet-mode'); window.removeEventListener('afterprint', clear); };
      window.addEventListener('afterprint', clear);
      setTimeout(clear, 60000);
    });
  });
})();
