/**
 * NORTHSTAR's tools - Hub Directory & Registry
 * Adding a tool is as easy as adding an entry to the TOOLS array below!
 */

const TOOLS = [
  {
    id: "yt-dlp-made-easy",
    title: "Yt-dlp Made Easy",
    description: "Simple yet powerful CLI generator for yt-dlp. Customize video resolution, audio formats, containers, and advanced options with auto-sanitization across Terminal, CMD, PowerShell, and Fish.",
    path: "tools/yt-dlp-made-easy/",
    tag: "CLI Generator",
    date: "2024"
  },
  {
    id: "hunt-20-pizza-place-trophy",
    title: "Hunt: 20 Pizza Place Trophy Brute Forcer",
    description: "Calculates all 24 emoji permutations for the 20-trophy code in Work at a Pizza Place and walks you through testing them randomly until you find the working code.",
    path: "tools/hunt-20-pizza-place-trophy/",
    tag: "Roblox Hunt",
    date: "2024"
  },
  {
    id: "slide-puzzle-solver",
    title: "Roblox Slide Puzzle Solver (NxN)",
    description: "Step-by-step solver and guide for arbitrary NxN sliding puzzles and Roblox floor puzzles. Slices any image into sections, guides each slide move, includes presets, parity checking, and board rotation.",
    path: "tools/slide-puzzle-solver/",
    tag: "Roblox Puzzle",
    date: "2024"
  },
  {
    id: "quick-gamma",
    title: "Quick Gamma",
    description: "Quickly adjust super dark screenshots to make them crystal clear as the final output",
    path: "tools/quick-gamma/",
    tag: "Image Utility",
    date: "2024"
  },
  {
    id: "cinematic-screenshot",
    title: "Cinematic Screenshot",
    description: "Transform pictures and screenshots into cinematic widescreen stills with movie letterbox bars, Instagram-inspired filters, vignette, and 35mm grain.",
    path: "tools/cinematic-screenshot/",
    tag: "Image Utility",
    date: "2024"
  },
  {
    id: "roblox-image-splitter",
    title: "Roblox Large Image Decal Splitter",
    description: "Split large images and billboards into perfectly squared decals for Roblox. Features an auto-adjuster for non-square ratios, guided store naming, and bulk ZIP download. Inspired by Sky Building on Roblox & TinselCity.",
    path: "tools/roblox-image-splitter/",
    tag: "Roblox Decal",
    date: "2024"
  },
  {
    id: "pressure-timer-generator",
    title: "Pressure Timer Generator",
    description: "Generate Roblox Pressure timers with the exact Roboto Bold font, End Timer (#FF0000) and Active Timer (#FBCB08) colors, custom sizing, black or transparent background, and PNG copy/download.",
    path: "tools/pressure-timer-generator/",
    tag: "Roblox Pressure",
    date: "2026"
  },
  {
    id: "roblox-chat-creator",
    title: "Roblox Chat Creator",
    description: "Create authentic Roblox Player chats using Roblox's exact Builder Sans font and official default username colors. Export as transparent chat text, a grey translucent chat box, or overhead chat bubbles.",
    path: "tools/roblox-chat-creator/",
    tag: "Roblox UI",
    date: "2026"
  },
  {
    id: "chroma-key",
    title: "Chroma Key",
    description: "Paste screenshots or animated GIFs to remove green screens with adjustable intensity at original lossless resolution. Includes spill suppression, Photoshop-style manual select/magic wand, and GIF compression controls.",
    path: "tools/chroma-key/",
    tag: "Image Utility",
    date: "2026"
  },
  {
    id: "fisch-catch-message-generator",
    title: "Fisch Catch Message Generator",
    description: "Generate authentic Roblox Fisch catch messages using Roblox's Source Sans font and official Fischipedia data for 1,761 fish, 393 mutations, 25 rarities with gradients, attributes, sizes, weights, and catch odds.",
    path: "tools/fisch-catch-message-generator/",
    tag: "Roblox Fisch",
    date: "2026"
  }
];

// Render tools on page load
document.addEventListener("DOMContentLoaded", () => {
  const toolsListEl = document.getElementById("tools-list");
  const searchInput = document.getElementById("search-input");
  const toolCountEl = document.getElementById("tools-count");

  function renderTools(filterText = "") {
    if (!toolsListEl) return;

    const query = filterText.toLowerCase().trim();
    const filtered = TOOLS.filter(tool => 
      tool.title.toLowerCase().includes(query) ||
      tool.description.toLowerCase().includes(query) ||
      (tool.tag && tool.tag.toLowerCase().includes(query))
    );

    if (toolCountEl) {
      toolCountEl.textContent = `${filtered.length} tool${filtered.length === 1 ? '' : 's'}`;
    }

    if (filtered.length === 0) {
      toolsListEl.innerHTML = `
        <div class="empty-state">
          No tools found matching "${escapeHtml(filterText)}"
        </div>
      `;
      return;
    }

    toolsListEl.innerHTML = filtered.map(tool => {
      // Calculate full shareable URL
      const fullUrl = new URL(tool.path, window.location.href).href;
      return `
        <article class="tool-card">
          <div class="tool-card-top">
            <h2 class="tool-title">
              <a href="${tool.path}">${escapeHtml(tool.title)}</a>
            </h2>
            ${tool.tag ? `<span class="tool-badge">${escapeHtml(tool.tag)}</span>` : ''}
          </div>
          <p class="tool-desc">${escapeHtml(tool.description)}</p>
          <div class="tool-card-footer">
            <div class="tool-action-links">
              <a href="${tool.path}" class="tool-link-btn">Open Tool &rarr;</a>
              <button class="tool-copy-btn" onclick="copyToolLink('${fullUrl}')" title="Copy shareable link">
                Copy Link
              </button>
            </div>
            <span class="tool-date">${escapeHtml(tool.date || '')}</span>
          </div>
        </article>
      `;
    }).join("");
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      renderTools(e.target.value);
    });
  }

  renderTools();
});

// Utility to copy tool link to clipboard
function copyToolLink(url) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(url).then(() => {
      showToast("Link copied to clipboard");
    }).catch(() => {
      fallbackCopy(url);
    });
  } else {
    fallbackCopy(url);
  }
}

function fallbackCopy(text) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  try {
    document.execCommand("copy");
    showToast("Link copied to clipboard");
  } catch (err) {
    showToast("Failed to copy link");
  }
  document.body.removeChild(textArea);
}

// Toast notification helper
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
  }, 2200);
}

// Simple HTML escaping
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
