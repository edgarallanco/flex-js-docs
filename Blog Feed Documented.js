(() => {
  /**
   * ============================================================
   * CONFIG
   * Centralized configuration for endpoints, selectors, and behavior
   * ============================================================
   */
  const CONFIG = {
    // API endpoints that return JSON payloads
    endpoints: {
      blogs: "https://wchsearch.edgarallan.com/blogs",
      topics: "https://wchsearch.edgarallan.com/topics",
      categories: "https://wchsearch.edgarallan.com/categories",
    },

    // DOM selectors
    results: "#bf-results",
    search: "#bf-search",
    categorySelect: "#Category-Select",
    topicSelect: "#Topic-Select",
    prev: "#bf-prev",
    next: "#bf-next",
    pageInfo: "#bf-page",

    // Pagination
    pageSize: 15,

    // Webflow CMS card selector (used as template)
    cardSelector: ".feed_item.w-dyn-item",

    // Field mappings inside the card
    fields: {
      title: '[fs-list-field="title"]',
      topicTag: ".tag.bottom-left",
      date: '[fs-list-field="date"]',
      topic: '[fs-list-field="topic"]',
      category: '[fs-list-field="category"]',
      minRead: '[fs-list-field="minRead"]',
    },

    // Generate post URL from slug
    postUrlFromSlug: (slug) => `/blog/${slug}`,
  };

  /**
   * ============================================================
   * STATE
   * Single source of truth for the feed
   * ============================================================
   */
  const state = {
    all: [], // all posts
    filtered: [], // filtered posts
    page: 1, // current page
    query: "", // search query
    topic: "", // selected topic
    category: "", // selected category
    templateNode: null, // cloned CMS card template
  };

  /**
   * ============================================================
   * HELPERS
   * ============================================================
   */

  // Shorthand for querySelector
  const $ = (s, root = document) => root.querySelector(s);

  // Normalize strings for comparisons/search
  const normalize = (s = "") =>
    (s || "").toLowerCase().replace(/\s+/g, " ").trim();

  /**
   * Safely format ISO dates to a readable format
   * Uses UTC noon to avoid timezone shifting
   */
  function formatDate(isoString) {
    if (!isoString) return "";

    const datePart = String(isoString).split("T")[0]; // YYYY-MM-DD
    const [y, m, d] = datePart.split("-").map(Number);
    if (!y || !m || !d) return "";

    const safe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

    return safe.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  /**
   * Fetch JSON with error handling
   */
  async function fetchJSON(url) {
    const res = await fetch(url, { credentials: "omit" });
    if (!res.ok) throw new Error(`Fetch failed ${res.status}: ${url}`);
    return res.json();
  }

  /**
   * ============================================================
   * TEMPLATE CARD HANDLING
   * ============================================================
   */

  /**
   * Finds a CMS card in the DOM, clones it,
   * clears the container, and stores the clone as a template.
   */
  function ensureTemplateCard() {
    if (state.templateNode) return;

    const wrap = $(CONFIG.results);
    if (!wrap)
      throw new Error(`[blog-feed] results container not found`);

    const existing =
      wrap.querySelector(CONFIG.cardSelector) ||
      document.querySelector(CONFIG.cardSelector);

    if (!existing) {
      throw new Error(
        `[blog-feed] No template card found. Add one CMS card to the page.`
      );
    }

    state.templateNode = existing.cloneNode(true);

    // Remove original CMS cards so JS fully controls rendering
    if (wrap.contains(existing)) wrap.innerHTML = "";
  }

  /**
   * ============================================================
   * DATA NORMALIZATION
   * ============================================================
   */

  // Build ID → name lookup maps for topics and categories
  function buildLookups({ topicsJson, categoriesJson }) {
    const topicById = new Map();
    const categoryById = new Map();

    (topicsJson?.topics || []).forEach((t) => {
      if (t?.id) topicById.set(t.id, t.name || "");
    });

    (categoriesJson?.categories || []).forEach((c) => {
      if (c?.id) categoryById.set(c.id, c.name || "");
    });

    return { topicById, categoryById };
  }

  // Safely set text inside a card field
  function setFieldText(rootEl, selector, value) {
    const el = rootEl.querySelector(selector);
    if (el) el.textContent = value ?? "";
  }

  /**
   * Update all links in a card to point to the blog post
   */
  function setCardLink(rootEl, slug) {
    const href = CONFIG.postUrlFromSlug?.(slug);
    if (!href) return;

    const anchors = [...rootEl.querySelectorAll("a")];
    if (!anchors.length) return;

    anchors.forEach((a) => {
      const h = a.getAttribute("href") || "";
      if (h === "#" || h === "" || h.startsWith("/blog/")) {
        a.setAttribute("href", href);
      }
    });

    // Fallback: ensure at least one anchor links correctly
    const anyMatched = anchors.some((a) =>
      (a.getAttribute("href") || "").startsWith("/blog/")
    );
    if (!anyMatched) anchors[0].setAttribute("href", href);
  }

  /**
   * Populate image src, srcset, alt, and background images
   */
  function setCardImage(rootEl, imageUrl, altText) {
    if (!imageUrl) return;

    const img =
      rootEl.querySelector("img.blog41_image") ||
      rootEl.querySelector("img");

    if (!img || img.tagName !== "IMG") return;

    function buildSrcSet(url) {
      const match = url.match(/^(.*?)(\.[a-zA-Z0-9]+)$/);
      if (!match) return "";

      const base = match[1];
      const ext = match[2];

      return [
        `${base}-p-500${ext} 500w`,
        `${base}-p-800${ext} 800w`,
        `${base}${ext} 900w`,
      ].join(", ");
    }

    img.src = imageUrl;
    img.srcset = buildSrcSet(imageUrl);
    img.sizes = "100vw";
    if (altText != null) img.alt = altText || "";

    // Also update background-image elements inside card
    [...rootEl.querySelectorAll("*")].forEach((el) => {
      const bg = getComputedStyle(el).backgroundImage;
      if (bg && bg !== "none") {
        el.style.backgroundImage = `url("${imageUrl}")`;
        el.style.backgroundSize ||= "cover";
        el.style.backgroundPosition ||= "center";
      }
    });
  }

  /**
   * Convert API blog items into render-ready post objects
   */
  function buildPosts({ blogsJson, topicById, categoryById }) {
    const items = blogsJson?.blogs?.items || [];

    // Sort newest → oldest
    const sorted = [...items].sort((a, b) => {
      return (
        new Date(b?.["publish-date"] || 0) -
        new Date(a?.["publish-date"] || 0)
      );
    });

    return sorted
      .map((b) => {
        const title = b?.name || "";
        const slug = b?.slug || "";
        const dateIso = b?.["publish-date"] || "";
        const dateDisplay = formatDate(dateIso);
        const minRead = b?.["read-time"] || "20";

        const topicName = topicById.get(b?.["post-topic"]) || "";
        const categoryName = categoryById.get(b?.["post-type"]) || "";

        const imageUrl = b?.["featured-image"]?.url || "";
        const imageAlt =
          b?.["featured-image-alt-text"] ||
          b?.["featured-image"]?.alt ||
          "";

        const node = state.templateNode.cloneNode(true);

        setFieldText(node, CONFIG.fields.title, title);
        setFieldText(node, CONFIG.fields.date, dateDisplay);
        setFieldText(node, CONFIG.fields.topicTag, topicName);
        setFieldText(node, CONFIG.fields.topic, topicName);
        setFieldText(node, CONFIG.fields.category, categoryName);
        setFieldText(node, CONFIG.fields.minRead, minRead);

        setCardLink(node, slug);
        setCardImage(node, imageUrl, imageAlt);

        // Precomputed searchable string
        const search = normalize(
          [title, dateDisplay, topicName, categoryName].join(" ")
        );

        return {
          node,
          title: normalize(title),
          date: normalize(dateDisplay),
          topic: normalize(topicName),
          category: normalize(categoryName),
          search,
          raw: b,
        };
      })
      .filter((p) => p.title);
  }

  /**
   * ============================================================
   * DATA LOADING
   * ============================================================
   */
  async function loadAll() {
    ensureTemplateCard();

    const [blogsJson, topicsJson, categoriesJson] = await Promise.all([
      fetchJSON(CONFIG.endpoints.blogs),
      fetchJSON(CONFIG.endpoints.topics),
      fetchJSON(CONFIG.endpoints.categories),
    ]);

    const { topicById, categoryById } = buildLookups({
      topicsJson,
      categoriesJson,
    });

    const posts = buildPosts({ blogsJson, topicById, categoryById });

    state.all = posts;
    state.filtered = posts;
  }

  /**
   * ============================================================
   * FILTERING & PAGINATION
   * ============================================================
   */

  function applyFilters() {
    const q = normalize(state.query);
    const t = normalize(state.topic);
    const c = normalize(state.category);

    state.filtered = state.all.filter((p) => {
      if (c && p.category !== c) return false;
      if (t && p.topic !== t) return false;
      if (q && !p.search.includes(q)) return false;
      return true;
    });

    state.page = 1;
  }

  function pageCount() {
    return Math.max(1, Math.ceil(state.filtered.length / CONFIG.pageSize));
  }

  /**
   * ============================================================
   * RENDERING
   * ============================================================
   */

  function renderEmptyState() {
    const wrap = $(CONFIG.results);
    if (!wrap) return;

    wrap.innerHTML = `
        <div role="status" aria-live="polite">
          <div class="bf-empty-title">
            Sorry, there are no blog posts with that search query.
          </div>
        </div>
      `;

    $(CONFIG.pageInfo).textContent = "Page 1 of 1";
    $(CONFIG.prev).disabled = true;
    $(CONFIG.next).disabled = true;

    const pager = document.querySelector(".bf-pagination");
    if (pager) pager.style.display = "none";
  }

  function render() {
    const wrap = $(CONFIG.results);
    if (!wrap) return;

    wrap.innerHTML = "";

    const pc = pageCount();
    state.page = Math.min(Math.max(1, state.page), pc);

    const start = (state.page - 1) * CONFIG.pageSize;
    const slice = state.filtered.slice(start, start + CONFIG.pageSize);

    if (!slice.length) {
      renderEmptyState();
      return;
    }

    slice.forEach((p) => wrap.appendChild(p.node.cloneNode(true)));

    $(CONFIG.pageInfo).textContent = `Page ${state.page} of ${pc}`;
    $(CONFIG.prev).disabled = state.page === 1;
    $(CONFIG.next).disabled = state.page === pc;

    const pager = document.querySelector(".bf-pagination");
    if (pager) pager.style.display = pc > 1 ? "flex" : "none";
  }

  /**
   * ============================================================
   * UI BINDINGS
   * ============================================================
   */

  function bindUI() {
    const searchEl = $(CONFIG.search);

    searchEl?.addEventListener("input", (e) => {
      clearTimeout(searchEl._t);
      searchEl._t = setTimeout(() => {
        state.query = e.target.value || "";
        applyFilters();
        render();
      }, 300);
    });

    $(CONFIG.prev).addEventListener("click", () => {
      state.page = Math.max(1, state.page - 1);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $(CONFIG.next).addEventListener("click", () => {
      state.page = Math.min(pageCount(), state.page + 1);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Expose state for debugging
    window.__bf = { state };
  }

  /**
   * ============================================================
   * Load category from URL param
   * ============================================================
   */
  function applyCategoryFromParam(categoryDropdownApi) {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("364dcac4_category_equal");
    if (!raw) return;

    // Decode + normalize
    const decoded = decodeURIComponent(raw.replace(/\+/g, " "));
    const target = normalize(decoded);

    // Find matching category from dataset
    const match = [...new Set(state.all.map(p => p.category))]
      .find(c => normalize(c) === target);

    if (!match) return;

    // Set state + dropdown
    state.category = match;
    categoryDropdownApi.setValue(match);
  }

  /**
   * ============================================================
   * INIT
   * ============================================================
   */
  (async function init() {
    try {
      await loadAll();
      bindUI();
      applyFilters();
      render();
    } catch (err) {
      console.error("[blog-feed] init failed:", err);
    }
  })();
})();
