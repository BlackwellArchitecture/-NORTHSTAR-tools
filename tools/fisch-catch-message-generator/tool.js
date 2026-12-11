/**
 * Fisch Catch Message Generator - NORTHSTAR's tools
 * Uses official Fischipedia wiki data & Roblox's Source Sans font.
 */

(function () {
  "use strict";

  const DATA = window.FISCH_DATA;
  if (!DATA) {
    console.error("FISCH_DATA failed to load.");
    return;
  }

  // Index lookups
  const RARITY_MAP = new Map();
  DATA.rarities.forEach((r) => RARITY_MAP.set(r.name.toLowerCase(), r));

  const SIZE_MAP = new Map();
  DATA.sizes.forEach((s) => SIZE_MAP.set(s.id, s));

  const ATTR_SET = new Set(DATA.attributeOrder.map((a) => a.toLowerCase()));
  const ITALIC_SET = new Set(DATA.italicNames.map((n) => n.toLowerCase()));

  const MUTATION_MAP = new Map();
  const REGULAR_MUTATIONS = [];
  DATA.mutations.forEach((m) => {
    MUTATION_MAP.set(m.n.toLowerCase(), m);
    if (!ATTR_SET.has(m.n.toLowerCase())) {
      REGULAR_MUTATIONS.push(m);
    }
  });

  const FISH_MAP = new Map();
  DATA.fish.forEach((f) => FISH_MAP.set(f.n.toLowerCase(), f));

  // State
  const state = {
    mode: "personal", // personal | server | custom
    article: "a",
    playerName: "NORTHSTAR",
    playerColor: "#FFFFFF",
    customPrefix: "You just caught a",
    fishName: "Sailfish",
    rarity: "Rare",
    customFishColor: "#776CB5",
    attributes: new Set(["Sparkling"]),
    size: "big",
    mutationName: "Amber",
    customMutationColor: "#FF7433",
    showWeight: true,
    weightVal: "64.9",
    weightUnit: "kg",
    showOdds: true,
    oddsVal: "1/508,086",
    bg: "transparent", // transparent | ocean | black | green
    fontSize: 48,
    strokeWidth: 3,
    padding: 24,
    fontsReady: false
  };

  // Presets
  const PRESETS = {
    sailfish: {
      mode: "personal",
      article: "a",
      fishName: "Sailfish",
      rarity: "Rare",
      attributes: ["Sparkling"],
      size: "big",
      mutationName: "Amber",
      showWeight: true,
      weightVal: "64.9",
      weightUnit: "kg",
      showOdds: true,
      oddsVal: "1/508,086"
    },
    nessie: {
      mode: "personal",
      article: "a",
      fishName: "Nessie",
      rarity: "Limited",
      attributes: ["Shiny", "Sparkling"],
      size: "giant",
      mutationName: "Mythical",
      showWeight: true,
      weightVal: "9,420.5",
      weightUnit: "kg",
      showOdds: true,
      oddsVal: "1/1,428,571"
    },
    megalodon: {
      mode: "personal",
      article: "a",
      fishName: "Megalodon",
      rarity: "Exotic",
      attributes: ["Sparkling"],
      size: "giant",
      mutationName: "Aurora",
      showWeight: true,
      weightVal: "148,620.4",
      weightUnit: "kg",
      showOdds: true,
      oddsVal: "1/2,500,000"
    },
    northstar: {
      mode: "personal",
      article: "a",
      fishName: "Northstar Serpent",
      rarity: "Limited",
      attributes: ["Shiny"],
      size: "giant",
      mutationName: "Heavenly",
      showWeight: true,
      weightVal: "44,210.8",
      weightUnit: "kg",
      showOdds: true,
      oddsVal: "1/850,000"
    },
    broadcast: {
      mode: "server",
      article: "a",
      playerName: "NORTHSTAR",
      playerColor: "#FFFFFF",
      fishName: "Megalodon",
      rarity: "Exotic",
      attributes: ["Shiny", "Sparkling"],
      size: "giant",
      mutationName: "Abyssal",
      showWeight: true,
      weightVal: "142,850.2",
      weightUnit: "kg",
      showOdds: false,
      oddsVal: "1/1,000,000"
    }
  };

  // DOM References
  const el = {
    canvas: document.getElementById("catch-canvas"),
    previewStage: document.getElementById("preview-stage"),
    previewMeta: document.getElementById("preview-meta"),
    breakdownList: document.getElementById("breakdown-list"),

    serverOptions: document.getElementById("server-options"),
    playerName: document.getElementById("player-name"),
    playerColor: document.getElementById("player-color"),
    playerColorHex: document.getElementById("player-color-hex"),
    customPrefixGroup: document.getElementById("custom-prefix-group"),
    customPrefix: document.getElementById("custom-prefix"),
    articleGroup: document.getElementById("article-group"),

    fishInput: document.getElementById("fish-input"),
    fishClearBtn: document.getElementById("fish-clear-btn"),
    fishDropdown: document.getElementById("fish-dropdown"),
    fishDbHint: document.getElementById("fish-db-hint"),
    raritySelect: document.getElementById("rarity-select"),
    customFishColorGroup: document.getElementById("custom-fish-color-group"),
    customFishColor: document.getElementById("custom-fish-color"),
    customFishColorHex: document.getElementById("custom-fish-color-hex"),

    attrToggles: document.getElementById("attr-toggles"),
    sizeControl: document.getElementById("size-control"),

    mutationInput: document.getElementById("mutation-input"),
    mutationClearBtn: document.getElementById("mutation-clear-btn"),
    mutationDropdown: document.getElementById("mutation-dropdown"),
    mutationDbHint: document.getElementById("mutation-db-hint"),
    customMutationColorRow: document.getElementById("custom-mutation-color-row"),
    customMutationColor: document.getElementById("custom-mutation-color"),
    customMutationColorHex: document.getElementById("custom-mutation-color-hex"),

    showWeight: document.getElementById("show-weight"),
    weightInputs: document.getElementById("weight-inputs"),
    weightVal: document.getElementById("weight-val"),
    weightUnit: document.getElementById("weight-unit"),
    btnRollWeight: document.getElementById("btn-roll-weight"),

    showOdds: document.getElementById("show-odds"),
    oddsInputs: document.getElementById("odds-inputs"),
    oddsVal: document.getElementById("odds-val"),

    bgControl: document.getElementById("bg-control"),
    fontSizeRange: document.getElementById("font-size-range"),
    fontSizeNum: document.getElementById("font-size-num"),
    btnResetSize: document.getElementById("btn-reset-size"),
    strokeRange: document.getElementById("stroke-range"),
    strokeNum: document.getElementById("stroke-num"),
    btnResetStroke: document.getElementById("btn-reset-stroke"),
    paddingRange: document.getElementById("padding-range"),
    paddingNum: document.getElementById("padding-num"),
    btnResetPadding: document.getElementById("btn-reset-padding"),

    btnRandomCatch: document.getElementById("btn-random-catch"),
    btnCopy: document.getElementById("btn-copy"),
    btnDownload: document.getElementById("btn-download"),
    sharePageBtn: document.getElementById("share-page-btn")
  };

  // =========================================================
  // HELPERS
  // =========================================================

  function cssBackgroundFromColors(colors, keypoints) {
    if (!colors || colors.length === 0) return "#ffffff";
    if (colors.length === 1) return colors[0];
    const stops = colors.map((c, idx) => {
      if (keypoints && typeof keypoints[idx] === "number") {
        return `${c} ${(keypoints[idx] * 100).toFixed(1)}%`;
      }
      return c;
    });
    return `linear-gradient(90deg, ${stops.join(", ")})`;
  }

  function formatNumberWithCommas(num, decimals) {
    const fixed = Number(num).toFixed(decimals);
    const parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    if (window._toastTimer) clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================
  // POPULATE RARITY SELECT
  // =========================================================

  function initRaritySelect() {
    el.raritySelect.innerHTML = "";
    DATA.rarities.forEach((r) => {
      const opt = document.createElement("option");
      opt.value = r.name;
      opt.textContent = r.colors.length > 1 ? `${r.name} (Gradient)` : `${r.name} (${r.colors[0].toUpperCase()})`;
      el.raritySelect.appendChild(opt);
    });
    const customOpt = document.createElement("option");
    customOpt.value = "__custom__";
    customOpt.textContent = "Custom Color...";
    el.raritySelect.appendChild(customOpt);
    el.raritySelect.value = state.rarity;
  }

  // =========================================================
  // SEARCHABLE COMBOBOX FACTORY
  // =========================================================

  function setupCombobox({ input, dropdown, clearBtn, getItems, onSelect, onInputChange, emptyLabel }) {
    let currentMatches = [];
    let highlightedIndex = -1;

    function renderDropdown(query) {
      const q = query.trim().toLowerCase();
      const all = getItems();

      let matches;
      if (!q) {
        matches = all.slice(0, 60);
      } else {
        const starts = [];
        const contains = [];
        for (let i = 0; i < all.length; i++) {
          const item = all[i];
          const lower = item.name.toLowerCase();
          if (lower.startsWith(q)) {
            starts.push(item);
          } else if (lower.includes(q)) {
            contains.push(item);
          }
          if (starts.length + contains.length >= 60) break;
        }
        matches = starts.concat(contains).slice(0, 60);
      }

      currentMatches = matches;
      highlightedIndex = -1;

      if (matches.length === 0) {
        dropdown.innerHTML = `<div class="combo-empty">${escapeHtml(emptyLabel)}</div>`;
      } else {
        dropdown.innerHTML = matches
          .map((item, idx) => {
            const bg = cssBackgroundFromColors(item.colors, item.keypoints);
            return `
              <div class="combo-item" data-index="${idx}" role="option">
                <div class="combo-item-left">
                  <span class="combo-swatch" style="background: ${bg};"></span>
                  <span class="combo-name">${escapeHtml(item.name)}</span>
                </div>
                ${item.meta ? `<span class="combo-meta">${escapeHtml(item.meta)}</span>` : ""}
              </div>
            `;
          })
          .join("");
      }

      dropdown.classList.remove("hidden");
      input.setAttribute("aria-expanded", "true");
    }

    function closeDropdown() {
      dropdown.classList.add("hidden");
      input.setAttribute("aria-expanded", "false");
      highlightedIndex = -1;
    }

    function updateHighlight() {
      const nodes = dropdown.querySelectorAll(".combo-item");
      nodes.forEach((node, i) => {
        node.classList.toggle("highlighted", i === highlightedIndex);
        if (i === highlightedIndex) {
          node.scrollIntoView({ block: "nearest" });
        }
      });
    }

    input.addEventListener("focus", () => renderDropdown(input.value));
    input.addEventListener("input", () => {
      onInputChange(input.value);
      renderDropdown(input.value);
    });

    input.addEventListener("keydown", (e) => {
      if (dropdown.classList.contains("hidden")) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentMatches.length > 0) {
          highlightedIndex = (highlightedIndex + 1) % currentMatches.length;
          updateHighlight();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentMatches.length > 0) {
          highlightedIndex = (highlightedIndex - 1 + currentMatches.length) % currentMatches.length;
          updateHighlight();
        }
      } else if (e.key === "Enter" && highlightedIndex >= 0 && currentMatches[highlightedIndex]) {
        e.preventDefault();
        onSelect(currentMatches[highlightedIndex]);
        closeDropdown();
      } else if (e.key === "Escape") {
        closeDropdown();
      }
    });

    dropdown.addEventListener("mousedown", (e) => {
      const itemEl = e.target.closest(".combo-item");
      if (!itemEl) return;
      e.preventDefault();
      const idx = Number(itemEl.dataset.index);
      if (currentMatches[idx]) {
        onSelect(currentMatches[idx]);
        closeDropdown();
      }
    });

    clearBtn.addEventListener("click", () => {
      input.value = "";
      onInputChange("");
      input.focus();
      renderDropdown("");
    });

    document.addEventListener("click", (e) => {
      if (!input.contains(e.target) && !dropdown.contains(e.target) && e.target !== clearBtn) {
        closeDropdown();
      }
    });
  }

  // =========================================================
  // WEIGHT ROLLER
  // =========================================================

  function rollWeightForCurrentFish() {
    const fish = FISH_MAP.get(state.fishName.trim().toLowerCase());
    const base = fish && typeof fish.w === "number" ? fish.w : 25;
    const range = fish && typeof fish.wr === "number" ? fish.wr : base * 0.35;

    let weight;
    if (state.size === "giant") {
      weight = base * (2.0 + Math.random() * 0.55);
    } else if (state.size === "big") {
      weight = base * (1.05 + Math.random() * 0.65);
    } else if (state.size === "small") {
      weight = Math.max(0.1, base * (0.45 + Math.random() * 0.35));
    } else if (state.size === "tiny") {
      weight = Math.max(0.1, base * (0.2 + Math.random() * 0.25));
    } else {
      const minW = Math.max(0.1, base - range * 0.5);
      const maxW = base + range * 0.3;
      weight = minW + Math.random() * (maxW - minW);
    }

    const formatted = formatNumberWithCommas(weight, 1);
    state.weightVal = formatted;
    el.weightVal.value = formatted;
    render();
  }

  // =========================================================
  // BUILD STYLED TOKENS (EXACT FISCH FORMAT)
  // =========================================================

  function buildTokens() {
    const tokens = [];

    // 1. Prefix
    if (state.mode === "personal") {
      const art = state.article ? `${state.article} ` : "";
      tokens.push({
        text: `You just caught ${art}`,
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    } else if (state.mode === "server") {
      const pName = state.playerName.trim() || "Player";
      tokens.push({
        text: pName,
        colors: [state.playerColor],
        bold: true,
        italic: false,
        stroke: "#000000"
      });
      const art = state.article ? `${state.article} ` : "";
      tokens.push({
        text: ` caught ${art}`,
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    } else {
      const prefix = state.customPrefix;
      if (prefix) {
        tokens.push({
          text: prefix.endsWith(" ") ? prefix : `${prefix} `,
          colors: ["#FFFFFF"],
          bold: false,
          italic: false,
          stroke: "#000000"
        });
      }
    }

    // 2. Attributes in exact Fisch displayOrder
    DATA.attributeOrder.forEach((attrName) => {
      if (!state.attributes.has(attrName)) return;
      const mut = MUTATION_MAP.get(attrName.toLowerCase());
      tokens.push({
        text: attrName,
        colors: mut ? mut.c : ["#fff0bc"],
        keypoints: mut && mut.k ? mut.k : null,
        bold: true,
        italic: ITALIC_SET.has(attrName.toLowerCase()),
        stroke: mut && mut.s ? "#FFFFFF" : "#000000",
        role: "Attribute"
      });
      tokens.push({
        text: " ",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    });

    // 3. Size Modifier
    const sizeObj = SIZE_MAP.get(state.size);
    if (sizeObj && sizeObj.name) {
      tokens.push({
        text: sizeObj.name,
        colors: [sizeObj.color],
        bold: true,
        italic: false,
        stroke: "#000000",
        role: "Size"
      });
      tokens.push({
        text: " ",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    }

    // 4. Mutation
    const mutInput = state.mutationName.trim();
    if (mutInput) {
      const mutObj = MUTATION_MAP.get(mutInput.toLowerCase());
      tokens.push({
        text: mutObj ? mutObj.n : mutInput,
        colors: mutObj ? mutObj.c : [state.customMutationColor],
        keypoints: mutObj && mutObj.k ? mutObj.k : null,
        bold: true,
        italic: ITALIC_SET.has(mutInput.toLowerCase()),
        stroke: mutObj && mutObj.s ? "#FFFFFF" : "#000000",
        role: mutObj && mutObj.v ? `Mutation (${mutObj.v}×)` : "Mutation"
      });
      tokens.push({
        text: " ",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    }

    // 5. Fish Name
    const fishText = state.fishName.trim() || "Fish";
    let fishColors = [state.customFishColor];
    let fishKeypoints = null;
    let rarityLabel = "Custom";
    if (state.rarity !== "__custom__") {
      const rObj = RARITY_MAP.get(state.rarity.toLowerCase());
      if (rObj) {
        fishColors = rObj.colors;
        fishKeypoints = rObj.keypoints || null;
        rarityLabel = rObj.name;
      }
    }
    tokens.push({
      text: fishText,
      colors: fishColors,
      keypoints: fishKeypoints,
      bold: true,
      italic: false,
      stroke: "#000000",
      role: `Fish (${rarityLabel})`
    });

    // 6. Weight
    if (state.showWeight && state.weightVal.trim()) {
      tokens.push({
        text: " at ",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
      tokens.push({
        text: state.weightVal.trim(),
        colors: ["#C2C2C2"],
        bold: true,
        italic: false,
        stroke: "#000000",
        role: "Weight"
      });
      tokens.push({
        text: `${state.weightUnit.trim()}!`,
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    } else {
      tokens.push({
        text: "!",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    }

    // 7. Catch Odds
    if (state.showOdds && state.oddsVal.trim()) {
      tokens.push({
        text: " (",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
      tokens.push({
        text: state.oddsVal.trim(),
        colors: ["#FFF0B5"],
        bold: true,
        italic: false,
        stroke: "#000000",
        role: "Odds"
      });
      tokens.push({
        text: ")",
        colors: ["#FFFFFF"],
        bold: false,
        italic: false,
        stroke: "#000000"
      });
    }

    return tokens;
  }

  // =========================================================
  // CANVAS RENDERING
  // =========================================================

  function getFontString(token, size) {
    const style = token.italic ? "italic" : "normal";
    const weight = token.bold ? "700" : "400";
    return `${style} ${weight} ${size}px "RobloxSourceSans", "Source Sans 3", "Source Sans Pro", sans-serif`;
  }

  function render() {
    const canvas = el.canvas;
    const ctx = canvas.getContext("2d");
    const tokens = buildTokens();

    const fontSize = state.fontSize;
    const strokeW = state.strokeWidth;
    const pad = state.padding;

    // Measure total width & vertical metrics
    let totalWidth = 0;
    let maxAscent = fontSize * 0.78;
    let maxDescent = fontSize * 0.24;

    const measured = tokens.map((tok) => {
      ctx.font = getFontString(tok, fontSize);
      const m = ctx.measureText(tok.text);
      const w = m.width;
      if (typeof m.actualBoundingBoxAscent === "number" && m.actualBoundingBoxAscent > 0) {
        maxAscent = Math.max(maxAscent, m.actualBoundingBoxAscent);
      }
      if (typeof m.actualBoundingBoxDescent === "number" && m.actualBoundingBoxDescent > 0) {
        maxDescent = Math.max(maxDescent, m.actualBoundingBoxDescent);
      }
      const x = totalWidth;
      totalWidth += w;
      return { token: tok, x, width: w };
    });

    // Extra breathing room for stroke and italic overhang
    const strokeMargin = Math.ceil(strokeW + 2);
    const italicBuffer = Math.ceil(fontSize * 0.08);

    const canvasWidth = Math.max(100, Math.ceil(totalWidth + (pad + strokeMargin) * 2 + italicBuffer));
    const textHeight = maxAscent + maxDescent;
    const canvasHeight = Math.max(60, Math.ceil(textHeight + (pad + strokeMargin) * 2));

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Clear / fill background
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    if (state.bg === "black") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else if (state.bg === "green") {
      ctx.fillStyle = "#00FF00";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else if (state.bg === "ocean") {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
      bgGrad.addColorStop(0, "#181a38");
      bgGrad.addColorStop(0.55, "#232a4f");
      bgGrad.addColorStop(1, "#141c35");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    // Update preview stage background class
    el.previewStage.className = "preview-stage";
    if (state.bg === "transparent") el.previewStage.classList.add("checkerboard");
    else if (state.bg === "ocean") el.previewStage.classList.add("bg-ocean");
    else if (state.bg === "black") el.previewStage.classList.add("bg-black");
    else if (state.bg === "green") el.previewStage.classList.add("bg-green");

    const startX = pad + strokeMargin;
    const baselineY = Math.round(pad + strokeMargin + maxAscent);

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;

    // Pass 1: Draw all outer strokes first so adjacent bold/italic glyphs never cover neighboring strokes weirdly
    if (strokeW > 0) {
      for (let i = 0; i < measured.length; i++) {
        const { token, x } = measured[i];
        if (!token.text.trim()) continue;
        ctx.font = getFontString(token, fontSize);
        ctx.lineWidth = strokeW * 2;
        ctx.strokeStyle = token.stroke || "#000000";
        ctx.strokeText(token.text, startX + x, baselineY);
      }
    }

    // Pass 2: Draw fills (solid or multi-stop horizontal linear gradient)
    for (let i = 0; i < measured.length; i++) {
      const { token, x, width } = measured[i];
      if (!token.text.trim()) continue;
      ctx.font = getFontString(token, fontSize);

      if (token.colors.length > 1) {
        const grad = ctx.createLinearGradient(startX + x, 0, startX + x + width, 0);
        token.colors.forEach((col, idx) => {
          let stop;
          if (token.keypoints && typeof token.keypoints[idx] === "number") {
            stop = Math.max(0, Math.min(1, token.keypoints[idx]));
          } else {
            stop = token.colors.length === 1 ? 0 : idx / (token.colors.length - 1);
          }
          grad.addColorStop(stop, col);
        });
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = token.colors[0] || "#FFFFFF";
      }

      ctx.fillText(token.text, startX + x, baselineY);
    }

    // Update meta & breakdown
    const fontStatus = state.fontsReady ? "Source Sans" : "Loading font...";
    el.previewMeta.textContent = `${canvasWidth} × ${canvasHeight}px • ${fontStatus}`;
    renderBreakdown(tokens);
  }

  function renderBreakdown(tokens) {
    const items = tokens.filter((t) => t.role);
    el.breakdownList.innerHTML = items
      .map((t) => {
        const bg = cssBackgroundFromColors(t.colors, t.keypoints);
        const hexLabel = t.colors.length > 1 ? "Gradient" : t.colors[0].toUpperCase();
        return `
          <span class="breakdown-pill">
            <span class="breakdown-swatch" style="background: ${bg};"></span>
            <span class="breakdown-label">${escapeHtml(t.role)}:</span>
            <span class="breakdown-val">${escapeHtml(t.text)}</span>
            <span class="breakdown-hex">${escapeHtml(hexLabel)}</span>
          </span>
        `;
      })
      .join("");
  }

  // =========================================================
  // UI SYNC & PRESETS
  // =========================================================

  function syncUIFromState() {
    // Mode buttons
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    el.serverOptions.classList.toggle("hidden", state.mode !== "server");
    el.customPrefixGroup.classList.toggle("hidden", state.mode !== "custom");
    el.articleGroup.classList.toggle("hidden", state.mode === "custom");

    // Article buttons
    document.querySelectorAll('[data-article]').forEach((btn) => {
      const active = btn.dataset.article === state.article;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    el.playerName.value = state.playerName;
    el.playerColor.value = state.playerColor;
    el.playerColorHex.textContent = state.playerColor.toUpperCase();
    el.customPrefix.value = state.customPrefix;

    // Fish & Rarity
    el.fishInput.value = state.fishName;
    el.raritySelect.value = state.rarity;
    el.customFishColorGroup.classList.toggle("hidden", state.rarity !== "__custom__");
    el.customFishColor.value = state.customFishColor;
    el.customFishColorHex.textContent = state.customFishColor.toUpperCase();

    const matchedFish = FISH_MAP.get(state.fishName.trim().toLowerCase());
    if (matchedFish) {
      const wText = typeof matchedFish.w === "number" ? ` • Base ${formatNumberWithCommas(matchedFish.w, 1)}kg` : "";
      el.fishDbHint.textContent = `Official ${matchedFish.r}${wText}`;
    } else {
      el.fishDbHint.textContent = "Custom fish name";
    }

    // Attributes
    el.attrToggles.querySelectorAll(".attr-btn").forEach((btn) => {
      const active = state.attributes.has(btn.dataset.attr);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    // Size
    el.sizeControl.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.size === state.size;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    // Mutation
    el.mutationInput.value = state.mutationName;
    const mutTrim = state.mutationName.trim();
    const matchedMut = mutTrim ? MUTATION_MAP.get(mutTrim.toLowerCase()) : null;
    if (!mutTrim) {
      el.mutationDbHint.textContent = "No mutation";
      el.customMutationColorRow.classList.add("hidden");
    } else if (matchedMut) {
      const multText = typeof matchedMut.v === "number" ? ` (${matchedMut.v}×)` : "";
      el.mutationDbHint.textContent = `Official mutation${multText}`;
      el.customMutationColorRow.classList.add("hidden");
    } else {
      el.mutationDbHint.textContent = "Custom mutation";
      el.customMutationColorRow.classList.remove("hidden");
    }
    el.customMutationColor.value = state.customMutationColor;
    el.customMutationColorHex.textContent = state.customMutationColor.toUpperCase();

    // Weight & Odds
    el.showWeight.checked = state.showWeight;
    el.weightInputs.classList.toggle("hidden", !state.showWeight);
    el.weightVal.value = state.weightVal;
    el.weightUnit.value = state.weightUnit;

    el.showOdds.checked = state.showOdds;
    el.oddsInputs.classList.toggle("hidden", !state.showOdds);
    el.oddsVal.value = state.oddsVal;

    // BG & Sliders
    el.bgControl.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.bg === state.bg;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    el.fontSizeRange.value = state.fontSize;
    el.fontSizeNum.value = state.fontSize;
    el.strokeRange.value = state.strokeWidth;
    el.strokeNum.value = state.strokeWidth;
    el.paddingRange.value = state.padding;
    el.paddingNum.value = state.padding;
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    state.mode = p.mode;
    state.article = p.article;
    if (p.playerName) state.playerName = p.playerName;
    if (p.playerColor) state.playerColor = p.playerColor;
    state.fishName = p.fishName;
    state.rarity = p.rarity;
    state.attributes = new Set(p.attributes);
    state.size = p.size;
    state.mutationName = p.mutationName;
    state.showWeight = p.showWeight;
    state.weightVal = p.weightVal;
    state.weightUnit = p.weightUnit;
    state.showOdds = p.showOdds;
    state.oddsVal = p.oddsVal;

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === key);
    });

    syncUIFromState();
    render();
  }

  function randomizeCatch() {
    const notableFish = DATA.fish.filter((f) =>
      ["Rare", "Legendary", "Mythical", "Exotic", "Secret", "Limited", "Divine Secret"].includes(f.r)
    );
    const pool = notableFish.length > 0 ? notableFish : DATA.fish;
    const fish = pool[Math.floor(Math.random() * pool.length)];

    state.fishName = fish.n;
    state.rarity = RARITY_MAP.has(fish.r.toLowerCase()) ? RARITY_MAP.get(fish.r.toLowerCase()).name : "Common";

    // Random attributes
    state.attributes = new Set();
    if (Math.random() < 0.45) state.attributes.add("Shiny");
    if (Math.random() < 0.55) state.attributes.add("Sparkling");

    // Random size
    const sizes = ["none", "big", "giant", "big", "giant"];
    state.size = sizes[Math.floor(Math.random() * sizes.length)];

    // Random mutation
    if (Math.random() < 0.85) {
      const mut = REGULAR_MUTATIONS[Math.floor(Math.random() * REGULAR_MUTATIONS.length)];
      state.mutationName = mut.n;
    } else {
      state.mutationName = "";
    }

    // Random odds
    const denom = Math.floor(10000 + Math.random() * 2500000);
    state.oddsVal = `1/${formatNumberWithCommas(denom, 0)}`;
    state.showOdds = true;
    state.showWeight = true;

    document.querySelectorAll('[data-preset]').forEach((btn) => btn.classList.remove("active"));
    syncUIFromState();
    rollWeightForCurrentFish();
  }

  // =========================================================
  // EXPORT (COPY & DOWNLOAD PNG)
  // =========================================================

  function getExportFilename() {
    const parts = [];
    DATA.attributeOrder.forEach((a) => {
      if (state.attributes.has(a)) parts.push(a.toLowerCase());
    });
    const sz = SIZE_MAP.get(state.size);
    if (sz && sz.name) parts.push(sz.name.toLowerCase());
    if (state.mutationName.trim()) parts.push(state.mutationName.trim().toLowerCase());
    parts.push((state.fishName.trim() || "fish").toLowerCase());
    const slug = parts.join("-").replace(/[^a-z0-9-]+/g, "").slice(0, 64);
    return `fisch-${slug || "catch"}.png`;
  }

  function downloadPng() {
    const link = document.createElement("a");
    link.download = getExportFilename();
    link.href = el.canvas.toDataURL("image/png");
    link.click();
    showToast("Downloaded PNG");
  }

  async function copyPng() {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      showToast("Clipboard image copy not supported in this browser");
      return;
    }
    try {
      const blob = await new Promise((resolve) => el.canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Canvas export failed");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast("Copied PNG to clipboard");
    } catch (err) {
      console.error(err);
      showToast("Could not copy image — try Download PNG");
    }
  }

  // =========================================================
  // EVENT BINDING
  // =========================================================

  function bindEvents() {
    // Presets
    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
    });
    el.btnRandomCatch.addEventListener("click", randomizeCatch);

    // Mode
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        syncUIFromState();
        render();
      });
    });

    // Article
    document.querySelectorAll('[data-article]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.article = btn.dataset.article;
        syncUIFromState();
        render();
      });
    });

    // Player Name / Color / Custom Prefix
    el.playerName.addEventListener("input", () => {
      state.playerName = el.playerName.value;
      render();
    });
    el.playerColor.addEventListener("input", () => {
      state.playerColor = el.playerColor.value;
      el.playerColorHex.textContent = state.playerColor.toUpperCase();
      render();
    });
    el.customPrefix.addEventListener("input", () => {
      state.customPrefix = el.customPrefix.value;
      render();
    });

    // Fish Combobox
    const fishComboItems = DATA.fish.map((f) => {
      const rObj = RARITY_MAP.get(f.r.toLowerCase());
      return {
        name: f.n,
        rarity: f.r,
        baseWeight: f.w,
        colors: rObj ? rObj.colors : ["#8ebbbf"],
        keypoints: rObj ? rObj.keypoints : null,
        meta: f.r
      };
    });

    setupCombobox({
      input: el.fishInput,
      dropdown: el.fishDropdown,
      clearBtn: el.fishClearBtn,
      getItems: () => fishComboItems,
      emptyLabel: "No official fish matched — your custom text will be used",
      onSelect: (item) => {
        state.fishName = item.name;
        const rObj = RARITY_MAP.get(item.rarity.toLowerCase());
        if (rObj) state.rarity = rObj.name;
        syncUIFromState();
        rollWeightForCurrentFish();
      },
      onInputChange: (val) => {
        state.fishName = val;
        const exact = FISH_MAP.get(val.trim().toLowerCase());
        if (exact) {
          const rObj = RARITY_MAP.get(exact.r.toLowerCase());
          if (rObj) state.rarity = rObj.name;
        }
        syncUIFromState();
        render();
      }
    });

    // Rarity Select & Custom Fish Color
    el.raritySelect.addEventListener("change", () => {
      state.rarity = el.raritySelect.value;
      syncUIFromState();
      render();
    });
    el.customFishColor.addEventListener("input", () => {
      state.customFishColor = el.customFishColor.value;
      el.customFishColorHex.textContent = state.customFishColor.toUpperCase();
      render();
    });

    // Attributes
    el.attrToggles.querySelectorAll(".attr-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const attr = btn.dataset.attr;
        if (state.attributes.has(attr)) state.attributes.delete(attr);
        else state.attributes.add(attr);
        syncUIFromState();
        render();
      });
    });

    // Size
    el.sizeControl.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.size = btn.dataset.size;
        syncUIFromState();
        render();
      });
    });

    // Mutation Combobox
    const mutComboItems = REGULAR_MUTATIONS.map((m) => ({
      name: m.n,
      colors: m.c,
      keypoints: m.k || null,
      meta: typeof m.v === "number" ? `${m.v}×` : ""
    }));

    setupCombobox({
      input: el.mutationInput,
      dropdown: el.mutationDropdown,
      clearBtn: el.mutationClearBtn,
      getItems: () => mutComboItems,
      emptyLabel: "No official mutation matched — custom mutation color enabled",
      onSelect: (item) => {
        state.mutationName = item.name;
        syncUIFromState();
        render();
      },
      onInputChange: (val) => {
        state.mutationName = val;
        syncUIFromState();
        render();
      }
    });

    el.customMutationColor.addEventListener("input", () => {
      state.customMutationColor = el.customMutationColor.value;
      el.customMutationColorHex.textContent = state.customMutationColor.toUpperCase();
      render();
    });

    // Weight & Odds
    el.showWeight.addEventListener("change", () => {
      state.showWeight = el.showWeight.checked;
      syncUIFromState();
      render();
    });
    el.weightVal.addEventListener("input", () => {
      state.weightVal = el.weightVal.value;
      render();
    });
    el.weightUnit.addEventListener("input", () => {
      state.weightUnit = el.weightUnit.value;
      render();
    });
    el.btnRollWeight.addEventListener("click", rollWeightForCurrentFish);

    el.showOdds.addEventListener("change", () => {
      state.showOdds = el.showOdds.checked;
      syncUIFromState();
      render();
    });
    el.oddsVal.addEventListener("input", () => {
      state.oddsVal = el.oddsVal.value;
      render();
    });
    document.querySelectorAll('[data-odds]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.oddsVal = btn.dataset.odds;
        el.oddsVal.value = state.oddsVal;
        render();
      });
    });

    // Background
    el.bgControl.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bg = btn.dataset.bg;
        syncUIFromState();
        render();
      });
    });

    // Sliders
    function bindSlider(rangeEl, numEl, key, min, max) {
      rangeEl.addEventListener("input", () => {
        state[key] = Number(rangeEl.value);
        numEl.value = state[key];
        render();
      });
      numEl.addEventListener("input", () => {
        const v = Math.max(min, Math.min(max, Number(numEl.value) || min));
        state[key] = v;
        rangeEl.value = v;
        render();
      });
    }

    bindSlider(el.fontSizeRange, el.fontSizeNum, "fontSize", 20, 120);
    bindSlider(el.strokeRange, el.strokeNum, "strokeWidth", 0, 10);
    bindSlider(el.paddingRange, el.paddingNum, "padding", 0, 100);

    el.btnResetSize.addEventListener("click", () => {
      state.fontSize = 48;
      syncUIFromState();
      render();
    });
    el.btnResetStroke.addEventListener("click", () => {
      state.strokeWidth = 3;
      syncUIFromState();
      render();
    });
    el.btnResetPadding.addEventListener("click", () => {
      state.padding = 24;
      syncUIFromState();
      render();
    });

    // Export & Share
    el.btnCopy.addEventListener("click", copyPng);
    el.btnDownload.addEventListener("click", downloadPng);

    el.sharePageBtn.addEventListener("click", () => {
      const url = window.location.href;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(() => showToast("Tool link copied to clipboard"));
      } else {
        const ta = document.createElement("textarea");
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Tool link copied to clipboard");
      }
    });
  }

  // =========================================================
  // INIT & FONT LOADING
  // =========================================================

  async function loadFonts() {
    if (!document.fonts) {
      state.fontsReady = true;
      render();
      return;
    }
    try {
      await Promise.all([
        document.fonts.load('400 48px "RobloxSourceSans"'),
        document.fonts.load('700 48px "RobloxSourceSans"'),
        document.fonts.load('italic 400 48px "RobloxSourceSans"'),
        document.fonts.load('italic 700 48px "RobloxSourceSans"')
      ]);
      await document.fonts.ready;
    } catch (e) {
      console.warn("Font load warning:", e);
    }
    state.fontsReady = true;
    render();
  }

  initRaritySelect();
  bindEvents();
  syncUIFromState();
  render();
  loadFonts();
})();
