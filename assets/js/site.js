/* EconGenesis shared site script.
   - Builds the header menu and footer from content/site.json (edit that file, not this one).
   - Loads lists of learn modules, research and news from content/index.json
     (that file is rebuilt automatically from the files in content/ when the site is published).
   - Shows any Markdown file as a page (page.html?file=...).
   You should rarely need to edit this file. */

const EG = (() => {
  const state = { site: null, index: null };

  async function getJSON(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error("Could not load " + path);
    return res.json();
  }

  async function getText(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error("Could not load " + path);
    return res.text();
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* Front matter = the block between two "---" lines at the top of a Markdown file. */
  function parseFrontMatter(text) {
    const m = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
    if (!m) return { meta: {}, body: text };
    const meta = {};
    m[1].split("\n").forEach(line => {
      const i = line.indexOf(":");
      if (i < 1) return;
      const key = line.slice(0, i).trim();
      let val = line.slice(i + 1).trim();
      if (val.startsWith("[") && val.endsWith("]")) {
        val = val.slice(1, -1).split(",").map(v => v.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      } else {
        val = val.replace(/^["']|["']$/g, "");
      }
      meta[key] = val;
    });
    return { meta, body: text.slice(m[0].length) };
  }

  function formatDate(d) {
    if (!d) return "";
    const date = new Date(d + "T00:00:00");
    if (isNaN(date)) return d;
    return date.toLocaleDateString(state.site?.language === "ar" ? "ar" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function currentPage() {
    const p = location.pathname.split("/").pop();
    return p === "" ? "index.html" : p;
  }

  function buildHeader(site) {
    const header = document.getElementById("site-header");
    if (!header) return;
    const here = currentPage();
    const section = document.body.dataset.section || "";
    const links = site.menu.map(item => {
      const active = item.link === here || (section && item.link === section) ? " active" : "";
      return `<a class="${active.trim()}" href="${esc(item.link)}">${esc(item.label)}</a>`;
    }).join("");
    header.className = "site-header";
    header.innerHTML = `
      <div class="container">
        <a class="logo" href="index.html" aria-label="${esc(site.name)} home">
          <span class="logo-mark">EG</span>
          <span>${esc(site.name)}<small>${esc(site.tagline)}</small></span>
        </a>
        <button class="menu-toggle" aria-label="Open menu" aria-expanded="false">Menu</button>
        <nav class="nav" aria-label="Main menu">${links}</nav>
      </div>`;
    const btn = header.querySelector(".menu-toggle");
    const nav = header.querySelector(".nav");
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
    });
  }

  function buildFooter(site) {
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    const social = (site.social || []).map(s => `<a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("");
    const year = new Date().getFullYear();
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <strong style="color:#fff">${esc(site.name)}</strong><br>
            ${esc(site.description)}<br>
            <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a>
          </div>
          <div class="footer-links">${site.menu.map(m => `<a href="${esc(m.link)}">${esc(m.label)}</a>`).join("")}</div>
          <div class="footer-links">${social}</div>
        </div>
        <div class="footer-note">© ${year} ${esc(site.name)}. ${esc(site.footerNote || "")}</div>
      </div>`;
  }

  /* Markdown with maths written as $...$ or $$...$$.
     Protect maths from the Markdown converter (so underscores and stars inside formulas survive). */
  function shieldMath(md) {
    const store = [];
    const out = md.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, m => {
      store.push(m);
      return `@@MATH${store.length - 1}@@`;
    });
    return { text: out, store };
  }
  function unshieldMath(html, store) {
    return html.replace(/@@MATH(\d+)@@/g, (_, i) => store[+i]);
  }

  function renderMarkdownSafe(md, target) {
    const { text, store } = shieldMath(md);
    const html = window.marked ? window.marked.parse(text) : "<pre>" + esc(text) + "</pre>";
    target.innerHTML = unshieldMath(html, store);
    if (window.renderMathInElement) {
      window.renderMathInElement(target, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
  }

  /* ---------- Lists (cards) ---------- */
  function itemLink(item) {
    return item.link ? item.link : `page.html?file=${encodeURIComponent(item.file)}`;
  }

  function cardHTML(item, kind) {
    const tags = (item.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("");
    const date = item.date ? `<span class="meta">${esc(formatDate(item.date))}${item.authors ? " · " + esc(item.authors) : ""}</span>` : (item.authors ? `<span class="meta">${esc(item.authors)}</span>` : "");
    const links = [];
    if (kind === "models") links.push(`<a href="${esc(item.link)}">Open the model →</a>`);
    if (item.file) links.push(`<a href="${itemLink(item)}">${kind === "learn" ? "Open module" : "Read more"} →</a>`);
    if (item.pdf) links.push(`<a href="${esc(item.pdf)}" target="_blank" rel="noopener">Download PDF</a>`);
    if (item.model) links.push(`<a href="${esc(item.model)}">Try the model</a>`);
    if (item.url) links.push(`<a href="${esc(item.url)}" target="_blank" rel="noopener">External link</a>`);
    return `
      <article class="card">
        <div>${tags}</div>
        <h3>${esc(item.title)}</h3>
        ${date}
        <p>${esc(item.summary || "")}</p>
        <div class="card-links">${links.join("")}</div>
      </article>`;
  }

  async function renderList(kind, targetId, limit) {
    const target = document.getElementById(targetId);
    if (!target) return;
    try {
      const index = state.index || (state.index = await getJSON("content/index.json"));
      let items = (index[kind] || []).filter(i => i.draft !== "true" && i.draft !== true);
      if (limit) items = items.slice(0, limit);
      target.innerHTML = items.length ? items.map(i => cardHTML(i, kind)).join("") : `<p class="empty">Nothing here yet.</p>`;
    } catch (e) {
      target.innerHTML = `<p class="empty">This list could not be loaded.</p>`;
      console.error(e);
    }
  }

  /* ---------- page.html: show one Markdown file ---------- */
  async function renderPageFromQuery() {
    const params = new URLSearchParams(location.search);
    const bodyEl = document.getElementById("page-body");
    const file = bodyEl.dataset.file || params.get("file");
    const titleEl = document.getElementById("page-title");
    const metaEl = document.getElementById("page-meta");
    const backEl = document.getElementById("back-link") || document.createElement("a");
    if (!file || !/^content\/[\w\-\/]+\.md$/.test(file)) {
      titleEl.textContent = "Page not found";
      bodyEl.innerHTML = `<p>Sorry, this page does not exist. <a href="index.html">Go to the home page</a>.</p>`;
      return;
    }
    try {
      const text = await getText(file);
      const { meta, body } = parseFrontMatter(text);
      document.title = `${meta.title || "Page"} · ${state.site.name}`;
      titleEl.textContent = meta.title || "";
      const bits = [];
      if (meta.date) bits.push(formatDate(meta.date));
      if (meta.authors) bits.push(meta.authors);
      metaEl.textContent = bits.join(" · ");
      const section = file.split("/")[1];
      const backMap = { learn: ["learn.html", "All learning modules"], research: ["research.html", "All research"], news: ["news.html", "All news"] };
      if (backMap[section]) {
        backEl.href = backMap[section][0];
        backEl.textContent = "← " + backMap[section][1];
        document.body.dataset.section = backMap[section][0];
        buildHeader(state.site);
      } else {
        backEl.classList.add("hidden");
      }
      const extras = [];
      if (meta.model) extras.push(`<a class="btn" href="${esc(meta.model)}">Open the live model</a>`);
      if (meta.pdf) extras.push(`<a class="btn secondary" href="${esc(meta.pdf)}" target="_blank" rel="noopener">Download PDF</a>`);
      renderMarkdownSafe(body, bodyEl);
      if (extras.length) bodyEl.insertAdjacentHTML("afterbegin", `<div class="btn-row" style="margin:0 0 20px">${extras.join("")}</div>`);
    } catch (e) {
      titleEl.textContent = "Page not found";
      bodyEl.innerHTML = `<p>Sorry, this page could not be loaded. <a href="index.html">Go to the home page</a>.</p>`;
    }
  }

  async function init() {
    try {
      state.site = await getJSON("content/site.json");
    } catch (e) {
      state.site = { name: "EconGenesis", tagline: "", description: "", menu: [{ label: "Home", link: "index.html" }], contactEmail: "" };
    }
    document.documentElement.lang = state.site.language || "en";
    document.documentElement.dir = state.site.direction || "ltr";
    buildHeader(state.site);
    buildFooter(state.site);
    document.querySelectorAll("[data-site]").forEach(el => {
      const key = el.dataset.site;
      if (key === "contactEmail") { el.textContent = state.site.contactEmail; el.href = "mailto:" + state.site.contactEmail; }
      else if (state.site[key]) el.textContent = state.site[key];
    });
    document.querySelectorAll("[data-list]").forEach(el => {
      renderList(el.dataset.list, el.id, el.dataset.limit ? +el.dataset.limit : 0);
    });
    if (document.getElementById("page-body")) renderPageFromQuery();
    document.dispatchEvent(new CustomEvent("eg:ready", { detail: state.site }));
  }

  document.addEventListener("DOMContentLoaded", init);
  return { getJSON, getText, esc, parseFrontMatter, renderMarkdownSafe, formatDate, state };
})();
