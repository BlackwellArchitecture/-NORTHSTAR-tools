/**
 * NORTHSTAR's tools - Pure-JS GIF89a Decoder & Encoder
 * Supports animated GIF decoding (disposal methods, interlacing, transparency, delays)
 * and GIF89a encoding with alpha transparency, median-cut quantization, and
 * configurable compression levels (None / Light / Medium / Heavy).
 */

(function (global) {
  "use strict";

  // =========================================================================
  // GIF DECODER
  // =========================================================================

  function decodeGIF(arrayBuffer) {
    const data = new Uint8Array(arrayBuffer);
    let pos = 0;

    function readByte() {
      return data[pos++];
    }

    function readUInt16() {
      const val = data[pos] | (data[pos + 1] << 8);
      pos += 2;
      return val;
    }

    function readString(len) {
      let s = "";
      for (let i = 0; i < len; i++) {
        s += String.fromCharCode(data[pos++]);
      }
      return s;
    }

    function readSubBlocks() {
      const chunks = [];
      let totalLen = 0;
      while (pos < data.length) {
        const size = readByte();
        if (size === 0) break;
        chunks.push(data.subarray(pos, pos + size));
        pos += size;
        totalLen += size;
      }
      const out = new Uint8Array(totalLen);
      let offset = 0;
      for (let i = 0; i < chunks.length; i++) {
        out.set(chunks[i], offset);
        offset += chunks[i].length;
      }
      return out;
    }

    function skipSubBlocks() {
      while (pos < data.length) {
        const size = readByte();
        if (size === 0) break;
        pos += size;
      }
    }

    function readColorTable(count) {
      const table = new Uint8Array(count * 3);
      for (let i = 0; i < count * 3; i++) {
        table[i] = data[pos++];
      }
      return table;
    }

    // Header
    const header = readString(6);
    if (header !== "GIF87a" && header !== "GIF89a") {
      throw new Error("Invalid GIF file header.");
    }

    // Logical Screen Descriptor
    const width = readUInt16();
    const height = readUInt16();
    const packed = readByte();
    const bgColorIndex = readByte();
    readByte(); // pixel aspect ratio

    const hasGCT = (packed & 0x80) !== 0;
    const gctSize = 1 << ((packed & 0x07) + 1);
    const gct = hasGCT ? readColorTable(gctSize) : null;

    // Compositing buffers
    const canvasData = new Uint8ClampedArray(width * height * 4);
    let prevCanvasData = null;

    const frames = [];
    let gce = {
      delay: 100,
      disposal: 0,
      hasTransparency: false,
      transparentIndex: -1
    };

    while (pos < data.length) {
      const blockId = readByte();

      if (blockId === 0x3b) {
        // Trailer
        break;
      } else if (blockId === 0x21) {
        // Extension
        const extLabel = readByte();
        if (extLabel === 0xf9) {
          // Graphic Control Extension
          const blockSize = readByte();
          const gcePacked = readByte();
          const delayCs = readUInt16();
          const transparentIndex = readByte();
          readByte(); // block terminator
          if (blockSize > 4) {
            pos += blockSize - 4;
          }
          gce = {
            delay: delayCs > 0 ? delayCs * 10 : 100,
            disposal: (gcePacked >> 2) & 0x07,
            hasTransparency: (gcePacked & 0x01) !== 0,
            transparentIndex: transparentIndex
          };
        } else {
          skipSubBlocks();
        }
      } else if (blockId === 0x2c) {
        // Image Descriptor
        const left = readUInt16();
        const top = readUInt16();
        const imgW = readUInt16();
        const imgH = readUInt16();
        const imgPacked = readByte();

        const hasLCT = (imgPacked & 0x80) !== 0;
        const interlaced = (imgPacked & 0x40) !== 0;
        const lctSize = 1 << ((imgPacked & 0x07) + 1);
        const colorTable = hasLCT ? readColorTable(lctSize) : gct;

        const minCodeSize = readByte();
        const lzwData = readSubBlocks();
        const pixels = lzwDecode(minCodeSize, lzwData, imgW * imgH);

        // Save previous state if disposal === 3 (restore to previous)
        if (gce.disposal === 3) {
          prevCanvasData = new Uint8ClampedArray(canvasData);
        }

        // De-interlace if needed
        let orderedPixels = pixels;
        if (interlaced) {
          orderedPixels = new Uint8Array(imgW * imgH);
          const passes = [
            { start: 0, step: 8 },
            { start: 4, step: 8 },
            { start: 2, step: 4 },
            { start: 1, step: 2 }
          ];
          let srcRow = 0;
          for (let p = 0; p < passes.length; p++) {
            for (let y = passes[p].start; y < imgH; y += passes[p].step) {
              orderedPixels.set(
                pixels.subarray(srcRow * imgW, (srcRow + 1) * imgW),
                y * imgW
              );
              srcRow++;
            }
          }
        }

        // Draw frame onto composite buffer
        if (colorTable) {
          for (let y = 0; y < imgH; y++) {
            const dstY = top + y;
            if (dstY < 0 || dstY >= height) continue;
            for (let x = 0; x < imgW; x++) {
              const dstX = left + x;
              if (dstX < 0 || dstX >= width) continue;
              const colorIdx = orderedPixels[y * imgW + x];
              if (gce.hasTransparency && colorIdx === gce.transparentIndex) {
                continue;
              }
              const cOff = colorIdx * 3;
              const dOff = (dstY * width + dstX) * 4;
              canvasData[dOff] = colorTable[cOff];
              canvasData[dOff + 1] = colorTable[cOff + 1];
              canvasData[dOff + 2] = colorTable[cOff + 2];
              canvasData[dOff + 3] = 255;
            }
          }
        }

        // Snapshot composed frame
        frames.push({
          width: width,
          height: height,
          delay: gce.delay,
          data: new Uint8ClampedArray(canvasData)
        });

        // Apply disposal method for next frame
        if (gce.disposal === 2) {
          // Restore to background (transparent)
          for (let y = 0; y < imgH; y++) {
            const dstY = top + y;
            if (dstY < 0 || dstY >= height) continue;
            for (let x = 0; x < imgW; x++) {
              const dstX = left + x;
              if (dstX < 0 || dstX >= width) continue;
              const dOff = (dstY * width + dstX) * 4;
              canvasData[dOff] = 0;
              canvasData[dOff + 1] = 0;
              canvasData[dOff + 2] = 0;
              canvasData[dOff + 3] = 0;
            }
          }
        } else if (gce.disposal === 3 && prevCanvasData) {
          canvasData.set(prevCanvasData);
        }

        // Reset GCE for next frame
        gce = {
          delay: 100,
          disposal: 0,
          hasTransparency: false,
          transparentIndex: -1
        };
      } else {
        // Unknown byte, advance safely
        if (pos >= data.length) break;
      }
    }

    if (frames.length === 0) {
      throw new Error("No frames found in GIF.");
    }

    return { width, height, frames, bgColorIndex };
  }

  function lzwDecode(minCodeSize, data, pixelCount) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;

    let codeSize = minCodeSize + 1;
    let codeMask = (1 << codeSize) - 1;
    let nextCode = eoiCode + 1;

    const prefix = new Int32Array(4096);
    const suffix = new Uint8Array(4096);
    const stack = new Uint8Array(4096);

    for (let i = 0; i < clearCode; i++) {
      prefix[i] = -1;
      suffix[i] = i;
    }

    const out = new Uint8Array(pixelCount);
    let outPos = 0;

    let bitBuf = 0;
    let bitCount = 0;
    let dataPos = 0;
    let prevCode = -1;
    let firstChar = 0;

    while (outPos < pixelCount) {
      while (bitCount < codeSize) {
        if (dataPos >= data.length) return out;
        bitBuf |= data[dataPos++] << bitCount;
        bitCount += 8;
      }

      const code = bitBuf & codeMask;
      bitBuf >>= codeSize;
      bitCount -= codeSize;

      if (code === clearCode) {
        codeSize = minCodeSize + 1;
        codeMask = (1 << codeSize) - 1;
        nextCode = eoiCode + 1;
        prevCode = -1;
        continue;
      }

      if (code === eoiCode) {
        break;
      }

      let inCode = code;
      let stackPos = 0;

      if (code >= nextCode) {
        if (prevCode === -1) break;
        stack[stackPos++] = firstChar;
        inCode = prevCode;
      }

      while (inCode >= clearCode) {
        stack[stackPos++] = suffix[inCode];
        inCode = prefix[inCode];
        if (stackPos >= 4096) break;
      }

      firstChar = suffix[inCode];
      stack[stackPos++] = firstChar;

      while (stackPos > 0 && outPos < pixelCount) {
        out[outPos++] = stack[--stackPos];
      }

      if (prevCode !== -1 && nextCode < 4096) {
        prefix[nextCode] = prevCode;
        suffix[nextCode] = firstChar;
        nextCode++;
        if (nextCode > codeMask && codeSize < 12) {
          codeSize++;
          codeMask = (1 << codeSize) - 1;
        }
      }

      prevCode = code;
    }

    return out;
  }

  // =========================================================================
  // MEDIAN-CUT COLOR QUANTIZER (with exact-palette fast path)
  // =========================================================================

  function quantizeFrame(rgba, maxColors, alphaCutoff, dither, lossyFuzz) {
    const pixelCount = rgba.length >> 2;
    const maxOpaque = Math.max(2, Math.min(255, maxColors));
    const uniqueMap = new Map();
    const samples = [];

    // Collect opaque colors (and check if exact palette fits)
    let exactMode = true;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < alphaCutoff) continue;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const key = (r << 16) | (g << 8) | b;
      if (exactMode) {
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, [r, g, b]);
          if (uniqueMap.size > maxOpaque) {
            exactMode = false;
          }
        }
      }
    }

    let palette; // Array of [r, g, b], index 0 is reserved for transparency

    if (exactMode && uniqueMap.size > 0) {
      palette = [[0, 0, 0]];
      uniqueMap.forEach((rgb) => palette.push(rgb));
    } else {
      // Sample opaque pixels (stride if image is very large for speed)
      const stride = pixelCount > 250000 ? 4 : pixelCount > 80000 ? 2 : 1;
      for (let p = 0; p < pixelCount; p += stride) {
        const i = p * 4;
        if (rgba[i + 3] < alphaCutoff) continue;
        samples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      }

      if (samples.length === 0) {
        palette = [
          [0, 0, 0],
          [0, 0, 0]
        ];
      } else {
        const boxes = [samples];
        while (boxes.length < maxOpaque) {
          // Find box with widest channel range and > 1 element
          let bestIdx = -1;
          let bestScore = -1;
          let bestChannel = 0;

          for (let b = 0; b < boxes.length; b++) {
            const box = boxes[b];
            if (box.length < 2) continue;
            let minR = 255, maxR = 0;
            let minG = 255, maxG = 0;
            let minB = 255, maxB = 0;
            for (let k = 0; k < box.length; k++) {
              const c = box[k];
              if (c[0] < minR) minR = c[0];
              if (c[0] > maxR) maxR = c[0];
              if (c[1] < minG) minG = c[1];
              if (c[1] > maxG) maxG = c[1];
              if (c[2] < minB) minB = c[2];
              if (c[2] > maxB) maxB = c[2];
            }
            const rRange = maxR - minR;
            const gRange = maxG - minG;
            const bRange = maxB - minB;
            const maxRange = Math.max(rRange, gRange, bRange);
            if (maxRange === 0) continue;
            const score = maxRange * Math.sqrt(box.length);
            if (score > bestScore) {
              bestScore = score;
              bestIdx = b;
              bestChannel = rRange >= gRange && rRange >= bRange ? 0 : gRange >= bRange ? 1 : 2;
            }
          }

          if (bestIdx === -1) break;

          const box = boxes[bestIdx];
          box.sort((a, b) => a[bestChannel] - b[bestChannel]);
          const mid = box.length >> 1;
          boxes[bestIdx] = box.slice(0, mid);
          boxes.push(box.slice(mid));
        }

        palette = [[0, 0, 0]]; // Index 0 = transparent
        for (let b = 0; b < boxes.length; b++) {
          const box = boxes[b];
          let sr = 0, sg = 0, sb = 0;
          for (let k = 0; k < box.length; k++) {
            sr += box[k][0];
            sg += box[k][1];
            sb += box[k][2];
          }
          const len = box.length;
          palette.push([
            Math.round(sr / len),
            Math.round(sg / len),
            Math.round(sb / len)
          ]);
        }
      }
    }

    // Power-of-two palette table size (min 4, max 256)
    let tablePow = 2;
    while ((1 << tablePow) < palette.length && tablePow < 8) {
      tablePow++;
    }
    const tableSize = 1 << tablePow;
    const colorTable = new Uint8Array(tableSize * 3);
    for (let i = 0; i < palette.length; i++) {
      colorTable[i * 3] = palette[i][0];
      colorTable[i * 3 + 1] = palette[i][1];
      colorTable[i * 3 + 2] = palette[i][2];
    }

    // Build fast nearest-color cache (5-bit per channel = 32768 entries)
    const palLen = palette.length;
    const cache = new Uint8Array(32768);
    cache.fill(255);

    function findNearest(r, g, b) {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let idx = cache[key];
      if (idx !== 255) return idx;
      let bestDist = Infinity;
      idx = 1;
      for (let i = 1; i < palLen; i++) {
        const pr = palette[i][0];
        const pg = palette[i][1];
        const pb = palette[i][2];
        const dr = r - pr;
        const dg = g - pg;
        const db = b - pb;
        // Perceptual weighting
        const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (dist < bestDist) {
          bestDist = dist;
          idx = i;
          if (dist === 0) break;
        }
      }
      cache[key] = idx;
      return idx;
    }

    // Exact lookup map if exactMode
    const exactLookup = exactMode ? new Map() : null;
    if (exactMode) {
      for (let i = 1; i < palLen; i++) {
        const key = (palette[i][0] << 16) | (palette[i][1] << 8) | palette[i][2];
        exactLookup.set(key, i);
      }
    }

    const indices = new Uint8Array(pixelCount);
    const fuzzSq = lossyFuzz > 0 ? lossyFuzz * lossyFuzz * 9 : 0;

    // Optional ordered 4x4 Bayer dithering (fast, clean, no edge artifacts on transparent cutouts)
    const bayer4 = [
      -7.5, 0.5, -5.5, 2.5,
      4.5, -3.5, 6.5, -1.5,
      -4.5, 3.5, -6.5, 1.5,
      7.5, -0.5, 5.5, -2.5
    ];
    const ditherAmp = dither ? (maxOpaque <= 32 ? 2.4 : maxOpaque <= 64 ? 1.8 : 1.1) : 0;

    let prevIdx = 0;
    let prevR = 0, prevG = 0, prevB = 0;

    for (let p = 0; p < pixelCount; p++) {
      const i = p * 4;
      if (rgba[i + 3] < alphaCutoff) {
        indices[p] = 0;
        prevIdx = 0;
        continue;
      }

      let r = rgba[i];
      let g = rgba[i + 1];
      let b = rgba[i + 2];

      // Lossy LZW spatial fuzz: reuse previous opaque pixel index if very close
      if (fuzzSq > 0 && prevIdx !== 0) {
        const dr = r - prevR;
        const dg = g - prevG;
        const db = b - prevB;
        if (dr * dr * 2 + dg * dg * 4 + db * db * 3 <= fuzzSq) {
          indices[p] = prevIdx;
          continue;
        }
      }

      if (exactMode && fuzzSq === 0) {
        const key = (r << 16) | (g << 8) | b;
        const exactIdx = exactLookup.get(key);
        if (exactIdx !== undefined) {
          indices[p] = exactIdx;
          prevIdx = exactIdx;
          prevR = r;
          prevG = g;
          prevB = b;
          continue;
        }
      }

      if (ditherAmp > 0) {
        const bVal = bayer4[p & 15] * ditherAmp;
        r = Math.max(0, Math.min(255, Math.round(r + bVal)));
        g = Math.max(0, Math.min(255, Math.round(g + bVal)));
        b = Math.max(0, Math.min(255, Math.round(b + bVal)));
      }

      const idx = findNearest(r, g, b);
      indices[p] = idx;
      prevIdx = idx;
      prevR = palette[idx][0];
      prevG = palette[idx][1];
      prevB = palette[idx][2];
    }

    return {
      indices,
      colorTable,
      colorTableBits: tablePow - 1, // packed field is (bits - 1)
      minCodeSize: Math.max(2, tablePow)
    };
  }

  // =========================================================================
  // GIF89a LZW ENCODER
  // =========================================================================

  function lzwEncode(indices, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;

    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;

    // Hash table for (prefix << 8 | suffix) -> code
    const TABLE_SIZE = 8192;
    const keys = new Int32Array(TABLE_SIZE);
    const vals = new Int16Array(TABLE_SIZE);
    keys.fill(-1);

    const out = [];
    let subBlock = new Uint8Array(256);
    let subPos = 0;

    let bitBuf = 0;
    let bitCount = 0;

    function flushSubBlock() {
      if (subPos > 0) {
        out.push(subPos);
        for (let i = 0; i < subPos; i++) out.push(subBlock[i]);
        subPos = 0;
      }
    }

    function writeCode(code) {
      bitBuf |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        subBlock[subPos++] = bitBuf & 0xff;
        bitBuf >>= 8;
        bitCount -= 8;
        if (subPos === 255) {
          flushSubBlock();
        }
      }
    }

    function resetTable() {
      keys.fill(-1);
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
    }

    writeCode(clearCode);

    if (indices.length > 0) {
      let prefix = indices[0];

      for (let i = 1; i < indices.length; i++) {
        const k = indices[i];
        const key = (prefix << 8) | k;
        let h = ((key * 2654435761) >>> 19) & (TABLE_SIZE - 1);
        let found = -1;

        while (keys[h] !== -1) {
          if (keys[h] === key) {
            found = vals[h];
            break;
          }
          h = (h + 1) & (TABLE_SIZE - 1);
        }

        if (found !== -1) {
          prefix = found;
        } else {
          writeCode(prefix);
          if (nextCode < 4096) {
            keys[h] = key;
            vals[h] = nextCode++;
            if (nextCode > (1 << codeSize) && codeSize < 12) {
              codeSize++;
            }
          } else {
            writeCode(clearCode);
            resetTable();
          }
          prefix = k;
        }
      }

      writeCode(prefix);
    }

    writeCode(eoiCode);
    if (bitCount > 0) {
      subBlock[subPos++] = bitBuf & 0xff;
      if (subPos === 255) flushSubBlock();
    }
    flushSubBlock();
    out.push(0); // block terminator

    return out;
  }

  // =========================================================================
  // ASYNC GIF89a ENCODER (Yields between frames to keep UI responsive)
  // =========================================================================

  async function encodeGIF(frames, width, height, options, onProgress) {
    const opts = Object.assign(
      {
        maxColors: 255,
        alphaCutoff: 128,
        dither: false,
        lossyFuzz: 0,
        loop: 0
      },
      options || {}
    );

    const chunks = [];

    function pushBytes(arr) {
      chunks.push(new Uint8Array(arr));
    }

    // Header: GIF89a
    pushBytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

    // Logical Screen Descriptor (no GCT, each frame carries its own optimal LCT)
    pushBytes([
      width & 0xff,
      (width >> 8) & 0xff,
      height & 0xff,
      (height >> 8) & 0xff,
      0x70, // no GCT, 8-bit color resolution
      0x00, // bg color index
      0x00  // aspect ratio
    ]);

    // NETSCAPE2.0 Application Extension (infinite loop)
    if (frames.length > 1) {
      pushBytes([
        0x21, 0xff, 0x0b,
        0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
        0x03, 0x01,
        opts.loop & 0xff,
        (opts.loop >> 8) & 0xff,
        0x00
      ]);
    }

    for (let f = 0; f < frames.length; f++) {
      const frame = frames[f];
      const delayCs = Math.max(2, Math.round((frame.delay || 100) / 10));

      const q = quantizeFrame(
        frame.data,
        opts.maxColors,
        opts.alphaCutoff,
        opts.dither,
        opts.lossyFuzz
      );

      // Graphic Control Extension
      // Disposal method = 2 (restore to background) so transparent regions clear cleanly
      pushBytes([
        0x21, 0xf9, 0x04,
        0x09, // disposal=2 (010 << 2 = 0x08) | transparency flag (0x01)
        delayCs & 0xff,
        (delayCs >> 8) & 0xff,
        0x00, // transparent color index = 0
        0x00
      ]);

      // Image Descriptor (with LCT)
      pushBytes([
        0x2c,
        0x00, 0x00, // left
        0x00, 0x00, // top
        width & 0xff,
        (width >> 8) & 0xff,
        height & 0xff,
        (height >> 8) & 0xff,
        0x80 | q.colorTableBits // has LCT, not interlaced
      ]);

      // Local Color Table
      chunks.push(q.colorTable);

      // LZW Image Data
      chunks.push(new Uint8Array([q.minCodeSize]));
      const encoded = lzwEncode(q.indices, q.minCodeSize);
      chunks.push(new Uint8Array(encoded));

      if (onProgress) {
        onProgress(f + 1, frames.length);
      }

      // Yield to browser event loop every frame so progress bar updates smoothly
      await new Promise((r) => setTimeout(r, 0));
    }

    // Trailer
    pushBytes([0x3b]);

    return new Blob(chunks, { type: "image/gif" });
  }

  global.GIFCodec = {
    decode: decodeGIF,
    encode: encodeGIF
  };
})(window);
