(() => {
  const data = window.COOKBOOK || { title: "Aries’ Kitchen: 444 Ways to Savor", author: "Aries Greyson", sections: [], frontMatter: [], references: [] };
  const pages = [];
  for (const item of data.frontMatter || []) pages.push({ kind: "frontmatter", ...item });
  for (const section of data.sections || []) {
    pages.push({ kind: "chapter", section: section.name, title: section.name, count: section.recipes?.length || 0 });
    for (const [index, recipe] of (section.recipes || []).entries()) pages.push({ kind: "recipe", section: section.name, recipe, sectionRecipeNumber: index + 1 });
  }
  for (const item of data.references || []) pages.push({ kind: "frontmatter", ...item });
  const pageNumberFor = (kind, section) => {
    const index = pages.findIndex(page => kind === "chapter" ? page.kind === "chapter" && page.section === section : page.kind === kind && page.section === section);
    return index < 0 ? 0 : index + 2; // Printed page 1 is the cover.
  };
  const recipePageByIdentity = new Map();
  const recipeNumberByIdentity = new Map();
  pages.forEach((page, index) => {
    if (page.kind === "recipe") {
      const identity = `${page.section}\u0000${page.recipe.title}`;
      recipePageByIdentity.set(identity, index + 2);
      recipeNumberByIdentity.set(identity, page.sectionRecipeNumber);
    }
  });
  for (const page of pages) {
    if (page.kind !== "frontmatter" || !page.entries) continue;
    for (const entry of page.entries) {
      let targetPage = 0, targetIndex = -1;
      if (entry.recipeTitle) {
        targetPage = recipePageByIdentity.get(`${entry.section}\u0000${entry.recipeTitle}`) || 0;
        if (targetPage) targetIndex = targetPage - 2;
      } else if (entry.section) {
        targetIndex = pages.findIndex(p => p.kind === "chapter" && p.section === entry.section);
        if (targetIndex >= 0) targetPage = targetIndex + 2;
      }
      if (targetPage > 0) { entry.page = String(targetPage); entry.pageIndex = targetIndex; }
    }
  }
  for (const item of data.frontMatter || []) if (item.entries && item.label === "Contents") {
    for (const entry of item.entries) {
      const target = pageNumberFor("chapter", entry.section);
      if (target > 0) { entry.page = String(target); entry.pageIndex = target - 2; }
    }
  }
  const comboWithReferences = (recipe) => {
    let value = String(recipe.combo || "");
    const identities = [...recipePageByIdentity.keys()].sort((a,b)=>b.length-a.length);
    for (const identity of identities) {
      const split = identity.indexOf("\u0000"), section = identity.slice(0,split), title = identity.slice(split+1);
      const page = recipePageByIdentity.get(identity);
      if (value.toLowerCase().includes(title.toLowerCase()) && !value.toLowerCase().includes(`${title.toLowerCase()} (p.`)) {
        value = value.replace(title, `${title} (p. ${page})`);
      }
    }
    return value;
  };
  const $ = (id) => document.getElementById(id);
  const coverScreen = $("cover-screen"), bookScreen = $("book-screen"), pageCard = $("page-card");
  let cursor = 0;

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
  const escAttr = esc;
  const list = (items, tag = "li") => (items || []).map(item => `<${tag}>${esc(item)}</${tag}>`).join("");
  const stars = (difficulty) => {
    const text = (difficulty || "Easy").toLowerCase();
    return text.includes("intermediate") || text.includes("medium") ? "Intermediate" : text.includes("advanced") ? "Advanced" : "Easy";
  };
  const yieldLabel = (value) => {
    const text = String(value || "4").trim();
    return /\bservings?\b/i.test(text) ? text : `${text} servings`;
  };

  function recipePage(item, pageNumber) {
    const r = item.recipe;
    const photo = r.image ? `<img class="food-photo" src="${escAttr(r.image)}" alt="${escAttr(r.title)}" loading="lazy">` : "";
    const time = r.time || {};
    const metrics = r.nutrition || {};
    const swaps = r.substitutions || [];
    const chef = r.chefNotes || r.notes || "Cook gently, taste as you go, and adjust the seasoning to suit your table.";
    const storage = r.storage || "Refrigerate leftovers promptly in a covered container. Reheat gently until steaming; follow the recipe notes for storage time.";
    const cost = r.cost || "Cost estimate pending final brand and local price check.";
    const combo = r.combo || "Serve with a favorite side from Aries’ Kitchen.";
    return `
      <div class="page-photo-column">
        <div class="brand-line"><span class="brand-name">Aries’ Kitchen</span></div>
        <div class="food-photo-wrap">${photo}<div class="photo-placeholder"><div><strong>${esc(r.title)}</strong><span>Unique finished-dish photo pending</span></div></div></div>
        <div class="meta-ribbon"><span>Prep<strong>${esc(time.prep || "—")}</strong></span><span>Cook<strong>${esc(time.cook || "—")}</strong></span><span>Total<strong>${esc(time.total || "—")}</strong></span></div>
        <div class="left-details">
          <div class="badge-row"><span class="difficulty-badge">${esc(stars(r.difficulty))}</span><span class="serves">Yield ${esc(yieldLabel(r.servings))}</span></div>
          <p class="serving-size">Serving size · ${esc(r.servingSize || "one equal portion of the finished recipe")}</p>
          <section class="note-block"><h3>Chef’s Notes</h3><p>${esc(chef)}</p></section>
          ${r.equipment?.length ? `<section class="note-block"><h3>Equipment</h3><ul class="equipment-list">${list(r.equipment)}</ul></section>` : ""}
          ${swaps.length ? `<section class="note-block"><h3>Swaps &amp; Substitutions</h3><p>${swaps.map(esc).join(" · ")}</p></section>` : ""}
        </div>
      </div>
      <div class="page-content">
        <p class="section-label">${esc(item.section)} · Recipe ${item.sectionRecipeNumber} · Aries’ Kitchen</p>
        <h1 class="recipe-title">${esc(r.title)}</h1>
        <p class="recipe-description">${esc(r.description || "A new favorite from the Aries’ Kitchen collection.")}</p>
        <div class="plaque">Ingredients</div>
        <ul class="ingredients-list">${list(r.ingredients)}</ul>
        <div class="plaque">Instructions</div>
        <ol class="instruction-list">${list(r.steps)}</ol>
        <div class="support-grid">
          <section class="support-card"><h3>Storage &amp; Reheating</h3><p>${esc(storage)}</p></section>
          <section class="support-card"><h3>Estimated Ingredient Cost</h3><p>${esc(cost)}</p></section>
        </div>
        <div class="plaque">Nutrition Estimate · per serving</div>
        <div class="nutrition-strip">
          <div><strong>${esc(metrics.calories || "—")}</strong>Calories</div>
          <div><strong>${esc(metrics.protein || "—")}</strong>Protein</div>
          <div><strong>${esc(metrics.carbs || "—")}</strong>Carbs</div>
          <div><strong>${esc(metrics.fat || "—")}</strong>Fat</div>
          <div><strong>${esc(metrics.fiber || "—")}</strong>Fiber</div>
        </div>
        <p class="nutrition-footnote">${esc(r.nutritionStatus || "Informational estimate. Values vary with ingredients, brands and portions.")}</p>
        <div class="combo-line">✧ &nbsp; Combo with: ${esc(comboWithReferences(r) || combo)} &nbsp; ✧</div>
      </div>
      <footer class="page-footer"><span>Good Food ♡ Better Choices ♡ A Healthier You</span><span class="page-number">${pageNumber}</span></footer>`;
  }

  function frontmatterPage(item, pageNumber) {
    const entries = item.entries || [];
    const body = item.body || "";
    const bodyHtml = body.split(/\n\s*\n/).filter(Boolean).map(block => {
      const lines = block.split(/\n/).filter(Boolean);
      if (lines.every(line => /^\s*(?:[-*]|\d+\.)\s+/.test(line))) {
        return `<ul>${lines.map(line => `<li>${esc(line.replace(/^\s*(?:[-*]|\d+\.)\s+/, ""))}</li>`).join("")}</ul>`;
      }
      return `<p>${lines.map(esc).join("<br>")}</p>`;
    }).join("");
    const orderedEntries = [...entries];
    // Distribute entries by column so every column reads top-to-bottom in sequence.
    const columnCount = window.matchMedia("(max-width: 800px)").matches ? 1 : 2;
    const columnSize = Math.ceil(orderedEntries.length / columnCount);
    const columnOrderedEntries = Array.from({ length: columnCount }, (_, column) =>
      orderedEntries.slice(column * columnSize, (column + 1) * columnSize)
    ).flat();
    const content = entries.length
      ? `<div class="contents-columns">${columnOrderedEntries.map(entry => { const number = entry.recipeTitle && entry.section ? recipeNumberByIdentity.get(`${entry.section}\u0000${entry.recipeTitle}`) : null; return `<div class="contents-entry"><span class="entry-copy">${number ? `<span class="entry-number">${number}</span>` : ""}<button class="directory-jump" data-page="${escAttr(entry.pageIndex ?? 0)}">${esc(entry.title)}</button></span><span class="entry-page">p. ${esc(entry.page || "—")}</span></div>`; }).join("")}</div>`
      : bodyHtml;
    return `<div class="frontmatter-page"><div class="ornament">✧ ── ❦ ── ✧</div><p class="section-label">Aries’ Kitchen · ${esc(item.label || "Front Matter")}</p><h1>${esc(item.title || "Aries’ Kitchen")}</h1>${content}<div class="ornament">✧ ── ❦ ── ✧</div><footer class="page-footer"><span>Aries’ Kitchen · ${esc(data.author || "Aries Greyson")}</span><span class="page-number">${pageNumber}</span></footer></div>`;
  }

  function chapterPage(item, pageNumber) {
    const range = (data.sections.find(s => s.name === item.section)?.recipes || []);
    const last = range.length;
    return `<div class="frontmatter-page chapter-page"><div class="ornament">✧ ── ❦ ── ✧</div><p class="section-label">The Collection</p><h1>${esc(item.title)}</h1><div class="chapter-count">${esc(item.count)} recipes <span>№ 1–${last}</span></div><p>Each recipe is numbered within its own section.</p><div class="ornament">✧ ── ❦ ── ✧</div><footer class="page-footer"><span>Aries’ Kitchen · ${esc(item.section)}</span><span class="page-number">${pageNumber}</span></footer></div>`;
  }

  function render() {
    if (!pages.length) {
      pageCard.innerHTML = `<div class="frontmatter-page"><h1>Preparing the cookbook</h1><p>Book pages will appear here as the manuscript is completed.</p></div>`;
      $("page-counter").textContent = "Book in progress";
      return;
    }
    cursor = Math.max(0, Math.min(cursor, pages.length - 1));
    const item = pages[cursor];
    pageCard.className = "recipe-page";
    if (item.kind === "recipe") {
      pageCard.innerHTML = recipePage(item, cursor + 2);
      const foodPhoto = pageCard.querySelector?.(".food-photo");
      if (foodPhoto) {
        foodPhoto.addEventListener("load", () => pageCard.classList.add("has-photo"), { once: true });
        foodPhoto.addEventListener("error", () => foodPhoto.remove(), { once: true });
        if (foodPhoto.complete && foodPhoto.naturalWidth > 0) pageCard.classList.add("has-photo");
      }
    }
    else if (item.kind === "chapter") { pageCard.classList.add("is-frontmatter"); pageCard.innerHTML = chapterPage(item, cursor + 2); }
    else { pageCard.classList.add("is-frontmatter"); pageCard.innerHTML = frontmatterPage(item, cursor + 2); }
    pageCard.querySelectorAll(".directory-jump").forEach(button => button.addEventListener("click", () => { cursor = Math.max(0, Math.min(Number(button.dataset.page), pages.length-1)); render(); }));
    $("page-counter").textContent = `Page ${cursor + 2} of ${pages.length + 1}`;
    $("prev-page").disabled = cursor === 0;
    $("next-page").disabled = cursor === pages.length - 1;
    const saved = getBookmarks();
    const pageKey = bookmarkKey(item);
    $("bookmark-page").setAttribute("aria-pressed", String(saved.includes(pageKey)));
    $("bookmark-page").textContent = saved.includes(pageKey) ? "★ Saved" : "☆ Save page";
  }
  function turn(delta) {
    if (!pages.length) return;
    pageCard.classList.add("is-turning");
    window.setTimeout(() => { cursor = Math.max(0, Math.min(cursor + delta, pages.length - 1)); render(); pageCard.classList.remove("is-turning"); }, 170);
  }
  const bookmarkKey = (item) => item.kind === "recipe" ? `${item.section}:${item.recipe.title}` : `${item.kind}:${item.title}`;
  function getBookmarks() { try { return JSON.parse(localStorage.getItem("aries-kitchen-bookmarks") || "[]"); } catch { return []; } }
  function toggleBookmark() {
    const saved = getBookmarks(), key = bookmarkKey(pages[cursor]);
    const next = saved.includes(key) ? saved.filter(x => x !== key) : [...saved, key];
    localStorage.setItem("aries-kitchen-bookmarks", JSON.stringify(next)); render();
  }

  function buildContents() {
    const container = $("chapter-list");
    const groups = (data.sections || []).map(section => {
      const opener = pages.findIndex(p => p.kind === "chapter" && p.section === section.name);
      const first = pages.findIndex(p => p.kind === "recipe" && p.section === section.name);
      return `<div class="chapter-group"><div class="chapter-title"><span>${esc(section.name)}</span><span>${section.recipes.length}</span></div><button class="chapter-jump" data-page="${opener}">Open chapter</button><button class="chapter-jump" data-page="${first}">First recipe</button></div>`;
    });
    container.innerHTML = groups.join("") || "<p>Chapter list will appear when book data is ready.</p>";
    container.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => { cursor = Number(button.dataset.page); render(); closePanel("contents-drawer"); }));
  }
  function setPanel(id, open) { const panel = $(id); panel.classList.toggle("is-hidden", !open); if (id === "contents-drawer") $("contents-button").setAttribute("aria-expanded", String(open)); if (id === "search-panel") $("search-button").setAttribute("aria-expanded", String(open)); }
  function closePanel(id) { setPanel(id, false); }
  function searchRecipes(query) {
    const term = query.trim().toLowerCase(), resultBox = $("search-results");
    if (!term) { resultBox.innerHTML = ""; return; }
    const results = [];
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i]; if (p.kind !== "recipe") continue;
      const r = p.recipe;
      const haystack = [r.title, r.description, p.section, ...(r.ingredients || [])].join(" ").toLowerCase();
      if (haystack.includes(term)) results.push({ page: i, title: r.title, section: p.section, number: p.sectionRecipeNumber });
      if (results.length >= 24) break;
    }
    resultBox.innerHTML = results.length ? results.map(r => `<button class="result-button" data-page="${r.page}" role="option"><span class="entry-number">${r.number}</span> ${esc(r.title)}<small>${esc(r.section)}</small></button>`).join("") : `<p>No recipe found for “${esc(query)}”.</p>`;
    resultBox.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => { cursor = Number(button.dataset.page); render(); closePanel("search-panel"); }));
  }

  $("open-book").addEventListener("click", () => { coverScreen.classList.add("is-hidden"); bookScreen.classList.remove("is-hidden"); cursor = 0; buildContents(); render(); });
  $("prev-page").addEventListener("click", () => turn(-1));
  $("next-page").addEventListener("click", () => turn(1));
  $("contents-button").addEventListener("click", () => setPanel("contents-drawer", $("contents-drawer").classList.contains("is-hidden")));
  $("search-button").addEventListener("click", () => { setPanel("search-panel", $("search-panel").classList.contains("is-hidden")); $("recipe-search").focus(); });
  $("recipe-search").addEventListener("input", event => searchRecipes(event.target.value));
  $("bookmark-page").addEventListener("click", toggleBookmark);
  $("back-cover").addEventListener("click", () => { bookScreen.classList.add("is-hidden"); coverScreen.classList.remove("is-hidden"); });
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closePanel(button.dataset.close)));
  document.addEventListener("keydown", event => {
    if (bookScreen.classList.contains("is-hidden")) return;
    if (event.key === "ArrowRight") turn(1);
    if (event.key === "ArrowLeft") turn(-1);
    if (event.key === "Escape") { closePanel("contents-drawer"); closePanel("search-panel"); }
  });
  buildContents();
})();
