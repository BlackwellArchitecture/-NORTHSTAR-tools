# NORTHSTAR's tools

> Tools made for NORTHSTAR, and maybe for some people

A fast, lightweight, zero-bloat tools hub built with a 2018 indie developer aesthetic and a default dark theme (`#002B36`).

---

## Features

- **Indie 2018 Aesthetic**: Minimalist, clean typography, no decorative emojis in the general UI, deep Solarized dark theme (`#002B36`).
- **Folder-Based Tool Architecture**: Every tool is contained in its own folder under `tools/<tool-slug>/` with direct, permanent, shareable URLs.
- **Instant Sharing**: Built-in "Copy Link" / "Share Tool" clipboard buttons.
- **Zero Build Step**: Native HTML/CSS/JS, instantaneous page loads, zero runtime dependencies.
- **Vercel-Ready**: Deploys in seconds to Vercel.

---

## Tools

| Tool | Path | Description |
| :--- | :--- | :--- |
| **Yt-dlp Made Easy** | `/tools/yt-dlp-made-easy/` | CLI generator for yt-dlp with auto-sanitization across Terminal, CMD, PowerShell, and Fish. Customize resolution, formats, and advanced flags. |
| **Hunt: 20 Pizza Place Trophy Brute Forcer** | `/tools/hunt-20-pizza-place-trophy/` | Calculates all 24 emoji permutations for the 20-trophy puzzle in Work at a Pizza Place and tests random untried combinations until solved. |
| **Roblox Slide Puzzle Solver (NxN)** | `/tools/slide-puzzle-solver/` | Step-by-step solver and visual guide for arbitrary NxN sliding puzzles and Roblox floor slide puzzles with image slicing, move guidance, and parity checking. |
| **Quick Gamma** | `/tools/quick-gamma/` | Quickly adjust super dark screenshots to make them crystal clear as the final output. |
| **Cinematic Screenshot** | `/tools/cinematic-screenshot/` | Transform pictures and screenshots into cinematic widescreen stills with movie letterbox bars, Instagram-inspired filters, vignette, and 35mm grain. |
| **Roblox Large Image Decal Splitter** | `/tools/roblox-image-splitter/` | Split large images and billboards into perfectly squared decals for Roblox with auto-adjusters, guided store naming, and ZIP bulk export. Inspired by Sky Building on Roblox & TinselCity. |
| **Pressure Timer Generator** | `/tools/pressure-timer-generator/` | Generate Roblox Pressure timers with the exact Roboto Bold font, End Timer (`#FF0000`) and Active Timer (`#FBCB08`) colors, custom sizing, black or transparent background, and PNG copy/download. |
| **Roblox Chat Creator** | `/tools/roblox-chat-creator/` | Create authentic Roblox Player chats using Roblox's exact Builder Sans font and official default username colors. Export as transparent chat text, a grey translucent chat box, or overhead chat bubbles. |
| **Chroma Key** | `/tools/chroma-key/` | Paste screenshots or animated GIFs to remove green screens with adjustable intensity at original lossless resolution. Includes spill suppression, manual select/magic wand, loop detection, and GIF compression controls. |
| **Fisch Catch Message Generator** | `/tools/fisch-catch-message-generator/` | Generate authentic Roblox Fisch catch messages using Roblox's Source Sans font and official Fischipedia wiki data for 1,761 fish, 393 mutations, 25 rarities with gradients, attributes, sizes, weights, and catch odds. |

---

## How to Add a New Tool

Adding a tool takes less than a minute:

1. **Create a tool folder** under `tools/`:
   ```text
   tools/
   └── my-new-tool/
       ├── index.html
       ├── tool.css (optional)
       └── tool.js (optional)
   ```

2. **Register the tool** in `js/hub.js`:
   ```javascript
   TOOLS.push({
     id: "my-new-tool",
     title: "My New Tool",
     description: "What this tool does in a sentence or two.",
     path: "tools/my-new-tool/",
     tag: "Category",
     date: "2024"
   });
   ```

That's it! The tool will immediately appear on the hub with its card, search filtering, and unique shareable link.

---

## Repository

- **GitHub**: [https://github.com/BlackwellArchitecture/-NORTHSTAR-tools](https://github.com/BlackwellArchitecture/-NORTHSTAR-tools)

To push future updates:
```bash
git add .
git commit -m "Your update description"
git push
```

---

## Deploying to Vercel

1. Log into your [Vercel Dashboard](https://vercel.com/).
2. Click **Add New** &rarr; **Project**.
3. Import your `NORTHSTAR tools` GitHub repository.
4. Leave framework preset as **Other** (Root directory: `./`).
5. Click **Deploy**!
