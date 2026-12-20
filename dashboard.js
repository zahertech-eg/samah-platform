/* لوحة التحكم */
(function () {
  var el = function (id) { return document.getElementById(id); };
  var E = function (s) { return UI.esc(s); };
  var saveFn = null;

  function openModal(title, bodyHtml, onSave) {
    el('modalTitle').textContent = title;
    el('modalBody').innerHTML = bodyHtml;
    el('modal').classList.add('open');
    saveFn = onSave;
  }
  function closeModal() { el('modal').classList.remove('open'); saveFn = null; }

  function optsUnits(sel) {
    return Store.units().map(function (u) {
      return '<option value="' + u.id + '"' + (u.id === sel ? ' selected' : '') + '>وحدة ' + E(u.code) + ' — ' + E(u.title) + '</option>';
    }).join('');
  }
  function optsLessons(unitId, sel) {
    var ls = unitId ? Store.lessons(unitId) : (Store.all().lessons || []);
    return ls.map(function (l) {
      return '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>' + E(l.code) + ' — ' + E(l.title) + '</option>';
    }).join('');
  }

  function gradeBar() {
    var cur = Store.grade();
    return '<div class="grade-bar no-print">' + Store.grades().map(function (g) {
      return '<button class="btn ' + (cur === g.id ? 'btn-gold' : 'btn-ghost') + ' btn-sm" data-grade="' + g.id + '">' +
        E(g.name) + (g.id === 'g1' ? ' · تدريب' : '') + '</button>';
    }).join('') + '<span style="font-size:12.5px;color:var(--muted)">التبويبات والبيانات بتخص القسم المختار</span></div>';
  }
  function bindGradeBar() {
    var bar = el('panel').querySelector('.grade-bar');
    if (!bar) return;
    bar.querySelectorAll('[data-grade]').forEach(function (b) {
      b.addEventListener('click', function () { Store.setGrade(b.dataset.grade); overview(); });
    });
  }

  /* ---------- نظرة عامة ---------- */
  function overview() {
    var qs = Store.questions(), byType = {};
    var allQ = Store.allQuestions();
    qs.forEach(function (q) { byType[q.type] = (byType[q.type] || 0) + 1; });
    var res = Store.results();
    var g1Lessons = (Store.all().lessons || []).filter(function (l) { return l.grade === 'g1'; });
    var g1Done = Store.reviewedLessons().filter(function (id) { return g1Lessons.some(function (l) { return l.id === id; }); }).length;
    var h = '<h2>نظرة عامة</h2>' + gradeBar() + '<div class="cards grid-4" style="gap:12px">' +
      '<div class="card"><h3 style="font-size:26px;color:var(--gold)">' + Store.units().length + '</h3><p>وحدات</p></div>' +
      '<div class="card"><h3 style="font-size:26px;color:var(--gold)">' + (Store.all().lessons || []).length + '</h3><p>دروس</p></div>' +
      '<div class="card"><h3 style="font-size:26px;color:var(--gold)">' + qs.length + '</h3><p>أسئلة القسم الحالي</p><p style="font-size:12px;color:var(--muted)">إجمالي المنصة: ' + allQ.length + '</p></div>' +
      '<div class="card"><h3 style="font-size:26px;color:var(--gold)">' + res.length + '</h3><p>نتائج محفوظة</p></div></div>' +
      '<h3 style="margin-top:20px;color:var(--green-800);font-size:16px">الأسئلة حسب النوع</h3>' +
      '<div class="bars" style="margin-top:8px">' + Object.keys(byType).map(function (t) {
        var p = Math.round(byType[t] / qs.length * 100);
        return '<div class="bar-row"><div><span>' + E(Exam.TYPE_LABEL[t] || t) + ' — ' + byType[t] + ' سؤال</span><div class="bar"><i class="ok" style="width:' + p + '%"></i></div></div><div style="text-align:left;font-weight:800">' + byType[t] + '</div></div>';
      }).join('') + '</div>' +
      '<div class="expl" style="margin-top:18px"><b>مراجعة محتوى الصف الأول:</b> اتراجع ' + g1Done + ' من ' + g1Lessons.length + ' درس. ' +
      '<a href="#" data-goto-review style="color:var(--gold-2);font-weight:800">افتح تبويب مراجعة المحتوى</a></div>' +
      '<div class="expl" style="margin-top:12px"><b>ملاحظة:</b> كل البيانات محفوظة على المتصفح ده (localStorage). اعمل «تصدير» من تبويب «استيراد وتصدير» كل فترة كنسخة احتياطية.</div>';
    el('panel').innerHTML = h;
    bindGradeBar();
    var gr = el('panel').querySelector('[data-goto-review]');
    if (gr) gr.addEventListener('click', function (e) { e.preventDefault(); showTab('review'); });
  }

  /* ---------- الوحدات والدروس ---------- */
  function unitsTab() {
    var h = gradeBar() + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2>الوحدات والدروس</h2>' +
      '<button class="btn btn-gold btn-sm" id="addUnit">+ وحدة جديدة</button></div>';
    h += Store.units().map(function (u) {
      var ls = Store.lessons(u.id);
      return '<div class="unit open" style="margin-top:14px"><div class="unit-head"><div class="unit-code">' + E(u.code) + '</div>' +
        '<div class="unit-title"><h3>' + E(u.title) + '</h3><span>' + E(u.titleEn || '') + '</span></div>' +
        '<div class="row-actions"><button class="btn btn-ghost btn-sm" data-edu="' + u.id + '">تعديل</button>' +
        '<button class="btn btn-ghost btn-sm" data-ld="' + u.id + '">+ درس</button>' +
        '<button class="btn btn-ghost btn-sm" data-du="' + u.id + '" style="color:var(--bad)">حذف</button></div></div>' +
        '<div class="unit-body"><table class="table"><thead><tr><th>الكود</th><th>الدرس</th><th>أسئلة</th><th>فيديو</th><th></th></tr></thead><tbody>' +
        ls.map(function (l) {
          var vids = (l.parts || []).filter(function (p) { return p.kind === 'video' && p.url; }).length;
          return '<tr><td>' + E(l.code) + '</td><td>' + E(l.title) + '</td><td>' + Store.questions(l.id).length + '</td>' +
            '<td>' + vids + '/2</td><td class="row-actions">' +
            '<button class="btn btn-ghost btn-sm" data-edl="' + l.id + '">تعديل</button>' +
            '<a class="btn btn-ghost btn-sm" href="lesson.html?id=' + l.id + '" target="_blank">فتح</a>' +
            '<button class="btn btn-ghost btn-sm" data-dl="' + l.id + '" style="color:var(--bad)">حذف</button></td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }).join('');

    el('panel').innerHTML = h;

    bindGradeBar();
    el('addUnit').addEventListener('click', function () { unitModal(null); });
    el('panel').querySelectorAll('[data-edu]').forEach(function (b) { b.addEventListener('click', function () { unitModal(Store.unit(b.dataset.edu)); }); });
    el('panel').querySelectorAll('[data-du]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('حذف الوحدة وكل دروسها وأسئلتها؟')) return;
        Store.deleteUnit(b.dataset.du); UI.toast('تم الحذف'); unitsTab();
      });
    });
    el('panel').querySelectorAll('[data-ld]').forEach(function (b) { b.addEventListener('click', function () { lessonModal(null, b.dataset.ld); }); });
    el('panel').querySelectorAll('[data-edl]').forEach(function (b) { b.addEventListener('click', function () { lessonModal(Store.lesson(b.dataset.edl), null); }); });
    el('panel').querySelectorAll('[data-dl]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('حذف الدرس وأسئلته؟')) return;
        Store.deleteLesson(b.dataset.dl); UI.toast('تم الحذف'); unitsTab();
      });
    });
  }

  function unitModal(u) {
    u = u || { id: '', code: '', title: '', titleEn: '', description: '', lessons: [] };
    openModal(u.id ? 'تعديل وحدة' : 'وحدة جديدة',
      '<div class="form-grid">' +
      '<div class="field"><label>كود الوحدة</label><input id="uCode" value="' + E(u.code) + '" placeholder="8"></div>' +
      '<div class="field"><label>الاسم بالإنجليزي</label><input id="uEn" value="' + E(u.titleEn) + '" dir="ltr"></div>' +
      '<div class="field full"><label>اسم الوحدة</label><input id="uTitle" value="' + E(u.title) + '"></div>' +
      '<div class="field full"><label>وصف قصير</label><textarea id="uDesc" rows="3">' + E(u.description) + '</textarea></div></div>',
      function () {
        var obj = Object.assign({}, u, {
          code: el('uCode').value.trim(), titleEn: el('uEn').value.trim(),
          title: el('uTitle').value.trim(), description: el('uDesc').value.trim()
        });
        if (!obj.title) { UI.toast('اكتب اسم الوحدة'); return; }
        Store.saveUnit(obj); closeModal(); UI.toast('تم الحفظ'); unitsTab();
      });
  }

  function lessonModal(l, unitId) {
    l = l || { id: '', unitId: unitId || (Store.units()[0] || {}).id, code: '', title: '', titleEn: '', summary: '', goals: [], sections: [], terms: [], media: [], parts: [] };
    var parts = (l.parts && l.parts.length) ? l.parts : [
      { id: 'a', kind: 'video', title: 'فيديو الشرح', url: '', note: '' },
      { id: 'b', kind: 'video', title: 'Practice & Review', url: '', note: '' },
      { id: 'n', kind: 'notes', title: 'Study Notes', body: '' },
      { id: 'c', kind: 'notes', title: 'Revision Card', body: '' },
      { id: 'q', kind: 'quiz', title: 'اختبار الدرس', note: '' }
    ];
    var v1 = (parts[0] || {}).url || '', v2 = (parts[1] || {}).url || '';
    var media = (l.media || []).map(function (m) { return m.src + ' | ' + (m.caption || ''); }).join('\n');
    openModal(l.id ? 'تعديل درس' : 'درس جديد',
      '<div class="form-grid">' +
      '<div class="field"><label>الوحدة</label><select id="lUnit">' + optsUnits(l.unitId) + '</select></div>' +
      '<div class="field"><label>كود الدرس</label><input id="lCode" value="' + E(l.code) + '" placeholder="1-5"></div>' +
      '<div class="field full"><label>عنوان الدرس</label><input id="lTitle" value="' + E(l.title) + '"></div>' +
      '<div class="field full"><label>الاسم بالإنجليزي (اختياري)</label><input id="lEn" dir="ltr" value="' + E(l.titleEn || '') + '"></div>' +
      '<div class="field full"><label>الفكرة الأساسية / ملخص</label><textarea id="lSum" rows="2">' + E(l.summary || '') + '</textarea></div>' +
      '<div class="field full"><label>الأهداف (كل هدف في سطر)</label><textarea id="lGoals" rows="3">' + E((l.goals || []).join('\n')) + '</textarea></div>' +
      '<div class="field"><label>فيديو الشرح (يوتيوب أو mp4)</label><input id="lV1" dir="ltr" value="' + E(v1) + '" placeholder="https://youtu.be/... أو assets/videos/lesson.mp4"></div>' +
      '<div class="field"><label>فيديو Practice & Review</label><input id="lV2" dir="ltr" value="' + E(v2) + '" placeholder="https://... أو assets/videos/practice.mp4"></div>' +
      '<div class="field full"><label>صور ورسوم متحركة (كل عنصر في سطر: المسار | الوصف)</label><textarea id="lMedia" rows="3" dir="ltr" placeholder="assets/img/fig1.png | الشكل 1-1">' + E(media) + '</textarea></div>' +
      '</div><div class="expl" style="margin-top:8px">محتوى الشرح (Study Notes) والمصطلحات بتتعدل من تبويب «استيراد وتصدير» أو بتحرير JSON للدرس من تبويب الأسئلة/المحتوى.</div>',
      function () {
        var obj = Object.assign({}, l, {
          unitId: el('lUnit').value, code: el('lCode').value.trim(), title: el('lTitle').value.trim(),
          titleEn: el('lEn').value.trim(), summary: el('lSum').value.trim(),
          goals: el('lGoals').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
          media: el('lMedia').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).map(function (line) {
            var p = line.split('|');
            return { type: /\.(mp4|webm|gif)$/i.test(p[0].trim()) ? 'video' : 'image', src: p[0].trim(), caption: (p[1] || '').trim() };
          })
        });
        if (!obj.title) { UI.toast('اكتب عنوان الدرس'); return; }
        var newParts = parts.slice();
        newParts[0] = Object.assign({}, newParts[0], { kind: 'video', title: 'فيديو الشرح', url: el('lV1').value.trim() });
        newParts[1] = Object.assign({}, newParts[1], { kind: 'video', title: 'Practice & Review', url: el('lV2').value.trim() });
        obj.parts = newParts;
        Store.saveLesson(obj); closeModal(); UI.toast('تم حفظ الدرس'); unitsTab();
      });
  }

  /* ---------- الأسئلة ---------- */
  function questionsTab(filterUnit, filterLesson) {
    var qs = Store.questions().filter(function (q) {
      return (!filterUnit || q.unitId === filterUnit) && (!filterLesson || q.lessonId === filterLesson);
    });
    var h = gradeBar() + '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2>الأسئلة (' + qs.length + ')</h2>' +
      '<button class="btn btn-gold btn-sm" id="addQ">+ سؤال جديد</button></div>' +
      '<div class="form-grid" style="margin:12px 0">' +
      '<div class="field"><label>فلترة بالوحدة</label><select id="fUnit"><option value="">كل الوحدات</option>' + optsUnits(filterUnit) + '</select></div>' +
      '<div class="field"><label>فلترة بالدرس</label><select id="fLesson"><option value="">كل الدروس</option>' + optsLessons(filterUnit, filterLesson) + '</select></div></div>';
    h += '<div style="overflow:auto"><table class="table"><thead><tr><th>النوع</th><th>السؤال</th><th>الدرس</th><th></th></tr></thead><tbody>' +
      qs.slice(0, 300).map(function (q) {
        var l = Store.lesson(q.lessonId) || {};
        return '<tr><td><span class="badge">' + E(Exam.TYPE_LABEL[q.type] || q.type) + '</span></td>' +
          '<td style="max-width:520px">' + E(q.prompt.slice(0, 120)) + (q.prompt.length > 120 ? '…' : '') + '</td>' +
          '<td>' + E(l.code || '') + '</td><td class="row-actions">' +
          '<button class="btn btn-ghost btn-sm" data-eq="' + q.id + '">تعديل</button>' +
          '<button class="btn btn-ghost btn-sm" data-dq="' + q.id + '" style="color:var(--bad)">حذف</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    el('panel').innerHTML = h;

    bindGradeBar();
    el('fUnit').addEventListener('change', function () { questionsTab(el('fUnit').value, ''); });
    el('fLesson').addEventListener('change', function () { questionsTab(el('fUnit').value, el('fLesson').value); });
    el('addQ').addEventListener('click', function () { questionModal(null, filterLesson || '', filterUnit || ''); });
    el('panel').querySelectorAll('[data-eq]').forEach(function (b) { b.addEventListener('click', function () { questionModal(Store.question(b.dataset.eq)); }); });
    el('panel').querySelectorAll('[data-dq]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('حذف السؤال؟')) return;
        Store.deleteQuestion(b.dataset.dq); UI.toast('تم الحذف'); questionsTab(filterUnit, filterLesson);
      });
    });
  }

  function questionModal(q, lessonId, unitId) {
    q = q || { id: '', type: 'mcq', unitId: unitId || (Store.units()[0] || {}).id, lessonId: lessonId || '', prompt: '', options: ['', '', '', ''], correct: [0], explanation: '', answers: [], pairs: [], items: [] };
    var types = Object.keys(Exam.TYPE_LABEL);
    openModal(q.id ? 'تعديل سؤال' : 'سؤال جديد',
      '<div class="form-grid">' +
      '<div class="field"><label>الوحدة</label><select id="qUnit">' + optsUnits(q.unitId) + '</select></div>' +
      '<div class="field"><label>الدرس</label><select id="qLesson">' + optsLessons(q.unitId, q.lessonId) + '</select></div>' +
      '<div class="field"><label>نوع السؤال</label><select id="qType">' + types.map(function (t) {
        return '<option value="' + t + '"' + (q.type === t ? ' selected' : '') + '>' + E(Exam.TYPE_LABEL[t]) + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>الإجابة الصحيحة / الأرقام</label><input id="qCorrect" dir="ltr" value="' + E((q.correct || []).join(',')) + '" placeholder="0 أو 0,2"></div>' +
      '<div class="field full"><label>نص السؤال</label><textarea id="qPrompt" rows="2">' + E(q.prompt) + '</textarea></div>' +
      '<div class="field full" id="fOptions"><label>الاختيارات (كل اختيار في سطر)</label><textarea id="qOptions" rows="4">' + E((q.options || []).join('\n')) + '</textarea></div>' +
      '<div class="field full" id="fAnswers" style="display:none"><label>الإجابات المقبولة لسؤال «أكمل» (كل إجابة في سطر)</label><textarea id="qAnswers" rows="3">' + E((q.answers || []).join('\n')) + '</textarea></div>' +
      '<div class="field full" id="fPairs" style="display:none"><label>أزواج التوصيل (كل زوج: الطرف الأول | الطرف الثاني)</label><textarea id="qPairs" rows="4">' + E((q.pairs || []).map(function (p) { return p.l + ' | ' + p.r; }).join('\n')) + '</textarea></div>' +
      '<div class="field full" id="fItems" style="display:none"><label>عناصر الترتيب (بالترتيب الصحيح، كل عنصر في سطر)</label><textarea id="qItems" rows="4">' + E((q.items || []).join('\n')) + '</textarea></div>' +
      '<div class="field full"><label>التفسير (بيظهر بعد التصحيح)</label><textarea id="qExpl" rows="2">' + E(q.explanation || '') + '</textarea></div>' +
      '</div>',
      function () {
        var type = el('qType').value;
        var obj = {
          id: q.id, type: type, unitId: el('qUnit').value, lessonId: el('qLesson').value,
          prompt: el('qPrompt').value.trim(), explanation: el('qExpl').value.trim(), part: '1'
        };
        if (!obj.prompt) { UI.toast('اكتب نص السؤال'); return; }
        if (!obj.lessonId) { UI.toast('اختار الدرس'); return; }
        if (type === 'mcq' || type === 'multi') {
          obj.options = el('qOptions').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          obj.correct = el('qCorrect').value.split(',').map(function (s) { return Number(s.trim()); }).filter(function (n) { return !isNaN(n); });
          if (obj.options.length < 2) { UI.toast('لازم اختيارين على الأقل'); return; }
        } else if (type === 'tf') {
          obj.options = ['صح', 'غلط'];
          obj.correct = [Number(el('qCorrect').value.trim()) === 1 ? 1 : 0];
        } else if (type === 'fill') {
          obj.answers = el('qAnswers').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          if (!obj.answers.length) { UI.toast('اكتب إجابة واحدة على الأقل'); return; }
        } else if (type === 'match') {
          obj.pairs = el('qPairs').value.split('\n').map(function (s) { return s.split('|'); }).filter(function (p) { return p.length >= 2 && p[0].trim() && p[1].trim(); })
            .map(function (p) { return { l: p[0].trim(), r: p[1].trim() }; });
          if (obj.pairs.length < 2) { UI.toast('لازم زوجين على الأقل'); return; }
        } else if (type === 'order') {
          obj.items = el('qItems').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          if (obj.items.length < 3) { UI.toast('لازم 3 عناصر على الأقل'); return; }
        }
        Store.saveQuestion(obj); closeModal(); UI.toast('تم حفظ السؤال'); questionsTab();
      });

    function sync() {
      var t = el('qType').value;
      el('fOptions').style.display = (t === 'mcq' || t === 'multi') ? 'block' : 'none';
      el('fAnswers').style.display = (t === 'fill') ? 'block' : 'none';
      el('fPairs').style.display = (t === 'match') ? 'block' : 'none';
      el('fItems').style.display = (t === 'order') ? 'block' : 'none';
      el('qCorrect').parentElement.style.display = (t === 'fill' || t === 'match' || t === 'order') ? 'none' : 'block';
      if (t === 'tf') el('qCorrect').placeholder = '0 = صح ، 1 = غلط';
    }
    el('qType').addEventListener('change', sync);
    el('qUnit').addEventListener('change', function () { el('qLesson').innerHTML = optsLessons(el('qUnit').value); });
    sync();
  }

  /* ---------- استيراد وتصدير ---------- */
  function contentTab() {
    el('panel').innerHTML =
      '<h2>استيراد وتصدير المحتوى</h2>' +
      '<div class="cards grid-2" style="gap:14px">' +
      '<div class="card"><h3>تصدير</h3><p>نزّل نسخة JSON من كل المحتوى (الوحدات والدروس والأسئلة والإعدادات).</p>' +
      '<button class="btn btn-green btn-sm" id="exportBtn">تنزيل نسخة JSON</button></div>' +
      '<div class="card"><h3>استيراد</h3><p>اختار ملف JSON تم تصديره من المنصة (بيستبدل المحتوى الحالي).</p>' +
      '<input type="file" id="importFile" accept=".json" style="margin:8px 0"><br><button class="btn btn-ghost btn-sm" id="importBtn">استيراد الملف</button></div>' +
      '</div>' +
      '<div class="card" style="margin-top:14px"><h3>استعادة المحتوى الأصلي</h3><p>بيرجّع المحتوى المولَّد من كتاب الوزارة (23 درس و176 سؤال) ويمسح تعديلاتك.</p>' +
      '<button class="btn btn-ghost btn-sm" id="resetBtn" style="color:var(--bad)">استعادة المحتوى الأصلي</button></div>';
    el('exportBtn').addEventListener('click', function () {
      Store.download('samah-platform-content.json', Store.exportJSON());
      UI.toast('تم تنزيل النسخة');
    });
    el('importBtn').addEventListener('click', function () {
      var f = el('importFile').files[0];
      if (!f) { UI.toast('اختار ملف الأول'); return; }
      var r = new FileReader();
      r.onload = function () {
        try {
          Store.importJSON(r.result);
          UI.toast('تم استيراد المحتوى');
          unitsTab();
        } catch (e) { UI.toast('الملف مش صالح: ' + e.message); }
      };
      r.readAsText(f);
    });
    el('resetBtn').addEventListener('click', function () {
      if (!confirm('استعادة المحتوى الأصلي ومسح التعديلات؟')) return;
      Store.resetToSeed(); UI.toast('تمت الاستعادة'); unitsTab();
    });
  }

  /* ---------- النتائج ---------- */
  function resultsTab() {
    var rs = Store.results();
    var h = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2>نتائج الطلبة (' + rs.length + ')</h2>' +
      (rs.length ? '<button class="btn btn-ghost btn-sm" id="clearRes" style="color:var(--bad)">مسح كل النتائج</button>' : '') + '</div>';
    if (!rs.length) { h += '<p style="color:var(--muted)">مفيش نتائج محفوظة على الجهاز ده لسه.</p>'; }
    else {
      h += '<div style="overflow:auto"><table class="table"><thead><tr><th>التاريخ</th><th>الامتحان</th><th>النتيجة</th><th>صح/كل</th><th>المدة</th></tr></thead><tbody>' +
        rs.map(function (r) {
          return '<tr><td>' + UI.arDate(r.at) + '</td><td>' + E(r.title || '') + '</td><td><b>' + r.pct + '%</b></td><td>' +
            r.correct + ' / ' + r.total + '</td><td>' + Math.round((r.seconds || 0) / 60) + ' د</td></tr>';
        }).join('') + '</tbody></table></div>';
      var clear = el('clearRes');
      if (clear) clear.addEventListener('click', function () {
        if (!confirm('مسح كل النتائج؟')) return;
        Store.clearResults(); UI.toast('تم المسح'); resultsTab();
      });
    }
    el('panel').innerHTML = h;
  }

  /* ---------- مراجعة محتوى الصف الأول ---------- */
  function reviewTab() {
    var units = Store.allUnits().filter(function (u) { return u.grade === 'g1'; });
    var lessons = (Store.all().lessons || []).filter(function (l) { return l.grade === 'g1'; });
    var done = Store.reviewedLessons();
    var pct = lessons.length ? Math.round(lessons.filter(function (l) { return done.indexOf(l.id) !== -1; }).length / lessons.length * 100) : 0;
    var h = '<h2>مراجعة المحتوى — الصف الأول</h2>' +
      '<div class="expl" style="margin-bottom:14px"><b>ليه التبويب ده؟</b> محتوى القسم التدريبي (شرح + أسئلة) مكتوب من المنهج ومن معرفة عامة، ' +
      'فكل درس معلَّم إنه <b>محتاج مراجعة من المستر</b>. علّم الدرس لما تراجعه، والعلامة بتتحفظ على الجهاز ده.</div>' +
      '<div class="card" style="margin-bottom:16px"><b>التقدم:</b> ' + lessons.filter(function (l) { return done.indexOf(l.id) !== -1; }).length +
      ' من ' + lessons.length + ' درس (' + pct + '%)<div class="bar" style="margin-top:8px"><i class="' + (pct >= 80 ? 'ok' : (pct >= 50 ? 'warn' : 'bad')) + '" style="width:' + pct + '%"></i></div></div>';

    h += units.map(function (u) {
      var ls = Store.lessons(u.id);
      return '<div class="unit open" style="margin-top:14px"><div class="unit-head"><div class="unit-code">' + E(u.code) + '</div>' +
        '<div class="unit-title"><h3>' + E(u.title) + '</h3><span>' + E(u.titleEn || '') + '</span></div>' +
        '<div class="unit-count">' + ls.length + ' دروس</div></div>' +
        '<div class="unit-body"><table class="table"><thead><tr><th>الكود</th><th>الدرس</th><th>أسئلة</th><th>مراجعة</th><th></th></tr></thead><tbody>' +
        ls.map(function (l) {
          var ok = done.indexOf(l.id) !== -1;
          return '<tr><td>' + E(l.code) + '</td><td>' + E(l.title) + '</td><td>' + Store.questions(l.id).length + '</td>' +
            '<td>' + (ok ? '<span class="tag ok">اتراجع</span>' : '<span class="tag warn">محتاج مراجعة</span>') + '</td>' +
            '<td class="row-actions"><button class="btn btn-ghost btn-sm" data-rv="' + l.id + '">' + (ok ? 'شيل العلامة' : 'علّم كمراجَع') + '</button>' +
            '<a class="btn btn-ghost btn-sm" href="lesson.html?id=' + encodeURIComponent(l.id) + '">افتح</a></td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }).join('');

    h += '<div class="expl" style="margin-top:16px"><b>ملاحظة:</b> علامات المراجعة بتتحفظ على المتصفح ده بس. لو عايز تنقلها، اعمل تصدير من تبويب «استيراد وتصدير».</div>';
    el('panel').innerHTML = h;
    el('panel').querySelectorAll('[data-rv]').forEach(function (b) {
      b.addEventListener('click', function () { Store.toggleReviewed(b.dataset.rv); reviewTab(); });
    });
  }

  /* ---------- الإعدادات ---------- */
  function settingsTab() {
    var s = Store.settings();
    el('panel').innerHTML = '<h2>الإعدادات</h2><div class="form-grid">' +
      '<div class="field"><label>اسم المستر</label><input id="sName" value="' + E(s.teacherName) + '"></div>' +
      '<div class="field"><label>اللقب</label><input id="sTitle" value="' + E(s.teacherTitle) + '"></div>' +
      '<div class="field"><label>المدرسة</label><input id="sSchool" value="' + E(s.school) + '"></div>' +
      '<div class="field"><label>رقم الموبايل</label><input id="sPhone" dir="ltr" value="' + E(s.phone) + '"></div>' +
      '<div class="field"><label>واتساب (بكود الدولة)</label><input id="sWa" dir="ltr" value="' + E(s.whatsapp) + '"></div>' +
      '<div class="field"><label>تاريخ الامتحان</label><input type="date" id="sExam" value="' + E(s.examDate) + '"></div>' +
      '<div class="field"><label>مسار الصورة الشخصية</label><input id="sPhoto" dir="ltr" value="' + E(s.photo) + '"></div>' +
      '<div class="field"><label>كلمة سر لوحة التحكم</label><input id="sPw" value="' + E(s.adminPassword) + '"></div>' +
      '<div class="field full"><label>عنوان الهيرو</label><input id="sHero" value="' + E(s.heroTitle) + '"></div>' +
      '<div class="field full"><label>وصف الهيرو</label><textarea id="sHeroSub" rows="2">' + E(s.heroSub) + '</textarea></div>' +
      '</div><button class="btn btn-gold" id="saveSettings" style="margin-top:14px">حفظ الإعدادات</button>';
    el('saveSettings').addEventListener('click', function () {
      Store.saveSettings({
        teacherName: el('sName').value.trim(), teacherTitle: el('sTitle').value.trim(),
        school: el('sSchool').value.trim(), phone: el('sPhone').value.trim(), whatsapp: el('sWa').value.trim(),
        examDate: el('sExam').value, photo: el('sPhoto').value.trim(), adminPassword: el('sPw').value.trim(),
        heroTitle: el('sHero').value.trim(), heroSub: el('sHeroSub').value.trim()
      });
      UI.toast('تم حفظ الإعدادات'); UI.fillBrand();
    });
  }

  /* ---------- التشغيل ---------- */
  var TABS = { overview: overview, units: unitsTab, questions: function () { questionsTab(); }, review: reviewTab, content: contentTab, results: resultsTab, settings: settingsTab };

  function showTab(name) {
    el('panel').querySelectorAll && null;
    document.querySelectorAll('.dash-side button[data-tab]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === name);
    });
    (TABS[name] || overview)();
  }

  document.addEventListener('DOMContentLoaded', function () {
    Store.init(); UI.fillBrand();
    var ok = false;
    try { ok = sessionStorage.getItem('samah_admin') === '1'; } catch (e) {}
    if (ok) { el('gate').style.display = 'none'; el('dashWrap').style.display = 'block'; showTab('overview'); }

    el('pwBtn').addEventListener('click', function () {
      if (el('pwInput').value === Store.settings().adminPassword) {
        try { sessionStorage.setItem('samah_admin', '1'); } catch (e) {}
        el('gate').style.display = 'none'; el('dashWrap').style.display = 'block'; showTab('overview');
      } else { el('pwErr').style.display = 'block'; }
    });
    el('pwInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') el('pwBtn').click(); });
    el('logoutBtn').addEventListener('click', function () {
      try { sessionStorage.removeItem('samah_admin'); } catch (e) {}
      el('dashWrap').style.display = 'none'; el('gate').style.display = 'block';
    });
    document.querySelectorAll('.dash-side button[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { showTab(b.dataset.tab); });
    });
    el('modalCancel').addEventListener('click', closeModal);
    el('modalSave').addEventListener('click', function () { if (saveFn) saveFn(); });
    el('modal').addEventListener('click', function (e) { if (e.target === el('modal')) closeModal(); });
  });
})();
