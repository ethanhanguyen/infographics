/* concept-grid — sectioned 3-column concept cards with small diagrams.
   Palette: cream (default). Uses window.esc / window.icon / window.VISUALS
   from the _base bundle. Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> accent span (base .acc = var(--a1)) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, '<span class="acc">$1</span>');
  }

  function cardHTML(card, sec) {
    var accent = "var(--a" + (sec.tone || 1) + ")";
    var draw = card.visual && window.VISUALS[card.visual.type];
    var s = '<article class="card"' + (draw ? "" : ' data-visual="none"') + ">";
    s += '<div class="c-head"><h3 class="c-name" data-text>' + esc(card.title || "") + "</h3>";
    if (card.num) s += '<span class="c-num mono" data-text>' + esc(card.num) + "</span>";
    s += "</div>";
    if (card.tag) {
      s += '<div class="c-tag mono" data-text style="color:var(--a' + (sec.tone || 1) +
        '-text, ' + accent + ')">' + esc(card.tag) + "</div>";
    }
    if (draw) s += '<div class="c-viz" data-visual>' + draw(card.visual) + "</div>";
    s += '<div class="c-foot">' +
      (card.foot ? '<span class="c-foot-l" data-text>• ' + esc(card.foot) + "</span>" : "<span></span>") +
      '<span class="c-arr">' + window.icon("arrowup") + "</span>" +
      "</div>";
    return s + "</article>";
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var out = [];

      /* cream look keeps ~4.4% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.044";

      out.push('<header class="hd"><div class="hd-main">');
      out.push('<h1 class="hd-title" data-text>' + fmt(h.title || "") + "</h1>");
      if (h.subtitle) out.push('<p class="hd-sub mono" data-text>' + esc(h.subtitle) + "</p>");
      out.push("</div>");
      if (h.chip) out.push('<span class="pill td hd-chip" data-text>' + esc(h.chip) + "</span>");
      out.push("</header>");

      (content.sections || []).forEach(function (sec) {
        out.push('<section class="sec">');
        if (sec.label) {
          out.push('<div class="sec-head">' +
            '<span class="dot" style="background:var(--a' + (sec.tone || 1) + ')"></span>' +
            '<span class="sec-label" data-text>' + esc(sec.label) + "</span>" +
            (sec.kicker ? '<span class="sec-kick mono" data-text>· ' + esc(sec.kicker) + "</span>" : "") +
            "</div>");
        }
        out.push('<div class="cards">');
        (sec.cards || []).forEach(function (card) { out.push(cardHTML(card, sec)); });
        out.push("</div></section>");
      });

      var f = content.footer;
      if (f && (f.left || f.right)) {
        out.push('<footer class="ft">' +
          (f.left ? "<span data-text>" + esc(f.left) + "</span>" : "") +
          (f.right ? "<span data-text>" + esc(f.right) + "</span>" : "") +
          "</footer>");
      }

      root.innerHTML = out.join("");
    }
  };
})();
