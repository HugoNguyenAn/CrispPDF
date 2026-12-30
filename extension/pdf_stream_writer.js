// CrispPDF Studio — Streaming Pure-JS PDF 1.4 Writer
// Appends compressed JPEG / RGB-Flate / Grayscale-Flate images directly with bounded RAM.
// Zero external dependencies, works inside Chrome Extension MV3 pages and Web Workers.

(function (root) {
  "use strict";

  const PAPER_SIZES = {
    a4: [595.28, 841.89],
    letter: [612.0, 792.0],
    legal: [612.0, 1008.0],
  };

  function strToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function escapePdfString(str) {
    return String(str || "")
      .replace(/[^\x20-\x7e]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  async function deflateRawBytes(u8) {
    if (typeof CompressionStream === "undefined") return { data: u8, compressed: false };
    const cs = new CompressionStream("deflate");
    const writer = cs.writable.getWriter();
    writer.write(u8);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    return { data: new Uint8Array(buf), compressed: true };
  }

  /**
   * Computes fitted image draw box inside a page box.
   */
  function computePageGeometry(imgW, imgH, opts) {
    const margin = Number(opts.marginPt || 0);
    const paper = opts.paper || "fit";
    const orientation = opts.orientation || "auto";

    if (paper === "fit") {
      // Map pixel dimensions using target DPI so print size is physically accurate.
      const dpi = Number(opts.dpi || 150);
      const wPt = Math.max(72, (imgW / dpi) * 72);
      const hPt = Math.max(72, (imgH / dpi) * 72);
      return {
        pageW: +(wPt + margin * 2).toFixed(2),
        pageH: +(hPt + margin * 2).toFixed(2),
        drawX: +margin.toFixed(2),
        drawY: +margin.toFixed(2),
        drawW: +wPt.toFixed(2),
        drawH: +hPt.toFixed(2),
      };
    }

    const base = PAPER_SIZES[paper] || PAPER_SIZES.a4;
    let [pageW, pageH] = base;
    const isImgLandscape = imgW > imgH;
    if (orientation === "landscape" || (orientation === "auto" && isImgLandscape)) {
      if (pageH > pageW) [pageW, pageH] = [pageH, pageW];
    } else if (orientation === "portrait" || (orientation === "auto" && !isImgLandscape)) {
      if (pageW > pageH) [pageW, pageH] = [pageH, pageW];
    }

    const innerW = Math.max(10, pageW - margin * 2);
    const innerH = Math.max(10, pageH - margin * 2);
    const scale = Math.min(innerW / imgW, innerH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    return {
      pageW: +pageW.toFixed(2),
      pageH: +pageH.toFixed(2),
      drawX: +drawX.toFixed(2),
      drawY: +drawY.toFixed(2),
      drawW: +drawW.toFixed(2),
      drawH: +drawH.toFixed(2),
    };
  }

  class PdfStreamWriter {
    constructor(meta = {}) {
      this.meta = meta;
      this.chunks = [];
      this.byteLen = 0;
      this.offsets = [0]; // 1-indexed object byte offsets
      this.pageIds = [];
      this.nextObjId = 3; // 1 = Catalog, 2 = Pages

      this._pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    }

    _pushBytes(u8) {
      this.chunks.push(u8);
      this.byteLen += u8.byteLength;
    }

    _pushStr(str) {
      this._pushBytes(strToBytes(str));
    }

    _startObj(id) {
      this.offsets[id] = this.byteLen;
      this._pushStr(`${id} 0 obj\n`);
    }

    _endObj() {
      this._pushStr("\nendobj\n");
    }

    /**
     * Adds one compressed page image to the PDF and immediately releases references.
     * Supports JPEG bytes (DCTDecode) or FlateDecode raw RGB / Grayscale bytes.
     */
    async addImagePage({
      bytes,
      format = "jpeg", // "jpeg" | "flate-rgb" | "flate-gray"
      width,
      height,
      paper = "fit",
      orientation = "auto",
      marginPt = 0,
      dpi = 150,
    }) {
      const geom = computePageGeometry(width, height, { paper, orientation, marginPt, dpi });

      let streamData = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      let filter = "/DCTDecode";
      let colorSpace = "/DeviceRGB";

      if (format === "jpeg-gray") {
        filter = "/DCTDecode";
        colorSpace = "/DeviceGray";
      } else if (format === "flate-rgb") {
        const res = await deflateRawBytes(streamData);
        streamData = res.data;
        filter = res.compressed ? "/FlateDecode" : "";
        colorSpace = "/DeviceRGB";
      } else if (format === "flate-gray") {
        const res = await deflateRawBytes(streamData);
        streamData = res.data;
        filter = res.compressed ? "/FlateDecode" : "";
        colorSpace = "/DeviceGray";
      }

      const imgId = this.nextObjId++;
      const contentId = this.nextObjId++;
      const pageId = this.nextObjId++;
      const imgName = `Im${this.pageIds.length + 1}`;

      // Image XObject
      this._startObj(imgId);
      const filterLine = filter ? `/Filter ${filter}` : "";
      this._pushStr(
        `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} ` +
          `/ColorSpace ${colorSpace} /BitsPerComponent 8 ${filterLine} /Length ${streamData.byteLength} >>\nstream\n`
      );
      this._pushBytes(streamData);
      this._pushStr("\nendstream");
      this._endObj();

      // Page content stream
      const contentStr = `q\n${geom.drawW} 0 0 ${geom.drawH} ${geom.drawX} ${geom.drawY} cm\n/${imgName} Do\nQ`;
      const contentBytes = strToBytes(contentStr);
      this._startObj(contentId);
      this._pushStr(`<< /Length ${contentBytes.byteLength} >>\nstream\n`);
      this._pushBytes(contentBytes);
      this._pushStr("\nendstream");
      this._endObj();

      // Page dictionary
      this._startObj(pageId);
      this._pushStr(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${geom.pageW} ${geom.pageH}] ` +
          `/Resources << /XObject << /${imgName} ${imgId} 0 R >> >> ` +
          `/Contents ${contentId} 0 R >>`
      );
      this._endObj();

      this.pageIds.push(pageId);
    }

    /**
     * Finalizes catalog, pages tree, info dict, xref table and returns a Blob.
     */
    finish() {
      // Obj 2: Pages
      const kids = this.pageIds.map((id) => `${id} 0 R`).join(" ");
      this._startObj(2);
      this._pushStr(`<< /Type /Pages /Count ${this.pageIds.length} /Kids [ ${kids} ] >>`);
      this._endObj();

      // Obj 1: Catalog
      this._startObj(1);
      this._pushStr(`<< /Type /Catalog /Pages 2 0 R >>`);
      this._endObj();

      // Optional Info dict
      let infoId = null;
      if (this.meta && (this.meta.title || this.meta.producer || this.meta.creator)) {
        infoId = this.nextObjId++;
        this._startObj(infoId);
        const parts = [];
        if (this.meta.title) parts.push(`/Title (${escapePdfString(this.meta.title)})`);
        if (this.meta.creator) parts.push(`/Creator (${escapePdfString(this.meta.creator)})`);
        if (this.meta.producer) parts.push(`/Producer (${escapePdfString(this.meta.producer)})`);
        this._pushStr(`<< ${parts.join(" ")} >>`);
        this._endObj();
      }

      const xrefOffset = this.byteLen;
      const totalObjs = this.nextObjId;
      this._pushStr(`xref\n0 ${totalObjs}\n`);
      this._pushStr("0000000000 65535 f \n");
      for (let i = 1; i < totalObjs; i++) {
        const off = String(this.offsets[i] || 0).padStart(10, "0");
        this._pushStr(`${off} 00000 n \n`);
      }

      const infoRef = infoId ? `/Info ${infoId} 0 R ` : "";
      this._pushStr(
        `trailer\n<< /Size ${totalObjs} /Root 1 0 R ${infoRef}>>\nstartxref\n${xrefOffset}\n%%EOF\n`
      );

      const blob = new Blob(this.chunks, { type: "application/pdf" });
      this.chunks = [];
      return blob;
    }
  }

  root.CrispPdfWriter = { PdfStreamWriter, computePageGeometry, PAPER_SIZES };
})(typeof self !== "undefined" ? self : window);
