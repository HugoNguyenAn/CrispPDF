// XsPDF v1.2.2 — Dedicated Multi-Core Image Compression Worker (MV3 CSP-safe)
// Runs decode -> resize -> JPEG encode completely off the main thread using OffscreenCanvas.
"use strict";

self.onmessage = async (ev) => {
  const { id, jpegBuf, w, h, dw, dh, quality, grayscale, wantCompare } = ev.data;
  try {
    const origBlob = new Blob([jpegBuf], { type: "image/jpeg" });
    const needResize = dw !== w || dh !== h;
    let bmp;
    let preResized = false;
    if (needResize) {
      bmp = await createImageBitmap(origBlob, {
        resizeWidth: dw,
        resizeHeight: dh,
        resizeQuality: "medium",
      });
      preResized = true;
    } else {
      bmp = await createImageBitmap(origBlob);
    }

    const canvas = new OffscreenCanvas(dw, dh);
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dw, dh);
    if (grayscale) ctx.filter = "grayscale(1)";
    if (preResized) {
      ctx.drawImage(bmp, 0, 0);
    } else {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
      ctx.drawImage(bmp, 0, 0, dw, dh);
    }
    if (typeof bmp.close === "function") bmp.close();

    const outBlob = await canvas.convertToBlob({ type: "image/jpeg", quality });
    const origLen = jpegBuf.byteLength;
    const replaced = Boolean(outBlob && (grayscale || outBlob.size < origLen * 0.96));

    if (!replaced) {
      self.postMessage({ id, ok: true, replaced: false });
      return;
    }

    const outBuf = await outBlob.arrayBuffer();
    const transfers = [outBuf];
    const msg = {
      id,
      ok: true,
      replaced: true,
      outBuf,
      dw,
      dh,
    };
    if (wantCompare) {
      msg.beforeBuf = jpegBuf;
      transfers.push(jpegBuf);
    }
    self.postMessage(msg, transfers);
  } catch (err) {
    self.postMessage({ id, ok: false, error: err && err.message ? err.message : String(err) });
  }
};
