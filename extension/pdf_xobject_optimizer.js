// XsPDF v1.2.0 — Direct Embedded Image XObject Compression Engine
// Adds exact Image XObject deduplication, higher concurrency, alpha:false encoding,
// batched content-stream scanning, smart pre-compressed skip, and pixel-weighted ETA.
// Preserves 100% vector text, fonts, links, bookmarks, annotations & exact page geometry.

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
    const CHUNK = 0x8000;
    let out = "";
    for (let i = 0; i < u8.length; i += CHUNK) {
      out += String.fromCharCode.apply(null, u8.subarray(i, i + CHUNK));
    }
    return out;
  }

  function mulMat(m1, m2) {
    return [
      m1[0] * m2[0] + m1[1] * m2[2],
      m1[0] * m2[1] + m1[1] * m2[3],
      m1[2] * m2[0] + m1[3] * m2[2],
      m1[2] * m2[1] + m1[3] * m2[3],
      m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
      m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
    ];
  }

  function fnv1aHashSampled(u8) {
    // Fast FNV-1a 32-bit over sampled slices + full length; collisions are verified byte-for-byte.
    let h = 0x811c9dc5;
    const len = u8.length;
    if (len <= 4096) {
      for (let i = 0; i < len; i++) {
        h ^= u8[i];
        h = Math.imul(h, 0x01000193);
      }
    } else {
      const step = Math.max(1, Math.floor(len / 2048));
      for (let i = 0; i < 512; i++) {
        h ^= u8[i];
        h = Math.imul(h, 0x01000193);
      }
      for (let i = 512; i < len - 512; i += step) {
        h ^= u8[i];
        h = Math.imul(h, 0x01000193);
      }
      for (let i = len - 512; i < len; i++) {
        h ^= u8[i];
        h = Math.imul(h, 0x01000193);
      }
    }
    return (h >>> 0).toString(16);
  }

  function bytesEqual(a, b) {
    if (a.byteLength !== b.byteLength) return false;
    const len = a.byteLength;
    const len4 = len & ~3;
    const va = new Uint32Array(a.buffer, a.byteOffset, len4 >> 2);
    const vb = new Uint32Array(b.buffer, b.byteOffset, len4 >> 2);
    for (let i = 0; i < va.length; i++) {
      if (va[i] !== vb[i]) return false;
    }
    for (let i = len4; i < len; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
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
          ctm = mulMat(nums.slice(-6), ctm);
        }
        nums.length = 0;
      } else if (tok === "Do") {
        if (i > 0 && tokens[i - 1].charCodeAt(0) === 47) {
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

  function rewriteXObjectRefsInDict(xObjDict, refRedirectMap, visitedDicts) {
    if (!xObjDict || typeof xObjDict.entries !== "function" || visitedDicts.has(xObjDict)) return 0;
    visitedDicts.add(xObjDict);
    let rewritten = 0;
    const entries = xObjDict.entries();
    for (let i = 0; i < entries.length; i++) {
      const [key, val] = entries[i];
      if (!val || typeof val.toString !== "function") continue;
      const target = refRedirectMap.get(val.toString());
      if (target) {
        xObjDict.set(key, target);
        rewritten++;
      }
    }
    return rewritten;
  }

  function isSafeColorSpace(csObj, pdfDoc, PDFName) {
    if (!csObj) return { ok: false };
    const resolved = pdfDoc.context.lookup(csObj) || csObj;
    const str = resolved.toString();
    if (str === "/DeviceRGB") return { ok: true, channels: 3 };
    if (str === "/DeviceGray") return { ok: true, channels: 1 };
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
      return await canvas.convertToBlob({ type: "image/jpeg", quality });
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

  function fmtDur(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  }

  async function optimizePdfDirect(rawBuf, options = {}, onProgress) {
    const { PDFDocument, PDFName, PDFNumber } = root.PDFLib;
    const {
      targetDpi = 200,
      quality = 0.82,
      maxFallbackDim = 2200,
      grayscale = false,
      stripMeta = true,
      appLabel = "XsPDF v1.2.0",
      lang = "en",
      concurrency = (() => {
        const hw = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4;
        return Math.max(2, Math.min(20, hw - 1));
      })(),
    } = options;

    const isVi = lang === "vi";
    const tStart = performance.now();
    const origBytes = rawBuf.byteLength;
    const emit = (pct, msg, meta = {}) => {
      if (onProgress) onProgress(pct, msg, { elapsedMs: performance.now() - tStart, ...meta });
    };

    emit(3, isVi ? "Đang đọc cấu trúc PDF…" : "Reading PDF structure…");
    const pdfDoc = await PDFDocument.load(rawBuf, { ignoreEncryption: true });
    const pages = pdfDoc.getPages();
    const pageCount = pages.length;

    // 1) Batched content-stream scan for exact rendered DPI of every Image XObject
    emit(8, isVi ? `Đang quét độ phân giải ảnh (${pageCount} trang)…` : `Scanning image resolution (${pageCount} pages)…`);
    const drawSizeMap = new Map();
    const visitedForms = new Set();
    const SCAN_BATCH = 16;
    for (let i = 0; i < pageCount; i += SCAN_BATCH) {
      const slice = pages.slice(i, i + SCAN_BATCH);
      const texts = await Promise.all(
        slice.map(async (page) => {
          const entries = page.node.normalizedEntries();
          if (!entries.XObject) return null;
          const contents = page.node.Contents();
          if (!contents) return null;
          let text = "";
          if (contents.asArray) {
            const arr = contents.asArray();
            const parts = await Promise.all(arr.map((r) => decodeStreamText(pdfDoc.context.lookup(r), PDFName)));
            text = parts.join("\n");
          } else {
            text = await decodeStreamText(pdfDoc.context.lookup(contents), PDFName);
          }
          return text ? { text, xObjDict: entries.XObject } : null;
        })
      );
      for (let j = 0; j < texts.length; j++) {
        const item = texts[j];
        if (item) {
          await scanContentForImageBoxes(pdfDoc, item.text, item.xObjDict, drawSizeMap, [1, 0, 0, 1, 0, 0], visitedForms, 0);
        }
      }
    }

    // 2) Exact Image XObject Deduplication + enumerate compression candidates
    emit(13, isVi ? "Đang tìm & gộp ảnh trùng lặp…" : "Deduplicating identical images…");
    const dedupBuckets = new Map(); // bucketKey -> [{ ref, obj, contents }]
    const refRedirectMap = new Map(); // dupRefStr -> canonicalRef
    const dupRefsToDelete = [];
    const canonicalEntries = []; // unique image objects safe to inspect/compress
    let totalImageObjects = 0;
    let skippedCount = 0;
    let dedupCount = 0;
    let dedupSavedBytes = 0;

    for (const [ref, obj] of pdfDoc.context.enumerateIndirectObjects()) {
      if (!obj || !obj.dict || !obj.contents) continue;
      const subtype = obj.dict.get(PDFName.of("Subtype"));
      if (!subtype || subtype.toString() !== "/Image") continue;
      totalImageObjects++;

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
      if (w <= 0 || h <= 0) { skippedCount++; continue; }

      const contents = obj.contents;
      const byteLen = contents.byteLength;
      const csKey = (obj.dict.get(PDFName.of("ColorSpace")) || "").toString();

      // Exact deduplication across all safe image objects (including repeated logos/banners < 160px!)
      if (byteLen >= 512) {
        const bKey = `${w}x${h}:${bpc}:${kind}:${csKey}:${byteLen}:${fnv1aHashSampled(contents)}`;
        let bucket = dedupBuckets.get(bKey);
        if (!bucket) {
          bucket = [];
          dedupBuckets.set(bKey, bucket);
        }
        let matched = null;
        for (let k = 0; k < bucket.length; k++) {
          if (bytesEqual(bucket[k].contents, contents)) {
            matched = bucket[k];
            break;
          }
        }
        if (matched) {
          refRedirectMap.set(ref.toString(), matched.ref);
          dupRefsToDelete.push(ref);
          dedupCount++;
          dedupSavedBytes += byteLen;
          // Merge largest draw box onto canonical ref so we never over-downsample a shared image
          const dsDup = drawSizeMap.get(ref.toString());
          if (dsDup) {
            const cKey = matched.ref.toString();
            const prev = drawSizeMap.get(cKey) || { w: 0, h: 0 };
            drawSizeMap.set(cKey, { w: Math.max(prev.w, dsDup.w), h: Math.max(prev.h, dsDup.h) });
          }
          continue;
        }
        bucket.push({ ref, obj, contents });
      }

      canonicalEntries.push({ ref, obj, kind, channels: csInfo.channels, w, h, origLen: byteLen });
    }

    // Rewrite XObject dictionaries to point duplicate refs to canonical refs, then drop orphan streams
    if (refRedirectMap.size > 0) {
      const visitedDicts = new Set();
      for (let i = 0; i < pageCount; i++) {
        const entries = pages[i].node.normalizedEntries();
        if (entries.XObject) {
          rewriteXObjectRefsInDict(entries.XObject, refRedirectMap, visitedDicts);
        }
      }
      for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
        if (!obj || !obj.dict) continue;
        const st = obj.dict.get(PDFName.of("Subtype"));
        if (st && st.toString() === "/Form") {
          const res = obj.dict.get(PDFName.of("Resources"));
          const resObj = res ? pdfDoc.context.lookup(res) : null;
          const subXObj = resObj && resObj.get ? pdfDoc.context.lookup(resObj.get(PDFName.of("XObject"))) : null;
          if (subXObj) rewriteXObjectRefsInDict(subXObj, refRedirectMap, visitedDicts);
        }
      }
      for (let i = 0; i < dupRefsToDelete.length; i++) {
        pdfDoc.context.delete(dupRefsToDelete[i]);
      }
    }

    // 3) Select unique images worth re-encoding
    const targets = [];
    let fastSkippedCount = 0;
    for (let i = 0; i < canonicalEntries.length; i++) {
      const e = canonicalEntries[i];
      if (e.w < 160 || e.h < 160) {
        skippedCount++;
        continue;
      }

      const ds = drawSizeMap.get(e.ref.toString());
      const effDpiX = ds && ds.w > 0 ? e.w / (ds.w / 72) : 0;
      const effDpiY = ds && ds.h > 0 ? e.h / (ds.h / 72) : 0;
      const effDpi = Math.max(effDpiX, effDpiY);

      let scale = 1;
      if (effDpi > targetDpi) {
        scale = targetDpi / effDpi;
      } else if (!ds && Math.max(e.w, e.h) > maxFallbackDim) {
        scale = maxFallbackDim / Math.max(e.w, e.h);
      }

      const dw = Math.max(1, Math.round(e.w * scale));
      const dh = Math.max(1, Math.round(e.h * scale));

      // Fast skip: already-compact JPEG at or below target DPI (keeps cover/already-optimized pages untouched!)
      const bpp = (e.origLen * 8) / Math.max(1, e.w * e.h);
      if (
        !grayscale &&
        e.kind === "dct" &&
        dw === e.w &&
        dh === e.h &&
        quality >= 0.78 &&
        bpp <= 1.25
      ) {
        fastSkippedCount++;
        skippedCount++;
        continue;
      }

      targets.push({
        ref: e.ref,
        obj: e.obj,
        kind: e.kind,
        channels: e.channels,
        w: e.w,
        h: e.h,
        dw,
        dh,
        origLen: e.origLen,
        effDpi: Math.round(effDpi),
        workWeight: dw * dh + 15000,
      });
    }

    const totalWorkWeight = targets.reduce((s, t) => s + t.workWeight, 0) || 1;
    const packEstMs = Math.max(800, Math.round((origBytes / (1024 * 1024)) * 14));
    const encodeStart = performance.now();
    let doneWorkWeight = 0;
    let emaRate = 0; // workWeight per ms
    let replacedCount = 0;
    let doneCount = 0;
    let nextIdx = 0;
    let compareBeforeBlob = null;
    let compareAfterBlob = null;
    let firstReplacedTarget = null;
    let lastEmitTs = 0;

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
            const ctx = outCanvas.getContext("2d", { alpha: false });
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, t.dw, t.dh);
            if (grayscale) ctx.filter = "grayscale(1)";
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            if (preResized) ctx.drawImage(bmp, 0, 0);
            else ctx.drawImage(bmp, 0, 0, t.dw, t.dh);
            if (typeof bmp.close === "function") bmp.close();

            const outBlob = await encodeCanvasJpeg(outCanvas, quality);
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

              if (!compareAfterBlob && origBlob) {
                compareBeforeBlob = origBlob;
                compareAfterBlob = outBlob;
                firstReplacedTarget = t;
              }
            }
          }
        } catch (_) {
          skippedCount++;
        }

        doneCount++;
        doneWorkWeight += t.workWeight;
        const now = performance.now();
        if (doneCount === targets.length || now - lastEmitTs >= 120) {
          lastEmitTs = now;
          const encodeElapsed = Math.max(1, now - encodeStart);
          const instRate = doneWorkWeight / encodeElapsed;
          emaRate = emaRate === 0 ? instRate : emaRate * 0.65 + instRate * 0.35;
          const remainingWork = Math.max(0, totalWorkWeight - doneWorkWeight);
          const etaMs = doneCount >= 2 && emaRate > 0 ? remainingWork / emaRate + packEstMs : null;
          const totalElapsed = now - tStart;
          const pct = 15 + (doneWorkWeight / totalWorkWeight) * 79;

          const timeTail =
            etaMs !== null
              ? isVi
                ? ` · Đã chạy ${fmtDur(totalElapsed)} · Còn ~${fmtDur(etaMs)}`
                : ` · ${fmtDur(totalElapsed)} elapsed · ~${fmtDur(etaMs)} left`
              : isVi
                ? ` · Đã chạy ${fmtDur(totalElapsed)}`
                : ` · ${fmtDur(totalElapsed)} elapsed`;

          emit(
            pct,
            (isVi ? `Đang nén ảnh ${doneCount}/${targets.length}` : `Optimizing image ${doneCount}/${targets.length}`) +
              timeTail,
            { etaMs, doneCount, totalCount: targets.length }
          );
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

    const packStartElapsed = performance.now() - tStart;
    emit(
      96,
      isVi
        ? `Đang đóng gói PDF… · Đã chạy ${fmtDur(packStartElapsed)} · Còn ~${fmtDur(packEstMs)}`
        : `Packing optimized PDF streams… · ${fmtDur(packStartElapsed)} elapsed · ~${fmtDur(packEstMs)} left`
    );
    const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false });
    const blob = new Blob([outBytes], { type: "application/pdf" });

    return {
      blob,
      origBytes,
      newBytes: outBytes.byteLength,
      pageCount,
      imageCount: totalImageObjects,
      uniqueImageCount: totalImageObjects - dedupCount,
      dedupCount,
      dedupSavedBytes,
      replacedCount,
      skippedCount,
      fastSkippedCount,
      preservedVectorText: true,
      compareBeforeBlob,
      compareAfterBlob,
      sampleDim: firstReplacedTarget ? `${firstReplacedTarget.dw}×${firstReplacedTarget.dh}` : targets[0] ? `${targets[0].dw}×${targets[0].dh}` : null,
      concurrencyUsed: Math.min(concurrency, Math.max(1, targets.length)),
    };
  }

  root.XsPdfOptimizer = { optimizePdfDirect };
})(typeof self !== "undefined" ? self : window);
