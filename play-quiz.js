/* 핼미 놀이터 공통 퀴즈 엔진 (helmi.kr) */
(function () {
  var G = window.GAME;
  var KEY = 'halmiPlay_' + G.id;
  var app = document.getElementById('app');
  var LETTERS = ['가', '나', '다'];

  var st = {};
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
  st.stars = st.stars || {}; st.cards = st.cards || {}; st.review = st.review || [];
  if (st.sound === undefined) st.sound = true;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  if (st.big) document.documentElement.classList.add('big');

  var all = [];
  G.subjects.forEach(function (s, si) {
    s.stages.forEach(function (g, gi) {
      g.items.forEach(function (it, ii) { it.id = si + '-' + gi + '-' + ii; it.si = si; it.gi = gi; all.push(it); });
    });
  });
  var byId = {}; all.forEach(function (i) { byId[i.id] = i; });

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function starHtml(n) { var h = ''; for (var i = 0; i < 3; i++) h += i < n ? '★' : '<span class="off">★</span>'; return '<span class="stars">' + h + '</span>'; }
  function subStars(si) { var n = 0, done = 0; G.subjects[si].stages.forEach(function (g, gi) { var v = st.stars[si + '-' + gi] || 0; n += v; if (v) done++; }); return { n: n, done: done }; }

  /* 소리 */
  var ac = null;
  function tone(freq, start, dur, type) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ac.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
      o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + start); o.stop(ac.currentTime + start + dur + 0.05);
    } catch (e) {}
  }
  function sndOk() { if (!st.sound) return; tone(784, 0, 0.25); tone(1047, 0.18, 0.4); }
  function sndNo() { if (!st.sound) return; tone(330, 0, 0.25, 'triangle'); tone(262, 0.2, 0.35, 'triangle'); }
  function sndWin() { if (!st.sound) return; [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.14, 0.3); }); }

  /* 읽어 주기 */
  var koVoice = null;
  function pickVoice() { try { var v = speechSynthesis.getVoices(); koVoice = v.filter(function (x) { return /ko/i.test(x.lang); })[0] || null; } catch (e) {} }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text) {
    if (!('speechSynthesis' in window)) { alert('이 기기에서는 읽어 주기가 되지 않습니다.'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 0.85; if (koVoice) u.voice = koVoice;
    speechSynthesis.speak(u);
  }
  function hush() { try { speechSynthesis.cancel(); } catch (e) {} }

  function topBar(backHtml) {
    return '<div class="bar">' + backHtml + '<span class="sp"></span>' +
      '<button class="pill" data-act="big">' + (st.big ? '글씨 보통' : '글씨 크게') + '</button>' +
      '<button class="pill" data-act="sound">' + (st.sound ? '소리 켜짐' : '소리 꺼짐') + '</button></div>';
  }
  function bindTop(redraw) {
    app.querySelectorAll('[data-act=big]').forEach(function (b) { b.onclick = function () { st.big = !st.big; document.documentElement.classList.toggle('big', st.big); save(); redraw(); }; });
    app.querySelectorAll('[data-act=sound]').forEach(function (b) { b.onclick = function () { st.sound = !st.sound; save(); redraw(); if (st.sound) sndOk(); }; });
  }

  /* 처음 화면 */
  function home() {
    hush(); window.scrollTo(0, 0);
    var h = topBar('<a class="pill" href="play.html">‹ 놀이터</a>');
    h += '<div class="board"><div class="mascot">핼미</div><h1>' + esc(G.title) + '</h1><p>' + esc(G.sub) + '</p></div>';
    var single = G.subjects.length === 1;
    if (single) {
      var s0 = G.subjects[0];
      h += '<div class="stages" style="margin-bottom:16px">';
      s0.stages.forEach(function (g, gi) {
        var v = st.stars['0-' + gi] || 0;
        h += '<button class="stage" style="--c:' + s0.color + '" data-st="' + gi + '"><span class="no">' + (gi + 1) + '</span><span><b>' + esc(g.name) + '</b>' + starHtml(v) + '</span><span class="play">' + (v ? '다시 ▶' : '시작 ▶') + '</span></button>';
      });
      h += '</div>';
    }
    if (!single) G.subjects.forEach(function (s, si) {
      var ss = subStars(si);
      h += '<button class="big-btn" style="--c:' + s.color + '" data-sub="' + si + '"><span class="ic">' + s.icon + '</span><span><b>' + esc(s.name) + '</b><small>' + ss.done + '/' + s.stages.length + '단계 · 별 ' + ss.n + '개</small></span><span class="go">▶</span></button>';
    });
    var nCards = Object.keys(st.cards).filter(function (k) { return byId[k]; }).length;
    var nRev = st.review.filter(function (k) { return byId[k]; }).length;
    h += '<div class="row2">' +
      '<button class="big-btn" style="--c:#e0a526" data-act="cards"><span class="ic">🃏</span><span><b>' + esc(G.cardName || '내 낱말 카드') + '</b><small>' + nCards + '/' + all.length + '장 모음</small></span></button>' +
      '<button class="big-btn" style="--c:#20a39e" data-act="review"><span class="ic">📦</span><span><b>복습 상자</b><small>' + (nRev ? nRev + '개 들어 있음' : '비어 있음') + '</small></span></button></div>';
    h += '<p class="note">시간 제한이 없습니다. 틀린 문제는 한 번 더 나옵니다.<br>기록은 이 기기에만 저장됩니다. 회원 가입이 필요 없습니다.</p>';
    app.innerHTML = h;
    bindTop(home);
    app.querySelectorAll('[data-sub]').forEach(function (b) { b.onclick = function () { subject(+b.dataset.sub); }; });
    app.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { play(G.subjects[0].stages[+b.dataset.st].items, { si: 0, gi: +b.dataset.st }); }; });
    app.querySelector('[data-act=cards]').onclick = cards;
    app.querySelector('[data-act=review]').onclick = review;
  }

  /* 단계 고르기 */
  function subject(si) {
    hush(); window.scrollTo(0, 0);
    var s = G.subjects[si], ss = subStars(si);
    var h = topBar('<button class="pill" data-act="home">‹ 처음 화면</button>');
    h += '<div class="stageHead" style="--c:' + s.color + '"><h2>' + s.icon + ' ' + esc(s.name) + '</h2><p>' + ss.done + '/' + s.stages.length + '단계 · 별 ' + ss.n + '/' + s.stages.length * 3 + '</p></div><div class="stages">';
    s.stages.forEach(function (g, gi) {
      var v = st.stars[si + '-' + gi] || 0;
      h += '<button class="stage" style="--c:' + s.color + '" data-st="' + gi + '"><span class="no">' + (gi + 1) + '</span><span><b>' + esc(g.name) + '</b>' + starHtml(v) + '</span><span class="play">' + (v ? '다시 ▶' : '시작 ▶') + '</span></button>';
    });
    h += '</div><p class="note">어느 단계부터 눌러도 됩니다. 한 단계는 ' + s.stages[0].items.length + '문제입니다.</p>';
    app.innerHTML = h;
    bindTop(function () { subject(si); });
    app.querySelector('[data-act=home]').onclick = home;
    app.querySelectorAll('[data-st]').forEach(function (b) { b.onclick = function () { play(G.subjects[si].stages[+b.dataset.st].items, { si: si, gi: +b.dataset.st }); }; });
  }

  /* 문제 만들기 */
  function makeQ(it) {
    var s = G.subjects[it.si];
    var types = it.type ? [it.type] : (s.types || ['mean']);
    var type = types[Math.floor(Math.random() * types.length)];
    if (type === 'blank' && !it.s) type = 'mean';
    var opts;
    if (it.opts) opts = it.opts.slice(0, 2);
    else {
      var pool = (s.pool === 'all' ? all : all.filter(function (x) { return x.si === it.si; }))
        .map(function (x) { return x.w; }).filter(function (w, i, a) { return w !== it.w && a.indexOf(w) === i; });
      opts = shuffle(pool).slice(0, 2);
    }
    var choices = shuffle([it.w].concat(opts));
    var tag, html, read;
    if (type === 'blank') {
      tag = it.book ? '『' + it.book + '』 빈칸 낱말은?' : '빈칸에 들어갈 말은?';
      html = esc(it.s).split('{}').join('<span class="blank">?</span>');
      read = (it.book ? it.book + ' 이야기입니다. ' : '') + it.s.split('{}').join('무엇');
    } else if (type === 'scene') {
      tag = '어떤 이야기일까요?';
      html = esc(it.m);
      read = '어떤 이야기의 한 장면일까요? ' + it.m;
    } else {
      tag = '뜻을 보고 맞혀 보세요';
      html = esc(it.m);
      read = '뜻을 보고 맞혀 보세요. ' + it.m;
    }
    read += ' ' + choices.map(function (c, i) { return LETTERS[i] + ', ' + c; }).join('. ') + '.';
    return { it: it, type: type, tag: tag, html: html, read: read, choices: choices };
  }

  /* 게임 진행 */
  function play(items, ctx) {
    var queue = shuffle(items), pos = 0, first = {}, requeued = {}, okFirst = 0;
    var s = G.subjects[ctx.si != null ? ctx.si : items[0].si];
    function back() { (ctx.review || G.subjects.length === 1) ? home() : subject(ctx.si); }
    function show() {
      hush(); window.scrollTo(0, 0);
      var it = queue[pos], q = makeQ(it), c = G.subjects[it.si].color;
      var h = '<div class="qtop"><button class="x" aria-label="그만하고 나가기" data-act="quit">✕</button><div class="prog"><i style="width:' + Math.round(pos / queue.length * 100) + '%"></i></div><span class="cnt">' + (pos + 1) + '/' + queue.length + '</span></div>';
      h += '<div class="qcard pop" style="--c:' + c + '"><div class="qtag"><span>' + esc(q.tag) + '</span><button class="speak" data-act="speak">🔊 읽어 주기</button></div>' +
        (it.img ? '<div class="pic photo"><img src="' + it.img + '" alt="" width="720" height="540"></div>' : '<div class="pic" aria-hidden="true">' + it.pic + '</div>') + '<div class="qtext">' + q.html + '</div></div>';
      h += '<div class="choices">' + q.choices.map(function (ch, i) { return '<button class="ch" data-i="' + i + '"><span class="k">' + LETTERS[i] + '</span><span>' + esc(ch) + '</span></button>'; }).join('') + '</div>';
      app.innerHTML = h;
      app.querySelector('[data-act=quit]').onclick = function () { if (confirm('그만하고 나갈까요?')) { hush(); back(); } };
      app.querySelector('[data-act=speak]').onclick = function () { say(q.read); };
      app.querySelectorAll('.ch').forEach(function (b) { b.onclick = function () { answer(q, +b.dataset.i); }; });
    }
    function answer(q, i) {
      hush();
      var it = q.it, right = q.choices[i] === it.w;
      app.querySelectorAll('.ch').forEach(function (b, k) {
        b.disabled = true;
        if (q.choices[k] === it.w) { b.classList.add('ok'); b.querySelector('.k').textContent = '✓'; }
        else if (k === i) { b.classList.add('no'); b.querySelector('.k').textContent = '✕'; }
        else b.classList.add('dim');
      });
      var isNew = false;
      if (right) {
        sndOk();
        if (!(it.id in first)) { first[it.id] = true; okFirst++; }
        if (!st.cards[it.id]) { st.cards[it.id] = 1; isNew = true; }
        st.review = st.review.filter(function (k) { return k !== it.id; });
      } else {
        sndNo();
        if (!(it.id in first)) first[it.id] = false;
        if (st.review.indexOf(it.id) < 0) st.review.push(it.id);
        if (!requeued[it.id]) { requeued[it.id] = 1; queue.push(it); }
      }
      save();
      var ex = it.s ? esc(it.s).split('{}').join('<mark>' + esc(it.w) + '</mark>') : '';
      var sh = document.createElement('div');
      sh.className = 'sheet' + (right ? '' : ' wrong');
      sh.innerHTML = '<div role="dialog" aria-live="polite"><h2>' + (right ? esc(G.okWord || '맞았습니다!') : '아깝습니다!') + '</h2>' +
        (right ? (isNew ? '<span class="badge">★ 새 카드를 모았습니다</span>' : '') : '<span class="badge">복습 상자에 넣어 두었습니다</span>') +
        '<div class="w">' + (right ? '' : '정답은 ') + esc(it.w) + (it.book ? ' <small style="font-size:.8em;color:#56607a">『' + esc(it.book) + '』</small>' : '') + '</div>' +
        (q.type === 'scene' ? (it.x ? '<div class="m">' + esc(it.x) + '</div>' : '') : '<div class="m">' + esc(it.book && q.type === 'blank' ? it.x || it.m : it.m) + '</div>') +
        (ex && q.type !== 'scene' ? '<div class="ex">' + ex + '</div>' : '') +
        '<button class="next">' + (right ? '다음 문제' : '알겠습니다, 다음') + '</button></div>';
      document.body.appendChild(sh);
      var nb = sh.querySelector('.next'); nb.focus();
      nb.onclick = function () { sh.remove(); pos++; if (pos < queue.length) show(); else finish(); };
    }
    function finish() {
      hush(); window.scrollTo(0, 0);
      var n = items.length, c = s.color, stars = okFirst >= n ? 3 : okFirst >= n - 1 ? 2 : 1;
      var h = topBar('<button class="pill" data-act="home">‹ 처음 화면</button>');
      if (ctx.review) {
        sndWin();
        h += '<div class="result pop" style="--c:#20a39e"><div class="bigstars">✓</div><h2>복습을 마쳤습니다</h2><p>' + n + '문제 중 ' + okFirst + '개를 한 번에 맞혔습니다.<br>복습 상자에 ' + st.review.filter(function (k) { return byId[k]; }).length + '개 남았습니다.</p>' +
          '<button class="next" data-act="again">복습 한 번 더</button><button class="btn2" data-act="home2">처음 화면으로</button></div>';
      } else {
        var key = ctx.si + '-' + ctx.gi; st.stars[key] = Math.max(st.stars[key] || 0, stars); save(); sndWin();
        var msg = stars === 3 ? '모두 한 번에 맞혔습니다. 훌륭합니다!' : stars === 2 ? '거의 다 맞혔습니다. 잘하셨습니다!' : '끝까지 해내셨습니다. 한 번 더 하면 별이 늘어납니다.';
        var hasNext = ctx.gi + 1 < G.subjects[ctx.si].stages.length;
        h += '<div class="result pop" style="--c:' + c + '"><div class="bigstars">' + starHtml(stars).replace('class="stars"', '') + '</div><h2>' + (ctx.gi + 1) + '단계 끝!</h2><p>' + n + '문제 중 ' + okFirst + '개를 한 번에 맞혔습니다.<br>' + msg + '</p>' +
          (hasNext ? '<button class="next" data-act="next">다음 단계로 ▶</button>' : '') +
          '<button class="btn2" data-act="again">이 단계 다시 하기</button><button class="btn2" data-act="list">단계 고르기</button></div>';
      }
      app.innerHTML = h;
      bindTop(finish);
      app.querySelector('[data-act=home]').onclick = home;
      var b;
      if ((b = app.querySelector('[data-act=home2]'))) b.onclick = home;
      if ((b = app.querySelector('[data-act=list]'))) b.onclick = back;
      if ((b = app.querySelector('[data-act=next]'))) b.onclick = function () { play(G.subjects[ctx.si].stages[ctx.gi + 1].items, { si: ctx.si, gi: ctx.gi + 1 }); };
      if ((b = app.querySelector('[data-act=again]'))) b.onclick = function () { ctx.review ? review() : play(items, ctx); };
    }
    show();
  }

  /* 낱말 카드 */
  function cards() {
    hush(); window.scrollTo(0, 0);
    var h = topBar('<button class="pill" data-act="home">‹ 처음 화면</button>');
    h += '<div class="stageHead"><h2>' + esc(G.cardName || '내 낱말 카드') + '</h2><p>맞힌 문제는 카드로 모입니다. 카드를 누르면 뜻을 읽어 드립니다.</p></div>';
    G.subjects.forEach(function (s, si) {
      h += '<h3 class="secH">' + s.icon + ' ' + esc(s.name) + '</h3><div class="cards">';
      all.filter(function (x) { return x.si === si; }).forEach(function (x) {
        h += st.cards[x.id]
          ? '<button class="cardT" style="--c:' + s.color + '" data-id="' + x.id + '">' + (x.img ? '<img class="th" src="' + x.img + '" alt="" loading="lazy">' : '<div class="p">' + x.pic + '</div>') + '<b>' + esc(x.w) + '</b></button>'
          : '<div class="cardT lock"><div class="p">?</div><b>아직</b></div>';
      });
      h += '</div>';
    });
    app.innerHTML = h;
    bindTop(cards);
    app.querySelector('[data-act=home]').onclick = home;
    app.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { var x = byId[b.dataset.id]; say(x.w + '. ' + (x.x || x.m)); }; });
  }

  /* 복습 상자 */
  function review() {
    var ids = st.review.filter(function (k) { return byId[k]; });
    if (!ids.length) {
      hush(); window.scrollTo(0, 0);
      app.innerHTML = topBar('<button class="pill" data-act="home">‹ 처음 화면</button>') + '<div class="empty">복습 상자가 비어 있습니다.<br>틀린 문제가 생기면 여기에 모입니다.</div>';
      bindTop(review); app.querySelector('[data-act=home]').onclick = home; return;
    }
    play(shuffle(ids).slice(0, 5).map(function (k) { return byId[k]; }), { review: true });
  }

  home();
})();
