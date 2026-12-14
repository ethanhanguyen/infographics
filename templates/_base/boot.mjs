/* boot.mjs — runtime bootstrap. Bundled inline by scripts/render.mjs in this order:
   icons.mjs -> visuals.mjs -> <template>.js -> boot.mjs, after window.__CONTENT__=JSON. */
(function () {
  const c = window.__CONTENT__;
  if (!c) throw new Error("render: no content injected");
  if (!window.TPL) throw new Error("render: template.js must define window.TPL");

  const root = document.getElementById("canvas");
  if (!root) throw new Error("render: template.html must contain <div id=\"canvas\">");

  if (c.size && c.size.w && c.size.h) {
    root.style.width = c.size.w + "px";
    root.style.height = c.size.h + "px";
  }

  if (typeof c.palette === "string") {
    root.dataset.palette = c.palette;
  } else if (c.palette && typeof c.palette === "object") {
    root.dataset.palette = "custom";
    const map = { bg: "--bg", surface: "--surface", ink: "--ink", muted: "--muted", line: "--line", dark: "--dark" };
    for (const k in map) if (c.palette[k]) root.style.setProperty(map[k], c.palette[k]);
    (c.palette.accents || []).forEach((a, i) => root.style.setProperty("--a" + (i + 1), a));
  } else {
    root.dataset.palette = "cream";
  }

  window.TPL.render(root, c);
  window.__READY__ = true;
})();
