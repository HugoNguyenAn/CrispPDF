// XsPDF v1.1.0 — Direct Embedded Image XObject Compression Engine
// Preserves 100% vector text, fonts, links, bookmarks, annotations & exact page geometry.
// Uses native createImageBitmap + OffscreenCanvas with bounded parallel workers (100% offline).

(function (root) {
  "use strict";

  async function inflateDeflateBytes(u8) {
    if (typeof DecompressionStream === "undefined") return null;
    for (const fmt of ["deflate", "deflate-raw"]) {
      try {
        const ds = new DecompressionStream(fmt);
        const writer = ds.writable.getWriter();
        writer.write(u8);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        return new Uint8Array(buf);
      } catch (_) {
        // try next format
      }
    }
    return null;
  }

  function bytesToLatin1(u8) {
    // Chunked conversion avoids call-stack limits on large content streams
    const CHUNK = 0x8000;
    let out = "";
    for (let i = 0; i < u8.length; i += CHUNK) {
      out += String.fromCharCode.apply(null, u8.subarray(i, i + CHUNK));
    }
    return out;
  }

  function mulMat(m1, m2) {
    // PDF matrix [a, b, c, d, e, f]: m1 * m2
    return [
      m1[0] * m2[0] + m1[1] * m2[2],
      m1[0] * m2[1] + m1[1] * m2[3],
      m1[2] * m2[0] + m1[3] * m2[2],
      m1[2] * m2[1] + m1[3] * m2[3],
      m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
      m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
    ];
  }

  async function decodeStreamText(streamObj, PDFName) {
    if (!streamObj || !streamObj.contents) return "";
    const filt = streamObj.dict && streamObj.dict.get(PDFName.of("Filter"));
    const filtStr = filt ? filt.toString() : "";
    let data = streamObj.contents;
    if (filtStr === "/FlateDecode" || filtStr === "[ /FlateDecode ]") {
      const inflated = await inflateDeflateBytes(data);
      if (!inflated) return "";
      data = inflated;
    } else if (filtStr && filtStr !== "null") {
      return "";
    }
    return bytesToLatin1(data);
  }

  /**
   * Walks a page or Form XObject content stream to record the max rendered size (pt)
   * of each referenced Image XObject, accounting for q/Q/cm CTM stack.
   */
  async function scanContentForImageBoxes(pdfDoc, streamText, xObjDict, drawSizeMap, baseCtm, visitedForms, depth) {
    if (!streamText || !xObjDict || depth > 4) return;
    const { PDFName } = root.PDFLib;
    const tokens = streamText.match(/\/[^\s\/<>\[\]()]+|[+-]?(?:\d+\.?\d*|\.\d+)|\b(?:q|Q|cm|Do)\b/g);
    if (!tokens) return;

    const stack = [];
    let ctm = baseCtm.slice();
    const nums = [];

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok === "q") {
        stack.push(ctm.slice());
        nums.length = 0;
      } else if (tok === "Q") {
        if (stack.length) ctm = stack.pop();
        nums.length = 0;
      } else if (tok === "cm") {
        if (nums.length >= 6) {
          const m = nums.slice(-6);
          ctm = mulMat(m, ctm);
        }
        nums.length = 0;
      } else if (tok === "Do") {
        if (i > 0 && tokens[i - 1].charCodeAt(0) === 47 /* '/' */) {
          const name = tokens[i - 1].slice(1);
          const ref = xObjDict.get(PDFName.of(name));
          if (ref) {
            const obj = pdfDoc.context.lookup(ref);
            if (obj && obj.dict) {
              const st = obj.dict.get(PDFName.of("Subtype"));
              const stStr = st ? st.toString() : "";
              if (stStr === "/Image") {
                const wPt = Math.hypot(ctm[0], ctm[1]);
                const hPt = Math.hypot(ctm[2], ctm[3]);
                const key = ref.toString();
                const prev = drawSizeMap.get(key) || { w: 0, h: 0 };
                drawSizeMap.set(key, { w: Math.max(prev.w, wPt), h: Math.max(prev.h, hPt) });
              } else if (stStr === "/Form") {
                const formKey = ref.toString();
                if (!visitedForms.has(formKey)) {
                  visitedForms.add(formKey);
                  const matObj = obj.dict.get(PDFName.of("Matrix"));
                  let formCtm = ctm.slice();
                  if (matObj && typeof matObj.size === "function" && matObj.size() === 6) {
                    const fm = [];
                    for (let k = 0; k < 6; k++) fm.push(matObj.get(k).asNumber());
                    formCtm = mulMat(fm, formCtm);
                  }
                  const res = obj.dict.get(PDFName.of("Resources"));
                  const resObj = res ? pdfDoc.context.lookup(res) : null;
                  const subXObj = resObj && resObj.get ? pdfDoc.context.lookup(resObj.get(PDFName.of("XObject"))) : null;
                  const fText = await decodeStreamText(obj, PDFName);
                  if (fText && subXObj) {
                    await scanContentForImageBoxes(pdfDoc, fText, subXObj, drawSizeMap, formCtm, visitedForms, depth + 1);
                  }
                }
              }
            }
          }
        }
        nums.length = 0;
      } else if (tok.charCodeAt(0) === 47) {
        nums.length = 0;
      } else {
        const n = Number(tok);
        if (Number.isFinite(n)) {
          nums.push(n);
          if (nums.length > 6) nums.shift();
        }
      }
    }
  }

  function isSafeColorSpace(csObj, pdfDoc, PDFName) {
    if (!csObj) return { ok: false };
    const resolved = pdfDoc.context.lookup(csObj) || csObj;
    const str = resolved.toString();
    if (str === "/DeviceRGB") return { ok: true, channels: 3 };
    if (str === "/DeviceGray") return { ok: true, channels: 1 };
    // Allow simple ICCBased profiles with N=3 (RGB) or N=1 (Gray)
    if (typeof resolved.size === "function" && resolved.size() >= 2) {
      const tag = resolved.get(0);
      if (tag && tag.toString() === "/ICCBased") {
        const prof = pdfDoc.context.lookup(resolved.get(1));
        const nObj = prof && prof.dict && prof.dict.get(PDFName.of("N"));
        const n = nObj && typeof nObj.asNumber === "function" ? nObj.asNumber() : 0;
        if (n === 3) return { ok: true, channels: 3 };
        if (n === 1) return { ok: true, channels: 1 };
      }
    }
    return { ok: false };
  }

  async function encodeCanvasJpeg(canvas, quality) {
    if (typeof OffscreenCanvas !== "undefined" && canvas instanceof OffscreenCanvas) {
      const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
      return blob;
    }
    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("JPEG encoding failed"))),
        "image/jpeg",
        quality
      );
    });
  }

  function makeCanvas(w, h) {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  async function decodeImageTargetToBitmap(target) {
    if (target.kind === "dct") {
      const blob = new Blob([target.obj.contents], { type: "image/jpeg" });
      if (typeof createImageBitmap === "function") {
        if (target.dw !== target.w || target.dh !== target.h) {
          return {
            bmp: await createImageBitmap(blob, {
              resizeWidth: target.dw,
              resizeHeight: target.dh,
              resizeQuality: "high",
            }),
            preResized: true,
            origBlob: blob,
          };
        }
        return { bmp: await createImageBitmap(blob), preResized: false, origBlob: blob };
      }
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = url;
        });
        return { bmp: img, preResized: false, origBlob: blob };
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    // Raw or FlateDecode 8-bpc RGB / Grayscale
    let raw = target.obj.contents;
    if (target.kind === "flate") {
      const inflated = await inflateDeflateBytes(raw);
      if (!inflated) return null;
      raw = inflated;
    }
    const expected = target.w * target.h * target.channels;
    if (raw.byteLength < expected) return null;

    const rgba = new Uint8ClampedArray(target.w * target.h * 4);
    if (target.channels === 3) {
      for (let s = 0, d = 0; d < rgba.length; s += 3, d += 4) {
        rgba[d] = raw[s];
        rgba[d + 1] = raw[s + 1];
        rgba[d + 2] = raw[s + 2];
        rgba[d + 3] = 255;
      }
    } else {
      for (let s = 0, d = 0; d < rgba.length; s += 1, d += 4) {
        const v = raw[s];
        rgba[d] = rgba[d + 1] = rgba[d + 2] = v;
        rgba[d + 3] = 255;
      }
    }
    const srcCanvas = makeCanvas(target.w, target.h);
    const sCtx = srcCanvas.getContext("2d");
    sCtx.putImageData(new ImageData(rgba, target.w, target.h), 0, 0);
    return { bmp: srcCanvas, preResized: false, origBlob: null };
  }

  /**
   * Optimizes a PDF directly in-place using pdf-lib + parallel native JPEG re-encoding.
   */
  async function optimizePdfDirect(rawBuf, options = {}, onProgress) {
    const { PDFDocument, PDFName, PDFNumber } = root.PDFLib;
    const {
      targetDpi = 200,
      quality = 0.82,
      maxFallbackDim = 2200,
      grayscale = false,
      stripMeta = true,
      appLabel = "XsPDF v1.1.0",
      concurrency = Math.max(1, Math.min(4, (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4)),
    } = options;

    const origBytes = rawBuf.byteLength;
    if (onProgress) onProgress(4, "Reading PDF structure…");
    const pdfDoc = await PDFDocument.load(rawBuf, { ignoreEncryption: true });
    const pages = pdfDoc.getPages();
    const pageCount = pages.length;

    if (onProgress) onProgress(10, "Scanning embedded image resolution…");
    const drawSizeMap = new Map();
    const visitedForms = new Set();
    for (let i = 0; i < pageCount; i++) {
      const page = pages[i];
      const entries = page.node.normalizedEntries();
      if (!entries.XObject) continue;
      const contents = page.node.Contents();
      if (!contents) continue;
      let text = "";
      if (contents.asArray) {
        for (const r of contents.asArray()) {
          text += (await decodeStreamText(pdfDoc.context.lookup(r), PDFName)) + "\n";
        }
      } else {
        text = await decodeStreamText(pdfDoc.context.lookup(contents), PDFName);
      }
      if (text) {
        await scanContentForImageBoxes(pdfDoc, text, entries.XObject, drawSizeMap, [1, 0, 0, 1, 0, 0], visitedForms, 0);
      }
    }

    // Enumerate compressible image XObjects
    const targets = [];
    let totalImageObjects = 0;
    let skippedCount = 0;

    for (const [ref, obj] of pdfDoc.context.enumerateIndirectObjects()) {
      if (!obj || !obj.dict || !obj.contents) continue;
      const subtype = obj.dict.get(PDFName.of("Subtype"));
      if (!subtype || subtype.toString() !== "/Image") continue;
      totalImageObjects++;

      // Skip masks, soft-masked transparent images, custom decode arrays, or special scan filters
      if (
        obj.dict.has(PDFName.of("SMask")) ||
        obj.dict.has(PDFName.of("Mask")) ||
        obj.dict.has(PDFName.of("ImageMask")) ||
        obj.dict.has(PDFName.of("Decode"))
      ) {
        skippedCount++;
        continue;
      }

      const bpcObj = obj.dict.get(PDFName.of("BitsPerComponent"));
      const bpc = bpcObj && typeof bpcObj.asNumber === "function" ? bpcObj.asNumber() : 8;
      if (bpc !== 8) { skippedCount++; continue; }

      const csInfo = isSafeColorSpace(obj.dict.get(PDFName.of("ColorSpace")), pdfDoc, PDFName);
      if (!csInfo.ok) { skippedCount++; continue; }

      const filtObj = obj.dict.get(PDFName.of("Filter"));
      const filtStr = filtObj ? filtObj.toString() : "";
      let kind = null;
      if (filtStr === "/DCTDecode" || filtStr === "[ /DCTDecode ]") {
        kind = "dct";
      } else if (filtStr === "/FlateDecode" || filtStr === "[ /FlateDecode ]") {
        if (!obj.dict.has(PDFName.of("DecodeParms"))) kind = "flate";
      } else if (!filtStr || filtStr === "null") {
        kind = "raw";
      }
      if (!kind) { skippedCount++; continue; }

      const wObj = obj.dict.get(PDFName.of("Width"));
      const hObj = obj.dict.get(PDFName.of("Height"));
      const w = wObj && typeof wObj.asNumber === "function" ? wObj.asNumber() : 0;
      const h = hObj && typeof hObj.asNumber === "function" ? hObj.asNumber() : 0;
      if (w < 160 || h < 160) { skippedCount++; continue; }

      const ds = drawSizeMap.get(ref.toString());
      const effDpiX = ds && ds.w > 0 ? w / (ds.w / 72) : 0;
      const effDpiY = ds && ds.h > 0 ? h / (ds.h / 72) : 0;
      const effDpi = Math.max(effDpiX, effDpiY);

      let scale = 1;
      if (effDpi > targetDpi) {
        scale = targetDpi / effDpi;
      } else if (!ds && Math.max(w, h) > maxFallbackDim) {
        scale = maxFallbackDim / Math.max(w, h);
      }

      const dw = Math.max(1, Math.round(w * scale));
      const dh = Math.max(1, Math.round(h * scale));
      targets.push({
        ref,
        obj,
        kind,
        channels: csInfo.channels,
        w,
        h,
        dw,
        dh,
        origLen: obj.contents.byteLength,
        effDpi: Math.round(effDpi),
      });
    }

    let replacedCount = 0;
    let doneCount = 0;
    let nextIdx = 0;
    let compareBeforeBlob = null;
    let compareAfterBlob = null;
    let firstTarget = targets[0] || null;

    async function worker() {
      while (nextIdx < targets.length) {
        const t = targets[nextIdx++];
        try {
          const decoded = await decodeImageTargetToBitmap(t);
          if (!decoded) {
            skippedCount++;
          } else {
            const { bmp, preResized, origBlob } = decoded;
            const outCanvas = makeCanvas(t.dw, t.dh);
            const ctx = outCanvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, t.dw, t.dh);
            if (grayscale) ctx.filter = "grayscale(1)";
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            if (preResized) ctx.drawImage(bmp, 0, 0);
            else ctx.drawImage(bmp, 0, 0, t.dw, t.dh);
            if (typeof bmp.close === "function") bmp.close();

            const outBlob = await encodeCanvasJpeg(outCanvas, quality);
            // Release backing memory immediately
            if (!(typeof OffscreenCanvas !== "undefined" && outCanvas instanceof OffscreenCanvas)) {
              outCanvas.width = 0;
              outCanvas.height = 0;
            }

            if (outBlob && (grayscale || outBlob.size < t.origLen * 0.96)) {
              const newBytes = new Uint8Array(await outBlob.arrayBuffer());
              t.obj.contents = newBytes;
              t.obj.dict.set(PDFName.of("Width"), PDFNumber.of(t.dw));
              t.obj.dict.set(PDFName.of("Height"), PDFNumber.of(t.dh));
              t.obj.dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
              t.obj.dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
              t.obj.dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
              t.obj.dict.set(PDFName.of("Length"), PDFNumber.of(newBytes.byteLength));
              t.obj.dict.delete(PDFName.of("DecodeParms"));
              replacedCount++;

              if (t === firstTarget && origBlob) {
                compareBeforeBlob = origBlob;
                compareAfterBlob = outBlob;
              } else if (!compareAfterBlob && origBlob) {
                compareBeforeBlob = origBlob;
                compareAfterBlob = outBlob;
              }
            }
          }
        } catch (_) {
          skippedCount++;
        }

        doneCount++;
        if (onProgress) {
          const pct = 15 + (doneCount / Math.max(1, targets.length)) * 78;
          onProgress(pct, `Optimizing image ${doneCount}/${targets.length}…`);
        }
      }
    }

    if (targets.length > 0) {
      const pool = [];
      for (let i = 0; i < Math.min(concurrency, targets.length); i++) pool.push(worker());
      await Promise.all(pool);
    }

    if (stripMeta) {
      pdfDoc.setTitle("");
      pdfDoc.setAuthor("");
      pdfDoc.setSubject("");
      pdfDoc.setKeywords([]);
      pdfDoc.setCreator(appLabel);
      pdfDoc.setProducer(appLabel);
    }

    if (onProgress) onProgress(96, "Packing optimized PDF streams…");
    const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false });
    const blob = new Blob([outBytes], { type: "application/pdf" });

    return {
      blob,
      origBytes,
      newBytes: outBytes.byteLength,
      pageCount,
      imageCount: totalImageObjects,
      replacedCount,
      skippedCount,
      preservedVectorText: true,
      compareBeforeBlob,
      compareAfterBlob,
      sampleDim: firstTarget ? `${firstTarget.dw}×${firstTarget.dh}` : null,
    };
  }

  root.XsPdfOptimizer = { optimizePdfDirect };
})(typeof self !== "undefined" ? self : window);
