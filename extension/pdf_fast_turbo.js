// XsPDF v1.3.0 — Turbo Zero-Copy Binary PDF XObject Engine
// Parses classic xref PDFs directly in ~10ms (bypassing pdf-lib's 56s single-thread scan on 665MB files),
// runs exact Image XObject deduplication, and encodes JPEGs across a true multi-core Web Worker pool.
// Automatically returns null for unsupported PDFs (encrypted, xref streams, ObjStm) so caller falls back to pdf-lib.

(function (root) {
  "use strict";

  const td = new TextDecoder("latin1");
  const te = new TextEncoder();

  function asciiOf(u8, start, end) {
    return td.decode(u8.subarray(Math.max(0, start), Math.min(u8.length, end)));
  }

  function findBytesAscii(u8, needleStr, fromPos, toPos) {
    const len = needleStr.length;
    const end = Math.min(u8.length, toPos) - len;
    const first = needleStr.charCodeAt(0);
    outer: for (let i = Math.max(0, fromPos); i <= end; i++) {
      if (u8[i] !== first) continue;
      for (let j = 1; j < len; j++) {
        if (u8[i + j] !== needleStr.charCodeAt(j)) continue outer;
      }
      return i;
    }
    return -1;
  }

  function lastIndexOfAscii(u8, needleStr, fromEnd) {
    const len = needleStr.length;
    const start = Math.min(u8.length - len, fromEnd);
    const first = needleStr.charCodeAt(0);
    outer: for (let i = start; i >= 0; i--) {
      if (u8[i] !== first) continue;
      for (let j = 1; j < len; j++) {
        if (u8[i + j] !== needleStr.charCodeAt(j)) continue outer;
      }
      return i;
    }
    return -1;
  }

  function parseClassicXref(u8) {
    const tailPos = Math.max(0, u8.length - 4096);
    const tail = asciiOf(u8, tailPos, u8.length);
    const sxMatches = [...tail.matchAll(/startxref\s+(\d+)/g)];
    if (!sxMatches.length) return null;
    let xrefOff = Number(sxMatches[sxMatches.length - 1][1]);
    if (!Number.isFinite(xrefOff) || xrefOff <= 0 || xrefOff >= u8.length) return null;

    const offsets = new Map(); // objNum -> byteOffset
    const gens = new Map();
    let maxSize = 0;
    let rootRef = null;
    let infoRef = null;
    const visitedXref = new Set();

    while (xrefOff > 0 && xrefOff < u8.length && !visitedXref.has(xrefOff)) {
      visitedXref.add(xrefOff);
      // Skip whitespace
      let p = xrefOff;
      while (p < u8.length && (u8[p] === 32 || u8[p] === 9 || u8[p] === 10 || u8[p] === 13)) p++;
      if (asciiOf(u8, p, p + 4) !== "xref") return null; // compressed XRef stream -> fallback
      p += 4;

      // Read subsections until 'trailer'
      while (p < u8.length) {
        while (p < u8.length && (u8[p] === 32 || u8[p] === 9 || u8[p] === 10 || u8[p] === 13)) p++;
        if (asciiOf(u8, p, p + 7) === "trailer") {
          p += 7;
          break;
        }
        const headLineEnd = findBytesAscii(u8, "\n", p, p + 64);
        const headEnd = headLineEnd === -1 ? p + 32 : headLineEnd;
        const head = asciiOf(u8, p, headEnd).trim();
        const m = head.match(/^(\d+)\s+(\d+)$/);
        if (!m) return null;
        const startObj = Number(m[1]);
        const count = Number(m[2]);
        p = headLineEnd === -1 ? headEnd : headLineEnd + 1;

        for (let i = 0; i < count; i++) {
          const line = asciiOf(u8, p, p + 20);
          // Each xref entry is 20 bytes ("0000000000 00000 n\r\n" or "\n")
          const em = line.match(/^\s*(\d+)\s+(\d+)\s+([nf])/);
          if (!em) return null;
          const objNum = startObj + i;
          if (objNum > maxSize - 1) maxSize = objNum + 1;
          if (em[3] === "n" && !offsets.has(objNum)) {
            const off = Number(em[1]);
            if (off > 0 && off < u8.length) {
              offsets.set(objNum, off);
              gens.set(objNum, Number(em[2]));
            }
          }
          // Advance to next entry (strictly 20 bytes when standard)
          if (u8[p + 18] === 13 && u8[p + 19] === 10) p += 20;
          else if (u8[p + 19] === 10) p += 20;
          else {
            const nl = findBytesAscii(u8, "\n", p, p + 28);
            p = nl === -1 ? p + 20 : nl + 1;
          }
        }
      }

      // Parse trailer dict
      const trStart = findBytesAscii(u8, "<<", p, p + 64);
      const trEnd = findBytesAscii(u8, ">>", trStart, trStart + 2048);
      if (trStart === -1 || trEnd === -1) return null;
      const trDict = asciiOf(u8, trStart, trEnd + 2);
      if (/\/Encrypt\b/.test(trDict)) return null;
      if (/\/XRefStm\b/.test(trDict)) return null;
      if (!rootRef) {
        const rm = trDict.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
        if (rm) rootRef = `${rm[1]} ${rm[2]} R`;
      }
      if (!infoRef) {
        const im = trDict.match(/\/Info\s+(\d+)\s+(\d+)\s+R/);
        if (im) infoRef = `${im[1]} ${im[2]} R`;
      }
      const sm = trDict.match(/\/Size\s+(\d+)/);
      if (sm) maxSize = Math.max(maxSize, Number(sm[1]));
      const pm = trDict.match(/\/Prev\s+(\d+)/);
      xrefOff = pm ? Number(pm[1]) : 0;
    }

    if (!rootRef || offsets.size === 0) return null;
    return { offsets, gens, maxSize, rootRef, infoRef };
  }

  function findMatchingDictEnd(u8, startPos, maxScan) {
    let depth = 0;
    const end = Math.min(u8.length - 1, startPos + maxScan);
    for (let i = startPos; i < end; i++) {
      if (u8[i] === 60 && u8[i + 1] === 60) {
        depth++;
        i++;
      } else if (u8[i] === 62 && u8[i + 1] === 62) {
        depth--;
        i++;
        if (depth === 0) return i + 1;
      }
    }
    return -1;
  }

  function getHeaderBounds(u8, objOff) {
    const firstEnd = Math.min(u8.length, objOff + 4096);
    const headerHead = asciiOf(u8, objOff, Math.min(u8.length, objOff + 64));
    const hm = headerHead.match(/^(\d+)\s+(\d+)\s+obj\b/);
    if (!hm) return null;
    const bodyStart = objOff + hm[0].length;
    let p = bodyStart;
    while (p < firstEnd && (u8[p] === 32 || u8[p] === 9 || u8[p] === 10 || u8[p] === 13)) p++;

    // Fast path: dict object
    if (u8[p] === 60 && u8[p + 1] === 60) {
      const dictEnd = findMatchingDictEnd(u8, p, 32768);
      if (dictEnd === -1) return null;
      const dictStr = asciiOf(u8, p, dictEnd);
      // Check if followed by 'stream'
      let q = dictEnd;
      while (q < u8.length && (u8[q] === 32 || u8[q] === 9 || u8[q] === 10 || u8[q] === 13)) q++;
      if (asciiOf(u8, q, q + 6) === "stream") {
        q += 6;
        if (u8[q] === 13 && u8[q + 1] === 10) q += 2;
        else if (u8[q] === 10 || u8[q] === 13) q += 1;
        return { objNum: Number(hm[1]), gen: Number(hm[2]), isStream: true, dictStart: p, dictEnd, dictStr, streamStart: q };
      }
      return { objNum: Number(hm[1]), gen: Number(hm[2]), isStream: false, dictStart: p, dictEnd, dictStr };
    }
    return { objNum: Number(hm[1]), gen: Number(hm[2]), isStream: false, dictStr: "" };
  }

  function resolveLength(u8, offsets, dictStr) {
    const ind = dictStr.match(/\/Length\s+(\d+)\s+\d+\s+R\b/);
    if (ind) {
      const refOff = offsets.get(Number(ind[1]));
      if (refOff == null) return -1;
      const snippet = asciiOf(u8, refOff, refOff + 96);
      const m = snippet.match(/obj\s+(\d+)\s+endobj/);
      return m ? Number(m[1]) : -1;
    }
    const direct = dictStr.match(/\/Length\s+(\d+)\b/);
    return direct ? Number(direct[1]) : -1;
  }

  function fnv1aHashSampled(u8) {
    let h = 0x811c9dc5;
    const len = u8.length;
    if (len <= 4096) {
      for (let i = 0; i < len; i++) {
        h ^= u8[i];
        h = Math.imul(h, 0x01000193);
      }
    } else {
      const step = Math.max(1, Math.floor(len / 2048));
      for (let i = 0; i < 512; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); }
      for (let i = 512; i < len - 512; i += step) { h ^= u8[i]; h = Math.imul(h, 0x01000193); }
      for (let i = len - 512; i < len; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); }
    }
    return (h >>> 0).toString(16);
  }

  function bytesEqual(a, b) {
    if (a.byteLength !== b.byteLength) return false;
    const len = a.byteLength;
    for (let i = 0; i < len; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  async function inflateBytes(u8) {
    if (typeof DecompressionStream === "undefined") return null;
    try {
      const ds = new DecompressionStream("deflate");
      const stream = new Blob([u8]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return new Uint8Array(ab);
    } catch (_) {
      return null;
    }
  }

  function scanContentDrawBoxes(text, xObjMap, drawSizeMap) {
    if (!text || xObjMap.size === 0) return;
    const tokens = text.match(/\/[^\s/<>\[\]()]+|[-+]?(?:\d+\.?\d*|\.\d+)|[a-zA-Z*'"~]+/g);
    if (!tokens) return;
    const stack = [];
    let ctm = [1, 0, 0, 1, 0, 0];
    const nums = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const ch = tok.charCodeAt(0);
      if ((ch >= 48 && ch <= 57) || ch === 45 || ch === 43 || ch === 46) {
        const v = Number(tok);
        if (Number.isFinite(v)) nums.push(v);
        if (nums.length > 12) nums.shift();
      } else if (tok === "q") {
        stack.push(ctm.slice());
        nums.length = 0;
      } else if (tok === "Q") {
        if (stack.length) ctm = stack.pop();
        nums.length = 0;
      } else if (tok === "cm") {
        if (nums.length >= 6) {
          const m = nums.slice(-6);
          ctm = [
            m[0] * ctm[0] + m[1] * ctm[2],
            m[0] * ctm[1] + m[1] * ctm[3],
            m[2] * ctm[0] + m[3] * ctm[2],
            m[2] * ctm[1] + m[3] * ctm[3],
            m[4] * ctm[0] + m[5] * ctm[2] + ctm[4],
            m[4] * ctm[1] + m[5] * ctm[3] + ctm[5],
          ];
        }
        nums.length = 0;
      } else if (tok === "Do") {
        if (i > 0 && tokens[i - 1].charCodeAt(0) === 47) {
          const name = tokens[i - 1].slice(1);
          const objNum = xObjMap.get(name);
          if (objNum != null) {
            const dw = Math.hypot(ctm[0], ctm[1]);
            const dh = Math.hypot(ctm[2], ctm[3]);
            const prev = drawSizeMap.get(objNum);
            if (!prev || dw > prev.w || dh > prev.h) {
              drawSizeMap.set(objNum, {
                w: prev ? Math.max(prev.w, dw) : dw,
                h: prev ? Math.max(prev.h, dh) : dh,
              });
            }
          }
        }
        nums.length = 0;
      } else {
        nums.length = 0;
      }
    }
  }

  function parseXObjectMapFromDict(dictStr, u8, offsets) {
    // Handles inline /XObject << /Im1 7 0 R ... >> or indirect /XObject 6 0 R
    let xStr = null;
    const inlineM = dictStr.match(/\/XObject\s*<<([^>]*)>>/);
    if (inlineM) {
      xStr = inlineM[1];
    } else {
      const indM = dictStr.match(/\/XObject\s+(\d+)\s+\d+\s+R/);
      if (indM) {
        const off = offsets.get(Number(indM[1]));
        if (off != null) {
          const h = getHeaderBounds(u8, off);
          if (h && h.dictStr) xStr = h.dictStr;
        }
      }
    }
    const map = new Map();
    if (!xStr) return map;
    for (const m of xStr.matchAll(/\/([^\s/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g)) {
      map.set(m[1], Number(m[2]));
    }
    return map;
  }

  function isSafeTurboColorSpace(dictStr, u8, offsets) {
    if (/\/ColorSpace\s*\/DeviceRGB\b/.test(dictStr)) return true;
    if (/\/ColorSpace\s*\/DeviceGray\b/.test(dictStr)) return true;
    const icc = dictStr.match(/\/ColorSpace\s*\[\s*\/ICCBased\s+(\d+)\s+\d+\s+R\s*\]/);
    if (icc) {
      const off = offsets.get(Number(icc[1]));
      if (off != null) {
        const h = getHeaderBounds(u8, off);
        if (h && /\/N\s+[13]\b/.test(h.dictStr)) return true;
      }
    }
    return false;
  }

  function fmtDur(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  }

  async function optimizePdfTurbo(rawBuf, options = {}, onProgress) {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return null;

    const {
      targetDpi = 200,
      quality = 0.85,
      maxFallbackDim = 2200,
      grayscale = false,
      stripMeta = true,
      appLabel = "XsPDF v1.3.0",
      lang = "en",
      workerCount = (() => {
        const hw = (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4;
        const reserve = hw > 8 ? 2 : 1;
        return Math.max(2, Math.min(28, hw - reserve));
      })(),
    } = options;

    const isVi = lang === "vi";
    const tStart = performance.now();
    const emit = (pct, msg) => {
      if (onProgress) onProgress(pct, msg);
    };

    emit(2, isVi ? "Đang đọc cấu trúc PDF siêu tốc…" : "Fast-indexing PDF structure…");
    const u8 = rawBuf instanceof Uint8Array ? rawBuf : new Uint8Array(rawBuf);
    const xref = parseClassicXref(u8);
    if (!xref) return null; // Not a classic xref PDF -> caller falls back to pdf-lib

    const { offsets, gens, rootRef, infoRef } = xref;
    const sortedObjNums = [...offsets.keys()].sort((a, b) => a - b);

    // Build next-object end bounds map for zero-copy slicing of untouched objects
    const rawSlices = new Map();
    const headers = new Map();
    const pageInfos = [];
    const imageInfos = [];
    let hasObjStm = false;

    for (let i = 0; i < sortedObjNums.length; i++) {
      const objNum = sortedObjNums[i];
      const off = offsets.get(objNum);
      const h = getHeaderBounds(u8, off);
      if (!h) continue;
      if (/\/Type\s*\/ObjStm\b/.test(h.dictStr)) { hasObjStm = true; break; }
      headers.set(objNum, h);

      let endOff = -1;
      if (h.isStream) {
        const len = resolveLength(u8, offsets, h.dictStr);
        if (len < 0 || h.streamStart + len > u8.length) return null;
        h.streamLen = len;
        // Find endobj right after stream data
        const eo = findBytesAscii(u8, "endobj", h.streamStart + len, h.streamStart + len + 64);
        if (eo === -1) return null;
        endOff = eo + 6;
      } else {
        const eo = findBytesAscii(u8, "endobj", off, Math.min(u8.length, off + 65536));
        if (eo === -1) return null;
        endOff = eo + 6;
      }
      rawSlices.set(objNum, [off, endOff]);

      if (/\/Type\s*\/Page\b(?!s)/.test(h.dictStr)) {
        pageInfos.push(h);
      } else if (h.isStream && /\/Subtype\s*\/Image\b/.test(h.dictStr)) {
        imageInfos.push(h);
      }
    }

    if (hasObjStm || imageInfos.length === 0 || pageInfos.length === 0) return null;

    // Only use turbo engine when all candidate images are DCTDecode JPEGs (otherwise fallback seamlessly to pdf-lib)
    const jpegCandidates = [];
    let skippedCount = 0;
    let totalImageObjects = imageInfos.length;
    for (let i = 0; i < imageInfos.length; i++) {
      const h = imageInfos[i];
      const d = h.dictStr;
      const isDct = /\/Filter\s*(?:\[\s*)?\/DCTDecode\b/.test(d);
      if (!isDct) return null; // Mixed Flate/JBIG2/JPX -> let pdf-lib handle cleanly
      if (/\/SMask\b|\/Mask\b|\/ImageMask\b|\/Decode\b/.test(d)) { skippedCount++; continue; }
      const bpcM = d.match(/\/BitsPerComponent\s+(\d+)/);
      if (bpcM && Number(bpcM[1]) !== 8) { skippedCount++; continue; }
      if (!isSafeTurboColorSpace(d, u8, offsets)) { skippedCount++; continue; }
      const wM = d.match(/\/Width\s+(\d+)/);
      const hM = d.match(/\/Height\s+(\d+)/);
      const w = wM ? Number(wM[1]) : 0;
      const hPx = hM ? Number(hM[1]) : 0;
      if (w <= 0 || hPx <= 0) { skippedCount++; continue; }
      jpegCandidates.push({
        objNum: h.objNum,
        gen: h.gen,
        w,
        h: hPx,
        streamStart: h.streamStart,
        streamLen: h.streamLen,
        dictStr: d,
      });
    }

    // 1) Scan page content streams for rendered DPI
    emit(6, isVi ? `Đang quét độ phân giải ảnh (${pageInfos.length} trang)…` : `Scanning image resolution (${pageInfos.length} pages)…`);
    const drawSizeMap = new Map();
    for (let i = 0; i < pageInfos.length; i++) {
      const pg = pageInfos[i];
      let resStr = pg.dictStr;
      const resInd = pg.dictStr.match(/\/Resources\s+(\d+)\s+\d+\s+R/);
      if (resInd) {
        const rh = headers.get(Number(resInd[1]));
        if (rh && rh.dictStr) resStr = rh.dictStr;
      }
      const xObjMap = parseXObjectMapFromDict(resStr, u8, offsets);
      if (xObjMap.size === 0) continue;

      const cMatch = pg.dictStr.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
      if (!cMatch) continue;
      const ch = headers.get(Number(cMatch[1]));
      if (!ch || !ch.isStream) continue;
      const cBytes = u8.subarray(ch.streamStart, ch.streamStart + ch.streamLen);
      let text = "";
      if (/\/Filter\s*(?:\[\s*)?\/FlateDecode\b/.test(ch.dictStr)) {
        const inf = await inflateBytes(cBytes);
        if (inf) text = asciiOf(inf, 0, inf.length);
      } else {
        text = asciiOf(cBytes, 0, cBytes.length);
      }
      if (text) scanContentDrawBoxes(text, xObjMap, drawSizeMap);
    }

    // 2) Exact Image XObject Deduplication (zero-copy FNV-1a + exact compare)
    emit(10, isVi ? "Đang tìm & gộp ảnh trùng lặp…" : "Deduplicating identical images…");
    const dedupBuckets = new Map();
    const redirectMap = new Map(); // dupObjNum -> canonicalObjNum
    let dedupCount = 0;
    let dedupSavedBytes = 0;
    const uniqueImages = [];

    for (let i = 0; i < jpegCandidates.length; i++) {
      const c = jpegCandidates[i];
      const slice = u8.subarray(c.streamStart, c.streamStart + c.streamLen);
      if (c.streamLen >= 512) {
        const key = `${c.w}x${c.h}:${c.streamLen}:${fnv1aHashSampled(slice)}`;
        let bucket = dedupBuckets.get(key);
        if (!bucket) { bucket = []; dedupBuckets.set(key, bucket); }
        let matched = null;
        for (let k = 0; k < bucket.length; k++) {
          if (bytesEqual(bucket[k].slice, slice)) { matched = bucket[k]; break; }
        }
        if (matched) {
          redirectMap.set(c.objNum, matched.objNum);
          dedupCount++;
          dedupSavedBytes += c.streamLen;
          const dsDup = drawSizeMap.get(c.objNum);
          if (dsDup) {
            const prev = drawSizeMap.get(matched.objNum);
            drawSizeMap.set(matched.objNum, {
              w: Math.max(prev ? prev.w : 0, dsDup.w),
              h: Math.max(prev ? prev.h : 0, dsDup.h),
            });
          }
          continue;
        }
        bucket.push({ objNum: c.objNum, slice });
      }
      uniqueImages.push(c);
    }

    // 3) Select unique images worth re-encoding
    const targets = [];
    let fastSkippedCount = 0;
    for (let i = 0; i < uniqueImages.length; i++) {
      const e = uniqueImages[i];
      if (e.w < 160 || e.h < 160) { skippedCount++; continue; }
      const ds = drawSizeMap.get(e.objNum);
      const effDpiX = ds && ds.w > 0 ? e.w / (ds.w / 72) : 0;
      const effDpiY = ds && ds.h > 0 ? e.h / (ds.h / 72) : 0;
      const effDpi = Math.max(effDpiX, effDpiY);
      let scale = 1;
      if (effDpi > targetDpi) scale = targetDpi / effDpi;
      else if (!ds && Math.max(e.w, e.h) > maxFallbackDim) scale = maxFallbackDim / Math.max(e.w, e.h);

      const dw = Math.max(1, Math.round(e.w * scale));
      const dh = Math.max(1, Math.round(e.h * scale));
      const bpp = (e.streamLen * 8) / Math.max(1, e.w * e.h);
      if (!grayscale && dw === e.w && dh === e.h && quality >= 0.78 && bpp <= 1.25) {
        fastSkippedCount++;
        skippedCount++;
        continue;
      }
      targets.push({ ...e, dw, dh, workWeight: dw * dh + 15000 });
    }

    // 4) True multi-core Web Worker pool with LPT (largest-first) scheduling to kill tail stragglers
    targets.sort((a, b) => b.workWeight - a.workWeight);
    const numWorkers = Math.min(workerCount, Math.max(1, targets.length));
    const workers = [];
    const replacedStreams = new Map(); // objNum -> { bytes: Uint8Array, dw, dh }
    let replacedCount = 0;
    let doneCount = 0;
    let doneWeight = 0;
    const totalWeight = targets.reduce((s, t) => s + t.workWeight, 0) || 1;
    let nextIdx = 0;
    let compareBeforeBlob = null;
    let compareAfterBlob = null;
    let firstReplaced = null;
    let lastEmitTs = 0;
    const encodeStart = performance.now();

    if (targets.length > 0) {
      for (let i = 0; i < numWorkers; i++) {
        workers.push(new Worker("./img_worker.js"));
      }

      await new Promise((resolve) => {
        let active = 0;
        const dispatch = (w) => {
          if (nextIdx >= targets.length) {
            if (active === 0) resolve();
            return;
          }
          const idx = nextIdx++;
          const t = targets[idx];
          active++;
          const jpegCopy = u8.slice(t.streamStart, t.streamStart + t.streamLen).buffer;
          const wantCompare = !compareAfterBlob;
          w.onmessage = (ev) => {
            active--;
            const res = ev.data;
            if (res && res.ok && res.replaced) {
              const outBytes = new Uint8Array(res.outBuf);
              replacedStreams.set(t.objNum, { bytes: outBytes, dw: res.dw, dh: res.dh });
              replacedCount++;
              if (!compareAfterBlob && res.beforeBuf) {
                compareBeforeBlob = new Blob([res.beforeBuf], { type: "image/jpeg" });
                compareAfterBlob = new Blob([outBytes], { type: "image/jpeg" });
                firstReplaced = t;
              }
            } else if (!res || !res.ok) {
              skippedCount++;
            }
            doneCount++;
            doneWeight += t.workWeight;
            const now = performance.now();
            if (doneCount === targets.length || now - lastEmitTs >= 120) {
              lastEmitTs = now;
              const encElapsed = Math.max(1, now - encodeStart);
              const rate = doneWeight / encElapsed;
              const etaMs = doneCount >= 4 && rate > 0 ? Math.max(0, totalWeight - doneWeight) / rate + 400 : null;
              const totalEl = now - tStart;
              const pct = 12 + (doneWeight / totalWeight) * 82;
              const tail = etaMs !== null
                ? (isVi ? ` · Đã chạy ${fmtDur(totalEl)} · Còn ~${fmtDur(etaMs)}` : ` · ${fmtDur(totalEl)} elapsed · ~${fmtDur(etaMs)} left`)
                : (isVi ? ` · Đã chạy ${fmtDur(totalEl)}` : ` · ${fmtDur(totalEl)} elapsed`);
              emit(pct, (isVi ? `Đang nén ảnh ${doneCount}/${targets.length} (${numWorkers} luồng)` : `Optimizing image ${doneCount}/${targets.length} (${numWorkers} workers)`) + tail);
            }
            dispatch(w);
          };
          w.onerror = () => {
            active--;
            skippedCount++;
            doneCount++;
            doneWeight += t.workWeight;
            dispatch(w);
          };
          w.postMessage({
            id: idx,
            jpegBuf: jpegCopy,
            w: t.w,
            h: t.h,
            dw: t.dw,
            dh: t.dh,
            quality,
            grayscale,
            wantCompare,
          }, [jpegCopy]);
        };
        for (let i = 0; i < workers.length; i++) dispatch(workers[i]);
      });

      for (let i = 0; i < workers.length; i++) workers[i].terminate();
    }

    // 5) Zero-copy binary PDF rebuild with valid 10-digit xref table
    emit(96, isVi ? "Đang đóng gói PDF siêu tốc…" : "Packing optimized PDF (zero-copy)…");
    const parts = [];
    let cursor = 0;
    const pushStr = (s) => {
      const b = te.encode(s);
      parts.push(b);
      cursor += b.byteLength;
    };
    const pushBytes = (b) => {
      parts.push(b);
      cursor += b.byteLength;
    };

    pushStr("%PDF-1.7\n%\xff\xff\xff\xff\n");
    const newOffsets = new Map();
    const infoObjNum = infoRef ? Number(infoRef.split(" ")[0]) : -1;
    const redirectRegex = redirectMap.size > 0
      ? new RegExp(`(?<!\\d)(${[...redirectMap.keys()].join("|")})\\s+0\\s+R`, "g")
      : null;

    for (let i = 0; i < sortedObjNums.length; i++) {
      const objNum = sortedObjNums[i];
      if (redirectMap.has(objNum)) continue; // Orphan duplicate removed!
      const slice = rawSlices.get(objNum);
      if (!slice) continue;
      const h = headers.get(objNum);
      newOffsets.set(objNum, cursor);

      if (stripMeta && objNum === infoObjNum) {
        pushStr(`${objNum} ${gens.get(objNum) || 0} obj\n<< /Producer (${appLabel}) /Creator (${appLabel}) >>\nendobj\n`);
        continue;
      }

      const rep = replacedStreams.get(objNum);
      if (rep) {
        const hdr =
          `${objNum} ${h.gen} obj\n` +
          `<< /Type /XObject /Subtype /Image /Width ${rep.dw} /Height ${rep.dh} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${rep.bytes.byteLength} >>\n` +
          `stream\n`;
        pushStr(hdr);
        pushBytes(rep.bytes);
        pushStr("\nendstream\nendobj\n");
        continue;
      }

      // Rewrite /XObject indirect references if this object contains duplicate refs
      if (redirectRegex && h && !h.isStream && h.dictStr && h.dictStr.includes("/XObject")) {
        const origText = asciiOf(u8, slice[0], slice[1]);
        const rewritten = origText.replace(redirectRegex, (full, numStr) => {
          const target = redirectMap.get(Number(numStr));
          return target != null ? `${target} 0 R` : full;
        });
        pushStr(rewritten + "\n");
        continue;
      }

      // Completely untouched object -> zero-copy subarray!
      pushBytes(u8.subarray(slice[0], slice[1]));
      pushStr("\n");
    }

    const xrefStart = cursor;
    const size = Math.max(...sortedObjNums) + 1;
    let xrefStr = `xref\n0 ${size}\n0000000000 65535 f \n`;
    for (let id = 1; id < size; id++) {
      const off = newOffsets.get(id);
      if (off != null) {
        xrefStr += `${String(off).padStart(10, "0")} 00000 n \n`;
      } else {
        xrefStr += `0000000000 65535 f \n`;
      }
    }
    xrefStr += `trailer\n<< /Size ${size} /Root ${rootRef}${infoRef ? ` /Info ${infoRef}` : ""} >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    pushStr(xrefStr);

    const blob = new Blob(parts, { type: "application/pdf" });
    return {
      blob,
      pageCount: pageInfos.length,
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
      sampleDim: firstReplaced ? `${firstReplaced.dw}×${firstReplaced.dh}` : targets[0] ? `${targets[0].dw}×${targets[0].dh}` : null,
      concurrencyUsed: numWorkers,
      engine: "turbo",
    };
  }

  root.XsPdfTurbo = { optimizePdfTurbo };
})(window);
