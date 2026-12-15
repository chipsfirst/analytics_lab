// Поиск по контенту: индекс строится из глав и вопросов тестов.
// Модуль не трогает DOM, поэтому его можно проверять из node.

(function () {
  "use strict";

  function strip(html) {
    return String(html)
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z]+;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalize(s) {
    return String(s).toLowerCase().replace(/ё/g, "е").replace(/[–—]/g, "-");
  }

  var ALIASES = {
    "p-value": ["p-значение", "pvalue", "p значение"],
    "p-значение": ["p-value", "pvalue", "p значение"],
    "pvalue": ["p-value", "p-значение"],
    "a/b": ["ab", "эксперимент", "сплит"],
    "ab": ["a/b", "эксперимент"],
    "retention": ["удержание"],
    "удержание": ["retention"],
    "churn": ["отток"],
    "отток": ["churn"],
    "ltv": ["пожизненная ценность"],
    "cac": ["стоимость привлечения"],
    "roas": ["окупаемость рекламы"],
    "mde": ["минимальный детектируемый эффект"],
    "srm": ["несогласованность долей"],
    "join": ["соединение"],
    "window": ["оконные"],
    "оконные": ["window"],
    "байес": ["bayes", "байесовский"],
    "bayes": ["байес"],
    "регрессия": ["regression"],
    "regression": ["регрессия"],
    "корреляция": ["correlation"],
    "correlation": ["корреляция"],
    "дисперсия": ["variance"],
    "variance": ["дисперсия"],
    "выборка": ["sample", "sampling"],
    "sample": ["выборка"],
    "конверсия": ["conversion"],
    "conversion": ["конверсия"],
    "мощность": ["power"],
    "power": ["мощность"],
    "кластеризация": ["clustering"],
    "clustering": ["кластеризация"]
  };

  function snippet(text, words) {
    var low = normalize(text), pos = -1;
    for (var i = 0; i < words.length; i++) {
      pos = low.indexOf(words[i]);
      if (pos >= 0) break;
    }
    if (pos < 0) return text.slice(0, 150) + (text.length > 150 ? "…" : "");
    var start = Math.max(0, pos - 55);
    return (start > 0 ? "…" : "") + text.slice(start, start + 170).trim() + (start + 170 < text.length ? "…" : "");
  }

  function decodeQuery(q) {
    if (!q) return { text: "", bad: false };
    try { return { text: decodeURIComponent(q), bad: false }; }
    catch (e) { return { text: q, bad: true }; }
  }

  window.SEARCH = {
    decode: decodeQuery,
    index: function (topics) {
      var out = [];
      Object.keys(topics).forEach(function (id) {
        var t = topics[id];
        t.chapters.forEach(function (c, i) {
          out.push({
            topic: id, topicTitle: t.title, kind: "Глава", title: c.title,
            text: strip(c.html), href: "#/theory/" + id + "/" + i
          });
        });
        t.quiz.forEach(function (q) {
          out.push({
            topic: id, topicTitle: t.title, kind: "Вопрос", title: q.q,
            text: strip(q.options.join(" ")) + " " + strip(q.explain), href: "#/quiz/" + id
          });
        });
      });
      (window.GLOSSARY || []).forEach(function (g) {
        out.push({
          topic: "glossary", topicTitle: "Словарь", kind: "Термин", title: g.term,
          text: strip(g.def) + " " + strip((g.aliases || []).join(" ")), href: "#/glossary/" + g.id
        });
      });
      return out;
    },

    find: function (index, query) {
      var q = normalize(query).trim();
      if (q.length < 2) return [];
      var words = q.split(/\s+/).filter(Boolean);
      var snippetWords = [];
      words.forEach(function (w) {
        snippetWords.push(w);
        (ALIASES[w] || []).forEach(function (a) { if (snippetWords.indexOf(a) < 0) snippetWords.push(a); });
      });
      var res = [];

      index.forEach(function (e) {
        var title = normalize(e.title), text = normalize(e.text);
        var score = 0;
        for (var i = 0; i < words.length; i++) {
          var variants = [words[i]].concat(ALIASES[words[i]] || []);
          var inTitle = false, inText = false;
          for (var j = 0; j < variants.length; j++) {
            if (title.indexOf(variants[j]) >= 0) inTitle = true;
            if (text.indexOf(variants[j]) >= 0) inText = true;
          }
          if (!inTitle && !inText) return;
          score += (inTitle ? 5 : 0) + (inText ? 1 : 0);
        }
        res.push({ entry: e, score: score, snippet: snippet(e.text, snippetWords) });
      });

      res.sort(function (a, b) { return b.score - a.score; });
      return res.slice(0, 12);
    }
  };
})();
