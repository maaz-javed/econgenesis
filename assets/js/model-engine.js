/* EconGenesis model engine.
   Each model lives in its own file in the models/ folder and calls EGModels.register({...}).
   This engine turns that description into a page with sliders, menus, buttons, live charts,
   a results table and a CSV download. To add a new model, copy models/_template.js;
   you do not need to edit this file. */

/* ---------- Seeded random numbers, so a run can be repeated exactly ---------- */
function makeRNG(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Small SVG chart toolkit used by the models ---------- */
const EGChart = (() => {
  const C = {
    brand: "#0f5c63", accent: "#c9822b", good: "#2e7d4f", bad: "#b3423a",
    grey: "#9aa3ad", light: "#dfe3e8", ink: "#1c2430", muted: "#5b6573", blue: "#2f6fb0"
  };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function niceTicks(min, max, count = 5) {
    const span = max - min || 1;
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
    const ticks = [];
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(10));
    return ticks;
  }

  /* xy chart: lines, steps, points and shaded areas on numeric axes. */
  function xy(o) {
    const W = o.width || 720, H = o.height || 380;
    const m = { l: 62, r: 20, t: 18, b: 52, ...(o.margin || {}) };
    const xMin = o.xMin ?? 0, xMax = o.xMax ?? 1, yMin = o.yMin ?? 0, yMax = o.yMax ?? 1;
    const X = v => m.l + (v - xMin) / (xMax - xMin || 1) * (W - m.l - m.r);
    const Y = v => H - m.b - (v - yMin) / (yMax - yMin || 1) * (H - m.t - m.b);
    let g = "";
    const xt = o.xTicks || niceTicks(xMin, xMax, o.xTickCount || 6);
    const yt = o.yTicks || niceTicks(yMin, yMax, o.yTickCount || 5);
    yt.forEach(v => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.light}"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="${C.muted}">${(o.yFormat || (x => x))(v)}</text>`; });
    xt.forEach(v => { g += `<text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle" font-size="12" fill="${C.muted}">${(o.xFormat || (x => x))(v)}</text>`; });
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="${C.muted}"/>`;
    g += `<line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="${C.muted}"/>`;
    if (o.xLabel) g += `<text x="${(m.l + W - m.r) / 2}" y="${H - 10}" text-anchor="middle" font-size="13" fill="${C.ink}">${esc(o.xLabel)}</text>`;
    if (o.yLabel) g += `<text transform="translate(16 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="${C.ink}">${esc(o.yLabel)}</text>`;

    (o.areas || []).forEach(a => {
      const pts = a.points.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ");
      g += `<polygon points="${pts}" fill="${a.color || C.grey}" fill-opacity="${a.opacity ?? 0.15}"/>`;
    });
    (o.hlines || []).forEach(h => {
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(h.y)}" y2="${Y(h.y)}" stroke="${h.color || C.accent}" stroke-dasharray="6 5" stroke-width="1.5"/>`;
      if (h.label) g += `<text x="${W - m.r - 4}" y="${Y(h.y) - 6}" text-anchor="end" font-size="12" fill="${h.color || C.accent}">${esc(h.label)}</text>`;
    });
    (o.series || []).forEach(s => {
      const col = s.color || C.brand;
      const pts = s.points || [];
      if (!pts.length) return;
      if (s.type === "line" || s.type === "step") {
        let d = "";
        pts.forEach(([x, y], i) => {
          if (i === 0) d += `M${X(x)},${Y(y)}`;
          else if (s.type === "step") d += ` H${X(x)} V${Y(y)}`;
          else d += ` L${X(x)},${Y(y)}`;
        });
        g += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${s.width || 2.5}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round"/>`;
      }
      if (s.type === "points" || s.markers) {
        pts.forEach(([x, y], i) => {
          const tip = s.tips ? s.tips[i] : `${s.name || ""}: (${x}, ${y})`;
          const r = s.radius || 5;
          if (s.shape === "square") g += `<rect x="${X(x) - r}" y="${Y(y) - r}" width="${2 * r}" height="${2 * r}" fill="${s.hollow ? "#fff" : col}" stroke="${col}" stroke-width="1.8"><title>${esc(tip)}</title></rect>`;
          else g += `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${s.hollow ? "#fff" : col}" stroke="${col}" stroke-width="1.8"><title>${esc(tip)}</title></circle>`;
        });
      }
      if (s.labels) s.labels.forEach(([x, y, text, anchor, dx, dy]) => {
        g += `<text x="${X(x) + (dx || 0)}" y="${Y(y) + (dy || 0)}" text-anchor="${anchor || "start"}" font-size="12" fill="${col}">${esc(text)}</text>`;
      });
    });
    (o.notes || []).forEach(n => {
      g += `<text x="${X(n.x)}" y="${Y(n.y)}" text-anchor="${n.anchor || "start"}" font-size="${n.size || 12}" fill="${n.color || C.muted}">${esc(n.text)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || "Chart")}">${g}</svg>`;
  }

  return { xy, C, esc, niceTicks };
})();

/* ---------- Model registry and page builder ---------- */
const EGModels = (() => {
  let current = null;
  let lastResult = null;

  function register(model) { current = model; }

  function controlHTML(c) {
    const help = c.help ? `<div class="help">${EGChart.esc(c.help)}</div>` : "";
    if (c.type === "select") {
      const opts = c.options.map(o => `<option value="${EGChart.esc(o.value)}" ${o.value === c.default ? "selected" : ""}>${EGChart.esc(o.label)}</option>`).join("");
      return `<div class="control"><label for="ctl-${c.id}">${EGChart.esc(c.label)}</label><select id="ctl-${c.id}" data-id="${c.id}">${opts}</select>${help}</div>`;
    }
    const unit = c.unit || "";
    return `<div class="control">
      <label for="ctl-${c.id}">${EGChart.esc(c.label)} <output id="out-${c.id}">${c.default}${unit}</output></label>
      <input type="range" id="ctl-${c.id}" data-id="${c.id}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${c.default}">
      ${help}</div>`;
  }

  function readParams() {
    const p = {};
    current.controls.forEach(c => {
      const el = document.getElementById("ctl-" + c.id);
      p[c.id] = c.type === "select" ? el.value : Number(el.value);
    });
    return p;
  }

  function resetControls() {
    current.controls.forEach(c => {
      const el = document.getElementById("ctl-" + c.id);
      el.value = c.default;
      const out = document.getElementById("out-" + c.id);
      if (out) out.textContent = c.default + (c.unit || "");
    });
  }

  function statHTML(s) {
    return `<div class="stat ${s.tone || ""}"><div class="label">${EGChart.esc(s.label)}</div><div class="value">${EGChart.esc(s.value)}</div>${s.sub ? `<div class="sub">${EGChart.esc(s.sub)}</div>` : ""}</div>`;
  }

  function legendHTML(items) {
    if (!items || !items.length) return "";
    return `<div class="legend">${items.map(i => `<span><i style="background:${i.color}${i.dash ? ";background:repeating-linear-gradient(90deg," + i.color + " 0 4px,transparent 4px 7px)" : ""}"></i>${EGChart.esc(i.label)}</span>`).join("")}</div>`;
  }

  function tableHTML(t) {
    if (!t) return "";
    const head = t.columns.map(c => `<th>${EGChart.esc(c)}</th>`).join("");
    const rows = t.rows.map(r => `<tr>${r.map(v => `<td>${EGChart.esc(v)}</td>`).join("")}</tr>`).join("");
    return `<div class="table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function run() {
    const params = readParams();
    const rng = makeRNG(params.seed ?? 42);
    let result;
    try {
      result = current.run(params, rng);
    } catch (e) {
      document.getElementById("model-output").innerHTML = `<p class="empty">The model could not run with these settings. (${EGChart.esc(e.message)})</p>`;
      console.error(e);
      return;
    }
    lastResult = { params, result };
    document.getElementById("model-stats").innerHTML = (result.stats || []).map(statHTML).join("");
    document.getElementById("model-explain").innerHTML = result.explain ? result.explain : "";
    document.getElementById("model-explain").classList.toggle("hidden", !result.explain);
    document.getElementById("model-charts").innerHTML = (result.charts || []).map(ch => `
      <div class="chart-box">
        <h4>${EGChart.esc(ch.title)}</h4>
        ${ch.caption ? `<p class="caption">${EGChart.esc(ch.caption)}</p>` : ""}
        ${ch.svg}
        ${legendHTML(ch.legend)}
      </div>`).join("");
    document.getElementById("model-table").innerHTML = result.table ? `<h4 style="margin:0 0 8px">${EGChart.esc(result.table.title || "Results")}</h4>${tableHTML(result.table)}` : "";
  }

  function downloadCSV() {
    if (!lastResult || !lastResult.result.table) return;
    const t = lastResult.result.table;
    const q = v => `"${String(v).replace(/"/g, '""')}"`;
    const settings = Object.entries(lastResult.params).map(([k, v]) => `${k}=${v}`).join("; ");
    const lines = [`# ${current.title}`, `# Settings: ${settings}`, t.columns.map(q).join(","), ...t.rows.map(r => r.map(q).join(","))];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${current.id}-results.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function build() {
    const root = document.getElementById("model-root");
    if (!current) {
      root.innerHTML = `<p class="empty">This model could not be found. <a href="models.html">See all models</a>.</p>`;
      return;
    }
    document.title = `${current.title} · EconGenesis`;
    document.getElementById("model-title").textContent = current.title;
    document.getElementById("model-summary").textContent = current.summary || "";
    const hasSeed = current.controls.some(c => c.id === "seed");
    root.innerHTML = `
      ${current.intro ? `<div class="explain">${current.intro}</div>` : ""}
      <div class="model-layout">
        <aside class="panel controls">
          <h3>Settings</h3>
          ${current.controls.map(controlHTML).join("")}
          <div class="control-buttons">
            <button class="btn" id="btn-run">Run</button>
            <button class="btn secondary" id="btn-reset">Reset</button>
            ${hasSeed ? `<button class="btn secondary" id="btn-shuffle" title="New random draw">New draw</button>` : ""}
          </div>
          <div class="control-buttons"><button class="btn secondary" id="btn-csv">Download results (CSV)</button></div>
        </aside>
        <section id="model-output">
          <div class="stats" id="model-stats"></div>
          <div class="explain hidden" id="model-explain"></div>
          <div id="model-charts"></div>
          <div class="panel" id="model-table"></div>
        </section>
      </div>
      ${current.notes ? `<div class="article narrow" id="model-notes"></div>` : ""}`;

    let timer;
    root.querySelectorAll("[data-id]").forEach(el => {
      el.addEventListener("input", () => {
        const c = current.controls.find(c => c.id === el.dataset.id);
        const out = document.getElementById("out-" + c.id);
        if (out) out.textContent = el.value + (c.unit || "");
        clearTimeout(timer);
        timer = setTimeout(run, 120);
      });
    });
    document.getElementById("btn-run").addEventListener("click", run);
    document.getElementById("btn-reset").addEventListener("click", () => { resetControls(); run(); });
    document.getElementById("btn-csv").addEventListener("click", downloadCSV);
    if (hasSeed) document.getElementById("btn-shuffle").addEventListener("click", () => {
      const el = document.getElementById("ctl-seed");
      el.value = 1 + Math.floor(Math.random() * Number(el.max));
      document.getElementById("out-seed").textContent = el.value;
      run();
    });
    if (current.notes && window.EG) EG.renderMarkdownSafe(current.notes, document.getElementById("model-notes"));
    run();
  }

  function load() {
    const id = new URLSearchParams(location.search).get("m");
    if (!id || !/^[\w\-]+$/.test(id)) { build(); return; }
    const s = document.createElement("script");
    s.src = `models/${id}.js`;
    s.onload = build;
    s.onerror = build;
    document.body.appendChild(s);
  }

  document.addEventListener("DOMContentLoaded", load);
  return { register };
})();
