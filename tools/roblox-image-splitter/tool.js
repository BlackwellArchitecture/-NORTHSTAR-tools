/**
 * Roblox Large Image Decal Splitter - NORTHSTAR's tools
 * High-performance 100% Client-side Image Slicing and Auto Adjuster Engine
 * Inspired by Sky Building on Roblox & TinselCity
 */

(function () {
  "use strict";

  // Elements
  const dropzonePanel = document.getElementById("dropzone-panel");
  const workbench = document.getElementById("workbench");
  const fileInput = document.getElementById("file-input");
  const btnBrowse = document.getElementById("btn-browse");
  const btnSample = document.getElementById("btn-sample");
  const btnNewImage = document.getElementById("btn-new-image");
  const sharePageBtn = document.getElementById("share-page-btn");

  // Meta elements
  const imgNameDisplay = document.getElementById("img-name-display");
  const metaOrigDims = document.getElementById("meta-orig-dims");
  const metaOrigAspect = document.getElementById("meta-orig-aspect");
  const metaGridInfo = document.getElementById("meta-grid-info");
  const metaTileDims = document.getElementById("meta-tile-dims");

  // Adjuster banner
  const adjusterBanner = document.getElementById("adjuster-banner");
  const adjusterStatusPill = document.getElementById("adjuster-status-pill");
  const adjusterBannerDesc = document.getElementById("adjuster-banner-desc");

  // Canvas Viewport
  const previewCanvas = document.getElementById("preview-canvas");

  // Controls
  const inputCols = document.getElementById("input-cols");
  const inputRows = document.getElementById("input-rows");
  const valGridTotal = document.getElementById("val-grid-total");
  const btnAutoDetectGrid = document.getElementById("btn-auto-detect-grid");
  const gridPresetBtns = document.querySelectorAll(".btn-chip[data-cols]");

  // Mode radio cards
  const modeCards = {
    crop: document.getElementById("card-mode-crop"),
    pad: document.getElementById("card-mode-pad"),
    stretch: document.getElementById("card-mode-stretch")
  };
  const modeRadios = document.querySelectorAll('input[name="adjust-mode"]');
  const padColorBox = document.getElementById("pad-color-box");
  const padColorSwatch = document.getElementById("pad-color-swatch");
  const padColorHex = document.getElementById("pad-color-hex");
  const btnPadTransparent = document.getElementById("btn-pad-transparent");

  // Output Resolution & Naming
  const selectTileRes = document.getElementById("select-tile-res");
  const valTileRes = document.getElementById("val-tile-res");
  const inputPrefix = document.getElementById("input-prefix");
  const selectNamingStyle = document.getElementById("select-naming-style");
  const namingSamplePreview = document.getElementById("naming-sample-preview");

  // Gallery & Export
  const tilesGrid = document.getElementById("tiles-grid");
  const btnDownloadZip = document.getElementById("btn-download-zip");
  const btnDownloadAllPng = document.getElementById("btn-download-all-png");
  const exportSummaryText = document.getElementById("export-summary-text");

  // App State
  let loadedImage = null;
  let sourceFileName = "roblox_billboard.png";
  let renderedTilesData = []; // Array of { name, blob, dataUrl, col, row, index, total, width, height }
  let renderScheduled = false;

  // Initialize
  function init() {
    setupEventListeners();
  }

  // Setup Event Listeners
  function setupEventListeners() {
    // File inputs & Dropzone
    btnBrowse.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", handleFileSelect);
    btnSample.addEventListener("click", loadSamplePicture);
    btnNewImage.addEventListener("click", resetToDropzone);

    // Drag and Drop
    dropzonePanel.addEventListener("dragover", handleDragOver);
    dropzonePanel.addEventListener("dragleave", handleDragLeave);
    dropzonePanel.addEventListener("drop", handleDrop);

    // Global Paste
    window.addEventListener("paste", handleGlobalPaste);

    // Share tool button
    if (sharePageBtn) {
      sharePageBtn.addEventListener("click", () => {
        copyTextToClipboard(window.location.href, "Tool link copied to clipboard");
      });
    }

    // Grid dimension inputs
    inputCols.addEventListener("input", () => {
      validateGridInputs();
      scheduleProcessing();
    });

    inputRows.addEventListener("input", () => {
      validateGridInputs();
      scheduleProcessing();
    });

    // Grid quick presets
    gridPresetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = parseInt(btn.dataset.cols, 10);
        const r = parseInt(btn.dataset.rows, 10);
        if (!isNaN(c) && !isNaN(r)) {
          inputCols.value = c;
          inputRows.value = r;
          updateGridPresetBtnsActive();
          scheduleProcessing();
        }
      });
    });

    if (btnAutoDetectGrid) {
      btnAutoDetectGrid.addEventListener("click", autoDetectBestGrid);
    }

    // Mode Radio Buttons
    modeRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        updateModeCardsUI();
        scheduleProcessing();
      });
    });

    // Pad Color Inputs
    padColorSwatch.addEventListener("input", (e) => {
      padColorHex.value = e.target.value;
      scheduleProcessing();
    });

    padColorHex.addEventListener("input", (e) => {
      if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
        padColorSwatch.value = e.target.value;
        scheduleProcessing();
      }
    });

    btnPadTransparent.addEventListener("click", () => {
      padColorHex.value = "transparent";
      scheduleProcessing();
    });

    // Resolution & Naming
    selectTileRes.addEventListener("change", () => {
      valTileRes.textContent = selectTileRes.value === "source" ? "Original" : `${selectTileRes.value} px`;
      scheduleProcessing();
    });

    inputPrefix.addEventListener("input", () => {
      updateNamingPreview();
      scheduleProcessing();
    });

    selectNamingStyle.addEventListener("change", () => {
      updateNamingPreview();
      scheduleProcessing();
    });

    // Export buttons
    btnDownloadZip.addEventListener("click", downloadAsZip);
    btnDownloadAllPng.addEventListener("click", downloadAllAsIndividualPngs);
  }

  // File Handlers
  function handleFileSelect(e) {
    if (e.target.files && e.target.files[0]) {
      loadImageFromFile(e.target.files[0]);
    }
    e.target.value = "";
  }

  function handleGlobalPaste(e) {
    const clipboardData = e.clipboardData || window.clipboardData;
    if (!clipboardData || !clipboardData.items) return;

    for (let i = 0; i < clipboardData.items.length; i++) {
      const item = clipboardData.items[i];
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          loadImageFromFile(file);
          showToast("Image loaded from clipboard");
          e.preventDefault();
          return;
        }
      }
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    dropzonePanel.classList.add("drag-over");
  }

  function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    dropzonePanel.classList.remove("drag-over");
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    dropzonePanel.classList.remove("drag-over");

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("image/")) {
        loadImageFromFile(file);
      } else {
        showToast("Please drop an image file.");
      }
    }
  }

  function loadImageFromFile(file) {
    sourceFileName = file.name || "roblox_image.png";
    const prefixDefault = sanitizeFilename(sourceFileName.replace(/\.[^/.]+$/, ""));
    if (prefixDefault) {
      inputPrefix.value = prefixDefault;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
      const img = new Image();
      img.onload = function () {
        setupLoadedImage(img);
        showToast("Image loaded successfully");
      };
      img.onerror = function () {
        showToast("Failed to parse image file");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Switch to Workbench
  function setupLoadedImage(img) {
    loadedImage = img;
    dropzonePanel.classList.add("hidden");
    workbench.classList.remove("hidden");

    imgNameDisplay.textContent = sourceFileName;

    // Detect ideal initial grid based on image ratio
    autoDetectBestGrid();
  }

  function resetToDropzone() {
    loadedImage = null;
    renderedTilesData = [];
    workbench.classList.add("hidden");
    dropzonePanel.classList.remove("hidden");
    showToast("Ready for new image");
  }

  // Greatest Common Divisor helper
  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  function getSimplifiedAspectRatio(w, h) {
    const divisor = gcd(Math.round(w), Math.round(h));
    const rw = Math.round(w / divisor);
    const rh = Math.round(h / divisor);
    // If ratio numbers are huge (e.g. 1920:1080 -> 16:9), simplify common video aspect ratios
    const rawRatio = w / h;
    if (Math.abs(rawRatio - 1.0) < 0.01) return "1:1";
    if (Math.abs(rawRatio - 2.0) < 0.01) return "2:1 (1:2)";
    if (Math.abs(rawRatio - 0.5) < 0.01) return "1:2";
    if (Math.abs(rawRatio - 16 / 9) < 0.02) return "16:9";
    if (Math.abs(rawRatio - 4 / 3) < 0.02) return "4:3";
    if (Math.abs(rawRatio - 3 / 2) < 0.02) return "3:2";
    if (Math.abs(rawRatio - 21 / 9) < 0.02) return "21:9";
    return `${rw}:${rh}`;
  }

  // Auto Detect best grid dimensions
  function autoDetectBestGrid() {
    if (!loadedImage) return;
    const w = loadedImage.width;
    const h = loadedImage.height;
    const ratio = w / h;

    let bestCols = 1;
    let bestRows = 1;

    // Match common ratios to natural square grids
    if (Math.abs(ratio - 1.0) <= 0.1) {
      bestCols = 1;
      bestRows = 1;
    } else if (Math.abs(ratio - 2.0) <= 0.15) {
      bestCols = 2;
      bestRows = 1;
    } else if (Math.abs(ratio - 0.5) <= 0.15) {
      bestCols = 1;
      bestRows = 2;
    } else if (Math.abs(ratio - 16 / 9) <= 0.2) {
      // 16:9 is very close to 4:2 (2:1) or 16:9 aspect, which slices cleanly into 4x2 or 2x1
      bestCols = 2;
      bestRows = 1;
    } else if (Math.abs(ratio - 3.0) <= 0.2) {
      bestCols = 3;
      bestRows = 1;
    } else if (Math.abs(ratio - 4.0) <= 0.25) {
      bestCols = 4;
      bestRows = 1;
    } else if (ratio > 1) {
      // Find smallest integer ratio closest to w/h
      let minDiff = Infinity;
      for (let r = 1; r <= 4; r++) {
        for (let c = 1; c <= 8; c++) {
          const diff = Math.abs(c / r - ratio);
          if (diff < minDiff) {
            minDiff = diff;
            bestCols = c;
            bestRows = r;
          }
        }
      }
    } else {
      // Tall orientation
      let minDiff = Infinity;
      for (let r = 1; r <= 8; r++) {
        for (let c = 1; c <= 4; c++) {
          const diff = Math.abs(c / r - ratio);
          if (diff < minDiff) {
            minDiff = diff;
            bestCols = c;
            bestRows = r;
          }
        }
      }
    }

    inputCols.value = bestCols;
    inputRows.value = bestRows;
    updateGridPresetBtnsActive();
    scheduleProcessing();
    showToast(`Auto best-fit grid set to ${bestCols}×${bestRows}`);
  }

  function validateGridInputs() {
    let cols = parseInt(inputCols.value, 10);
    let rows = parseInt(inputRows.value, 10);

    if (isNaN(cols) || cols < 1) cols = 1;
    if (cols > 16) cols = 16;
    if (isNaN(rows) || rows < 1) rows = 1;
    if (rows > 16) rows = 16;

    inputCols.value = cols;
    inputRows.value = rows;
    updateGridPresetBtnsActive();
  }

  function updateGridPresetBtnsActive() {
    const curCols = parseInt(inputCols.value, 10);
    const curRows = parseInt(inputRows.value, 10);

    gridPresetBtns.forEach((btn) => {
      const c = parseInt(btn.dataset.cols, 10);
      const r = parseInt(btn.dataset.rows, 10);
      btn.classList.toggle("active", c === curCols && r === curRows);
    });
  }

  function updateModeCardsUI() {
    const activeVal = document.querySelector('input[name="adjust-mode"]:checked').value;
    for (const [key, card] of Object.entries(modeCards)) {
      if (card) {
        card.classList.toggle("active", key === activeVal);
      }
    }

    if (padColorBox) {
      padColorBox.classList.toggle("hidden", activeVal !== "pad");
    }
  }

  function sanitizeFilename(name) {
    return name.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_").trim();
  }

  function formatTileFilename(prefix, row, col, index, totalCols, totalRows) {
    const totalTiles = totalCols * totalRows;
    const style = selectNamingStyle.value;
    const cleanPrefix = sanitizeFilename(prefix) || "Roblox_Decal";

    if (style === "order") {
      return `${cleanPrefix}_Part${index}_of_${totalTiles}.png`;
    } else if (style === "combo") {
      return `${cleanPrefix}_${totalCols}x${totalRows}_Tile${index}_R${row}C${col}.png`;
    }
    // Default: grid coordinates
    return `${cleanPrefix}_R${row}_C${col}.png`;
  }

  function updateNamingPreview() {
    const cols = parseInt(inputCols.value, 10) || 2;
    const rows = parseInt(inputRows.value, 10) || 1;
    const prefix = inputPrefix.value || "Billboard_Decal";
    const sample = formatTileFilename(prefix, 1, 1, 1, cols, rows);
    if (namingSamplePreview) {
      namingSamplePreview.textContent = sample;
    }
  }

  // Debounced processing
  function scheduleProcessing() {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      processAndRender();
      renderScheduled = false;
    });
  }

  // Core Slicing Engine & Auto Adjuster
  function processAndRender() {
    if (!loadedImage) return;

    const origW = loadedImage.width;
    const origH = loadedImage.height;
    const cols = parseInt(inputCols.value, 10) || 1;
    const rows = parseInt(inputRows.value, 10) || 1;
    const totalTiles = cols * rows;

    valGridTotal.textContent = `${totalTiles} Tile${totalTiles === 1 ? "" : "s"}`;
    metaOrigDims.textContent = `${origW} × ${origH} px`;
    metaOrigAspect.textContent = getSimplifiedAspectRatio(origW, origH);
    metaGridInfo.textContent = `${cols} × ${rows} (${totalTiles} tile${totalTiles === 1 ? "" : "s"})`;

    const targetGridRatio = cols / rows;
    const originalImageRatio = origW / origH;
    const isAspectPerfect = Math.abs(originalImageRatio - targetGridRatio) < 0.005;

    // Update Banner state
    updateAdjusterBanner(isAspectPerfect, originalImageRatio, targetGridRatio, cols, rows);

    // Get Active Adjuster Mode
    const mode = document.querySelector('input[name="adjust-mode"]:checked').value;

    // Compute Adjusted Source Canvas where each tile will be guaranteed 1:1 square
    const adjustedCanvas = document.createElement("canvas");
    const adjCtx = adjustedCanvas.getContext("2d");

    let finalTileSourceSize = 0;
    let padColor = padColorHex.value;
    if (padColor !== "transparent" && !padColor.startsWith("#")) {
      padColor = "#000000";
    }

    // Coordinates used for visual red-overlay in preview canvas
    let cropOrPadOverlayInfo = null;

    if (mode === "crop") {
      // SMART CENTER CROP:
      // We crop the original image so that cropW / cropH === cols / rows
      let cropW, cropH, cropX, cropY;
      if (originalImageRatio > targetGridRatio) {
        // Image is wider than grid: crop left & right
        cropH = origH;
        cropW = Math.round(origH * targetGridRatio);
        cropX = Math.round((origW - cropW) / 2);
        cropY = 0;
      } else {
        // Image is taller than grid: crop top & bottom
        cropW = origW;
        cropH = Math.round(origW / targetGridRatio);
        cropX = 0;
        cropY = Math.round((origH - cropH) / 2);
      }

      finalTileSourceSize = Math.floor(cropW / cols);
      const alignedW = finalTileSourceSize * cols;
      const alignedH = finalTileSourceSize * rows;

      adjustedCanvas.width = alignedW;
      adjustedCanvas.height = alignedH;

      adjCtx.imageSmoothingEnabled = true;
      adjCtx.imageSmoothingQuality = "high";
      adjCtx.drawImage(loadedImage, cropX, cropY, cropW, cropH, 0, 0, alignedW, alignedH);

      cropOrPadOverlayInfo = {
        mode: "crop",
        cropX, cropY, cropW, cropH,
        origW, origH
      };

    } else if (mode === "pad") {
      // CANVAS PAD:
      // We expand the canvas so that padW / padH === cols / rows and center the original image
      let targetW, targetH;
      if (originalImageRatio > targetGridRatio) {
        // Image is wider than grid: expand height
        targetW = origW;
        targetH = Math.round(origW / targetGridRatio);
      } else {
        // Image is taller than grid: expand width
        targetH = origH;
        targetW = Math.round(origH * targetGridRatio);
      }

      finalTileSourceSize = Math.floor(targetW / cols);
      const alignedW = finalTileSourceSize * cols;
      const alignedH = finalTileSourceSize * rows;

      adjustedCanvas.width = alignedW;
      adjustedCanvas.height = alignedH;

      adjCtx.clearRect(0, 0, alignedW, alignedH);
      if (padColor !== "transparent") {
        adjCtx.fillStyle = padColor;
        adjCtx.fillRect(0, 0, alignedW, alignedH);
      }

      const drawX = Math.round((alignedW - origW) / 2);
      const drawY = Math.round((alignedH - origH) / 2);

      adjCtx.imageSmoothingEnabled = true;
      adjCtx.imageSmoothingQuality = "high";
      adjCtx.drawImage(loadedImage, drawX, drawY, origW, origH);

      cropOrPadOverlayInfo = {
        mode: "pad",
        drawX, drawY, origW, origH,
        alignedW, alignedH
      };

    } else if (mode === "stretch") {
      // FIT & SCALE:
      // Directly scale the whole image into cols * baseSquare by rows * baseSquare
      finalTileSourceSize = Math.max(Math.floor(origW / cols), Math.floor(origH / rows));
      const alignedW = finalTileSourceSize * cols;
      const alignedH = finalTileSourceSize * rows;

      adjustedCanvas.width = alignedW;
      adjustedCanvas.height = alignedH;

      adjCtx.imageSmoothingEnabled = true;
      adjCtx.imageSmoothingQuality = "high";
      adjCtx.drawImage(loadedImage, 0, 0, origW, origH, 0, 0, alignedW, alignedH);

      cropOrPadOverlayInfo = {
        mode: "stretch"
      };
    }

    // Determine target output resolution per tile
    const resSetting = selectTileRes.value;
    let targetOutputTileSize = finalTileSourceSize;
    if (resSetting === "1024") targetOutputTileSize = 1024;
    else if (resSetting === "512") targetOutputTileSize = 512;
    else if (resSetting === "256") targetOutputTileSize = 256;

    metaTileDims.textContent = `${targetOutputTileSize} × ${targetOutputTileSize} px (1:1)`;

    // Draw Main Interactive Preview Canvas
    drawPreviewCanvas(adjustedCanvas, cols, rows, cropOrPadOverlayInfo);

    // Slice individual square decal tiles
    sliceTilesAndBuildGallery(adjustedCanvas, cols, rows, targetOutputTileSize);
  }

  // Adjuster Banner messaging
  function updateAdjusterBanner(isPerfect, originalRatio, targetGridRatio, cols, rows) {
    if (isPerfect) {
      adjusterBanner.className = "adjuster-banner is-perfect";
      adjusterStatusPill.textContent = "Perfect 1:1 Square Grid";
      adjusterStatusPill.style.color = "var(--color-success)";
      adjusterBannerDesc.textContent = `The original image aspect ratio matches this ${cols}×${rows} grid cleanly. Every slice is natively a perfect square decal with 0% image loss.`;
    } else {
      adjusterBanner.className = "adjuster-banner";
      adjusterStatusPill.textContent = "Auto Adjuster Active";
      adjusterStatusPill.style.color = "var(--color-warning)";
      const origAspectStr = originalRatio.toFixed(2);
      const targetAspectStr = targetGridRatio.toFixed(2);
      adjusterBannerDesc.innerHTML = `Original aspect ratio (<strong>${origAspectStr}:1</strong>) differs from target <strong>${cols}×${rows}</strong> grid (<strong>${targetAspectStr}:1</strong>). The Auto Adjuster guarantees that every exported decal tile is a pixel-perfect <strong>1:1 square</strong> for Roblox.`;
    }
  }

  // Draw Main Preview Canvas with Cut Overlay & Grid Numbers
  function drawPreviewCanvas(adjustedCanvas, cols, rows, overlayInfo) {
    if (!previewCanvas) return;

    previewCanvas.width = adjustedCanvas.width;
    previewCanvas.height = adjustedCanvas.height;
    const ctx = previewCanvas.getContext("2d");

    // 1. Draw adjusted image
    ctx.drawImage(adjustedCanvas, 0, 0);

    const tileW = adjustedCanvas.width / cols;
    const tileH = adjustedCanvas.height / rows;

    // 2. Draw cut grid lines
    ctx.save();
    ctx.strokeStyle = "#2aa198"; // Northstar cyan
    ctx.lineWidth = Math.max(2, Math.round(adjustedCanvas.width / 500));
    ctx.setLineDash([8, 6]);

    for (let c = 1; c < cols; c++) {
      const x = Math.round(c * tileW);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, adjustedCanvas.height);
      ctx.stroke();
    }

    for (let r = 1; r < rows; r++) {
      const y = Math.round(r * tileH);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(adjustedCanvas.width, y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Draw Quadrant Badges on Preview
    const fontSize = Math.max(14, Math.round(tileW * 0.08));
    ctx.font = `bold ${fontSize}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let index = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = Math.round((c + 0.5) * tileW);
        const cy = Math.round((r + 0.5) * tileH);

        const badgeText = `#${index} (R${r + 1}, C${c + 1})`;
        const textMetrics = ctx.measureText(badgeText);
        const padX = fontSize * 0.5;
        const padY = fontSize * 0.35;
        const bgW = textMetrics.width + padX * 2;
        const bgH = fontSize + padY * 2;

        ctx.fillStyle = "rgba(0, 43, 54, 0.82)";
        ctx.strokeStyle = "#1b5361";
        ctx.lineWidth = 1;
        ctx.fillRect(cx - bgW / 2, cy - bgH / 2, bgW, bgH);
        ctx.strokeRect(cx - bgW / 2, cy - bgH / 2, bgW, bgH);

        ctx.fillStyle = "#eee8d5";
        ctx.fillText(badgeText, cx, cy);

        index++;
      }
    }
  }

  // Slices individual 1:1 square tiles and populates the gallery
  function sliceTilesAndBuildGallery(adjustedCanvas, cols, rows, targetTileSize) {
    renderedTilesData = [];
    tilesGrid.innerHTML = "";

    const tileSourceW = adjustedCanvas.width / cols;
    const tileSourceH = adjustedCanvas.height / rows;
    const totalTiles = cols * rows;
    const prefix = inputPrefix.value || "Billboard_Decal";

    let tileIndex = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const curRow = r + 1;
        const curCol = c + 1;
        const curIndex = tileIndex++;

        // Create individual slice canvas
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = targetTileSize;
        sliceCanvas.height = targetTileSize;
        const sCtx = sliceCanvas.getContext("2d");

        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = "high";

        // Extract sub-region from adjustedCanvas
        const sx = Math.round(c * tileSourceW);
        const sy = Math.round(r * tileSourceH);
        const sw = Math.round(tileSourceW);
        const sh = Math.round(tileSourceH);

        sCtx.drawImage(adjustedCanvas, sx, sy, sw, sh, 0, 0, targetTileSize, targetTileSize);

        const filename = formatTileFilename(prefix, curRow, curCol, curIndex, cols, rows);
        const dataUrl = sliceCanvas.toDataURL("image/png");

        const tileRecord = {
          name: filename,
          dataUrl: dataUrl,
          canvas: sliceCanvas,
          col: curCol,
          row: curRow,
          index: curIndex,
          total: totalTiles,
          width: targetTileSize,
          height: targetTileSize
        };

        renderedTilesData.push(tileRecord);
        appendTileToGallery(tileRecord);
      }
    }

    updateNamingPreview();
    exportSummaryText.textContent = `Ready to export ${totalTiles} square decal${totalTiles === 1 ? "" : "s"} (${targetTileSize}×${targetTileSize} px each).`;
  }

  // Appends a single card to the gallery UI
  function appendTileToGallery(tile) {
    const card = document.createElement("div");
    card.className = "tile-card";

    card.innerHTML = `
      <div class="tile-thumb-wrap">
        <img src="${tile.dataUrl}" alt="${tile.name}" class="tile-thumb-img">
        <span class="tile-order-badge">#${tile.index}</span>
        <span class="tile-pos-badge">R${tile.row} : C${tile.col}</span>
      </div>
      <div class="tile-info">
        <span class="tile-filename" title="${tile.name}">${tile.name}</span>
        <span class="tile-dims">${tile.width} &times; ${tile.height} px (Square 1:1)</span>
        <button type="button" class="tile-download-btn" data-index="${tile.index}">
          Download Tile &darr;
        </button>
      </div>
    `;

    const dlBtn = card.querySelector(".tile-download-btn");
    dlBtn.addEventListener("click", () => {
      downloadSingleTile(tile);
    });

    tilesGrid.appendChild(card);
  }

  function downloadSingleTile(tile) {
    const a = document.createElement("a");
    a.href = tile.dataUrl;
    a.download = tile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloaded ${tile.name}`);
  }

  // Export all as individual PNGs
  function downloadAllAsIndividualPngs() {
    if (renderedTilesData.length === 0) return;

    renderedTilesData.forEach((tile, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = tile.dataUrl;
        a.download = tile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, i * 200);
    });

    showToast(`Downloading all ${renderedTilesData.length} tiles...`);
  }

  // Export all as ZIP file using JSZip
  function downloadAsZip() {
    if (renderedTilesData.length === 0) return;

    if (typeof JSZip === "undefined") {
      showToast("JSZip library is still loading, please try again in a second.");
      return;
    }

    const zip = new JSZip();
    const prefix = sanitizeFilename(inputPrefix.value) || "Roblox_Decals";
    const zipFolder = zip.folder(prefix);

    // Add Readme / Upload Instructions to ZIP
    const readmeContent = [
      `Roblox Large Image Decal Splitter`,
      `Inspired by Sky Building on Roblox & TinselCity`,
      `----------------------------------------------------`,
      `Total Decal Tiles: ${renderedTilesData.length}`,
      `Tile Resolution: ${renderedTilesData[0].width}x${renderedTilesData[0].height} px (1:1 square)`,
      ``,
      `Roblox Upload Instructions:`,
      `1. Go to the Roblox Creator Dashboard -> Creations -> Decals:`,
      `   https://create.roblox.com/dashboard/creations?activeTab=Decal`,
      `2. Upload each file in this archive. Notice each is titled with Row (R) and Column (C).`,
      `3. In Roblox Studio, place adjacent Parts arranged in ${inputCols.value} columns and ${inputRows.value} rows.`,
      `4. Insert a Decal object on each face and set its Texture to the corresponding asset ID.`,
      `----------------------------------------------------`,
      `Generated with NORTHSTAR's tools`
    ].join("\r\n");

    zip.file("README_ROBLOX_INSTRUCTIONS.txt", readmeContent);

    // Convert each canvas to PNG blob and add to ZIP
    let processed = 0;
    btnDownloadZip.disabled = true;
    btnDownloadZip.textContent = `Packaging ZIP (0/${renderedTilesData.length})...`;

    renderedTilesData.forEach((tile) => {
      tile.canvas.toBlob((blob) => {
        zipFolder.file(tile.name, blob);
        processed++;
        btnDownloadZip.textContent = `Packaging ZIP (${processed}/${renderedTilesData.length})...`;

        if (processed === renderedTilesData.length) {
          btnDownloadZip.textContent = "Compressing ZIP...";
          zip.generateAsync({ type: "blob" }).then((content) => {
            const zipName = `${prefix}_${renderedTilesData.length}_parts.zip`;
            const a = document.createElement("a");
            a.href = URL.createObjectURL(content);
            a.download = zipName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            btnDownloadZip.disabled = false;
            btnDownloadZip.textContent = "Download All as ZIP (.zip)";
            showToast(`Downloaded ${zipName}!`);
          }).catch((err) => {
            console.error("ZIP Generation error:", err);
            btnDownloadZip.disabled = false;
            btnDownloadZip.textContent = "Download All as ZIP (.zip)";
            showToast("Failed to generate ZIP archive.");
          });
        }
      }, "image/png");
    });
  }

  // Procedural Sample 16:9 Billboard (Neon Sci-Fi Sky City skyline)
  function loadSamplePicture() {
    const sCanvas = document.createElement("canvas");
    sCanvas.width = 1920;
    sCanvas.height = 1080;
    const ctx = sCanvas.getContext("2d");

    // Sky gradient (Deep night blue to vibrant magenta horizon)
    const sky = ctx.createLinearGradient(0, 0, 0, 800);
    sky.addColorStop(0, "#010814");
    sky.addColorStop(0.5, "#0b1c3d");
    sky.addColorStop(0.8, "#3d134b");
    sky.addColorStop(1, "#871f68");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1920, 1080);

    // Distant futuristic glowing moon / planet
    const moonGrad = ctx.createRadialGradient(1450, 240, 10, 1450, 240, 180);
    moonGrad.addColorStop(0, "#fff5ea");
    moonGrad.addColorStop(0.3, "#ffd27d");
    moonGrad.addColorStop(0.7, "rgba(255, 120, 180, 0.4)");
    moonGrad.addColorStop(1, "rgba(255, 120, 180, 0)");
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(1450, 240, 180, 0, Math.PI * 2);
    ctx.fill();

    // Distant Stars
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 90; i++) {
      const sx = (Math.sin(i * 123) * 0.5 + 0.5) * 1920;
      const sy = (Math.cos(i * 321) * 0.5 + 0.5) * 550;
      const sr = (i % 3) + 1;
      ctx.fillRect(sx, sy, sr, sr);
    }

    // Sky City / TinselCity Skyline Silhouettes
    const towers = [
      { x: 100, w: 140, h: 560, color: "#061324" },
      { x: 260, w: 90, h: 420, color: "#08192e" },
      { x: 370, w: 200, h: 680, color: "#040e1b" },
      { x: 600, w: 160, h: 500, color: "#091c33" },
      { x: 780, w: 240, h: 740, color: "#030a13" },
      { x: 1040, w: 120, h: 460, color: "#07172b" },
      { x: 1180, w: 280, h: 620, color: "#05111f" },
      { x: 1480, w: 150, h: 520, color: "#091b30" },
      { x: 1650, w: 220, h: 690, color: "#030b15" },
    ];

    towers.forEach((t) => {
      ctx.fillStyle = t.color;
      ctx.fillRect(t.x, 1080 - t.h, t.w, t.h);

      // Glowing Cyberpunk Windows
      ctx.fillStyle = (t.x % 2 === 0) ? "#2aa198" : "#f173ac";
      for (let wy = 1080 - t.h + 30; wy < 1000; wy += 26) {
        for (let wx = t.x + 15; wx < t.x + t.w - 15; wx += 20) {
          if ((wx + wy) % 5 === 0) {
            ctx.fillRect(wx, wy, 8, 12);
          }
        }
      }
    });

    // Foreground High-Tech Sky Bridge
    ctx.fillStyle = "#02070e";
    ctx.fillRect(0, 880, 1920, 200);

    // Neon Billboard Title on the skyline
    ctx.font = "bold 64px -apple-system, sans-serif";
    ctx.fillStyle = "#2aa198";
    ctx.shadowColor = "#2aa198";
    ctx.shadowBlur = 25;
    ctx.fillText("SKY BUILDING • TINSELCITY", 420, 480);

    ctx.font = "bold 32px -apple-system, sans-serif";
    ctx.fillStyle = "#eee8d5";
    ctx.shadowBlur = 10;
    ctx.fillText("ROBLOX PANORAMIC ADVERTISING BOARD", 580, 540);
    ctx.shadowBlur = 0;

    const img = new Image();
    img.onload = function () {
      sourceFileName = "TinselCity_Skyline_Billboard.png";
      setupLoadedImage(img);
      showToast("Loaded sample 16:9 Billboard");
    };
    img.src = sCanvas.toDataURL("image/png");
  }

  // Toast Notification
  function showToast(message) {
    let toast = document.getElementById("toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");

    if (window.toastTimeout) {
      clearTimeout(window.toastTimeout);
    }

    window.toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(successMsg || "Copied to clipboard");
      }).catch(() => {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand("copy");
      showToast(successMsg || "Copied to clipboard");
    } catch (err) {
      showToast("Failed to copy to clipboard");
    }
    document.body.removeChild(textArea);
  }

  // Start app
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
