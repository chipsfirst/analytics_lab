// Главная страница.
(function () {
  "use strict";
  var LAB = window.LAB;
  function esc(s) { return LAB && LAB.esc ? LAB.esc(s) : String(s); }
  function topicIds() { var order = window.TOPIC_ORDER || Object.keys(window.TOPICS); return order.filter(function (id) { return !!window.TOPICS[id]; }).concat(Object.keys(window.TOPICS).filter(function (id) { return order.indexOf(id) < 0; })); }
  function resumeTarget() {
    var ids = topicIds(), all = [], l = window.PROGRESS.last(), lastIdx = -1;
    ids.forEach(function (id) {
      window.TOPICS[id].chapters.forEach(function (c, i) {
        if (l && l.id === id && Number(l.i) === i) lastIdx = all.length;
        all.push({ id: id, i: i });
      });
    });
    if (lastIdx >= 0 && !window.PROGRESS.isRead(all[lastIdx].id, all[lastIdx].i)) {
      return { id: all[lastIdx].id, i: all[lastIdx].i, allRead: false };
    }
    var start = lastIdx >= 0 ? lastIdx + 1 : 0;
    for (var k = 0; k < all.length; k++) {
      var x = all[(start + k) % all.length];
      if (!window.PROGRESS.isRead(x.id, x.i)) {
        return { id: x.id, i: x.i, allRead: false };
      }
    }
    if (all.length) return { id: all[0].id, i: all[0].i, allRead: true };
    return { id: "analytics", i: 0, allRead: false };
  }

  function continueHref() {
    var r = resumeTarget();
    return "#/theory/" + r.id + "/" + r.i;
  }

  function progressBlock() {
    var s = window.PROGRESS.summary(window.TOPICS);
    var m = window.PROGRESS.miniStats();
    if (!s.chapters && !s.quizTotal && !m.total) return "";
    return '<div class="card progress-card">' +
      '<div class="stats">' +
      '<div class="stat"><div class="k">глав прочитано</div><div class="v">' + s.chapters + " / " + s.totalChapters + "</div></div>" +
      '<div class="stat"><div class="k">лучшие ответы в тестах</div><div class="v">' +
        s.quizBest + " / " + s.quizTotal + "</div></div>" +
      (m.total ? '<div class="stat"><div class="k">мини-тесты</div><div class="v">' + m.correct + " / " + m.total + "</div></div>" : "") +
      (window.ACHIEVEMENTS && window.ACHIEVEMENTS.count() ? '<div class="stat"><div class="k">достижения</div><div class="v">' + window.ACHIEVEMENTS.count() + " / " + window.ACHIEVEMENTS.total() + "</div></div>" : "") +
      "</div>" +
      '<div class="btn-row"><a class="btn" href="' + continueHref() + '">' +
        (resumeTarget().allRead ? "Повторить" : "Продолжить") + "</a>" +
      (window.PROGRESS.dueReviews().length ? '<a class="btn" href="#/review">Повторить ошибки (' +
        window.PROGRESS.dueReviews().length + ")</a>" : "") +
      '<button class="btn" id="exportProgress">Экспорт прогресса</button>' +
      '<button class="btn" id="importProgress">Импорт</button>' +
      '<input type="file" id="importFile" accept=".json,application/json" hidden>' +
      '<button class="btn" id="resetProgress">Сбросить прогресс</button></div></div>';
  }

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function isFresh() {
    if (!window.PROGRESS) return true;
    var s = window.PROGRESS.summary(window.TOPICS);
    var m = window.PROGRESS.miniStats();
    return !s.chapters && !s.quizTotal && !(m && m.total);
  }

  function nextStepBlock() {
    if (!window.LEARNING) return "";
    if (isFresh()) {
      return '<section class="learning-next card"><p class="meta">Старт</p>' +
        '<h2>Начать с нуля · 15 минут</h2>' +
        '<p>Короткая глава → одна задача → разбор. Без выбора из 254 глав.</p>' +
        '<a class="btn primary" href="#/start">Начать с нуля · 15 минут &rarr;</a></section>';
    }
    var n = window.LEARNING.nextStep();
    return '<section class="learning-next card"><p class="meta">' + esc(n.kind) + "</p>" +
      "<h2>" + esc(n.title) + "</h2><p>" + esc(n.text) + "</p>" +
      '<p class="meta">' + esc(n.why) + "</p>" +
      '<a class="btn primary" href="' + n.href + '">' + esc(n.cta) + " &rarr;</a></section>";
  }

  function roadmapBlock() {
    var steps = [
      ["01", "Введение", "Что такое аналитика и чем занимается аналитик", "#/theory/analytics/0"],
      ["02", "Основы", "Метрики, продукт и типы данных", "#/theory/analytics/1"],
      ["03", "SQL", "Запросы, срезы и проверка данных", "#/theory/sql/1"],
      ["04", "Python и pandas", "Очистка, расчёты и таблицы", "#/theory/python/0"],
      ["05", "Эксперименты", "A/B, причинность и решения", "#/theory/causal/0"],
      ["06", "Портфолио", "dbt, BI и защита проекта", "#/dbt-project"]
    ];
    return '<section class="roadmap" aria-labelledby="roadmapTitle">' +
      '<div class="roadmap-head"><div><h2 id="roadmapTitle">С чего начать</h2>' +
      '<p class="meta">Шесть шагов от введения до проекта в портфолио. Ветки — в маршрутах.</p></div>' +
      '<a class="btn" href="#/path">Все маршруты</a></div>' +
      '<div class="roadmap-grid">' + steps.map(function (s) {
        return '<a class="roadmap-step" href="' + s[3] + '"><span class="roadmap-num">' + s[0] +
          "</span><b>" + esc(s[1]) + "</b><small>" + esc(s[2]) + "</small></a>";
      }).join("") + "</div>" +
      '<p class="roadmap-next">Дальше можно углубиться в <a href="#/theory/bi/0">BI</a>, ' +
      '<a href="#/theory/causal/5">причинность</a> или <a href="#/theory/production/0">аналитику в проде</a>.</p></section>';
  }

  function home() {
    var topicCount = Object.keys(window.TOPICS).length;
    var chapterCount = Object.keys(window.TOPICS).reduce(function (n, id) {
      return n + window.TOPICS[id].chapters.length;
    }, 0);
    return '<div class="hero">' +
      "<h1>Лаборатория аналитики</h1>" +
      '<p class="lead">Практикум по аналитике данных: статистика, SQL, Python, BI и эксперименты.<br>' +
      "Короткая теория, тесты и тренажёры. Прогресс хранится в браузере.</p>" +
      nextStepBlock() +
      '<div class="home-actions">' +
      '<a class="home-action" href="#/textbook"><b>Учебник</b><span>Все разделы и главы</span></a>' +
      '<a class="home-action" href="#/path"><b>Маршрут обучения</b><span>Семь треков под цель</span></a>' +
      '<a class="home-action" href="#/trainer"><b>Тренажёры</b><span>Задачи с автопроверкой</span></a>' +
      "</div>" +
      '<p class="meta home-meta">' + topicCount + " " + plural(topicCount, "раздел", "раздела", "разделов") + " · " +
        chapterCount + " " + plural(chapterCount, "глава", "главы", "глав") +
        ' · <a href="#/textbook">Все разделы</a> · <a href="#/tools">Инструменты</a></p>' +
      roadmapBlock() +
      "</div>";
  }

  function startState() {
    var read = !!(window.PROGRESS && window.PROGRESS.isRead && window.PROGRESS.isRead("analytics", 0));
    var trained = false;
    if (window.LEARNING && window.LEARNING.recent) {
      trained = window.LEARNING.recent(80).some(function (e) {
        return e && e.type === "trainer" && e.topic === "analytics";
      });
    }
    return { read: read, trained: trained };
  }

  function start() {
    var first = window.TOPICS && window.TOPICS.analytics && window.TOPICS.analytics.chapters[0];
    var firstTitle = first ? first.title : "Что такое аналитика";
    var state = startState();
    var complete = state.read && state.trained;
    return '<p><a href="#/">← На главную</a></p>' +
      '<div class="hero"><h1>Начать с нуля · 15 минут</h1>' +
      '<p class="lead">Короткий маршрут для первого знакомства: одна глава, одна задача и разбор. Без выбора из 254 глав.</p></div>' +
      '<div class="grid">' +
      '<section class="card"><p class="meta">' + (state.read ? "Готово" : "5 минут") + '</p><h2>1. Короткая глава</h2>' +
      '<p>Прочитайте одну главу: «' + esc(firstTitle) + '». Главное — понять, чем аналитик отличается от «калькулятора».</p>' +
      '<a class="btn' + (state.read ? "" : " primary") + '" href="#/theory/analytics/0">' +
      (state.read ? "Открыть ещё раз" : "Открыть главу") + '</a></section>' +
      '<section class="card"><p class="meta">' + (state.trained ? "Готово" : "10 минут") + '</p><h2>2. Одна задача и разбор</h2>' +
      '<p>Решите одну задачу в тренажёре. После проверки откроется решение — это и есть разбор.</p>' +
      '<a class="btn' + (state.trained ? "" : " primary") + '" href="#/trainer/analytics">' +
      (state.trained ? "Решить ещё одну" : "Решить задачу") + '</a></section>' +
      '</div>' +
      (complete ? '<div class="card"><p class="verdict ok" role="status">Первый шаг сделан</p>' +
        '<h2>Что дальше</h2><p>Вы прочитали вводную главу и решили задачу. Теперь можно выбрать маршрут или продолжить учебник.</p>' +
        '<div class="btn-row"><a class="btn primary" href="#/path">Выбрать маршрут</a>' +
        '<a class="btn" href="#/textbook">Открыть учебник</a></div></div>' : '') +
      '<div class="note"><b>Что дальше</b>Если зашло, откройте <a href="#/path">маршрут обучения</a> или <a href="#/textbook">учебник</a>. Прогресс сохраняется в браузере.</div>';
  }

  window.HOME_PAGE = { page: home, start: start };
})();
