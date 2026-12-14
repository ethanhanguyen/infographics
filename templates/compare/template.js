/* compare — versus board (palette: paper).
   Two mirrored point columns around a center rule with a rotated VS badge,
   closed by a full-width verdict band. Uses window.esc / window.icon from
   the _base bundle. Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> accent span (base .acc = var(--a1)) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, '<span class="acc">$1</span>');
  }

  function sideHTML(side, d) {
    var tone = d.tone || 1;
    var s = '<div class="vs-col ' + side + '">';
    s += '<div class="vs-name t' + tone + '" data-text>' + esc(d.name || "") + "</div>";
    s += '<div class="vs-pts">';
    (d.points || []).forEach(function (p) {
      s += '<div class="vs-pt">' +
        '<span class="vs-l" data-text>' + esc(p.label || "") + "</span>" +
        (p.note ? '<span class="vs-n" data-text>' + esc(p.note) + "</span>" : "") +
        "</div>";
    });
    s += "</div></div>";
    return s;
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var vs = content.versus || {};
      var out = [];

      /* paper board keeps ~4.1% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.041";

      out.push('<header class="hd"><div class="hd-main">');
      out.push('<h1 class="hd-title" data-text>' + fmt(h.title || "") + "</h1>");
      if (h.subtitle) out.push('<p class="hd-sub" data-text>' + esc(h.subtitle) + "</p>");
      out.push("</div></header>");

      out.push('<div class="vs-board">');
      out.push(sideHTML("left", vs.left || {}));
      out.push('<div class="vs-rule"><span class="vs-badge" data-overlap="ok" data-text>VS</span></div>');
      out.push(sideHTML("right", vs.right || {}));
      out.push("</div>");

      if (vs.verdict) {
        out.push('<div class="vs-verdict"><span class="vs-check">' + window.icon("check") + "</span>" +
          '<span class="vs-verdict-t" data-text>' + esc(vs.verdict) + "</span></div>");
      }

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
