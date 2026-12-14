/* roadmap — phased timeline slide (palette: slate, 1920x1080 landscape).
   Header, full-width milestone timeline (phases as items), then one light
   phase card per column. Uses window.esc / window.icon / window.VISUALS
   from the _base bundle. Plain browser JS: no modules, no fetch, no network. */
(function () {
  "use strict";
  var esc = window.esc;

  /* "[[text]]" inside titles -> accent span (base .acc = var(--a1)) */
  function fmt(s) {
    return esc(s).replace(/\[\[([\s\S]+?)\]\]/g, '<span class="acc">$1</span>');
  }

  window.TPL = {
    render: function (root, content) {
      var h = content.header || {};
      var phases = content.phases || [];
      var out = [];

      /* landscape slide keeps ~2.9% side margins (reference); declare the waiver */
      root.dataset.marginRatio = "0.029";

      out.push('<header class="rm-head"><div class="rm-headmain">');
      out.push('<h1 class="rm-title" data-text>' + fmt(h.title || "") + "</h1>");
      if (h.subtitle) out.push('<p class="rm-sub" data-text>' + esc(h.subtitle) + "</p>");
      out.push("</div>");
      if (h.chip) out.push('<span class="pill rm-chip" data-text>' + esc(h.chip) + "</span>");
      out.push("</header>");

      /* the phases double as timeline milestones */
      out.push('<div class="rm-tl" data-visual>' +
        window.VISUALS.timeline({
          items: phases.map(function (p) {
            return { label: p.label, date: p.date, tone: p.tone };
          }),
        }) +
        "</div>");

      out.push('<div class="rm-cols">');
      phases.forEach(function (p, i) {
        var num = (i + 1 < 10 ? "0" : "") + (i + 1);
        var s = '<div class="ph-col t' + (p.tone || 1) + '">';
        s += '<h3 class="ph-label" data-text>' + esc(p.label || "") + "</h3>";
        if (p.date) s += '<div class="ph-date" data-text>' + esc(p.date) + "</div>";
        s += '<div class="ph-items">';
        (p.items || []).forEach(function (it) {
          s += '<div class="ph-item">' + (it.icon ? window.icon(it.icon) : "") +
            '<span class="ph-item-l" data-text>' + esc(it.label || "") + "</span></div>";
        });
        s += "</div>";
        s += '<div class="ph-idx" data-text>' + num + "</div>";
        s += "</div>";
        out.push(s);
      });
      out.push("</div>");

      var f = content.footer;
      if (f && (f.left || f.right)) {
        out.push('<footer class="rm-foot">' +
          (f.left ? "<span data-text>" + esc(f.left) + "</span>" : "") +
          (f.right ? "<span data-text>" + esc(f.right) + "</span>" : "") +
          "</footer>");
      }

      root.innerHTML = out.join("");
    }
  };
})();
