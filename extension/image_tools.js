// CrispPDF Studio — Client-Side Image Processing, Deskew, Flatten & Document Pagination
// Runs 100% locally in Chrome via Canvas2D. Releases bitmaps aggressively to keep RAM low.

(function (root) {
  "use strict";

  const PRESETS = {
    lossless: { id: "lossless", maxDim: 4000, quality: 0.96, grayscale: false, flatten: false, sharpen: false },
    crisp:    { id: "crisp",    maxDim: 2400, quality: 0.86, grayscale: false, flatten: false, sharpen: true },
    compact:  { id: "compact",  maxDim: 1650, quality: 0.74, grayscale: false, flatten: false, sharpen: false },
    bwdoc:    { id: "bwdoc",    maxDim: 2200, quality: 0.84, grayscale: true,  flatten: true,  sharpen: true },
  };

  function createCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function releaseCanvas(c) {
    if (!c) return;
    c.width = 0;
    c.height = 0;
  }

  async function canvasToJpegBytes(canvas, quality) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) throw new Error("JPEG encoding failed");
    return new Uint8Array(await blob.arrayBuffer());
  }

  /**
   * Detects skew angle (-10°..+10°) using horizontal projection profile variance.
   * Downscales heavily so detection takes only a few milliseconds per page.
   */
  function detectSkewAngle(sourceCanvas) {
    const maxSide = 420;
    const scale = Math.min(1, maxSide / Math.max(sourceCanvas.width, sourceCanvas.height));
    const sw = Math.max(60, Math.round(sourceCanvas.width * scale));
    const sh = Math.max(60, Math.round(sourceCanvas.height * scale));
    const tmp = createCanvas(sw, sh);
    const ctx = tmp.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(sourceCanvas, 0, 0, sw, sh);
    const img = ctx.getImageData(0, 0, sw, sh).data;

    // Binarize dark ink pixels into compact 1/0 Uint8Array
    const bin = new Uint8Array(sw * sh);
    let darkCount = 0;
    for (let i = 0, p = 0; i < img.length; i += 4, p++) {
      const lum = img[i] * 0.299 + img[i + 1] * 0.587 + img[i + 2] * 0.114;
      if (lum < 185) {
        bin[p] = 1;
        darkCount++;
      }
    }
    releaseCanvas(tmp);

    // If nearly blank or mostly solid photo, skip skew adjustment
    const ratio = darkCount / (sw * sh);
    if (ratio < 0.008 || ratio > 0.72) return 0;

    function scoreAngle(deg) {
      const rad = (deg * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);
      const cx = sw * 0.5;
      const cy = sh * 0.5;
      const bins = new Int32Array(sh);
      // Sample every 2nd pixel horizontally for speed
      for (let y = 4; y < sh - 4; y += 2) {
        const dy = y - cy;
        for (let x = 4; x < sw - 4; x += 2) {
          if (!bin[y * sw + x]) continue;
          const ry = Math.round((x - cx) * sin + dy * cos + cy);
          if (ry >= 0 && ry < sh) bins[ry]++;
        }
      }
      // Sum of squared differences between adjacent rows -> sharp peaks when text lines are horizontal
      let score = 0;
      for (let y = 1; y < sh; y++) {
        const diff = bins[y] - bins[y - 1];
        score += diff * diff;
      }
      return score;
    }

    // Coarse pass: -10..+10 step 1.0
    let bestAngle = 0;
    let bestScore = scoreAngle(0);
    for (let a = -10; a <= 10; a += 1) {
      if (a === 0) continue;
      const s = scoreAngle(a);
      if (s > bestScore) {
        bestScore = s;
        bestAngle = a;
      }
    }

    // Fine pass: bestAngle - 1.0 .. +1.0 step 0.2
    const center = bestAngle;
    for (let a = center - 1.0; a <= center + 1.0; a += 0.2) {
      const rounded = +a.toFixed(1);
      if (Math.abs(rounded) > 10) continue;
      const s = scoreAngle(rounded);
      if (s > bestScore) {
        bestScore = s;
        bestAngle = rounded;
      }
    }

    // Ignore micro jitter (<0.3°) and require meaningful confidence gain over 0°
    const zeroScore = scoreAngle(0);
    if (Math.abs(bestAngle) < 0.3 || bestScore < zeroScore * 1.035) return 0;
    return +bestAngle.toFixed(1);
  }

  /**
   * Returns a rotated canvas with white background (deskew correction).
   */
  function rotateCanvas(sourceCanvas, angleDeg) {
    const abs = Math.abs(angleDeg);
    if (abs < 0.05) return sourceCanvas;
    const rad = (angleDeg * Math.PI) / 180;
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    // Keep same canvas size when small deskew (<12°), expand on 90° multiples
    const isRight = Math.abs((abs % 180) - 90) < 1;
    const outW = isRight ? h : w;
    const outH = isRight ? w : h;
    const out = createCanvas(outW, outH);
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(rad);
    ctx.drawImage(sourceCanvas, -w / 2, -h / 2);
    return out;
  }

  /**
   * Flattens uneven paper illumination / removes shadows & gray backgrounds
   * by dividing each pixel by a smooth local background estimate.
   */
  function flattenLighting(canvas, options = {}) {
    const { strength = 0.9, grayscale = false, contrast = 1.18, whiten = 242 } = options;
    const w = canvas.width;
    const h = canvas.height;

    // Estimate low-frequency background illumination using downscaled canvas
    const bgScale = 0.08;
    const bw = Math.max(12, Math.round(w * bgScale));
    const bh = Math.max(12, Math.round(h * bgScale));
    const bgSmall = createCanvas(bw, bh);
    const bsCtx = bgSmall.getContext("2d", { willReadFrequently: true });
    bsCtx.filter = "blur(3px)";
    bsCtx.drawImage(canvas, 0, 0, bw, bh);

    // Upscale blurred background back to full size
    const bgFull = createCanvas(w, h);
    const bfCtx = bgFull.getContext("2d", { willReadFrequently: true });
    bfCtx.imageSmoothingEnabled = true;
    bfCtx.drawImage(bgSmall, 0, 0, w, h);
    releaseCanvas(bgSmall);

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const bgData = bfCtx.getImageData(0, 0, w, h).data;
    releaseCanvas(bgFull);

    const d = imgData.data;
    const s = Math.max(0.2, Math.min(1, strength));
    for (let i = 0; i < d.length; i += 4) {
      const bgR = Math.max(40, bgData[i]);
      const bgG = Math.max(40, bgData[i + 1]);
      const bgB = Math.max(40, bgData[i + 2]);

      let r = (d[i] / bgR) * 255;
      let g = (d[i + 1] / bgG) * 255;
      let b = (d[i + 2] / bgB) * 255;

      // Blend with original by strength
      r = d[i] * (1 - s) + r * s;
      g = d[i + 1] * (1 - s) + g * s;
      b = d[i + 2] * (1 - s) + b * s;

      // Subtle contrast & clean white-point snap for crisp paper look
      r = (r - 128) * contrast + 134;
      g = (g - 128) * contrast + 134;
      b = (b - 128) * contrast + 134;

      if (grayscale) {
        let lum = r * 0.299 + g * 0.587 + b * 0.114;
        if (lum >= whiten) lum = 255;
        else if (lum < 72) lum = lum * 0.85;
        const v = Math.max(0, Math.min(255, lum));
        d[i] = d[i + 1] = d[i + 2] = v;
      } else {
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        if (lum >= whiten) {
          d[i] = d[i + 1] = d[i + 2] = 255;
        } else {
          d[i] = Math.max(0, Math.min(255, r));
          d[i + 1] = Math.max(0, Math.min(255, g));
          d[i + 2] = Math.max(0, Math.min(255, b));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  /**
   * Mild grayscale conversion without full lighting flatten.
   */
  function applyGrayscale(canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.max(0, Math.min(255, d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114));
      d[i] = d[i + 1] = d[i + 2] = lum;
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  /**
   * Light unsharp-like crispness pass (safe & fast).
   */
  function applyCrispBoost(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const src = ctx.getImageData(0, 0, w, h);
    const out = ctx.createImageData(w, h);
    const s = src.data;
    const o = out.data;
    const amt = 0.28;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          o[i] = s[i]; o[i + 1] = s[i + 1]; o[i + 2] = s[i + 2]; o[i + 3] = 255;
          continue;
        }
        const up = i - w * 4, dn = i + w * 4, lt = i - 4, rt = i + 4;
        for (let c = 0; c < 3; c++) {
          const center = s[i + c];
          const avg = (s[up + c] + s[dn + c] + s[lt + c] + s[rt + c]) * 0.25;
          o[i + c] = Math.max(0, Math.min(255, center + (center - avg) * amt));
        }
        o[i + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    return canvas;
  }

  /**
   * Resizes a source image/canvas into a fresh bounded-dimension canvas (white bg for alpha).
   */
  function fitToMaxDim(source, maxDim, rotationDeg = 0) {
    const sw = source.naturalWidth || source.width;
    const sh = source.naturalHeight || source.height;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));

    const isRight = Math.abs((Math.abs(rotationDeg) % 180) - 90) < 1;
    const outW = isRight ? dh : dw;
    const outH = isRight ? dw : dh;
    const c = createCanvas(outW, outH);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (rotationDeg) {
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((rotationDeg * Math.PI) / 180);
      ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.drawImage(source, 0, 0, dw, dh);
    }
    return c;
  }

  /**
   * Loads an image Blob/File into an HTMLImageElement and cleans up object URL.
   */
  async function loadImageFromFile(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error("Could not decode image: " + file.name));
        img.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /**
   * Renders plain text / Markdown / stripped HTML into paginated crisp canvases.
   */
  function renderTextToCanvases(text, title, opts = {}) {
    const pageW = opts.pageW || 1240; // ~150 DPI A4 width
    const pageH = opts.pageH || 1754; // ~150 DPI A4 height
    const margin = 88;
    const usableW = pageW - margin * 2;
    const fontSize = 24;
    const lineH = 36;

    const lines = [];
    const normalized = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const rawLines = normalized.split("\n");

    const measureCanvas = createCanvas(16, 16);
    const mCtx = measureCanvas.getContext("2d");

    function wrapLine(str, font, maxW, type) {
      mCtx.font = font;
      if (!str.trim()) {
        lines.push({ text: "", font, h: lineH * 0.55, type });
        return;
      }
      const words = str.split(/(\s+)/);
      let cur = "";
      for (const w of words) {
        const test = cur + w;
        if (mCtx.measureText(test).width > maxW && cur.trim()) {
          lines.push({ text: cur.trimEnd(), font, h: type === "h1" ? 50 : type === "h2" ? 42 : lineH, type });
          cur = w.trimStart();
        } else {
          cur = test;
        }
      }
      if (cur.trim()) {
        lines.push({ text: cur.trimEnd(), font, h: type === "h1" ? 50 : type === "h2" ? 42 : lineH, type });
      }
    }

    if (title) {
      wrapLine(title, '700 34px system-ui, -apple-system, "Segoe UI", sans-serif', usableW, "h1");
      lines.push({ text: "", font: '400 22px system-ui, sans-serif', h: 16, type: "hr" });
    }

    let inCode = false;
    for (const raw of rawLines) {
      if (/^\s*```/.test(raw)) {
        inCode = !inCode;
        lines.push({ text: "", font: '400 20px monospace', h: 10, type: "space" });
        continue;
      }
      if (inCode) {
        wrapLine(raw, '400 20px ui-monospace, SFMono-Regular, Consolas, monospace', usableW - 24, "code");
      } else if (/^#\s+/.test(raw)) {
        wrapLine(raw.replace(/^#\s+/, ""), '700 32px system-ui, -apple-system, "Segoe UI", sans-serif', usableW, "h1");
      } else if (/^#{2,3}\s+/.test(raw)) {
        wrapLine(raw.replace(/^#{2,3}\s+/, ""), '700 26px system-ui, -apple-system, "Segoe UI", sans-serif', usableW, "h2");
      } else {
        wrapLine(raw, `400 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`, usableW, "p");
      }
    }
    releaseCanvas(measureCanvas);

    const canvases = [];
    let curCanvas = createCanvas(pageW, pageH);
    let ctx = curCanvas.getContext("2d");
    const initPage = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pageW, pageH);
    };
    initPage();

    let y = margin;
    for (const ln of lines) {
      if (y + ln.h > pageH - margin) {
        canvases.push(curCanvas);
        curCanvas = createCanvas(pageW, pageH);
        ctx = curCanvas.getContext("2d");
        initPage();
        y = margin;
      }
      if (ln.type === "hr") {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(margin, y + 4, usableW, 2);
      } else if (ln.type === "code") {
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(margin - 8, y, usableW + 16, ln.h);
        ctx.fillStyle = "#0f172a";
        ctx.font = ln.font;
        ctx.textBaseline = "top";
        ctx.fillText(ln.text, margin + 6, y + 7);
      } else if (ln.text) {
        ctx.fillStyle = ln.type === "h1" ? "#0f172a" : ln.type === "h2" ? "#1e293b" : "#334155";
        ctx.font = ln.font;
        ctx.textBaseline = "top";
        ctx.fillText(ln.text, margin, y + 4);
      }
      y += ln.h;
    }
    canvases.push(curCanvas);
    return canvases;
  }

  function stripHtmlToText(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    doc.querySelectorAll("script, style, noscript").forEach((el) => el.remove());
    return (doc.body && doc.body.innerText) || doc.documentElement.textContent || "";
  }

  root.CrispImageTools = {
    PRESETS,
    createCanvas,
    releaseCanvas,
    canvasToJpegBytes,
    detectSkewAngle,
    rotateCanvas,
    flattenLighting,
    applyGrayscale,
    applyCrispBoost,
    fitToMaxDim,
    loadImageFromFile,
    renderTextToCanvases,
    stripHtmlToText,
  };
})(typeof self !== "undefined" ? self : window);
