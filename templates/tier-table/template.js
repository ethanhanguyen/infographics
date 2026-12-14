/* tier-table — dark tier-list board with graded rows of icon cells.
   Palette: slate. Uses window.esc / window.icon from the _base bundle.
   Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> accent span (base .acc = var(--a1)) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, '<span class="acc">$1</span>');
  }

  /* only literal hex colors pass into style="" */
  function safeColor(v) {
    var s = String(v || "");
    return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : "#3a3a2e";
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var out = [];

      /* board fills the square with ~3.7% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.037";

      if (h.title || h.subtitle || h.chip) {
        out.push('<header class="tt-head"><div class="tt-headmain">');
        if (h.title) out.push('<h1 class="tt-title" data-text>' + fmt(h.title) + "</h1>");
        if (h.subtitle) out.push('<p class="tt-sub mono" data-text>' + esc(h.subtitle) + "</p>");
        out.push("</div>");
        if (h.chip) out.push('<span class="tt-chip mono" data-text>' + esc(h.chip) + "</span>");
        out.push("</header>");
      }

      out.push('<div class="tt-board">');
      (content.tiers || []).forEach(function (t) {
        out.push('<div class="tt-row">' +
          '<div class="tt-grade" style="background:' + safeColor(t.color) + '">' +
          '<span class="tt-grade-l" data-text data-bleed data-overlap="ok">' + esc(t.grade || "") + "</span></div>" +
          '<div class="tt-cells">');
        (t.cells || []).forEach(function (cell) {
          out.push('<div class="tt-cell">' +
            (cell.icon ? window.icon(cell.icon) : "") +
            '<div class="tt-label" data-text>' + esc(cell.label) + "</div>" +
            (cell.mark ? '<span class="mk mk-' + esc(cell.mark) + '"></span>' : "") +
            (cell.checked ? '<span class="tt-ck">' + window.icon("check") + "</span>" : "") +
            "</div>");
        });
        out.push("</div></div>");
      });
      out.push("</div>");

      var f = content.footer;
      if (f && (f.left || f.right)) {
        out.push('<footer class="tt-foot">' +
          (f.left ? "<span data-text>" + esc(f.left) + "</span>" : "") +
          (f.right ? "<span data-text>" + esc(f.right) + "</span>" : "") +
          "</footer>");
      }

      root.innerHTML = out.join("");
    }
  };
})();
