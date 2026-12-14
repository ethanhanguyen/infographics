/* bento — mixed-size tile dashboard on a 3x4 grid (palette: cream).
   w:2 tiles span two columns, h:2 span two rows; dense flow closes holes.
   Uses window.esc / window.icon / window.VISUALS from the _base bundle.
   Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> accent span (base .acc = var(--a1)) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, '<span class="acc">$1</span>');
  }

  function tileHTML(t) {
    var draw = t.visual && window.VISUALS[t.visual.type];
    var cls = "tile" + (t.w === 2 ? " w2" : "") + (t.h === 2 ? " h2" : "");
    var s = '<div class="' + cls + '">';
    s += '<div class="tl-head"><h3 class="tl-title" data-text>' + esc(t.title || "") + "</h3>" +
      (t.tag ? '<span class="tl-tag" data-text>' + esc(t.tag) + "</span>" : "") +
      "</div>";
    if (t.big) {
      s += '<div class="tl-big" data-text>' + esc(t.big) + "</div>" +
        (t.bigSub ? '<div class="tl-bigsub" data-text>' + esc(t.bigSub) + "</div>" : "");
    }
    if (draw) s += '<div class="tl-viz" data-visual>' + draw(t.visual) + "</div>";
    if (t.foot) s += '<div class="tl-foot" data-text>' + esc(t.foot) + "</div>";
    return s + "</div>";
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var out = [];

      /* cream dashboard keeps ~4.4% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.044";

      out.push('<header class="hd"><div class="hd-main">');
      out.push('<h1 class="hd-title" data-text>' + fmt(h.title || "") + "</h1>");
      if (h.subtitle) out.push('<p class="hd-sub" data-text>' + esc(h.subtitle) + "</p>");
      out.push("</div>");
      if (h.chip) out.push('<span class="pill td hd-chip" data-text>' + esc(h.chip) + "</span>");
      out.push("</header>");

      out.push('<div class="tiles">');
      (content.tiles || []).forEach(function (t) { out.push(tileHTML(t)); });
      out.push("</div>");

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
