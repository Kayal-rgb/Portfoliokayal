(() => {
  "use strict";

  const STORAGE_BOOKS = "hearth_and_page_books_v1";
  const STORAGE_SETTINGS = "hearth_and_page_season_settings_v1";

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Default Northern Hemisphere calendar mapping (customizable in the Season popover)
  const DEFAULT_MONTH_MAP = [
    "winter", "winter", // Jan, Feb
    "spring", "spring", "spring", // Mar, Apr, May
    "summer", "summer", "summer", // Jun, Jul, Aug
    "autumn", "autumn", "autumn", // Sep, Oct, Nov
    "winter" // Dec
  ];

  const SEASON_META = {
    winter: {
      label: "Winter",
      icon: "❄",
      subtitle: "Winter Reading Nook",
      moodChip: "Cocoa & Candlelight",
      noteSuffix: "fireside reading mode · Soft snow drifting outside"
    },
    spring: {
      label: "Spring",
      icon: "🌸",
      subtitle: "Spring Blossom Corner",
      moodChip: "Blossom & Green Tea",
      noteSuffix: "garden window mode · Soft petals on the breeze"
    },
    summer: {
      label: "Summer",
      icon: "☀",
      subtitle: "Golden Porch Shelf",
      moodChip: "Iced Tea & Sunbeams",
      noteSuffix: "golden porch mode · Warm drifting sun motes"
    },
    autumn: {
      label: "Autumn",
      icon: "🍂",
      subtitle: "Autumn Cider Library",
      moodChip: "Chai & Falling Leaves",
      noteSuffix: "sweater-weather mode · Amber leaves drifting down"
    },
    monsoon: {
      label: "Monsoon",
      icon: "🌧",
      subtitle: "Rainy Window Nook",
      moodChip: "Petrichor & Masala Chai",
      noteSuffix: "rainy-day mode · Gentle rain tapping the glass"
    }
  };

  const SHELF_LABELS = {
    want: "Books I Want to Read",
    read: "Books I Have Read",
    "five-stars": "Five-Star Favorites",
    avoid: "Would Not Recommend"
  };

  const STARTER_BOOKS = [
    {
      id: "b-1",
      title: "The House in the Cerulean Sea",
      author: "TJ Klune",
      shelf: "five-stars",
      rating: 10,
      genre: "Cozy Fantasy",
      notes: "Pure warm blanket energy. Found family, seaside magic, and characters that stay with you long after the last page.",
      color: "amber",
      createdAt: 1765800000000
    },
    {
      id: "b-2",
      title: "Legends & Lattes",
      author: "Travis Baldree",
      shelf: "five-stars",
      rating: 9,
      genre: "Low-Stakes Fantasy",
      notes: "An orc opens a coffee shop and discovers baked goods, friendship, and a softer life. Effortlessly comforting.",
      color: "oat",
      createdAt: 1765700000000
    },
    {
      id: "b-3",
      title: "Piranesi",
      author: "Susanna Clarke",
      shelf: "read",
      rating: 8,
      genre: "Dreamlike Fiction",
      notes: "Haunting marble halls, tides, and quiet wonder. A slow burn that rewards patience.",
      color: "slate",
      createdAt: 1765600000000
    },
    {
      id: "b-4",
      title: "Before the Coffee Gets Cold",
      author: "Toshikazu Kawaguchi",
      shelf: "read",
      rating: 7,
      genre: "Magical Realism",
      notes: "Tender little vignettes inside a basement café. Simple prose, genuinely touching moments.",
      color: "sage",
      createdAt: 1765500000000
    },
    {
      id: "b-5",
      title: "The Shadow of the Wind",
      author: "Carlos Ruiz Zafón",
      shelf: "want",
      rating: null,
      genre: "Literary Mystery",
      notes: "Saved for a cold weekend—heard it feels like wandering a secret library in old Barcelona.",
      color: "plum",
      createdAt: 1765400000000
    },
    {
      id: "b-6",
      title: "The Very Secret Society of Irregular Witches",
      author: "Sangu Mandanna",
      shelf: "want",
      rating: null,
      genre: "Cozy Witchy",
      notes: "Recommended as tea-and-blanket comfort reading with an autumn-to-winter cottage vibe.",
      color: "rose",
      createdAt: 1765300000000
    },
    {
      id: "b-7",
      title: "The Hyped Midnight Thriller",
      author: "Sample Entry",
      shelf: "avoid",
      rating: 3,
      genre: "Thriller",
      notes: "Example entry — replace with a book you personally wouldn't recommend! Relied too heavily on frustrating misunderstandings.",
      color: "slate",
      createdAt: 1765200000000
    }
  ];

  // State
  let books = loadBooks();
  let settings = loadSettings();
  let activeFilter = "all";
  let searchQuery = "";
  let sortMode = "recent";
  let selectedScore = 8;
  let selectedColor = "amber";
  let editingId = null;
  let toastTimer = null;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function loadBooks() {
    try {
      const raw = localStorage.getItem(STORAGE_BOOKS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {
      // ignore storage errors
    }
    return structuredClone(STARTER_BOOKS);
  }

  function saveBooks() {
    try {
      localStorage.setItem(STORAGE_BOOKS, JSON.stringify(books));
    } catch (_) {
      // ignore storage errors
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.monthMap) && parsed.monthMap.length === 12) {
          return {
            auto: typeof parsed.auto === "boolean" ? parsed.auto : true,
            manualSeason: SEASON_META[parsed.manualSeason] ? parsed.manualSeason : "winter",
            monthMap: parsed.monthMap.map((s) => (SEASON_META[s] ? s : "winter"))
          };
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return {
      auto: true,
      manualSeason: "winter",
      monthMap: [...DEFAULT_MONTH_MAP]
    };
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch (_) {
      // ignore storage errors
    }
  }

  function getActiveSeason() {
    if (settings.auto) {
      const monthIdx = new Date().getMonth();
      return settings.monthMap[monthIdx] || "winter";
    }
    return settings.manualSeason || "winter";
  }

  function ratingToStars(rating) {
    if (rating == null || Number.isNaN(Number(rating))) return "";
    const outOfFive = Math.round(Number(rating)) / 2;
    const full = Math.floor(outOfFive);
    const half = outOfFive - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return "★".repeat(full) + (half ? "⯨" : "") + "☆".repeat(Math.max(0, empty));
  }

  function ratingVerdict(score) {
    if (score >= 10) return { text: "All-time favorite · Instant comfort classic", shelf: "five-stars" };
    if (score >= 9) return { text: "Five-star magic · Deeply loved", shelf: "five-stars" };
    if (score >= 8) return { text: "A warm, memorable read", shelf: "read" };
    if (score >= 6) return { text: "Enjoyable with cozy moments", shelf: "read" };
    if (score >= 4) return { text: "Mixed feelings · Nice idea, uneven execution", shelf: "read" };
    return { text: "Would not recommend · Didn’t click", shelf: "avoid" };
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  // --------------------------------------------------------------------------
  // Seasonal Theme & Canvas Particle Atmosphere
  // --------------------------------------------------------------------------
  const canvas = $("season-canvas");
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let particles = [];
  let particleSeason = "winter";
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle(season, randomY = true) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const base = {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -24,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.025,
      sway: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.5
    };

    if (season === "winter") {
      return { ...base, r: 1.5 + Math.random() * 3.4, vx: -0.25 + Math.random() * 0.5, vy: 0.45 + Math.random() * 0.85 };
    }
    if (season === "spring") {
      return { ...base, r: 3.5 + Math.random() * 4.5, vx: 0.25 + Math.random() * 0.55, vy: 0.55 + Math.random() * 0.75, color: Math.random() > 0.35 ? "#f4b6c2" : "#fae1e6" };
    }
    if (season === "summer") {
      return { ...base, r: 1.8 + Math.random() * 3.2, vx: -0.18 + Math.random() * 0.36, vy: -0.25 - Math.random() * 0.35, pulse: Math.random() * Math.PI * 2 };
    }
    if (season === "autumn") {
      const leafColors = ["#d97a38", "#c2512d", "#e3a244", "#9e3f28"];
      return { ...base, r: 5 + Math.random() * 5, vx: -0.35 + Math.random() * 0.85, vy: 0.65 + Math.random() * 0.95, color: leafColors[Math.floor(Math.random() * leafColors.length)] };
    }
    // monsoon rain
    return { ...base, r: 10 + Math.random() * 14, vx: -1.1, vy: 6.5 + Math.random() * 4.2, opacity: 0.2 + Math.random() * 0.28 };
  }

  function seedParticles(season) {
    particleSeason = season;
    const counts = { winter: 52, spring: 28, summer: 26, autumn: 24, monsoon: 65 };
    const n = counts[season] || 30;
    particles = Array.from({ length: n }, () => createParticle(season, true));
  }

  function drawParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.sway += 0.015;
      p.x += p.vx + (particleSeason === "monsoon" ? 0 : Math.sin(p.sway) * 0.28);
      p.y += p.vy;
      p.rot += p.vRot;

      if (particleSeason === "summer") {
        p.pulse += 0.028;
        if (p.y < -15) p.y = h + 15;
        if (p.x < -15) p.x = w + 15;
        if (p.x > w + 15) p.x = -15;
      } else if (p.y > h + 24 || p.x < -40 || p.x > w + 40) {
        particles[i] = createParticle(particleSeason, false);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.opacity;

      if (particleSeason === "winter") {
        ctx.fillStyle = "#fffaf2";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (particleSeason === "spring") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (particleSeason === "summer") {
        const alpha = 0.22 + (Math.sin(p.pulse) + 1) * 0.26;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#ffe6a3";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (particleSeason === "autumn") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.r);
        ctx.quadraticCurveTo(p.r * 0.9, -p.r * 0.2, 0, p.r);
        ctx.quadraticCurveTo(-p.r * 0.9, -p.r * 0.2, 0, -p.r);
        ctx.fill();
      } else {
        // monsoon raindrop streak
        ctx.strokeStyle = "#d9ece8";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.r * 0.16, p.y + p.r);
        ctx.stroke();
      }

      ctx.restore();
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(drawParticles);
    }
  }

  function applySeason() {
    const season = getActiveSeason();
    const meta = SEASON_META[season];
    const nowMonth = MONTHS[new Date().getMonth()];

    document.documentElement.setAttribute("data-season", season);
    $("season-pill-icon").textContent = meta.icon;
    $("season-pill-label").textContent = meta.label;
    $("season-pill-mode").textContent = settings.auto ? "Auto" : "Manual";
    $("season-subtitle").textContent = meta.subtitle;
    $("season-mood-chip").textContent = meta.moodChip;
    $("hero-season-note").textContent = settings.auto
      ? `${nowMonth} ${meta.noteSuffix}`
      : `Previewing ${meta.label} · ${meta.noteSuffix}`;
    $("season-date-readout").textContent = settings.auto
      ? `It’s ${nowMonth}, mapped to ${meta.label} below`
      : `Manual preview active (${meta.label})`;

    $("auto-season-toggle").checked = settings.auto;
    document.querySelectorAll(".season-choice").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.seasonChoice === season);
    });

    if (particleSeason !== season || particles.length === 0) {
      seedParticles(season);
      if (reducedMotion) {
        drawParticles();
      }
    }
  }

  function renderMonthMap() {
    const grid = $("month-map-grid");
    grid.innerHTML = MONTHS.map((m, idx) => {
      const current = settings.monthMap[idx];
      const options = Object.entries(SEASON_META)
        .map(([key, meta]) => `<option value="${key}" ${key === current ? "selected" : ""}>${meta.icon} ${meta.label}</option>`)
        .join("");
      return `
        <label class="month-map-cell">
          <span>${m.slice(0, 3)}</span>
          <select class="month-map-select" data-month-index="${idx}" aria-label="Season for ${m}">
            ${options}
          </select>
        </label>
      `;
    }).join("");

    grid.querySelectorAll(".month-map-select").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const idx = Number(e.target.dataset.monthIndex);
        settings.monthMap[idx] = e.target.value;
        settings.auto = true;
        saveSettings();
        applySeason();
        showToast(`${MONTHS[idx]} now shows the ${SEASON_META[e.target.value].label} vibe`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Rating Out of 10 Nook
  // --------------------------------------------------------------------------
  function renderScoreButtons() {
    const wrap = $("score-buttons");
    wrap.innerHTML = Array.from({ length: 10 }, (_, i) => {
      const n = i + 1;
      return `<button type="button" class="score-btn" data-score="${n}" role="radio" aria-checked="${n === selectedScore}" aria-label="Rate ${n} out of 10">${n}</button>`;
    }).join("");

    wrap.querySelectorAll(".score-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSelectedScore(Number(btn.dataset.score));
      });
    });
    updateScoreUI();
  }

  function setSelectedScore(val, autoSuggestShelf = true) {
    selectedScore = Math.min(10, Math.max(1, Math.round(Number(val) || 8)));
    $("score-slider").value = String(selectedScore);
    updateScoreUI();

    if (autoSuggestShelf) {
      const verdict = ratingVerdict(selectedScore);
      const shelfSel = $("book-shelf");
      if (shelfSel.value !== "want" || selectedScore >= 9 || selectedScore <= 3) {
        shelfSel.value = verdict.shelf;
      }
    }
  }

  function updateScoreUI() {
    const verdict = ratingVerdict(selectedScore);
    $("preview-score-number").textContent = String(selectedScore);
    $("score-badge-inline").textContent = `${selectedScore} / 10`;
    $("preview-stars").textContent = ratingToStars(selectedScore);
    $("preview-stars").setAttribute("aria-label", `${selectedScore / 2} out of 5 stars`);
    $("preview-verdict").textContent = verdict.text;
    $("preview-suggestion").textContent = `Suggested shelf: ${SHELF_LABELS[verdict.shelf]}`;

    document.querySelectorAll(".score-btn").forEach((btn) => {
      const n = Number(btn.dataset.score);
      btn.classList.toggle("is-selected", n === selectedScore);
      btn.classList.toggle("is-filled", n < selectedScore);
      btn.setAttribute("aria-checked", String(n === selectedScore));
    });
  }

  function updateExistingPicker() {
    const sel = $("rate-existing-select");
    const currentVal = editingId || "";
    const sorted = [...books].sort((a, b) => a.title.localeCompare(b.title));
    sel.innerHTML = `<option value="">+ Add a brand-new book</option>` +
      sorted.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.title)} — ${escapeHtml(b.author)}</option>`).join("");
    sel.value = currentVal;
  }

  function setSwatchColor(color) {
    selectedColor = color;
    document.querySelectorAll(".swatch").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.color === color);
    });
  }

  function clearRateForm(defaultShelf = "read") {
    editingId = null;
    $("rate-form").reset();
    $("rate-existing-select").value = "";
    $("book-shelf").value = defaultShelf;
    setSwatchColor("amber");
    setSelectedScore(8, false);
    $("rate-submit-btn").textContent = "Save Rating to Shelf";
    $("form-feedback").textContent = "";
  }

  function loadBookIntoNook(bookId) {
    const book = books.find((b) => b.id === bookId);
    if (!book) {
      clearRateForm();
      return;
    }
    editingId = book.id;
    $("rate-existing-select").value = book.id;
    $("book-title").value = book.title;
    $("book-author").value = book.author;
    $("book-shelf").value = book.shelf;
    $("book-genre").value = book.genre || "";
    $("book-notes").value = book.notes || "";
    setSwatchColor(book.color || "amber");
    setSelectedScore(book.rating != null ? book.rating : 8, false);
    $("rate-submit-btn").textContent = "Update Book & Rating";
    $("form-feedback").textContent = `Editing “${book.title}” — adjust the score out of 10 or move shelves.`;
    $("rate-nook").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // --------------------------------------------------------------------------
  // Render Shelves & Stats
  // --------------------------------------------------------------------------
  function getFilteredSorted(shelfKey) {
    const q = searchQuery.trim().toLowerCase();
    const list = books.filter((b) => {
      if (b.shelf !== shelfKey) return false;
      if (!q) return true;
      return `${b.title} ${b.author} ${b.genre || ""} ${b.notes || ""}`.toLowerCase().includes(q);
    });

    list.sort((a, b) => {
      if (sortMode === "rating-desc") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortMode === "rating-asc") return (a.rating ?? 11) - (b.rating ?? 11);
      if (sortMode === "title") return a.title.localeCompare(b.title);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return list;
  }

  function renderStats() {
    const wantCount = books.filter((b) => b.shelf === "want").length;
    const readOnlyCount = books.filter((b) => b.shelf === "read").length;
    const fiveCount = books.filter((b) => b.shelf === "five-stars").length;
    const avoidCount = books.filter((b) => b.shelf === "avoid").length;
    const rated = books.filter((b) => typeof b.rating === "number");
    const avg = rated.length
      ? (rated.reduce((sum, b) => sum + b.rating, 0) / rated.length).toFixed(1)
      : "—";

    $("stat-want").textContent = String(wantCount);
    $("stat-read").textContent = String(readOnlyCount + fiveCount);
    $("stat-five").textContent = String(fiveCount);
    $("stat-avg").textContent = avg;
    $("stat-avoid-line").textContent = `${avoidCount} ${avoidCount === 1 ? "book" : "books"} on Would Not Recommend`;
  }

  function renderShelfCard(book) {
    const hasRating = typeof book.rating === "number";
    const initial = (book.title.trim()[0] || "B").toUpperCase();
    const scoreText = hasRating ? `${book.rating}/10` : "Rate /10";
    const moveOptions = Object.entries(SHELF_LABELS)
      .map(([key, label]) => `<option value="${key}" ${key === book.shelf ? "selected" : ""}>${label}</option>`)
      .join("");

    return `
      <article class="book-card" data-book-id="${escapeHtml(book.id)}">
        <div class="book-cover cover-${escapeHtml(book.color || "amber")}" aria-hidden="true">
          <span class="cover-initial">${escapeHtml(initial)}</span>
          <span class="cover-mini-score">${hasRating ? `${book.rating}/10` : "TBR"}</span>
        </div>
        <div class="book-body">
          <div class="book-top-row">
            <h3 class="book-title">${escapeHtml(book.title)}</h3>
            <button type="button" class="book-score-pill ${hasRating ? "" : "is-unrated"}" data-action="rate" data-id="${escapeHtml(book.id)}" title="Rate out of 10">
              ${scoreText}
            </button>
          </div>
          <p class="book-author">${escapeHtml(book.author)}</p>
          <div class="book-meta-row">
            ${hasRating ? `<span class="book-stars" aria-label="${book.rating / 2} out of 5 stars">${ratingToStars(book.rating)}</span>` : ""}
            ${book.genre ? `<span class="genre-tag">${escapeHtml(book.genre)}</span>` : ""}
          </div>
          ${book.notes ? `<p class="book-note">${escapeHtml(book.notes)}</p>` : ""}
          <div class="book-actions">
            <select class="move-select" data-action="move" data-id="${escapeHtml(book.id)}" aria-label="Move ${escapeHtml(book.title)} to another shelf">
              ${moveOptions}
            </select>
            <div class="card-icon-actions">
              <button type="button" class="card-action-btn" data-action="rate" data-id="${escapeHtml(book.id)}">Edit</button>
              <button type="button" class="card-action-btn is-danger" data-action="delete" data-id="${escapeHtml(book.id)}">Remove</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderShelves() {
    const keys = ["want", "read", "five-stars", "avoid"];
    keys.forEach((key) => {
      const section = document.querySelector(`[data-shelf-section="${key}"]`);
      const visible = activeFilter === "all" || activeFilter === key;
      section.hidden = !visible;

      const list = getFilteredSorted(key);
      const totalInShelf = books.filter((b) => b.shelf === key).length;
      $(`count-${key}`).textContent = `${totalInShelf} ${totalInShelf === 1 ? "book" : "books"}`;

      const grid = $(`grid-${key}`);
      if (list.length === 0) {
        const message = searchQuery.trim()
          ? `No books on this shelf match “${escapeHtml(searchQuery.trim())}”.`
          : "This shelf is quiet for now. Tuck a book in whenever you're ready.";
        grid.innerHTML = `
          <div class="empty-shelf">
            <p>${message}</p>
            <button type="button" class="btn btn-secondary btn-sm" data-empty-add="${key}">+ Add a book here</button>
          </div>
        `;
      } else {
        grid.innerHTML = list.map(renderShelfCard).join("");
      }
    });

    bindShelfActions();
    renderStats();
    updateExistingPicker();
  }

  function bindShelfActions() {
    document.querySelectorAll('[data-action="rate"]').forEach((btn) => {
      btn.addEventListener("click", () => loadBookIntoNook(btn.dataset.id));
    });

    document.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const book = books.find((b) => b.id === id);
        if (!book) return;
        books = books.filter((b) => b.id !== id);
        if (editingId === id) clearRateForm();
        saveBooks();
        renderShelves();
        showToast(`Removed “${book.title}” from your shelves`);
      });
    });

    document.querySelectorAll('[data-action="move"]').forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = e.target.dataset.id;
        const newShelf = e.target.value;
        const book = books.find((b) => b.id === id);
        if (!book) return;
        book.shelf = newShelf;
        saveBooks();
        renderShelves();
        showToast(`Moved “${book.title}” to ${SHELF_LABELS[newShelf]}`);
      });
    });

    document.querySelectorAll("[data-empty-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearRateForm(btn.dataset.emptyAdd);
        $("book-title").focus();
        $("rate-nook").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  // --------------------------------------------------------------------------
  // Popover Open/Close
  // --------------------------------------------------------------------------
  function toggleSeasonPopover(open) {
    const pop = $("season-popover");
    const backdrop = $("popover-backdrop");
    const btn = $("season-settings-btn");
    const willOpen = typeof open === "boolean" ? open : pop.hidden;
    pop.hidden = !willOpen;
    backdrop.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
  }

  // --------------------------------------------------------------------------
  // Wire Up Events & Boot
  // --------------------------------------------------------------------------
  function init() {
    resizeCanvas();
    window.addEventListener("resize", () => {
      resizeCanvas();
      if (reducedMotion) drawParticles();
    });

    renderMonthMap();
    renderScoreButtons();
    applySeason();
    renderShelves();

    if (!reducedMotion) {
      rafId = requestAnimationFrame(drawParticles);
    } else {
      drawParticles();
    }

    // Popover controls
    $("season-settings-btn").addEventListener("click", () => toggleSeasonPopover());
    $("quick-preview-season-btn").addEventListener("click", () => toggleSeasonPopover(true));
    $("footer-season-btn").addEventListener("click", () => toggleSeasonPopover(true));
    $("close-season-popover").addEventListener("click", () => toggleSeasonPopover(false));
    $("popover-backdrop").addEventListener("click", () => toggleSeasonPopover(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") toggleSeasonPopover(false);
    });

    $("auto-season-toggle").addEventListener("change", (e) => {
      settings.auto = e.target.checked;
      saveSettings();
      applySeason();
      showToast(settings.auto ? "Season now auto-matches the current month" : "Manual season preview enabled");
    });

    document.querySelectorAll(".season-choice").forEach((btn) => {
      btn.addEventListener("click", () => {
        settings.auto = false;
        settings.manualSeason = btn.dataset.seasonChoice;
        saveSettings();
        applySeason();
        showToast(`Previewing ${SEASON_META[settings.manualSeason].label} atmosphere`);
      });
    });

    $("reset-months-btn").addEventListener("click", () => {
      settings.monthMap = [...DEFAULT_MONTH_MAP];
      settings.auto = true;
      saveSettings();
      renderMonthMap();
      applySeason();
      showToast("Reset months to default seasons (Dec–Feb Winter, Mar–May Spring, Jun–Aug Summer, Sep–Nov Autumn)");
    });

    // Rating nook interactions
    $("score-slider").addEventListener("input", (e) => {
      setSelectedScore(Number(e.target.value));
    });

    $("rate-existing-select").addEventListener("change", (e) => {
      const id = e.target.value;
      if (id) loadBookIntoNook(id);
      else clearRateForm();
    });

    document.querySelectorAll(".swatch").forEach((btn) => {
      btn.addEventListener("click", () => setSwatchColor(btn.dataset.color));
    });

    $("rate-clear-btn").addEventListener("click", () => clearRateForm());

    $("rate-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = $("book-title").value.trim();
      const author = $("book-author").value.trim();
      const shelf = $("book-shelf").value;
      const genre = $("book-genre").value.trim();
      const notes = $("book-notes").value.trim();

      if (!title || !author) {
        $("form-feedback").textContent = "Please add both a book title and author before saving.";
        if (!title) $("book-title").focus();
        else $("book-author").focus();
        return;
      }

      const ratingToSave = shelf === "want" && !editingId ? null : selectedScore;

      if (editingId) {
        const idx = books.findIndex((b) => b.id === editingId);
        if (idx !== -1) {
          books[idx] = {
            ...books[idx],
            title,
            author,
            shelf,
            genre,
            notes,
            color: selectedColor,
            rating: shelf === "want" ? null : selectedScore
          };
          saveBooks();
          renderShelves();
          showToast(`Updated “${title}” (${shelf === "want" ? "Want to Read" : `${selectedScore}/10`})`);
          clearRateForm();
          return;
        }
      }

      books.unshift({
        id: `b-${Date.now()}`,
        title,
        author,
        shelf,
        genre,
        notes,
        color: selectedColor,
        rating: ratingToSave,
        createdAt: Date.now()
      });

      saveBooks();
      renderShelves();
      showToast(
        ratingToSave != null
          ? `Saved “${title}” with ${ratingToSave}/10 to ${SHELF_LABELS[shelf]}`
          : `Added “${title}” to ${SHELF_LABELS[shelf]}`
      );
      clearRateForm(shelf);
    });

    // Shelf "Add Book" buttons
    document.querySelectorAll("[data-add-shelf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearRateForm(btn.dataset.addShelf);
        $("book-title").focus();
        $("rate-nook").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Tabs, search & sort
    document.querySelectorAll(".shelf-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeFilter = tab.dataset.filter;
        document.querySelectorAll(".shelf-tab").forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderShelves();
      });
    });

    $("search-input").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderShelves();
    });

    $("sort-select").addEventListener("change", (e) => {
      sortMode = e.target.value;
      renderShelves();
    });

    $("reset-demo-btn").addEventListener("click", () => {
      books = structuredClone(STARTER_BOOKS);
      saveBooks();
      clearRateForm();
      renderShelves();
      showToast("Starter cozy books restored");
    });

    // Subtle cleanup if page unloads
    window.addEventListener("beforeunload", () => {
      if (rafId) cancelAnimationFrame(rafId);
    });
  }

  init();
})();
