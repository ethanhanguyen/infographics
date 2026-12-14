/* technique-cards — dense tinted reference panels with 108px diagrams.
   Palette: paper. Cards inherit their section tone as background tint.
   Uses window.esc / window.icon / window.VISUALS from the _base bundle.
   Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> highlighted mark (yellow tint of paper) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, "<mark>$1</mark>");
  }

  var LEGEND_ICON = { 2: "flame", 3: "snowflake" };

  function cardHTML(card, toneN) {
    var draw = card.visual && window.VISUALS[card.visual.type];
    var s = '<article class="tc-card" style="background:color-mix(in srgb, var(--a' + toneN + ") 20%, #ffffff)\"" +
      (draw ? "" : ' data-visual="none"') + ">";
    s += '<div class="tc-headrow"><h3 class="tc-name" data-text>' + esc(card.title || "") + "</h3>";
    if (card.chip) s += '<span class="tc-chiplet" data-text>' + esc(card.chip) + "</span>";
    s += "</div>";
    if (draw) s += '<div class="tc-viz" data-visual>' + draw(card.visual) + "</div>";
    if (card.caption) s += '<p class="tc-cap" data-text>' + esc(card.caption) + "</p>";
    return s + "</article>";
  }

  /* Shrink any visual that does not fit its 108px strip. Web fonts may land
     after first layout, so re-run once fonts are ready (idempotent: transform
     does not affect scrollWidth/scrollHeight). */
  function fitVisuals(scope) {
    scope.querySelectorAll(".tc-viz").forEach(function (wrap) {
      var v = wrap.firstElementChild;
      if (!v) return;
      var sw = v.scrollWidth, sh = v.scrollHeight;
      var cw = wrap.clientWidth, ch = wrap.clientHeight;
      if (!sw || !sh || !cw || !ch) return;
      var k = Math.min(1, cw / sw, ch / sh);
      if (k < 1) {
        v.style.transform = "scale(" + k.toFixed(3) + ")";
        v.style.transformOrigin = "center center";
      } else {
        v.style.transform = "";
      }
    });
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var out = [];

      /* dense reference-board look keeps ~3.1% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.031";

      out.push('<header class="tc-head"><div class="tc-headmain">');
      out.push('<h1 class="tc-title" data-text>' + fmt(h.title || "") + "</h1>");
      if (h.legend && h.legend.length) {
        out.push('<div class="tc-legend">' + h.legend.map(function (it) {
          var name = LEGEND_ICON[it.tone] || "";
          var col = "color-mix(in srgb, var(--a" + (it.tone || 1) + ") 45%, var(--ink))";
          return '<span class="lg">' +
            (name ? '<span class="lg-ic" style="color:' + col + '">' + window.icon(name) + "</span>" : "") +
            '<span class="lg-t" data-text>' + esc(it.label) + "</span></span>";
        }).join("") + "</div>");
      }
      out.push("</div>");
      if (h.chip) out.push('<span class="pill td tc-chip" data-text>' + esc(h.chip) + "</span>");
      out.push("</header>");

      out.push('<div class="tc-grid">');
      (content.sections || []).forEach(function (sec) {
        (sec.cards || []).forEach(function (card) { out.push(cardHTML(card, sec.tone || 1)); });
      });
      out.push("</div>");

      var f = content.footer;
      if (f && (f.left || f.right)) {
        out.push('<footer class="tc-foot">' +
          (f.left ? "<span data-text>" + esc(f.left) + "</span>" : "") +
          (f.right ? "<span data-text>" + esc(f.right) + "</span>" : "") +
          "</footer>");
      }

      root.innerHTML = out.join("");
      fitVisuals(root);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { fitVisuals(root); });
      }
    }
  };
})();
