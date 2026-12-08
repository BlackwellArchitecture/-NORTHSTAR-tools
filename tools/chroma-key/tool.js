/**
 * NORTHSTAR's tools - Chroma Key
 * Lossless green screen / chroma key removal for screenshots & animated GIFs,
 * plus Photoshop-style manual Magic Wand, Color Select, Erase & Restore tools.
 */

(function () {
  "use strict";

  // =========================================================================
  // STATE
  // =========================================================================
  const state = {
    loaded: false,
    isGif: false,
    fileName: "chroma-key",
    originalFileSize: 0,
    width: 0,
    height: 0,

    // Static image RGBA (Uint8ClampedArray) or GIF frames [{ width, height, delay, data }]
    staticData: null,
    gifFrames: [],
    gifFrameIndex: 0,
    gifLoopStart: 0,
    gifLoopEnd: 0,
    gifLoopDetected: false,
    gifLoopCandidates: [],
    gifPlaying: false,
    gifTimer: null,

    // UI modes
    activeTab: "auto", // "auto" | "manual"
    eyedropperActive: false,
    zoom: "fit", // "fit" | 1 | 2
    previewBg: "checker-dark",

    // Auto Chroma Key settings
    autoEnabled: true,
    keyColorHex: "#00ff00",
    keyR: 0,
    keyG: 255,
    keyB: 0,
    intensity: 42,
    smoothness: 18,
    despill: 65,
    choke: 0,

    // Manual Select tool settings
    manualTool: "wand", // "wand" | "color" | "erase" | "restore"
    manualTolerance: 32,
    manualSoftness: 10,
    brushSize: 24,
    manualOps: [],
    redoOps: [],
    isDrawingBrush: false,
    activeBrushOp: null,

    // Render scheduling
    renderPending: false,
    isExportingGif: false
  };

  // =========================================================================
  // DOM ELEMENTS
  // =========================================================================
  const el = {
    sharePageBtn: document.getElementById("share-page-btn"),
    dropzonePanel: document.getElementById("dropzone-panel"),
    btnBrowse: document.getElementById("btn-browse"),
    fileInput: document.getElementById("file-input"),
    btnSampleImg: document.getElementById("btn-sample-img"),
    btnSampleGif: document.getElementById("btn-sample-gif"),

    workbench: document.getElementById("workbench"),
    btnNewFile: document.getElementById("btn-new-file"),
    btnCompare: document.getElementById("btn-compare"),
    zoomBtns: document.querySelectorAll(".zoom-btn"),
    bgSwatches: document.querySelectorAll(".bg-swatch"),
    metaDims: document.getElementById("meta-dims"),
    metaType: document.getElementById("meta-type"),

    gifPlaybackBar: document.getElementById("gif-playback-bar"),
    btnGifPlay: document.getElementById("btn-gif-play"),
    btnGifPrev: document.getElementById("btn-gif-prev"),
    btnGifNext: document.getElementById("btn-gif-next"),
    gifScrubber: document.getElementById("gif-scrubber"),
    gifLoopHighlight: document.getElementById("gif-loop-highlight"),
    gifFrameLabel: document.getElementById("gif-frame-label"),
    gifDelayLabel: document.getElementById("gif-delay-label"),
    btnDetectLoop: document.getElementById("btn-detect-loop"),
    btnResetLoop: document.getElementById("btn-reset-loop"),
    gifLoopStatus: document.getElementById("gif-loop-status"),
    gifLoopStartInput: document.getElementById("gif-loop-start"),
    gifLoopEndInput: document.getElementById("gif-loop-end"),
    gifLoopCandidates: document.getElementById("gif-loop-candidates"),

    canvasModeBanner: document.getElementById("canvas-mode-banner"),
    canvasModeText: document.getElementById("canvas-mode-text"),
    btnCancelPicker: document.getElementById("btn-cancel-picker"),
    viewportStage: document.getElementById("viewport-stage"),
    canvasWrapper: document.getElementById("canvas-wrapper"),
    mainCanvas: document.getElementById("main-canvas"),
    compareCanvas: document.getElementById("compare-canvas"),
    compareBadge: document.getElementById("compare-badge"),

    modeTabs: document.querySelectorAll(".mode-tab"),
    autoStatusDot: document.getElementById("auto-status-dot"),
    manualOpsBadge: document.getElementById("manual-ops-badge"),
    panelAuto: document.getElementById("panel-auto"),
    panelManual: document.getElementById("panel-manual"),

    toggleAutoKey: document.getElementById("toggle-auto-key"),
    btnResetAuto: document.getElementById("btn-reset-auto"),
    colorPresetBtns: document.querySelectorAll(".color-preset-btn"),
    keyColorInput: document.getElementById("key-color-input"),
    keyColorHex: document.getElementById("key-color-hex"),
    btnEyedropper: document.getElementById("btn-eyedropper"),
    intensityPresetBtns: document.querySelectorAll(".preset-pill"),

    sliderIntensity: document.getElementById("slider-intensity"),
    valIntensity: document.getElementById("val-intensity"),
    sliderSmoothness: document.getElementById("slider-smoothness"),
    valSmoothness: document.getElementById("val-smoothness"),
    sliderDespill: document.getElementById("slider-despill"),
    valDespill: document.getElementById("val-despill"),
    sliderChoke: document.getElementById("slider-choke"),
    valChoke: document.getElementById("val-choke"),

    manualToolBtns: document.querySelectorAll(".manual-tool-btn"),
    btnUndo: document.getElementById("btn-undo"),
    btnRedo: document.getElementById("btn-redo"),
    btnClearManual: document.getElementById("btn-clear-manual"),
    groupManualTolerance: document.getElementById("group-manual-tolerance"),
    groupManualSoftness: document.getElementById("group-manual-softness"),
    groupBrushSize: document.getElementById("group-brush-size"),
    sliderManualTolerance: document.getElementById("slider-manual-tolerance"),
    valManualTolerance: document.getElementById("val-manual-tolerance"),
    sliderManualSoftness: document.getElementById("slider-manual-softness"),
    valManualSoftness: document.getElementById("val-manual-softness"),
    sliderBrushSize: document.getElementById("slider-brush-size"),
    valBrushSize: document.getElementById("val-brush-size"),
    manualToolHint: document.getElementById("manual-tool-hint"),

    exportStatic: document.getElementById("export-static"),
    exportStaticDims: document.getElementById("export-static-dims"),
    btnDownloadPng: document.getElementById("btn-download-png"),
    btnCopyPng: document.getElementById("btn-copy-png"),

    exportGif: document.getElementById("export-gif"),
    gifSizeInfo: document.getElementById("gif-size-info"),
    compressionCards: document.querySelectorAll(".compression-card"),
    gifOptColors: document.getElementById("gif-opt-colors"),
    gifOptScale: document.getElementById("gif-opt-scale"),
    gifOptFrames: document.getElementById("gif-opt-frames"),
    gifOptFuzz: document.getElementById("gif-opt-fuzz"),
    gifOptDither: document.getElementById("gif-opt-dither"),
    gifProgressWrap: document.getElementById("gif-progress-wrap"),
    gifProgressFill: document.getElementById("gif-progress-fill"),
    gifProgressText: document.getElementById("gif-progress-text"),
    btnExportGif: document.getElementById("btn-export-gif"),
    btnDownloadFramePng: document.getElementById("btn-download-frame-png"),

    toast: document.getElementById("toast")
  };

  const mainCtx = el.mainCanvas.getContext("2d", { willReadFrequently: true });
  const compareCtx = el.compareCanvas.getContext("2d", { willReadFrequently: true });

  // =========================================================================
  // UTILITIES
  // =========================================================================
  let toastTimeout = null;
  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.toast.classList.remove("show");
    }, 2400);
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "--";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return {
      r: parseInt(clean.substring(0, 2), 16) || 0,
      g: parseInt(clean.substring(2, 4), 16) || 0,
      b: parseInt(clean.substring(4, 6), 16) || 0
    };
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
        .join("")
    );
  }

  function getCurrentSourceData() {
    if (state.isGif) {
      const f = state.gifFrames[state.gifFrameIndex];
      return f ? f.data : null;
    }
    return state.staticData;
  }

  // =========================================================================
  // CHROMA KEY & MANUAL MASK ENGINE
  // =========================================================================

  function computeManualMask(srcRgba, width, height, ops) {
    if (!ops || ops.length === 0) return null;

    const total = width * height;
    // maskType: 0 = auto, 1 = manual alpha override, 2 = manual restore original
    const maskType = new Uint8Array(total);
    const maskAlpha = new Uint8Array(total);

    for (let o = 0; o < ops.length; o++) {
      const op = ops[o];

      if (op.type === "wand") {
        applyMagicWand(srcRgba, width, height, op, maskType, maskAlpha);
      } else if (op.type === "color") {
        applyColorSelect(srcRgba, width, height, op, maskType, maskAlpha);
      } else if (op.type === "erase" || op.type === "restore") {
        applyBrushOp(width, height, op, maskType, maskAlpha);
      }
    }

    return { maskType, maskAlpha };
  }

  function applyMagicWand(srcRgba, width, height, op, maskType, maskAlpha) {
    const sx = Math.max(0, Math.min(width - 1, op.x));
    const sy = Math.max(0, Math.min(height - 1, op.y));
    const total = width * height;
    const startIdx = sy * width + sx;

    // For GIFs, use stored clicked RGB so the wand targets the same color across frames
    const seedR = op.r;
    const seedG = op.g;
    const seedB = op.b;

    const tol = op.tolerance * 2.55; // 1..255
    const soft = op.softness * 2.2;
    const hardSq = tol * tol;
    const softLimit = tol + soft;
    const softSq = softLimit * softLimit;

    // Verify start pixel is reasonably close on current frame (for GIFs)
    const sOff = startIdx * 4;
    const sdR = srcRgba[sOff] - seedR;
    const sdG = srcRgba[sOff + 1] - seedG;
    const sdB = srcRgba[sOff + 2] - seedB;
    if (sdR * sdR + sdG * sdG + sdB * sdB > softSq * 1.5 + 400) {
      return;
    }

    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    visited[startIdx] = 1;
    queue[tail++] = startIdx;

    while (head < tail) {
      const idx = queue[head++];
      const off = idx * 4;
      const dr = srcRgba[off] - seedR;
      const dg = srcRgba[off + 1] - seedG;
      const db = srcRgba[off + 2] - seedB;
      const distSq = dr * dr + dg * dg + db * db;

      if (distSq <= hardSq) {
        maskType[idx] = 1;
        maskAlpha[idx] = 0;
      } else if (soft > 0 && distSq < softSq) {
        const dist = Math.sqrt(distSq);
        const a = Math.round(((dist - tol) / soft) * 255);
        if (maskType[idx] !== 1 || a < maskAlpha[idx]) {
          maskType[idx] = 1;
          maskAlpha[idx] = a;
        }
        // Soft edge pixels do not propagate further
        continue;
      } else {
        continue;
      }

      const x = idx % width;
      const y = (idx - x) / width;

      if (x > 0 && !visited[idx - 1]) {
        visited[idx - 1] = 1;
        queue[tail++] = idx - 1;
      }
      if (x + 1 < width && !visited[idx + 1]) {
        visited[idx + 1] = 1;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && !visited[idx - width]) {
        visited[idx - width] = 1;
        queue[tail++] = idx - width;
      }
      if (y + 1 < height && !visited[idx + width]) {
        visited[idx + width] = 1;
        queue[tail++] = idx + width;
      }
    }
  }

  function applyColorSelect(srcRgba, width, height, op, maskType, maskAlpha) {
    const seedR = op.r;
    const seedG = op.g;
    const seedB = op.b;
    const tol = op.tolerance * 2.55;
    const soft = op.softness * 2.2;
    const hardSq = tol * tol;
    const softLimit = tol + soft;
    const softSq = softLimit * softLimit;
    const total = width * height;

    for (let idx = 0; idx < total; idx++) {
      const off = idx * 4;
      const dr = srcRgba[off] - seedR;
      const dg = srcRgba[off + 1] - seedG;
      const db = srcRgba[off + 2] - seedB;
      const distSq = dr * dr + dg * dg + db * db;

      if (distSq <= hardSq) {
        maskType[idx] = 1;
        maskAlpha[idx] = 0;
      } else if (soft > 0 && distSq < softSq) {
        const dist = Math.sqrt(distSq);
        const a = Math.round(((dist - tol) / soft) * 255);
        if (maskType[idx] !== 1 || a < maskAlpha[idx]) {
          maskType[idx] = 1;
          maskAlpha[idx] = a;
        }
      }
    }
  }

  function applyBrushOp(width, height, op, maskType, maskAlpha) {
    const radius = Math.max(1, op.brushSize / 2);
    const rSq = radius * radius;
    const isRestore = op.type === "restore";
    const pts = op.points;

    function stampCircle(cx, cy) {
      const minX = Math.max(0, Math.floor(cx - radius));
      const maxX = Math.min(width - 1, Math.ceil(cx + radius));
      const minY = Math.max(0, Math.floor(cy - radius));
      const maxY = Math.min(height - 1, Math.ceil(cy + radius));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - cy;
        const dySq = dy * dy;
        const rowOff = y * width;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx;
          if (dx * dx + dySq <= rSq) {
            const idx = rowOff + x;
            if (isRestore) {
              maskType[idx] = 2;
              maskAlpha[idx] = 255;
            } else {
              maskType[idx] = 1;
              maskAlpha[idx] = 0;
            }
          }
        }
      }
    }

    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      stampCircle(p1.x, p1.y);
      if (i > 0) {
        const p0 = pts[i - 1];
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const step = Math.max(1, radius * 0.35);
        if (dist > step) {
          const steps = Math.ceil(dist / step);
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            stampCircle(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t);
          }
        }
      }
    }
  }

  function processFrameData(srcRgba, width, height) {
    const out = new Uint8ClampedArray(srcRgba.length);
    const total = width * height;

    // 1. Auto Chroma Key pass (YCbCr chroma distance + smart despill)
    if (state.autoEnabled && state.intensity > 0) {
      const kR = state.keyR;
      const kG = state.keyG;
      const kB = state.keyB;

      const kY = 0.299 * kR + 0.587 * kG + 0.114 * kB;
      const kCb = -0.168736 * kR - 0.331264 * kG + 0.5 * kB + 128;
      const kCr = 0.5 * kR - 0.418688 * kG - 0.081312 * kB + 128;

      // Dominant key channel for despill: 0=R, 1=G, 2=B, 3=Magenta(R+B)
      let domMode = 1;
      if (kG >= kR && kG >= kB) {
        domMode = 1; // Green
      } else if (kB >= kR && kB >= kG) {
        domMode = 2; // Blue
      } else if (kR > 160 && kB > 160 && kG < 100) {
        domMode = 3; // Magenta
      } else {
        domMode = 0; // Red
      }

      const thresh = state.intensity * 1.35;
      const smooth = Math.max(1, state.smoothness * 0.75);
      const despillAmt = state.despill / 100;

      for (let i = 0; i < srcRgba.length; i += 4) {
        let r = srcRgba[i];
        let g = srcRgba[i + 1];
        let b = srcRgba[i + 2];
        const a = srcRgba[i + 3];

        if (a === 0) {
          out[i] = 0;
          out[i + 1] = 0;
          out[i + 2] = 0;
          out[i + 3] = 0;
          continue;
        }

        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        const cb = -0.168736 * r - 0.331264 * g + 0.5 * b + 128;
        const cr = 0.5 * r - 0.418688 * g - 0.081312 * b + 128;

        const dCb = cb - kCb;
        const dCr = cr - kCr;
        const dL = (y - kY) * 0.22;
        const dist = Math.sqrt(dCb * dCb + dCr * dCr + dL * dL);

        let newA = a;
        if (dist <= thresh) {
          newA = 0;
        } else if (dist < thresh + smooth) {
          newA = Math.round(a * ((dist - thresh) / smooth));
        }

        // Despill on remaining pixels
        if (newA > 0 && despillAmt > 0) {
          if (domMode === 1) {
            const limit = Math.max(r, b);
            if (g > limit) {
              g = Math.round(g - (g - limit) * despillAmt);
            }
          } else if (domMode === 2) {
            const limit = Math.max(r, g);
            if (b > limit) {
              b = Math.round(b - (b - limit) * despillAmt);
            }
          } else if (domMode === 3) {
            const limit = g;
            if (r > limit && b > limit) {
              const spill = Math.min(r, b) - limit;
              r = Math.round(r - spill * despillAmt);
              b = Math.round(b - spill * despillAmt);
            }
          } else {
            const limit = Math.max(g, b);
            if (r > limit) {
              r = Math.round(r - (r - limit) * despillAmt);
            }
          }
        }

        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
        out[i + 3] = newA;
      }

      // 2. Edge Choke (separable 1D alpha min-filter)
      if (state.choke > 0) {
        const radius = state.choke;
        const tempA = new Uint8Array(total);
        // Horizontal pass
        for (let y = 0; y < height; y++) {
          const row = y * width;
          for (let x = 0; x < width; x++) {
            let minA = 255;
            const x0 = Math.max(0, x - radius);
            const x1 = Math.min(width - 1, x + radius);
            for (let kx = x0; kx <= x1; kx++) {
              const aVal = out[(row + kx) * 4 + 3];
              if (aVal < minA) {
                minA = aVal;
                if (minA === 0) break;
              }
            }
            tempA[row + x] = minA;
          }
        }
        // Vertical pass
        for (let y = 0; y < height; y++) {
          const y0 = Math.max(0, y - radius);
          const y1 = Math.min(height - 1, y + radius);
          for (let x = 0; x < width; x++) {
            let minA = 255;
            for (let ky = y0; ky <= y1; ky++) {
              const aVal = tempA[ky * width + x];
              if (aVal < minA) {
                minA = aVal;
                if (minA === 0) break;
              }
            }
            out[(y * width + x) * 4 + 3] = minA;
          }
        }
      }
    } else {
      out.set(srcRgba);
    }

    // 3. Apply Manual Select / Brush Layer
    if (state.manualOps.length > 0) {
      const mask = computeManualMask(srcRgba, width, height, state.manualOps);
      if (mask) {
        const { maskType, maskAlpha } = mask;
        for (let idx = 0; idx < total; idx++) {
          const m = maskType[idx];
          if (m === 0) continue;
          const off = idx * 4;
          if (m === 1) {
            if (maskAlpha[idx] < out[off + 3]) {
              out[off + 3] = maskAlpha[idx];
            }
          } else if (m === 2) {
            // Restore original pixel completely
            out[off] = srcRgba[off];
            out[off + 1] = srcRgba[off + 1];
            out[off + 2] = srcRgba[off + 2];
            out[off + 3] = srcRgba[off + 3];
          }
        }
      }
    }

    return out;
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function scheduleRender() {
    if (!state.loaded || state.renderPending) return;
    state.renderPending = true;
    requestAnimationFrame(() => {
      state.renderPending = false;
      renderCurrentFrame();
    });
  }

  function renderCurrentFrame() {
    const src = getCurrentSourceData();
    if (!src) return;

    const processed = processFrameData(src, state.width, state.height);
    const imgData = new ImageData(processed, state.width, state.height);
    mainCtx.putImageData(imgData, 0, 0);

    // Keep compare canvas updated with original unkeyed frame
    const origData = new ImageData(new Uint8ClampedArray(src), state.width, state.height);
    compareCtx.putImageData(origData, 0, 0);
  }

  // =========================================================================
  // LOADING MEDIA (SCREENSHOT / IMAGE / ANIMATED GIF)
  // =========================================================================
  function resetGifPlayback() {
    if (state.gifTimer) {
      clearTimeout(state.gifTimer);
      state.gifTimer = null;
    }
    state.gifPlaying = false;
  }

  function loadMediaSuccess(opts) {
    resetGifPlayback();

    state.loaded = true;
    state.isGif = !!opts.isGif;
    state.fileName = (opts.fileName || "chroma-key").replace(/\.[^.]+$/, "");
    state.originalFileSize = opts.fileSize || 0;
    state.width = opts.width;
    state.height = opts.height;
    state.staticData = opts.staticData || null;
    state.gifFrames = opts.gifFrames || [];
    state.gifFrameIndex = 0;
    state.gifLoopStart = 0;
    state.gifLoopEnd = Math.max(0, state.gifFrames.length - 1);
    state.gifLoopDetected = false;
    state.gifLoopCandidates = [];
    state.manualOps = [];
    state.redoOps = [];
    state.eyedropperActive = false;

    el.mainCanvas.width = state.width;
    el.mainCanvas.height = state.height;
    el.compareCanvas.width = state.width;
    el.compareCanvas.height = state.height;

    el.dropzonePanel.classList.add("hidden");
    el.workbench.classList.remove("hidden");

    el.metaDims.textContent = `${state.width} \u00d7 ${state.height} px`;
    el.exportStaticDims.textContent = `${state.width} \u00d7 ${state.height} px`;

    if (state.isGif) {
      el.metaType.textContent = `GIF (${state.gifFrames.length} frames)`;
      el.gifPlaybackBar.classList.remove("hidden");
      el.exportStatic.classList.add("hidden");
      el.exportGif.classList.remove("hidden");
      el.gifScrubber.max = String(Math.max(0, state.gifFrames.length - 1));
      el.gifScrubber.value = "0";
      el.gifLoopStartInput.min = "1";
      el.gifLoopStartInput.max = String(Math.max(1, state.gifFrames.length));
      el.gifLoopEndInput.min = "1";
      el.gifLoopEndInput.max = String(Math.max(1, state.gifFrames.length));
      el.gifLoopCandidates.innerHTML = "";
      el.gifLoopCandidates.classList.add("hidden");
      el.gifSizeInfo.textContent = `Original: ${formatBytes(state.originalFileSize)}`;
      updateLoopTrimUI();
      updateGifFrameUI();
      startGifPlayback();
    } else {
      el.metaType.textContent = "LOSSLESS PNG";
      el.gifPlaybackBar.classList.add("hidden");
      el.exportStatic.classList.remove("hidden");
      el.exportGif.classList.add("hidden");
    }

    updateZoomUI();
    updateManualHistoryUI();
    updateCanvasModeBanner();
    renderCurrentFrame();
  }

  async function handleFile(file) {
    if (!file) return;

    const buf = await file.arrayBuffer();
    const headerBytes = new Uint8Array(buf, 0, Math.min(6, buf.byteLength));
    const headerStr = String.fromCharCode.apply(null, headerBytes);
    const isGif = headerStr === "GIF87a" || headerStr === "GIF89a";

    if (isGif) {
      try {
        const decoded = window.GIFCodec.decode(buf);
        loadMediaSuccess({
          isGif: true,
          fileName: file.name || "animation.gif",
          fileSize: buf.byteLength,
          width: decoded.width,
          height: decoded.height,
          gifFrames: decoded.frames
        });
        showToast(`Loaded GIF (${decoded.frames.length} frames, ${decoded.width}\u00d7${decoded.height})`);
      } catch (err) {
        console.error(err);
        showToast("Could not decode GIF: " + err.message);
      }
      return;
    }

    // Static image (PNG, JPEG, WebP, BMP, etc.) — preserve exact naturalWidth x naturalHeight
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      URL.revokeObjectURL(url);

      loadMediaSuccess({
        isGif: false,
        fileName: file.name || "screenshot.png",
        fileSize: file.size,
        width: w,
        height: h,
        staticData: new Uint8ClampedArray(imgData.data)
      });
      showToast(`Loaded image (${w}\u00d7${h} px, original resolution)`);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast("Failed to load image file.");
    };
    img.src = url;
  }

  // =========================================================================
  // SAMPLE GENERATORS (STATIC GREEN-SCREEN & ANIMATED GREEN-SCREEN GIF)
  // =========================================================================
  function drawSampleCharacter(ctx, w, h, phase) {
    // Pure green screen background
    ctx.fillStyle = "#00ff00";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    const cx = w * 0.5;
    const cy = h * 0.52 + Math.sin(phase) * (h * 0.05);
    const scale = Math.min(w, h) / 480;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Wings (red with dark shading)
    const wingFlap = Math.sin(phase * 2) * 0.12;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.rotate(wingFlap);
      const grad = ctx.createLinearGradient(0, -120, 170, 90);
      grad.addColorStop(0, "#b80000");
      grad.addColorStop(0.6, "#660000");
      grad.addColorStop(1, "#2a0000");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(20, -40);
      ctx.quadraticCurveTo(130, -150, 185, 65);
      ctx.quadraticCurveTo(120, 95, 70, 30);
      ctx.quadraticCurveTo(45, 50, 20, 20);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#180404";
      ctx.stroke();
      ctx.restore();
    }

    // Torso (dark crimson + gold trim)
    ctx.fillStyle = "#1a0a0a";
    ctx.fillRect(-52, 8, 104, 108);
    ctx.strokeStyle = "#d4a62a";
    ctx.lineWidth = 4;
    ctx.strokeRect(-50, 10, 100, 104);

    // Diagonal sash
    ctx.strokeStyle = "#8a1212";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(-48, 96);
    ctx.lineTo(48, 22);
    ctx.stroke();

    // Yellow arms (tests that yellow is preserved when green is keyed!)
    ctx.fillStyle = "#e6c822";
    ctx.strokeStyle = "#947c0c";
    ctx.lineWidth = 3;
    ctx.fillRect(-94, 14, 38, 86);
    ctx.strokeRect(-94, 14, 38, 86);
    ctx.fillRect(56, 14, 38, 86);
    ctx.strokeRect(56, 14, 38, 86);

    // Legs
    ctx.fillStyle = "#1a0808";
    ctx.fillRect(-46, 118, 40, 74);
    ctx.fillRect(6, 118, 40, 74);
    ctx.strokeStyle = "#d4a62a";
    ctx.lineWidth = 3;
    ctx.strokeRect(-46, 118, 40, 74);
    ctx.strokeRect(6, 118, 40, 74);

    // Antlers
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.beginPath();
      ctx.moveTo(30, -90);
      ctx.quadraticCurveTo(68, -135, 92, -168);
      ctx.moveTo(58, -125);
      ctx.lineTo(84, -122);
      ctx.moveTo(74, -148);
      ctx.lineTo(68, -172);
      ctx.stroke();
      ctx.restore();
    }

    // Pumpkin Head
    const headGrad = ctx.createRadialGradient(18, -68, 8, 0, -58, 68);
    headGrad.addColorStop(0, "#e51b1b");
    headGrad.addColorStop(0.55, "#8f0707");
    headGrad.addColorStop(1, "#180404");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(0, -58, 56, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Yellow glowing eyes
    ctx.fillStyle = "#f2d61b";
    ctx.beginPath();
    ctx.moveTo(-36, -68);
    ctx.lineTo(-10, -64);
    ctx.lineTo(-16, -48);
    ctx.lineTo(-34, -52);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(36, -68);
    ctx.lineTo(10, -64);
    ctx.lineTo(16, -48);
    ctx.lineTo(34, -52);
    ctx.closePath();
    ctx.fill();

    // Mouth
    ctx.fillStyle = "#161d24";
    ctx.beginPath();
    ctx.roundRect(-28, -36, 56, 18, 6);
    ctx.fill();

    ctx.restore();
  }

  function loadSampleScreenshot() {
    const w = 800;
    const h = 600;
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext("2d", { willReadFrequently: true });
    drawSampleCharacter(ctx, w, h, 0.3);
    const imgData = ctx.getImageData(0, 0, w, h);

    loadMediaSuccess({
      isGif: false,
      fileName: "sample-greenscreen.png",
      fileSize: 0,
      width: w,
      height: h,
      staticData: new Uint8ClampedArray(imgData.data)
    });
    showToast("Loaded sample green-screen screenshot (800\u00d7600 px)");
  }

  async function loadSampleGif() {
    const w = 320;
    const h = 240;
    // 16 frames with a 10-frame true animation cycle (1.6 cycles)
    // so "Detect Loop" can demonstrate trimming off the jarring cut seamlessly!
    const cycleLen = 10;
    const frameCount = 16;
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext("2d", { willReadFrequently: true });

    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      const phase = ((i % cycleLen) / cycleLen) * Math.PI * 2;
      drawSampleCharacter(ctx, w, h, phase);
      const imgData = ctx.getImageData(0, 0, w, h);
      frames.push({
        width: w,
        height: h,
        delay: 90,
        data: new Uint8ClampedArray(imgData.data)
      });
    }

    // Encode once to get a realistic original byte size
    const blob = await window.GIFCodec.encode(frames, w, h, { maxColors: 128 });
    loadMediaSuccess({
      isGif: true,
      fileName: "sample-greenscreen.gif",
      fileSize: blob.size,
      width: w,
      height: h,
      gifFrames: frames
    });
    showToast(`Loaded sample green-screen GIF (${frameCount} frames, ${w}\u00d7${h})`);
  }

  // =========================================================================
  // GIF PLAYBACK & LOOP DETECTION CONTROLS
  // =========================================================================
  function isLoopTrimmed() {
    return (
      state.isGif &&
      state.gifFrames.length > 0 &&
      (state.gifLoopStart > 0 || state.gifLoopEnd < state.gifFrames.length - 1)
    );
  }

  function updateLoopTrimUI(statusMessage, matchClass) {
    if (!state.isGif) return;
    const total = state.gifFrames.length;
    const s = state.gifLoopStart;
    const e = state.gifLoopEnd;
    const count = e - s + 1;

    el.gifLoopStartInput.value = String(s + 1);
    el.gifLoopEndInput.value = String(e + 1);

    // Highlight active loop segment on scrubber track
    if (total > 1) {
      const leftPct = (s / (total - 1)) * 100;
      const rightPct = (e / (total - 1)) * 100;
      el.gifLoopHighlight.style.left = leftPct + "%";
      el.gifLoopHighlight.style.width = Math.max(2, rightPct - leftPct) + "%";
    } else {
      el.gifLoopHighlight.style.left = "0%";
      el.gifLoopHighlight.style.width = "100%";
    }

    const trimmed = isLoopTrimmed();
    el.btnResetLoop.classList.toggle("hidden", !trimmed);

    el.gifLoopStatus.classList.remove("match-high", "match-warn");
    if (statusMessage) {
      el.gifLoopStatus.textContent = statusMessage;
      if (matchClass) el.gifLoopStatus.classList.add(matchClass);
    } else if (trimmed) {
      el.gifLoopStatus.textContent = `Loop range: Frames ${s + 1}\u2013${e + 1} (${count} of ${total} frames)`;
      el.gifLoopStatus.classList.add("match-high");
    } else {
      el.gifLoopStatus.textContent = `Full GIF (${total} frames, untrimmed)`;
    }

    el.metaType.textContent = trimmed
      ? `GIF (${count}/${total} frames)`
      : `GIF (${total} frames)`;
  }

  function applyLoopRange(start, end, statusMessage, matchClass) {
    if (!state.isGif || state.gifFrames.length === 0) return;
    const maxIdx = state.gifFrames.length - 1;
    state.gifLoopStart = Math.max(0, Math.min(maxIdx, start));
    state.gifLoopEnd = Math.max(state.gifLoopStart, Math.min(maxIdx, end));

    if (state.gifFrameIndex < state.gifLoopStart || state.gifFrameIndex > state.gifLoopEnd) {
      state.gifFrameIndex = state.gifLoopStart;
    }

    updateLoopTrimUI(statusMessage, matchClass);
    updateGifFrameUI();
    renderCurrentFrame();
  }

  function computeFrameFingerprint(rgba, srcW, srcH, fpW, fpH) {
    // Downsample processed RGBA to fpW x fpH premultiplied RGBA fingerprint
    const fp = new Float32Array(fpW * fpH * 4);
    const xStep = srcW / fpW;
    const yStep = srcH / fpH;
    let p = 0;
    for (let y = 0; y < fpH; y++) {
      const sy = Math.min(srcH - 1, Math.floor((y + 0.5) * yStep));
      const rowOff = sy * srcW;
      for (let x = 0; x < fpW; x++) {
        const sx = Math.min(srcW - 1, Math.floor((x + 0.5) * xStep));
        const off = (rowOff + sx) * 4;
        const a = rgba[off + 3] / 255;
        fp[p++] = rgba[off] * a;
        fp[p++] = rgba[off + 1] * a;
        fp[p++] = rgba[off + 2] * a;
        fp[p++] = rgba[off + 3];
      }
    }
    return fp;
  }

  function fingerprintDiff(fpA, fpB) {
    let sum = 0;
    const len = fpA.length;
    for (let i = 0; i < len; i++) {
      const d = fpA[i] - fpB[i];
      sum += d < 0 ? -d : d;
    }
    return sum / len;
  }

  async function detectGifLoop() {
    if (!state.isGif) return;
    const n = state.gifFrames.length;
    if (n < 6) {
      showToast("GIF needs at least 6 frames to detect a seamless loop.");
      return;
    }

    el.btnDetectLoop.disabled = true;
    el.btnDetectLoop.textContent = "Analyzing...";
    el.gifLoopStatus.textContent = "Analyzing frame motion & loop seams...";
    el.gifLoopStatus.classList.remove("match-high", "match-warn");

    // Yield once so button text updates before heavy computation
    await new Promise((r) => setTimeout(r, 10));

    try {
      const fpW = 48;
      const fpH = 48;
      const fingerprints = new Array(n);

      for (let i = 0; i < n; i++) {
        const processed = processFrameData(state.gifFrames[i].data, state.width, state.height);
        fingerprints[i] = computeFrameFingerprint(processed, state.width, state.height, fpW, fpH);
      }

      // Compute consecutive frame step diffs to gauge normal motion speed
      const stepDiffs = new Float32Array(n - 1);
      let totalStepDiff = 0;
      for (let i = 0; i < n - 1; i++) {
        const d = fingerprintDiff(fingerprints[i], fingerprints[i + 1]);
        stepDiffs[i] = d;
        totalStepDiff += d;
      }
      const avgStepDiff = totalStepDiff / Math.max(1, n - 1);

      if (avgStepDiff < 0.05) {
        updateLoopTrimUI("GIF appears static (no repeating motion detected)", "match-warn");
        showToast("GIF appears static — no loop cut needed.");
        return;
      }

      // Prefix sums of stepDiffs so we can check motion inside any [start..end] in O(1)
      const stepPrefix = new Float32Array(n);
      for (let i = 0; i < n - 1; i++) {
        stepPrefix[i + 1] = stepPrefix[i] + stepDiffs[i];
      }

      // Pairwise diff cache for speed
      const diffCache = new Float32Array(n * n);
      diffCache.fill(-1);
      function getDiff(a, b) {
        if (a === b) return 0;
        const idx = a < b ? a * n + b : b * n + a;
        let v = diffCache[idx];
        if (v < 0) {
          v = fingerprintDiff(fingerprints[a], fingerprints[b]);
          diffCache[idx] = v;
        }
        return v;
      }

      const minLen = Math.max(4, Math.floor(n * 0.22));
      const rawCandidates = [];

      // Search all candidate seamless loops [start .. end] where frame[end + 1] matches frame[start]
      for (let start = 0; start < n - minLen; start++) {
        for (let end = start + minLen - 1; end < n - 1; end++) {
          const len = end - start + 1;
          const innerMotion = (stepPrefix[end] - stepPrefix[start]) / Math.max(1, len - 1);
          // Skip frozen/static segments
          if (innerMotion < avgStepDiff * 0.35) continue;

          // Multi-frame temporal window matching (matches both pose AND velocity/direction)
          const nextIdx = end + 1;
          let errSum = getDiff(start, nextIdx);
          let wSum = 1.0;

          if (nextIdx + 1 < n && start + 1 <= end) {
            errSum += getDiff(start + 1, nextIdx + 1) * 0.7;
            wSum += 0.7;
          }
          if (start > 0) {
            errSum += getDiff(start - 1, end) * 0.7;
            wSum += 0.7;
          }
          if (nextIdx + 2 < n && start + 2 <= end) {
            errSum += getDiff(start + 2, nextIdx + 2) * 0.35;
            wSum += 0.35;
          }

          const seamErr = errSum / wSum;
          const ratio = seamErr / Math.max(avgStepDiff, 0.5);
          const confidence = Math.round(Math.max(0, Math.min(100, 100 * Math.exp(-0.55 * ratio))));

          // Tiny tie-breaker preferring earlier start & clean single-cycle length
          const score = seamErr + start * 0.0002 + len * 0.0001;
          rawCandidates.push({ start, end, len, seamErr, confidence, score });
        }
      }

      if (rawCandidates.length === 0) {
        updateLoopTrimUI("Could not find a repeating loop range", "match-warn");
        showToast("No loopable range found.");
        return;
      }

      rawCandidates.sort((a, b) => a.score - b.score);

      // Pick up to 3 distinct loop candidates
      const topCandidates = [];
      for (let i = 0; i < rawCandidates.length && topCandidates.length < 3; i++) {
        const c = rawCandidates[i];
        const tooClose = topCandidates.some(
          (t) => Math.abs(t.len - c.len) <= 1 && Math.abs(t.start - c.start) <= 2
        );
        if (!tooClose) {
          topCandidates.push(c);
        }
      }

      state.gifLoopCandidates = topCandidates;
      state.gifLoopDetected = true;

      const best = topCandidates[0];
      const isGood = best.confidence >= 65;
      const msg = isGood
        ? `Loop detected: Frames ${best.start + 1}\u2013${best.end + 1} (${best.len} frames, ${best.confidence}% match)`
        : `Low confidence (${best.confidence}% \u2014 chaotic/non-repeating motion): Best seam ${best.start + 1}\u2013${best.end + 1}`;

      renderLoopCandidates(0);
      applyLoopRange(best.start, best.end, msg, isGood ? "match-high" : "match-warn");
      startGifPlayback();

      showToast(
        isGood
          ? `Loop calibrated: Frames ${best.start + 1}\u2013${best.end + 1} (${best.confidence}% seamless match)`
          : `Low loop confidence (${best.confidence}%) — GIF may be chaotic or non-looping`
      );
    } finally {
      el.btnDetectLoop.disabled = false;
      el.btnDetectLoop.textContent = "Detect Loop";
    }
  }

  function renderLoopCandidates(activeIdx) {
    if (!state.gifLoopCandidates || state.gifLoopCandidates.length <= 1) {
      el.gifLoopCandidates.innerHTML = "";
      el.gifLoopCandidates.classList.add("hidden");
      return;
    }

    el.gifLoopCandidates.classList.remove("hidden");
    el.gifLoopCandidates.innerHTML =
      `<span class="meta-label">Detected loops:</span>` +
      state.gifLoopCandidates
        .map((c, idx) => {
          const label = idx === 0 ? "Best" : `Alt ${idx}`;
          return `<button type="button" class="loop-candidate-btn${idx === activeIdx ? " active" : ""}" data-cand-idx="${idx}">${label}: ${c.start + 1}\u2013${c.end + 1} (${c.len}f, ${c.confidence}%)</button>`;
        })
        .join("");

    el.gifLoopCandidates.querySelectorAll(".loop-candidate-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.candIdx, 10);
        const c = state.gifLoopCandidates[idx];
        if (!c) return;
        const isGood = c.confidence >= 65;
        const msg = isGood
          ? `Loop selected: Frames ${c.start + 1}\u2013${c.end + 1} (${c.len} frames, ${c.confidence}% match)`
          : `Low confidence (${c.confidence}%): Frames ${c.start + 1}\u2013${c.end + 1}`;
        renderLoopCandidates(idx);
        applyLoopRange(c.start, c.end, msg, isGood ? "match-high" : "match-warn");
        startGifPlayback();
      });
    });
  }

  function updateGifFrameUI() {
    if (!state.isGif) return;
    const total = state.gifFrames.length;
    const f = state.gifFrames[state.gifFrameIndex];
    el.gifScrubber.value = String(state.gifFrameIndex);
    el.gifFrameLabel.textContent = `${state.gifFrameIndex + 1} / ${total}`;
    el.gifDelayLabel.textContent = `${f ? f.delay : 100}ms`;
    el.btnGifPlay.textContent = state.gifPlaying ? "Pause" : "Play";
  }

  function stepGifLoop() {
    if (!state.gifPlaying || !state.isGif) return;
    const current = state.gifFrames[state.gifFrameIndex];
    const delay = Math.max(30, current ? current.delay : 100);
    state.gifTimer = setTimeout(() => {
      if (!state.gifPlaying) return;
      let next = state.gifFrameIndex + 1;
      if (next > state.gifLoopEnd || next < state.gifLoopStart) {
        next = state.gifLoopStart;
      }
      state.gifFrameIndex = next;
      updateGifFrameUI();
      renderCurrentFrame();
      stepGifLoop();
    }, delay);
  }

  function startGifPlayback() {
    if (!state.isGif || state.gifFrames.length <= 1) return;
    resetGifPlayback();
    if (state.gifFrameIndex < state.gifLoopStart || state.gifFrameIndex > state.gifLoopEnd) {
      state.gifFrameIndex = state.gifLoopStart;
    }
    state.gifPlaying = true;
    updateGifFrameUI();
    stepGifLoop();
  }

  function pauseGifPlayback() {
    resetGifPlayback();
    updateGifFrameUI();
  }

  // =========================================================================
  // UI UPDATES & CANVAS INTERACTION
  // =========================================================================
  function updateZoomUI() {
    el.zoomBtns.forEach((btn) => {
      const z = btn.dataset.zoom;
      btn.classList.toggle("active", String(state.zoom) === z);
    });

    if (state.zoom === "fit") {
      el.viewportStage.classList.remove("zoomed");
      el.mainCanvas.style.width = "";
      el.mainCanvas.style.height = "";
      el.compareCanvas.style.width = "";
      el.compareCanvas.style.height = "";
    } else {
      const mult = Number(state.zoom);
      el.viewportStage.classList.add("zoomed");
      el.mainCanvas.style.width = state.width * mult + "px";
      el.mainCanvas.style.height = state.height * mult + "px";
      el.compareCanvas.style.width = state.width * mult + "px";
      el.compareCanvas.style.height = state.height * mult + "px";
    }
  }

  function updateManualHistoryUI() {
    el.btnUndo.disabled = state.manualOps.length === 0;
    el.btnRedo.disabled = state.redoOps.length === 0;
    el.btnClearManual.disabled = state.manualOps.length === 0;
    el.manualOpsBadge.textContent = String(state.manualOps.length);
  }

  function updateCanvasModeBanner() {
    el.mainCanvas.classList.remove("cursor-crosshair", "cursor-brush");

    if (state.eyedropperActive) {
      el.canvasModeBanner.classList.remove("hidden");
      el.canvasModeText.textContent = "Eyedropper Active: Click any pixel on the image to set it as the Auto Key color.";
      el.btnCancelPicker.classList.remove("hidden");
      el.mainCanvas.classList.add("cursor-crosshair");
      return;
    }

    el.btnCancelPicker.classList.add("hidden");

    if (state.activeTab === "manual") {
      el.canvasModeBanner.classList.remove("hidden");
      if (state.manualTool === "wand") {
        el.canvasModeText.textContent = "Manual Magic Wand: Click any color region to remove connected similar pixels.";
        el.mainCanvas.classList.add("cursor-crosshair");
      } else if (state.manualTool === "color") {
        el.canvasModeText.textContent = "Manual Color Select: Click any color to remove it everywhere in the image.";
        el.mainCanvas.classList.add("cursor-crosshair");
      } else if (state.manualTool === "erase") {
        el.canvasModeText.textContent = `Erase Brush (${state.brushSize}px): Click and drag to manually erase to transparent.`;
        el.mainCanvas.classList.add("cursor-brush");
      } else {
        el.canvasModeText.textContent = `Restore Brush (${state.brushSize}px): Click and drag to paint back original pixels.`;
        el.mainCanvas.classList.add("cursor-brush");
      }
    } else {
      el.canvasModeBanner.classList.add("hidden");
    }
  }

  function setKeyColor(hex) {
    const rgb = hexToRgb(hex);
    state.keyColorHex = hex.toLowerCase();
    state.keyR = rgb.r;
    state.keyG = rgb.g;
    state.keyB = rgb.b;

    el.keyColorInput.value = state.keyColorHex;
    el.keyColorHex.textContent = state.keyColorHex.toUpperCase();

    el.colorPresetBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.color.toLowerCase() === state.keyColorHex);
    });
  }

  function getCanvasPixelCoords(e) {
    const rect = el.mainCanvas.getBoundingClientRect();
    const scaleX = state.width / rect.width;
    const scaleY = state.height / rect.height;
    const x = Math.max(0, Math.min(state.width - 1, Math.floor((e.clientX - rect.left) * scaleX)));
    const y = Math.max(0, Math.min(state.height - 1, Math.floor((e.clientY - rect.top) * scaleY)));
    return { x, y };
  }

  // Canvas Pointer Events
  el.mainCanvas.addEventListener("pointerdown", (e) => {
    if (!state.loaded || e.button !== 0) return;
    const { x, y } = getCanvasPixelCoords(e);
    const src = getCurrentSourceData();
    if (!src) return;

    // 1. Eyedropper Mode
    if (state.eyedropperActive) {
      const off = (y * state.width + x) * 4;
      const hex = rgbToHex(src[off], src[off + 1], src[off + 2]);
      setKeyColor(hex);
      state.eyedropperActive = false;
      updateCanvasModeBanner();
      scheduleRender();
      showToast(`Key color set to ${hex.toUpperCase()}`);
      return;
    }

    // 2. Manual Select Tab
    if (state.activeTab !== "manual") return;

    if (state.isGif && state.gifPlaying) {
      pauseGifPlayback();
    }

    if (state.manualTool === "wand" || state.manualTool === "color") {
      const off = (y * state.width + x) * 4;
      state.manualOps.push({
        type: state.manualTool,
        x,
        y,
        r: src[off],
        g: src[off + 1],
        b: src[off + 2],
        tolerance: state.manualTolerance,
        softness: state.manualSoftness
      });
      state.redoOps = [];
      updateManualHistoryUI();
      renderCurrentFrame();
    } else if (state.manualTool === "erase" || state.manualTool === "restore") {
      state.isDrawingBrush = true;
      el.mainCanvas.setPointerCapture(e.pointerId);
      state.activeBrushOp = {
        type: state.manualTool,
        brushSize: state.brushSize,
        points: [{ x, y }]
      };
      state.manualOps.push(state.activeBrushOp);
      state.redoOps = [];
      updateManualHistoryUI();
      scheduleRender();
    }
  });

  el.mainCanvas.addEventListener("pointermove", (e) => {
    if (!state.isDrawingBrush || !state.activeBrushOp) return;
    const { x, y } = getCanvasPixelCoords(e);
    const pts = state.activeBrushOp.points;
    const last = pts[pts.length - 1];
    if (Math.hypot(x - last.x, y - last.y) >= 2) {
      pts.push({ x, y });
      scheduleRender();
    }
  });

  function finishBrushStroke() {
    if (!state.isDrawingBrush) return;
    state.isDrawingBrush = false;
    state.activeBrushOp = null;
    renderCurrentFrame();
  }

  el.mainCanvas.addEventListener("pointerup", finishBrushStroke);
  el.mainCanvas.addEventListener("pointercancel", finishBrushStroke);

  // =========================================================================
  // EXPORT: LOSSLESS PNG & ANIMATED GIF WITH COMPRESSION LEVELS
  // =========================================================================
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCurrentCanvasPng() {
    if (!state.loaded) return;
    renderCurrentFrame();
    el.mainCanvas.toBlob((blob) => {
      if (!blob) {
        showToast("Failed to generate PNG.");
        return;
      }
      downloadBlob(blob, `${state.fileName}-chroma-key.png`);
      showToast(`Downloaded lossless PNG (${state.width}\u00d7${state.height} px, ${formatBytes(blob.size)})`);
    }, "image/png");
  }

  async function copyCurrentCanvasPng() {
    if (!state.loaded) return;
    renderCurrentFrame();
    el.mainCanvas.toBlob(async (blob) => {
      if (!blob) {
        showToast("Failed to generate PNG.");
        return;
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast("Lossless PNG copied to clipboard");
      } catch (err) {
        showToast("Clipboard image copy not supported here — use Download PNG.");
      }
    }, "image/png");
  }

  const GIF_PRESETS = {
    none: { colors: 255, scale: 1, frames: 1, fuzz: 0, dither: false },
    light: { colors: 128, scale: 1, frames: 1, fuzz: 6, dither: false },
    medium: { colors: 64, scale: 1, frames: 1, fuzz: 14, dither: true },
    heavy: { colors: 32, scale: 0.75, frames: 2, fuzz: 24, dither: true }
  };

  function applyGifPreset(level) {
    const p = GIF_PRESETS[level];
    if (!p) return;
    el.compressionCards.forEach((c) => c.classList.toggle("active", c.dataset.level === level));
    el.gifOptColors.value = String(p.colors);
    el.gifOptScale.value = String(p.scale);
    el.gifOptFrames.value = String(p.frames);
    el.gifOptFuzz.value = String(p.fuzz);
    el.gifOptDither.checked = p.dither;
  }

  async function exportAnimatedGif() {
    if (!state.loaded || !state.isGif || state.isExportingGif) return;
    state.isExportingGif = true;
    pauseGifPlayback();

    el.btnExportGif.disabled = true;
    el.gifProgressWrap.classList.remove("hidden");
    el.gifProgressFill.style.width = "0%";
    el.gifProgressText.textContent = "Processing frames...";

    try {
      const maxColors = parseInt(el.gifOptColors.value, 10) || 255;
      const scale = parseFloat(el.gifOptScale.value) || 1;
      const frameStep = parseInt(el.gifOptFrames.value, 10) || 1;
      const lossyFuzz = parseInt(el.gifOptFuzz.value, 10) || 0;
      const dither = el.gifOptDither.checked;

      const outW = Math.max(1, Math.round(state.width * scale));
      const outH = Math.max(1, Math.round(state.height * scale));

      let scaleSrcCanvas = null;
      let scaleSrcCtx = null;
      let scaleDstCanvas = null;
      let scaleDstCtx = null;
      if (scale < 1) {
        scaleSrcCanvas = document.createElement("canvas");
        scaleSrcCanvas.width = state.width;
        scaleSrcCanvas.height = state.height;
        scaleSrcCtx = scaleSrcCanvas.getContext("2d");
        scaleDstCanvas = document.createElement("canvas");
        scaleDstCanvas.width = outW;
        scaleDstCanvas.height = outH;
        scaleDstCtx = scaleDstCanvas.getContext("2d", { willReadFrequently: true });
      }

      const processedFrames = [];
      const loopStart = state.gifLoopStart;
      const loopEnd = state.gifLoopEnd;

      for (let i = loopStart; i <= loopEnd; i += frameStep) {
        const frame = state.gifFrames[i];
        // Sum delays of skipped frames to preserve animation speed
        let combinedDelay = frame.delay;
        for (let k = 1; k < frameStep && i + k <= loopEnd; k++) {
          combinedDelay += state.gifFrames[i + k].delay;
        }

        let rgba = processFrameData(frame.data, state.width, state.height);

        if (scale < 1) {
          scaleSrcCtx.putImageData(new ImageData(rgba, state.width, state.height), 0, 0);
          scaleDstCtx.clearRect(0, 0, outW, outH);
          scaleDstCtx.drawImage(scaleSrcCanvas, 0, 0, outW, outH);
          rgba = new Uint8ClampedArray(scaleDstCtx.getImageData(0, 0, outW, outH).data);
        }

        processedFrames.push({
          width: outW,
          height: outH,
          delay: combinedDelay,
          data: rgba
        });
      }

      const blob = await window.GIFCodec.encode(
        processedFrames,
        outW,
        outH,
        {
          maxColors,
          alphaCutoff: 128,
          dither,
          lossyFuzz
        },
        (done, total) => {
          const pct = Math.round((done / total) * 100);
          el.gifProgressFill.style.width = pct + "%";
          el.gifProgressText.textContent = `Encoding GIF frame ${done} / ${total} (${pct}%)...`;
        }
      );

      const suffix = isLoopTrimmed() ? "-chroma-key-loop.gif" : "-chroma-key.gif";
      downloadBlob(blob, `${state.fileName}${suffix}`);
      el.gifSizeInfo.textContent = `Original: ${formatBytes(state.originalFileSize)} \u2192 Exported: ${formatBytes(blob.size)} (${processedFrames.length}f)`;
      showToast(`Exported transparent GIF (${outW}\u00d7${outH}, ${processedFrames.length} frames, ${formatBytes(blob.size)})`);
    } catch (err) {
      console.error(err);
      showToast("GIF export failed: " + err.message);
    } finally {
      state.isExportingGif = false;
      el.btnExportGif.disabled = false;
      setTimeout(() => {
        el.gifProgressWrap.classList.add("hidden");
      }, 900);
    }
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================

  // Share tool link
  el.sharePageBtn.addEventListener("click", () => {
    const url = window.location.href;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => showToast("Tool link copied to clipboard"));
    } else {
      showToast(url);
    }
  });

  // Browse / File input
  el.btnBrowse.addEventListener("click", () => el.fileInput.click());
  el.fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
      el.fileInput.value = "";
    }
  });

  // Sample buttons
  el.btnSampleImg.addEventListener("click", loadSampleScreenshot);
  el.btnSampleGif.addEventListener("click", loadSampleGif);

  // Drag & Drop (entire page)
  ["dragenter", "dragover"].forEach((ev) => {
    document.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzonePanel.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((ev) => {
    document.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzonePanel.classList.remove("drag-over");
    });
  });

  document.addEventListener("drop", (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  // Global Paste (Ctrl+V / Cmd+V)
  document.addEventListener("paste", (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const blob = items[i].getAsFile();
        if (blob) {
          e.preventDefault();
          handleFile(blob);
          return;
        }
      }
    }
  });

  // Keyboard shortcuts (Ctrl+Z / Ctrl+Y / Esc)
  document.addEventListener("keydown", (e) => {
    if (!state.loaded) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
      if (state.manualOps.length > 0) {
        e.preventDefault();
        state.redoOps.push(state.manualOps.pop());
        updateManualHistoryUI();
        renderCurrentFrame();
      }
    } else if (
      (e.ctrlKey || e.metaKey) &&
      (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))
    ) {
      if (state.redoOps.length > 0) {
        e.preventDefault();
        state.manualOps.push(state.redoOps.pop());
        updateManualHistoryUI();
        renderCurrentFrame();
      }
    } else if (e.key === "Escape" && state.eyedropperActive) {
      state.eyedropperActive = false;
      updateCanvasModeBanner();
    }
  });

  // New file
  el.btnNewFile.addEventListener("click", () => {
    resetGifPlayback();
    state.loaded = false;
    state.eyedropperActive = false;
    el.workbench.classList.add("hidden");
    el.dropzonePanel.classList.remove("hidden");
  });

  // Hold to compare
  function showCompare() {
    if (!state.loaded) return;
    el.compareCanvas.classList.remove("hidden");
    el.compareBadge.classList.remove("hidden");
  }
  function hideCompare() {
    el.compareCanvas.classList.add("hidden");
    el.compareBadge.classList.add("hidden");
  }
  el.btnCompare.addEventListener("pointerdown", showCompare);
  el.btnCompare.addEventListener("pointerup", hideCompare);
  el.btnCompare.addEventListener("pointerleave", hideCompare);
  el.btnCompare.addEventListener("pointercancel", hideCompare);

  // Zoom controls
  el.zoomBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.zoom = btn.dataset.zoom === "fit" ? "fit" : Number(btn.dataset.zoom);
      updateZoomUI();
    });
  });

  // Preview background swatches
  el.bgSwatches.forEach((btn) => {
    btn.addEventListener("click", () => {
      const bg = btn.dataset.bg;
      state.previewBg = bg;
      el.bgSwatches.forEach((b) => b.classList.toggle("active", b === btn));
      el.viewportStage.className =
        "viewport-stage bg-" + bg + (state.zoom !== "fit" ? " zoomed" : "");
    });
  });

  // GIF Playback & Loop Detection buttons
  el.btnGifPlay.addEventListener("click", () => {
    if (state.gifPlaying) pauseGifPlayback();
    else startGifPlayback();
  });

  el.btnGifPrev.addEventListener("click", () => {
    pauseGifPlayback();
    let prev = state.gifFrameIndex - 1;
    if (prev < state.gifLoopStart || prev > state.gifLoopEnd) {
      prev = state.gifLoopEnd;
    }
    state.gifFrameIndex = prev;
    updateGifFrameUI();
    renderCurrentFrame();
  });

  el.btnGifNext.addEventListener("click", () => {
    pauseGifPlayback();
    let next = state.gifFrameIndex + 1;
    if (next > state.gifLoopEnd || next < state.gifLoopStart) {
      next = state.gifLoopStart;
    }
    state.gifFrameIndex = next;
    updateGifFrameUI();
    renderCurrentFrame();
  });

  el.gifScrubber.addEventListener("input", (e) => {
    pauseGifPlayback();
    state.gifFrameIndex = parseInt(e.target.value, 10) || 0;
    updateGifFrameUI();
    renderCurrentFrame();
  });

  el.btnDetectLoop.addEventListener("click", detectGifLoop);

  el.btnResetLoop.addEventListener("click", () => {
    if (!state.isGif) return;
    state.gifLoopDetected = false;
    state.gifLoopCandidates = [];
    el.gifLoopCandidates.innerHTML = "";
    el.gifLoopCandidates.classList.add("hidden");
    applyLoopRange(0, Math.max(0, state.gifFrames.length - 1));
    showToast("Restored full untrimmed GIF range");
  });

  el.gifLoopStartInput.addEventListener("change", () => {
    if (!state.isGif) return;
    const val = (parseInt(el.gifLoopStartInput.value, 10) || 1) - 1;
    const clampedStart = Math.max(0, Math.min(state.gifLoopEnd, val));
    el.gifLoopCandidates.querySelectorAll(".loop-candidate-btn").forEach((b) => b.classList.remove("active"));
    applyLoopRange(clampedStart, state.gifLoopEnd);
  });

  el.gifLoopEndInput.addEventListener("change", () => {
    if (!state.isGif) return;
    const maxIdx = Math.max(0, state.gifFrames.length - 1);
    const val = (parseInt(el.gifLoopEndInput.value, 10) || state.gifFrames.length) - 1;
    const clampedEnd = Math.max(state.gifLoopStart, Math.min(maxIdx, val));
    el.gifLoopCandidates.querySelectorAll(".loop-candidate-btn").forEach((b) => b.classList.remove("active"));
    applyLoopRange(state.gifLoopStart, clampedEnd);
  });

  // Mode Tabs
  el.modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      state.activeTab = target;
      state.eyedropperActive = false;

      el.modeTabs.forEach((t) => {
        const active = t.dataset.tab === target;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });

      el.panelAuto.classList.toggle("hidden", target !== "auto");
      el.panelManual.classList.toggle("hidden", target !== "manual");
      updateCanvasModeBanner();
    });
  });

  // Auto Chroma Key Controls
  el.toggleAutoKey.addEventListener("change", (e) => {
    state.autoEnabled = e.target.checked;
    el.autoStatusDot.textContent = state.autoEnabled ? "ON" : "OFF";
    el.autoStatusDot.classList.toggle("off", !state.autoEnabled);
    scheduleRender();
  });

  el.colorPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setKeyColor(btn.dataset.color);
      scheduleRender();
    });
  });

  el.keyColorInput.addEventListener("input", (e) => {
    setKeyColor(e.target.value);
    scheduleRender();
  });

  el.btnEyedropper.addEventListener("click", () => {
    state.eyedropperActive = !state.eyedropperActive;
    updateCanvasModeBanner();
  });

  el.btnCancelPicker.addEventListener("click", () => {
    state.eyedropperActive = false;
    updateCanvasModeBanner();
  });

  function clearIntensityPresetHighlight() {
    el.intensityPresetBtns.forEach((b) => b.classList.remove("active"));
  }

  el.intensityPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.intensity = parseInt(btn.dataset.intensity, 10);
      state.smoothness = parseInt(btn.dataset.smooth, 10);
      state.despill = parseInt(btn.dataset.despill, 10);
      state.choke = parseInt(btn.dataset.choke, 10);

      el.sliderIntensity.value = String(state.intensity);
      el.valIntensity.textContent = state.intensity + "%";
      el.sliderSmoothness.value = String(state.smoothness);
      el.valSmoothness.textContent = state.smoothness + "%";
      el.sliderDespill.value = String(state.despill);
      el.valDespill.textContent = state.despill + "%";
      el.sliderChoke.value = String(state.choke);
      el.valChoke.textContent = state.choke + " px";

      el.intensityPresetBtns.forEach((b) => b.classList.toggle("active", b === btn));
      scheduleRender();
    });
  });

  el.sliderIntensity.addEventListener("input", (e) => {
    state.intensity = parseInt(e.target.value, 10);
    el.valIntensity.textContent = state.intensity + "%";
    clearIntensityPresetHighlight();
    scheduleRender();
  });

  el.sliderSmoothness.addEventListener("input", (e) => {
    state.smoothness = parseInt(e.target.value, 10);
    el.valSmoothness.textContent = state.smoothness + "%";
    clearIntensityPresetHighlight();
    scheduleRender();
  });

  el.sliderDespill.addEventListener("input", (e) => {
    state.despill = parseInt(e.target.value, 10);
    el.valDespill.textContent = state.despill + "%";
    clearIntensityPresetHighlight();
    scheduleRender();
  });

  el.sliderChoke.addEventListener("input", (e) => {
    state.choke = parseInt(e.target.value, 10);
    el.valChoke.textContent = state.choke + " px";
    clearIntensityPresetHighlight();
    scheduleRender();
  });

  el.btnResetAuto.addEventListener("click", () => {
    state.autoEnabled = true;
    el.toggleAutoKey.checked = true;
    el.autoStatusDot.textContent = "ON";
    el.autoStatusDot.classList.remove("off");
    setKeyColor("#00ff00");
    // Trigger Standard preset
    el.intensityPresetBtns[1].click();
    showToast("Auto chroma key reset to defaults");
  });

  // Manual Select Tool Controls
  const MANUAL_HINTS = {
    wand: "Click directly on any color region in the canvas above to remove connected pixels. Combine with Auto Chroma Key or turn Auto Key off for 100% manual removal.",
    color: "Click any pixel to remove that color everywhere across the image (non-contiguous, like Photoshop Color Range).",
    erase: "Click and drag on the canvas to manually paint transparency over unwanted specks or leftover background.",
    restore: "Click and drag on the canvas to paint back the original unkeyed pixels wherever Auto Key removed too much."
  };

  el.manualToolBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.manualTool = btn.dataset.tool;
      el.manualToolBtns.forEach((b) => b.classList.toggle("active", b === btn));

      const isBrush = state.manualTool === "erase" || state.manualTool === "restore";
      el.groupManualTolerance.classList.toggle("hidden", isBrush);
      el.groupManualSoftness.classList.toggle("hidden", isBrush);
      el.groupBrushSize.classList.toggle("hidden", !isBrush);

      el.manualToolHint.textContent = MANUAL_HINTS[state.manualTool];
      updateCanvasModeBanner();
    });
  });

  el.sliderManualTolerance.addEventListener("input", (e) => {
    state.manualTolerance = parseInt(e.target.value, 10);
    el.valManualTolerance.textContent = String(state.manualTolerance);
  });

  el.sliderManualSoftness.addEventListener("input", (e) => {
    state.manualSoftness = parseInt(e.target.value, 10);
    el.valManualSoftness.textContent = state.manualSoftness + "%";
  });

  el.sliderBrushSize.addEventListener("input", (e) => {
    state.brushSize = parseInt(e.target.value, 10);
    el.valBrushSize.textContent = state.brushSize + " px";
    updateCanvasModeBanner();
  });

  el.btnUndo.addEventListener("click", () => {
    if (state.manualOps.length === 0) return;
    state.redoOps.push(state.manualOps.pop());
    updateManualHistoryUI();
    renderCurrentFrame();
  });

  el.btnRedo.addEventListener("click", () => {
    if (state.redoOps.length === 0) return;
    state.manualOps.push(state.redoOps.pop());
    updateManualHistoryUI();
    renderCurrentFrame();
  });

  el.btnClearManual.addEventListener("click", () => {
    if (state.manualOps.length === 0) return;
    state.manualOps = [];
    state.redoOps = [];
    updateManualHistoryUI();
    renderCurrentFrame();
    showToast("Cleared all manual edits");
  });

  // Export Buttons
  el.btnDownloadPng.addEventListener("click", exportCurrentCanvasPng);
  el.btnCopyPng.addEventListener("click", copyCurrentCanvasPng);
  el.btnDownloadFramePng.addEventListener("click", exportCurrentCanvasPng);
  el.btnExportGif.addEventListener("click", exportAnimatedGif);

  el.compressionCards.forEach((card) => {
    card.addEventListener("click", () => {
      applyGifPreset(card.dataset.level);
    });
  });

  // If user tweaks any fine GIF option manually, clear preset highlight
  [el.gifOptColors, el.gifOptScale, el.gifOptFrames, el.gifOptFuzz, el.gifOptDither].forEach((ctrl) => {
    ctrl.addEventListener("change", () => {
      el.compressionCards.forEach((c) => c.classList.remove("active"));
    });
  });
})();
