/* visuals.mjs — visual-block renderers shared by all templates.
   window.VISUALS[type](v) -> HTML string. v = visual object from content.json.
   Types: stack | scatter | flow | hub | loop | bars | dots | compare | iconrow */

(function () {
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const tone = (t) => (t ? " t" + t : "");

  const V = {};

  /* stack: {items:[{label, tone}], note?} */
  V.stack = (v) => {
    const items = (v.items || []).map((it) => {
      const l = typeof it === "string" ? it : it.label;
      const t = typeof it === "string" ? "" : it.tone;
      return `<div class="pill${tone(t || v.tone)}" data-text>${esc(l)}</div>`;
    }).join("");
    return `<div class="v-stack">${items}${v.note ? `<div class="v-note" data-text>${esc(v.note)}</div>` : ""}</div>`;
  };

  /* scatter: {groups:[{tone, points:[[x,y],...], label?, core?}], labels? implicit} */
  V.scatter = (v) => {
    const blobs = (v.groups || []).map((g) =>
      `<div class="v-blob" style="background:var(--a${g.tone || 1});left:${g.cx ?? 30}%;top:${g.cy ?? 40}%;width:${g.r ?? 46}%;aspect-ratio:1;transform:translate(-50%,-50%)"></div>`
    ).join("");
    const pts = (v.groups || []).flatMap((g) =>
      (g.points || []).map(([x, y, core]) =>
        `<div class="v-pt${core ? " core" : ""}" style="background:var(--a${g.tone || 1});left:${x}%;top:${y}%"></div>`)
    ).join("");
    const lbls = (v.labels || []).map((l) =>
      `<div class="v-lbl" data-text style="left:${l.x}%;top:${l.y}%">${esc(l.text)}</div>`).join("");
    return `<div class="v-scatter">${blobs}${pts}${lbls}</div>`;
  };

  /* flow: {dir:"row"|"col", nodes:[{label, shape:"rect|pill|dark|a1|a2"}]} */
  V.flow = (v) => {
    const nodes = (v.nodes || []).map((n) => {
      const l = typeof n === "string" ? n : n.label;
      const sh = typeof n === "string" ? "rect" : n.shape || "rect";
      return `<div class="v-node ${sh}" data-text>${esc(l)}</div>`;
    }).join('<span class="v-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5"/></svg></span>');
    return `<div class="v-flow${v.dir === "col" ? " v-col" : ""}">${nodes}</div>`;
  };

  /* hub: {center:{label}, spokes:[{label, icon?, tone?, x, y}], wires:true} */
  V.hub = (v) => {
    const spokes = (v.spokes || []).map((s) =>
      `<div class="v-spoke${tone(s.tone)}" style="left:${s.x}%;top:${s.y}%;transform:translate(-50%,-50%)" data-text>${s.icon ? window.icon(s.icon) : ""}${esc(s.label)}</div>`).join("");
    const wires = v.wires === false ? "" :
      `<svg class="v-wire" viewBox="0 0 100 100" preserveAspectRatio="none">${(v.spokes || []).map((s) =>
        `<line x1="${s.x}" y1="${s.y}" x2="50" y2="50" stroke="var(--muted)" stroke-width="0.7" stroke-dasharray="2 2"/>`).join("")}</svg>`;
    return `<div class="v-hub">${wires}<div class="v-center" data-text>${esc((v.center && v.center.label) || "hub")}</div>${spokes}</div>`;
  };

  /* loop: {steps:[{label,x,y}], count?, center:{big, small}, ring?} */
  V.loop = (v) => {
    const ring = `<div class="v-ring" style="width:${v.ring || 62}%;aspect-ratio:1"></div>`;
    const steps = (v.steps || []).map((s) =>
      `<div class="v-step" style="left:${s.x}%;top:${s.y}%;transform:translate(-50%,-50%)"><span class="b"></span><span data-text>${esc(s.label)}</span></div>`).join("");
    const ctr = v.center ? `<div class="v-num">${esc(v.center.big || "")}<small data-text>${esc(v.center.small || "")}</small></div>` : "";
    return `<div class="v-loop">${ring}${ctr}${steps}</div>`;
  };

  /* bars: {rows:[{label, value(0..100), tone?, note?}], marker?:%} */
  V.bars = (v) => {
    const rows = (v.rows || []).map((r, i) => {
      const tn = r.tone ? " " + r.tone : (i === (v.highlight ?? -1) ? " dark" : "");
      return `<div class="v-row"><span class="v-lbl" data-text>${esc(r.label)}</span>` +
        `<span class="v-track"><span class="v-fill${tn}" style="width:${r.value}%"></span>` +
        (r.note ? `<span class="v-val" data-text>${esc(r.note)}</span>` : "") + `</span></div>`;
    }).join("");
    return `<div class="v-bars"><div class="v-rows">${rows}${v.marker != null ? `<span class="v-marker" style="left:${v.marker}%"></span>` : ""}</div></div>`;
  };

  /* dots: {cols, total, pass, fail:[positions], tag?, score?, sub?} */
  V.dots = (v) => {
    const fail = new Set(v.fail || []);
    const cells = [];
    for (let i = 0; i < (v.total || 24); i++) {
      cells.push(`<span class="v-cell${fail.has(i) ? " fail" : i < (v.pass || 0) ? " pass" : ""}"></span>`);
    }
    const grid = `<div class="v-grid" style="grid-template-columns:repeat(${v.cols || 8},auto)">${cells.join("")}</div>`;
    const side = (v.score != null)
      ? `<div class="v-score">${esc(v.score)}<small data-text>${esc(v.sub || "")}</small></div>` : "";
    const tag = v.tag ? `<div class="v-tag" data-text>${esc(v.tag)}</div>` : "";
    return `<div class="v-dots"><div class="v-side">${tag}${grid}${side}</div></div>`;
  };

  /* compare: {items:[{label, ok:true|false, icon?}]} */
  V.compare = (v) => {
    const items = (v.items || []).map((it) => {
      const ok = it.ok !== false;
      return `<div class="v-item${ok ? "" : " no"}">` +
        `<span class="v-badge ${ok ? "ok" : "no"}">${window.icon(ok ? "check" : "x")}</span>` +
        (it.icon ? window.icon(it.icon) : "") +
        `<span data-text>${esc(it.label)}</span></div>`;
    }).join("");
    return `<div class="v-compare">${items}</div>`;
  };

  /* iconrow: {items:[{icon, label}]} */
  V.iconrow = (v) => {
    const items = (v.items || []).map((it) =>
      `<div class="v-item">${window.icon(it.icon)}<span data-text>${esc(it.label)}</span></div>`).join("");
    return `<div class="v-iconrow">${items}</div>`;
  };

  window.VISUALS = V;
  window.VISUAL_TYPES = Object.keys(V);
  window.esc = esc;
})();
