/**
 * Roblox Chat Creator - Tool Script
 * Renders Roblox TextChatService chats, translucent grey chat boxes,
 * and overhead chat bubbles using Roblox's exact Builder Sans font.
 */

document.addEventListener("DOMContentLoaded", () => {
  const FONT_FAMILY = "RobloxBuilderSans";

  // Official Roblox default username colors (TextChatService NAME_COLORS)
  const ROBLOX_NAME_COLORS = [
    { name: "Bright Red", hex: "#FD2943" },
    { name: "Bright Blue", hex: "#01A2FF" },
    { name: "Earth Green", hex: "#02B857" },
    { name: "Alder (Violet)", hex: "#B480FF" },
    { name: "Bright Orange", hex: "#DA8541" },
    { name: "Bright Yellow", hex: "#F5CD30" },
    { name: "Light Reddish Violet", hex: "#E8BAC8" },
    { name: "Brick Yellow", hex: "#D7C59A" },
  ];

  // Exact Roblox ComputeNameColor algorithm
  function computeRobloxNameColor(username) {
    if (!username) return ROBLOX_NAME_COLORS[0].hex;
    let value = 0;
    const len = username.length;
    for (let i = 0; i < len; i++) {
      let cValue = username.charCodeAt(i);
      let reverseIndex = len - i;
      if (len % 2 === 1) {
        reverseIndex -= 1;
      }
      if (reverseIndex % 4 >= 2) {
        cValue = -cValue;
      }
      value += cValue;
    }
    const idx = Math.abs(value) % ROBLOX_NAME_COLORS.length;
    return ROBLOX_NAME_COLORS[idx].hex;
  }

  // DOM References
  const modeBtns = document.querySelectorAll(".mode-btn");
  const fontSizeRange = document.getElementById("font-size-range");
  const fontSizeNum = document.getElementById("font-size-num");
  const resetSizeBtn = document.getElementById("btn-reset-size");

  const widthControlGroup = document.getElementById("width-control-group");
  const boxWidthRange = document.getElementById("box-width-range");
  const boxWidthNum = document.getElementById("box-width-num");
  const resetWidthBtn = document.getElementById("btn-reset-width");

  const scaleBtns = document.querySelectorAll("#scale-control .seg-btn");
  const optTextStroke = document.getElementById("opt-text-stroke");
  const optShowTabs = document.getElementById("opt-show-tabs");
  const optShowInput = document.getElementById("opt-show-input");
  const optBubbleTail = document.getElementById("opt-bubble-tail");
  const bubbleThemeBtns = document.querySelectorAll("#bubble-theme-control .seg-btn");

  const chatTogglesEl = document.getElementById("chat-toggles");
  const boxOnlyEls = document.querySelectorAll(".box-only");
  const bubbleOnlyEls = document.querySelectorAll(".bubble-only");

  const msgForm = document.getElementById("msg-form");
  const inputUsername = document.getElementById("input-username");
  const inputTag = document.getElementById("input-tag");
  const inputColor = document.getElementById("input-color");
  const colorHexLabel = document.getElementById("color-hex-label");
  const btnAutoColor = document.getElementById("btn-auto-color");
  const swatchesContainer = document.getElementById("roblox-swatches");
  const inputMessage = document.getElementById("input-message");
  const inputIsSystem = document.getElementById("input-is-system");

  const messagesListEl = document.getElementById("messages-list");
  const btnLoadSample = document.getElementById("btn-load-sample");
  const btnClearMsgs = document.getElementById("btn-clear-msgs");

  const canvas = document.getElementById("chat-canvas");
  const ctx = canvas.getContext("2d");
  const previewStage = document.getElementById("preview-stage");
  const previewMeta = document.getElementById("preview-meta");
  const backdropBtns = document.querySelectorAll("[data-backdrop]");
  const copyBtn = document.getElementById("btn-copy");
  const downloadBtn = document.getElementById("btn-download");
  const statusMsg = document.getElementById("status-msg");
  const shareBtn = document.getElementById("share-page-btn");

  // State
  const state = {
    mode: "chat-only", // "chat-only" | "chat-box" | "chat-bubble"
    fontSize: 18,
    boxWidth: 440,
    scale: 1,
    textStroke: true,
    showTabs: true,
    showInput: true,
    bubbleTheme: "light", // "light" | "dark"
    bubbleTail: true,
    selectedColor: "#FD2943",
    messages: [
      { id: 1, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "washj" },
      { id: 2, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "test message one" },
      { id: 3, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "12345" },
    ],
    nextId: 4,
  };

  let statusTimeout = null;
  function showStatus(msg, isError = false) {
    statusMsg.textContent = msg;
    statusMsg.classList.toggle("error", isError);
    if (statusTimeout) clearTimeout(statusTimeout);
    if (msg) {
      statusTimeout = setTimeout(() => {
        statusMsg.textContent = "";
        statusMsg.classList.remove("error");
      }, 3000);
    }
  }

  function clamp(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Render Roblox Preset Swatches
  function renderSwatches() {
    swatchesContainer.innerHTML = ROBLOX_NAME_COLORS.map((c) => {
      const isActive = state.selectedColor.toUpperCase() === c.hex.toUpperCase();
      return `<button type="button" class="swatch-btn ${isActive ? "active" : ""}" data-hex="${c.hex}" title="${c.name} (${c.hex})" style="background-color: ${c.hex};" aria-label="${c.name}"></button>`;
    }).join("");

    swatchesContainer.querySelectorAll(".swatch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSelectedColor(btn.dataset.hex);
      });
    });
  }

  function setSelectedColor(hex) {
    const normalized = hex.toUpperCase();
    state.selectedColor = normalized;
    inputColor.value = normalized;
    colorHexLabel.textContent = normalized;
    renderSwatches();
  }

  // Render Messages List in Sidebar
  function renderMessagesList() {
    if (state.messages.length === 0) {
      messagesListEl.innerHTML = `<div class="msg-empty">No messages yet. Add one above to preview.</div>`;
      return;
    }

    messagesListEl.innerHTML = state.messages
      .map((m, idx) => {
        const prefix = m.isSystem
          ? `<span class="msg-row-sys">[System]</span> `
          : `<span class="msg-row-user" style="color:${escapeHtml(m.color)}">${escapeHtml(
              (m.tag ? m.tag + " " : "") + m.username + ":"
            )}</span>`;
        return `
          <div class="msg-row" data-id="${m.id}">
            <div class="msg-row-content" title="${escapeHtml(m.text)}">
              ${prefix}<span class="msg-row-text">${escapeHtml(m.text)}</span>
            </div>
            <div class="msg-row-actions">
              <button type="button" class="icon-btn up" data-idx="${idx}" title="Move up" ${idx === 0 ? "disabled" : ""}>&uarr;</button>
              <button type="button" class="icon-btn down" data-idx="${idx}" title="Move down" ${idx === state.messages.length - 1 ? "disabled" : ""}>&darr;</button>
              <button type="button" class="icon-btn del" data-id="${m.id}" title="Delete">&times;</button>
            </div>
          </div>
        `;
      })
      .join("");

    messagesListEl.querySelectorAll(".icon-btn.up").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.idx);
        if (i > 0) {
          [state.messages[i - 1], state.messages[i]] = [state.messages[i], state.messages[i - 1]];
          renderMessagesList();
          renderCanvas();
        }
      });
    });

    messagesListEl.querySelectorAll(".icon-btn.down").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.idx);
        if (i < state.messages.length - 1) {
          [state.messages[i], state.messages[i + 1]] = [state.messages[i + 1], state.messages[i]];
          renderMessagesList();
          renderCanvas();
        }
      });
    });

    messagesListEl.querySelectorAll(".icon-btn.del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        state.messages = state.messages.filter((m) => m.id !== id);
        renderMessagesList();
        renderCanvas();
      });
    });
  }

  // ===================================================
  // CANVAS DRAWING HELPERS
  // ===================================================
  function drawRoundedRect(c, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  // Wrap a chat message into lines of styled runs [{ text, color }]
  function layoutMessageLines(c, msg, maxWidth, fontStr) {
    c.font = fontStr;
    const lines = [];
    const tokens = [];

    if (!msg.isSystem && (msg.username || msg.tag)) {
      const prefixStr = `${msg.tag ? msg.tag + " " : ""}${msg.username}: `;
      tokens.push({ text: prefixStr, color: msg.color });
    }

    const bodyColor = msg.isSystem ? "#E6E8EB" : "#FFFFFF";
    const words = (msg.text || "").split(/(\s+)/);
    for (const w of words) {
      if (w.length > 0) {
        tokens.push({ text: w, color: bodyColor });
      }
    }

    let currentLine = [];
    let currentWidth = 0;

    function pushTokenWord(tok) {
      const w = c.measureText(tok.text).width;
      if (currentLine.length === 0) {
        if (w <= maxWidth || tok.text.trim() === "") {
          currentLine.push(tok);
          currentWidth += w;
        } else {
          // Break very long single word by characters
          let chunk = "";
          for (const ch of tok.text) {
            if (c.measureText(chunk + ch).width > maxWidth && chunk.length > 0) {
              lines.push([{ text: chunk, color: tok.color }]);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          if (chunk) {
            currentLine.push({ text: chunk, color: tok.color });
            currentWidth = c.measureText(chunk).width;
          }
        }
      } else if (currentWidth + w <= maxWidth) {
        currentLine.push(tok);
        currentWidth += w;
      } else {
        lines.push(currentLine);
        const trimmed = tok.text.replace(/^\s+/, "");
        if (!trimmed) {
          currentLine = [];
          currentWidth = 0;
        } else {
          currentLine = [];
          currentWidth = 0;
          pushTokenWord({ text: trimmed, color: tok.color });
        }
      }
    }

    for (const tok of tokens) {
      pushTokenWord(tok);
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
    if (lines.length === 0) {
      lines.push([{ text: " ", color: bodyColor }]);
    }
    return lines;
  }

  function drawStrokedText(c, text, x, y, fillColor, strokeEnabled, fontSize) {
    if (strokeEnabled) {
      c.save();
      c.lineJoin = "round";
      c.miterLimit = 2;
      c.lineWidth = Math.max(2, Math.round(fontSize * 0.14));
      c.strokeStyle = "rgba(0, 0, 0, 0.55)";
      c.strokeText(text, x, y);
      c.restore();
    }
    c.fillStyle = fillColor;
    c.fillText(text, x, y);
  }

  // Wrap plain text for chat bubble
  function wrapPlainText(c, text, maxWidth) {
    const words = (text || " ").split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (c.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        if (c.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          let chunk = "";
          for (const ch of word) {
            if (c.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [" "];
  }

  // ===================================================
  // MAIN RENDER ROUTER
  // ===================================================
  function renderCanvas() {
    if (state.mode === "chat-only") {
      renderChatOnly();
    } else if (state.mode === "chat-box") {
      renderChatBox();
    } else {
      renderChatBubble();
    }
  }

  function renderChatOnly() {
    const scale = state.scale;
    const fontSize = state.fontSize;
    const fontStr = `500 ${fontSize}px "${FONT_FAMILY}", sans-serif`;
    const lineHeight = Math.round(fontSize * 1.24);
    const msgGap = Math.round(fontSize * 0.16);
    const padX = 12;
    const padY = 10;
    const maxTextWidth = state.boxWidth - padX * 2;

    ctx.font = fontStr;

    const msgs = state.messages.length
      ? state.messages
      : [{ isSystem: true, text: "Add a message to preview..." }];

    const laidOut = msgs.map((m) => layoutMessageLines(ctx, m, maxTextWidth, fontStr));

    let maxLineWidth = 0;
    let totalLines = 0;
    for (const lines of laidOut) {
      totalLines += lines.length;
      for (const line of lines) {
        let lw = 0;
        for (const seg of line) lw += ctx.measureText(seg.text).width;
        if (lw > maxLineWidth) maxLineWidth = lw;
      }
    }

    const logicalW = Math.max(80, Math.ceil(maxLineWidth) + padX * 2);
    const logicalH =
      padY * 2 + totalLines * lineHeight + Math.max(0, laidOut.length - 1) * msgGap;

    canvas.width = Math.ceil(logicalW * scale);
    canvas.height = Math.ceil(logicalH * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);

    ctx.font = fontStr;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    let y = padY;
    for (const lines of laidOut) {
      for (const line of lines) {
        let x = padX;
        for (const seg of line) {
          drawStrokedText(ctx, seg.text, x, y, seg.color, state.textStroke, fontSize);
          x += ctx.measureText(seg.text).width;
        }
        y += lineHeight;
      }
      y += msgGap;
    }

    previewMeta.textContent = `${canvas.width} × ${canvas.height} px • Builder Sans Medium ${fontSize}px • Transparent`;
  }

  function renderChatBox() {
    const scale = state.scale;
    const fontSize = state.fontSize;
    const fontStr = `500 ${fontSize}px "${FONT_FAMILY}", sans-serif`;
    const lineHeight = Math.round(fontSize * 1.24);
    const msgGap = Math.round(fontSize * 0.16);

    const boxW = state.boxWidth;
    const padX = 14;
    const maxTextWidth = boxW - padX * 2;
    const tabsH = state.showTabs ? 38 : 0;
    const inputAreaH = state.showInput ? 54 : 0;

    ctx.font = fontStr;
    const msgs = state.messages.length
      ? state.messages
      : [{ isSystem: true, text: "Say hi to everyone playing now!" }];

    const laidOut = msgs.map((m) => layoutMessageLines(ctx, m, maxTextWidth, fontStr));
    let totalLines = 0;
    for (const lines of laidOut) totalLines += lines.length;

    const textBlockH = totalLines * lineHeight + Math.max(0, laidOut.length - 1) * msgGap;
    const bodyPadTop = 12;
    const bodyPadBottom = 14;
    const minBodyH = 190;
    const bodyH = Math.max(minBodyH, textBlockH + bodyPadTop + bodyPadBottom);
    const boxH = tabsH + bodyH + inputAreaH;

    canvas.width = Math.ceil(boxW * scale);
    canvas.height = Math.ceil(boxH * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, boxW, boxH);

    // Outer rounded translucent grey chat box (Roblox TextChatService style)
    drawRoundedRect(ctx, 0, 0, boxW, boxH, 10);
    ctx.fillStyle = "rgba(25, 27, 29, 0.72)";
    ctx.fill();

    // Subtle outer border
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.stroke();

    // Optional Top Tabs Bar (Here / Global / Friends)
    if (state.showTabs) {
      ctx.save();
      drawRoundedRect(ctx, 0, 0, boxW, boxH, 10);
      ctx.clip();

      ctx.fillStyle = "rgba(18, 20, 22, 0.78)";
      ctx.fillRect(0, 0, boxW, tabsH);

      const tabs = ["Here", "Global", "Friends"];
      const tabW = boxW / tabs.length;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      tabs.forEach((label, idx) => {
        const cx = tabW * idx + tabW / 2;
        if (idx === 0) {
          ctx.font = `700 14px "${FONT_FAMILY}", sans-serif`;
          ctx.fillStyle = "#FFFFFF";
        } else {
          ctx.font = `500 14px "${FONT_FAMILY}", sans-serif`;
          ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        }
        ctx.fillText(label, cx, tabsH / 2);

        // Vertical divider
        if (idx > 0) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(Math.round(tabW * idx) + 0.5, 8);
          ctx.lineTo(Math.round(tabW * idx) + 0.5, tabsH - 8);
          ctx.stroke();
        }
      });

      // Bottom border of tabs bar
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.fillRect(0, tabsH - 1, boxW, 1);

      // Active white indicator under "Here"
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, tabsH - 2.5, tabW, 2.5);

      ctx.restore();
    }

    // Draw Chat Messages
    ctx.font = fontStr;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    let y = tabsH + bodyPadTop;
    for (const lines of laidOut) {
      for (const line of lines) {
        let x = padX;
        for (const seg of line) {
          drawStrokedText(ctx, seg.text, x, y, seg.color, state.textStroke, fontSize);
          x += ctx.measureText(seg.text).width;
        }
        y += lineHeight;
      }
      y += msgGap;
    }

    // Optional Bottom Input Bar
    if (state.showInput) {
      const barY = tabsH + bodyH;
      const barPadX = 12;
      const pillH = 34;
      const pillY = barY + (inputAreaH - pillH) / 2;

      // Left emoji icon button
      const emojiCx = barPadX + 14;
      const emojiCy = pillY + pillH / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(emojiCx, emojiCy, 9, 0, Math.PI * 2);
      ctx.stroke();
      // Eyes
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath();
      ctx.arc(emojiCx - 3, emojiCy - 2, 1.3, 0, Math.PI * 2);
      ctx.arc(emojiCx + 3, emojiCy - 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Smile
      ctx.beginPath();
      ctx.arc(emojiCx, emojiCy + 0.5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // Input pill
      const pillX = barPadX + 34;
      const pillW = boxW - pillX - barPadX;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = "rgba(15, 17, 19, 0.72)";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.stroke();

      // Placeholder text
      ctx.font = `400 13.5px "${FONT_FAMILY}", sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("To chat click here or press / key", pillX + 16, pillY + pillH / 2);

      // Right mic icon inside pill
      const micX = pillX + pillW - 18;
      const micY = pillY + pillH / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, micX - 3, micY - 7, 6, 9, 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(micX, micY - 1, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(micX, micY + 4.5);
      ctx.lineTo(micX, micY + 7.5);
      ctx.moveTo(micX - 3, micY + 7.5);
      ctx.lineTo(micX + 3, micY + 7.5);
      ctx.stroke();
      ctx.restore();
    }

    previewMeta.textContent = `${canvas.width} × ${canvas.height} px • Builder Sans Medium ${fontSize}px • Grey Chat Box`;
  }

  function renderChatBubble() {
    const scale = state.scale;
    const fontSize = state.fontSize;
    const fontStr = `500 ${fontSize}px "${FONT_FAMILY}", sans-serif`;
    const lineHeight = Math.round(fontSize * 1.25);
    const bubblePadX = Math.round(fontSize * 0.85);
    const bubblePadY = Math.round(fontSize * 0.55);
    const bubbleRadius = Math.round(fontSize * 0.65);
    const bubbleGap = 8;
    const tailW = Math.round(fontSize * 0.55);
    const tailH = state.bubbleTail ? Math.round(fontSize * 0.4) : 0;
    const outerPad = 14;
    const maxBubbleTextW = 280;

    ctx.font = fontStr;

    const msgs = state.messages.length
      ? state.messages
      : [{ text: "woci" }, { text: "test" }, { text: "yoo" }];

    const bubbles = msgs.map((m) => {
      const lines = wrapPlainText(ctx, m.text, maxBubbleTextW);
      let maxW = 0;
      for (const l of lines) {
        const w = ctx.measureText(l).width;
        if (w > maxW) maxW = w;
      }
      const w = Math.max(fontSize * 2.4, Math.ceil(maxW) + bubblePadX * 2);
      const h = lines.length * lineHeight + bubblePadY * 2;
      return { lines, w, h };
    });

    const maxBubbleW = Math.max(...bubbles.map((b) => b.w));
    const totalBubblesH =
      bubbles.reduce((acc, b) => acc + b.h, 0) + Math.max(0, bubbles.length - 1) * bubbleGap;

    const logicalW = maxBubbleW + outerPad * 2;
    const logicalH = totalBubblesH + tailH + outerPad * 2;

    canvas.width = Math.ceil(logicalW * scale);
    canvas.height = Math.ceil(logicalH * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);

    const isLight = state.bubbleTheme === "light";
    const bgFill = isLight ? "rgba(246, 246, 246, 0.96)" : "rgba(25, 27, 29, 0.92)";
    const textColor = isLight ? "#393B3D" : "#FFFFFF";

    ctx.font = fontStr;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let y = outerPad;
    bubbles.forEach((b, idx) => {
      const x = (logicalW - b.w) / 2;

      // Subtle shadow for crisp separation
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.16)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;

      drawRoundedRect(ctx, x, y, b.w, b.h, bubbleRadius);
      ctx.fillStyle = bgFill;
      ctx.fill();

      // Tail on the bottom bubble
      if (state.bubbleTail && idx === bubbles.length - 1) {
        const cx = logicalW / 2;
        const ty = y + b.h - 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - tailW / 2, ty);
        ctx.lineTo(cx + tailW / 2, ty);
        ctx.lineTo(cx, ty + tailH);
        ctx.closePath();
        ctx.fillStyle = bgFill;
        ctx.fill();
      }
      ctx.restore();

      // Draw centered lines
      ctx.fillStyle = textColor;
      const startY = y + bubblePadY + lineHeight / 2;
      b.lines.forEach((line, lIdx) => {
        ctx.fillText(line, logicalW / 2, startY + lIdx * lineHeight);
      });

      y += b.h + bubbleGap;
    });

    previewMeta.textContent = `${canvas.width} × ${canvas.height} px • Builder Sans Medium ${fontSize}px • Chat Bubble`;
  }

  // ===================================================
  // UI EVENTS
  // ===================================================
  function updateModeUI() {
    const isBox = state.mode === "chat-box";
    const isBubble = state.mode === "chat-bubble";

    widthControlGroup.classList.toggle("hidden", isBubble);
    chatTogglesEl.classList.toggle("hidden", isBubble);
    boxOnlyEls.forEach((el) => el.classList.toggle("hidden", !isBox));
    bubbleOnlyEls.forEach((el) => el.classList.toggle("hidden", !isBubble));
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      modeBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");

      const prevMode = state.mode;
      state.mode = btn.dataset.mode;

      // Switch to Roblox's exact default size for that mode if user was on the previous default
      if (state.mode === "chat-bubble" && prevMode !== "chat-bubble" && state.fontSize === 18) {
        setFontSize(20);
      } else if (state.mode !== "chat-bubble" && prevMode === "chat-bubble" && state.fontSize === 20) {
        setFontSize(18);
      }

      updateModeUI();
      renderCanvas();
    });
  });

  function setFontSize(val) {
    const def = state.mode === "chat-bubble" ? 20 : 18;
    const clamped = clamp(val, 12, 48, def);
    state.fontSize = clamped;
    fontSizeRange.value = clamped;
    fontSizeNum.value = clamped;
    renderCanvas();
  }

  fontSizeRange.addEventListener("input", (e) => setFontSize(e.target.value));
  fontSizeNum.addEventListener("change", (e) => setFontSize(e.target.value));
  resetSizeBtn.addEventListener("click", () => {
    setFontSize(state.mode === "chat-bubble" ? 20 : 18);
  });

  function setBoxWidth(val) {
    const clamped = clamp(val, 220, 720, 440);
    state.boxWidth = clamped;
    boxWidthRange.value = clamped;
    boxWidthNum.value = clamped;
    renderCanvas();
  }

  boxWidthRange.addEventListener("input", (e) => setBoxWidth(e.target.value));
  boxWidthNum.addEventListener("change", (e) => setBoxWidth(e.target.value));
  resetWidthBtn.addEventListener("click", () => setBoxWidth(440));

  scaleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scaleBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.scale = Number(btn.dataset.scale) || 1;
      renderCanvas();
    });
  });

  optTextStroke.addEventListener("change", (e) => {
    state.textStroke = e.target.checked;
    renderCanvas();
  });

  optShowTabs.addEventListener("change", (e) => {
    state.showTabs = e.target.checked;
    renderCanvas();
  });

  optShowInput.addEventListener("change", (e) => {
    state.showInput = e.target.checked;
    renderCanvas();
  });

  optBubbleTail.addEventListener("change", (e) => {
    state.bubbleTail = e.target.checked;
    renderCanvas();
  });

  bubbleThemeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      bubbleThemeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.bubbleTheme = btn.dataset.theme === "dark" ? "dark" : "light";
      renderCanvas();
    });
  });

  // Color controls
  inputColor.addEventListener("input", (e) => {
    setSelectedColor(e.target.value);
  });

  btnAutoColor.addEventListener("click", () => {
    const name = inputUsername.value.trim();
    if (!name) {
      showStatus("Enter a username first to compute its Roblox color.", true);
      return;
    }
    const computed = computeRobloxNameColor(name);
    setSelectedColor(computed);
    showStatus(`Computed Roblox color for "${name}": ${computed}`);
  });

  // Add message form
  msgForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = inputMessage.value.trim();
    if (!text) {
      inputMessage.focus();
      return;
    }

    const isSystem = inputIsSystem.checked || (!inputUsername.value.trim() && !inputTag.value.trim());
    state.messages.push({
      id: state.nextId++,
      isSystem,
      tag: isSystem ? "" : inputTag.value.trim(),
      username: isSystem ? "" : inputUsername.value.trim(),
      color: state.selectedColor,
      text,
    });

    inputMessage.value = "";
    renderMessagesList();
    renderCanvas();
    inputMessage.focus();
  });

  // Sample & Clear
  btnLoadSample.addEventListener("click", () => {
    if (state.mode === "chat-bubble") {
      state.messages = [
        { id: state.nextId++, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "woci" },
        { id: state.nextId++, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "test" },
        { id: state.nextId++, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "yoo" },
      ];
    } else {
      state.messages = [
        { id: state.nextId++, isSystem: true, tag: "", username: "", color: "#FFFFFF", text: "Your friend Core has joined the experience." },
        { id: state.nextId++, isSystem: false, tag: "[Big Ol Sphere]", username: "RAN_1902", color: "#DA8541", text: "i've started many" },
        { id: state.nextId++, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "test message one" },
        { id: state.nextId++, isSystem: false, tag: "", username: "NORTHSTAR", color: "#FD2943", text: "12345" },
      ];
    }
    renderMessagesList();
    renderCanvas();
  });

  btnClearMsgs.addEventListener("click", () => {
    state.messages = [];
    renderMessagesList();
    renderCanvas();
  });

  // Preview backdrop switcher
  backdropBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      backdropBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.backdrop;
      previewStage.classList.remove("checkerboard", "backdrop-dark", "backdrop-light");
      if (mode === "dark") previewStage.classList.add("backdrop-dark");
      else if (mode === "light") previewStage.classList.add("backdrop-light");
      else previewStage.classList.add("checkerboard");
    });
  });

  // Copy PNG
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
        showStatus("Copied PNG to clipboard!");
      } catch {
        showStatus("Could not copy to clipboard. Use Download PNG.", true);
      }
    }, "image/png");
  });

  // Download PNG
  downloadBtn.addEventListener("click", () => {
    const filename =
      state.mode === "chat-box"
        ? "roblox-chat-box.png"
        : state.mode === "chat-bubble"
        ? "roblox-chat-bubble.png"
        : "roblox-chat.png";

    canvas.toBlob((blob) => {
      if (!blob) {
        showStatus("Failed to generate PNG.", true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus(`Downloaded ${filename}`);
    }, "image/png");
  });

  // Share Tool Link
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

  // Initialize UI & Load Exact Roblox Builder Sans Fonts
  renderSwatches();
  renderMessagesList();
  updateModeUI();

  Promise.all([
    document.fonts.load(`400 14px "${FONT_FAMILY}"`),
    document.fonts.load(`500 18px "${FONT_FAMILY}"`),
    document.fonts.load(`700 14px "${FONT_FAMILY}"`),
  ])
    .then(() => {
      renderCanvas();
    })
    .catch(() => {
      renderCanvas();
    });
});
