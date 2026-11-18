/**
 * Pressure Timer Generator - Tool Script
 * Renders Roblox Pressure timers using the exact Roboto-Bold.ttf font.
 */

document.addEventListener("DOMContentLoaded", () => {
  const DEFAULT_FONT_SIZE = 56;
  const DEFAULT_PADDING = 24;
  const FONT_FAMILY = "PressureTimerRoboto";

  const timerInput = document.getElementById("timer-text");
  const chipBtns = document.querySelectorAll(".chip-btn");
  const colorBtns = document.querySelectorAll(".option-card");
  const bgBtns = document.querySelectorAll(".seg-btn");

  const fontSizeRange = document.getElementById("font-size-range");
  const fontSizeNum = document.getElementById("font-size-num");
  const resetSizeBtn = document.getElementById("btn-reset-size");

  const paddingRange = document.getElementById("padding-range");
  const paddingNum = document.getElementById("padding-num");
  const resetPaddingBtn = document.getElementById("btn-reset-padding");

  const canvas = document.getElementById("timer-canvas");
  const ctx = canvas.getContext("2d");
  const previewMeta = document.getElementById("preview-meta");
  const statusMsg = document.getElementById("status-msg");

  const copyBtn = document.getElementById("btn-copy");
  const downloadBtn = document.getElementById("btn-download");
  const shareBtn = document.getElementById("share-page-btn");

  const state = {
    text: "37:40:000",
    color: "#FF0000",
    colorLabel: "End Timer",
    background: "black", // "black" | "transparent"
    fontSize: DEFAULT_FONT_SIZE,
    padding: DEFAULT_PADDING,
    fontReady: false,
  };

  let statusTimeout = null;
  function showStatus(message, isError = false) {
    statusMsg.textContent = message;
    statusMsg.classList.toggle("error", isError);
    if (statusTimeout) clearTimeout(statusTimeout);
    if (message) {
      statusTimeout = setTimeout(() => {
        statusMsg.textContent = "";
        statusMsg.classList.remove("error");
      }, 3000);
    }
  }

  function clamp(val, min, max, fallback) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
  }

  function renderTimer() {
    const text = state.text || " ";
    const fontStr = `700 ${state.fontSize}px "${FONT_FAMILY}", sans-serif`;

    ctx.font = fontStr;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    const metrics = ctx.measureText(text);
    const left = metrics.actualBoundingBoxLeft ?? 0;
    const right = metrics.actualBoundingBoxRight ?? metrics.width;
    const ascent = metrics.actualBoundingBoxAscent ?? state.fontSize * 0.75;
    const descent = metrics.actualBoundingBoxDescent ?? state.fontSize * 0.1;

    const glyphWidth = Math.max(1, Math.ceil(left + right));
    const glyphHeight = Math.max(1, Math.ceil(ascent + descent));

    const width = glyphWidth + state.padding * 2;
    const height = glyphHeight + state.padding * 2;

    canvas.width = width;
    canvas.height = height;

    // Re-apply font after resizing canvas
    ctx.font = fontStr;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    ctx.clearRect(0, 0, width, height);
    if (state.background === "black") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);
    }

    ctx.fillStyle = state.color;
    const drawX = state.padding + left;
    const drawY = state.padding + ascent;
    ctx.fillText(text, drawX, drawY);

    const bgText = state.background === "black" ? "Black" : "Transparent";
    previewMeta.textContent = `${width} × ${height} px • ${state.fontSize}px • ${state.colorLabel} (${state.color}) • ${bgText}`;
  }

  // Load exact Roboto-Bold.ttf before initial render
  document.fonts
    .load(`700 ${DEFAULT_FONT_SIZE}px "${FONT_FAMILY}"`)
    .then(() => {
      state.fontReady = true;
      renderTimer();
    })
    .catch(() => {
      renderTimer();
    });

  // Timer text input
  timerInput.addEventListener("input", (e) => {
    state.text = e.target.value;
    renderTimer();
  });

  // Preset chips
  chipBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.time || "37:40:000";
      timerInput.value = val;
      state.text = val;
      renderTimer();
    });
  });

  // Color selection (End Timer vs Active Timer)
  colorBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      colorBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.color = btn.dataset.color || "#FF0000";
      state.colorLabel = state.color === "#FBCB08" ? "Active Timer" : "End Timer";
      renderTimer();
    });
  });

  // Background selection (Black vs Transparent)
  bgBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      bgBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.background = btn.dataset.bg === "transparent" ? "transparent" : "black";
      renderTimer();
    });
  });

  // Font size controls
  function setFontSize(val) {
    const clamped = clamp(val, 16, 240, DEFAULT_FONT_SIZE);
    state.fontSize = clamped;
    fontSizeRange.value = clamped;
    fontSizeNum.value = clamped;
    renderTimer();
  }

  fontSizeRange.addEventListener("input", (e) => setFontSize(e.target.value));
  fontSizeNum.addEventListener("change", (e) => setFontSize(e.target.value));
  resetSizeBtn.addEventListener("click", () => setFontSize(DEFAULT_FONT_SIZE));

  // Padding controls
  function setPadding(val) {
    const clamped = clamp(val, 0, 120, DEFAULT_PADDING);
    state.padding = clamped;
    paddingRange.value = clamped;
    paddingNum.value = clamped;
    renderTimer();
  }

  paddingRange.addEventListener("input", (e) => setPadding(e.target.value));
  paddingNum.addEventListener("change", (e) => setPadding(e.target.value));
  resetPaddingBtn.addEventListener("click", () => setPadding(DEFAULT_PADDING));

  // Copy PNG to clipboard
  copyBtn.addEventListener("click", () => {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      showStatus("Clipboard image copy is not supported in this browser. Use Download PNG.", true);
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) {
        showStatus("Failed to generate PNG.", true);
        return;
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showStatus("Copied timer PNG to clipboard!");
      } catch (err) {
        showStatus("Could not copy to clipboard (check permissions). Use Download PNG.", true);
      }
    }, "image/png");
  });

  // Download PNG
  downloadBtn.addEventListener("click", () => {
    const safeName = (state.text || "timer")
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "timer";

    canvas.toBlob((blob) => {
      if (!blob) {
        showStatus("Failed to generate PNG.", true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pressure-timer-${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus(`Downloaded pressure-timer-${safeName}.png`);
    }, "image/png");
  });

  // Share tool link
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        const orig = shareBtn.textContent;
        shareBtn.textContent = "Copied Link!";
        setTimeout(() => {
          shareBtn.textContent = orig;
        }, 1800);
      } catch {
        showStatus("Could not copy tool link.", true);
      }
    });
  }
});
