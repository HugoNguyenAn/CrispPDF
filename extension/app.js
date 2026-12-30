// XsPDF v1.1.0 — Main Application Controller (100% Offline, MV3 CSP-safe)
import * as pdfjsLib from "./vendor/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "./vendor/pdf.worker.min.mjs";

const { PdfStreamWriter } = window.CrispPdfWriter;
const { optimizePdfDirect } = window.XsPdfOptimizer;
const IT = window.CrispImageTools;
const { PDFDocument } = window.PDFLib;

/* ================= i18n ================= */
const I18N = {
  en: {
    tagline: "Convert anything to crisp PDF, compress large files, deskew & flatten — 100% offline",
    offlineBadge: "Zero Uploads · Local Only",
    tabConvert: "📄 Anything → XsPDF",
    tabOptimize: "✨ Compress, Deskew & Flatten",
    convDropTitle: "Drop 100+ images, text, Markdown, HTML, SVG or PDFs",
    convDropSub: "Processed one-by-one directly in your browser. Nothing is ever uploaded.",
    addMore: "+ Add files",
    clear: "Clear",
    exportSettings: "Export & Compression",
    qualityPreset: "Compression preset",
    pLossless: "Lossless Safe",
    pLosslessSub: "Max clarity",
    pCrisp: "Smart Crisp",
    pCrispSub: "Sharp & compact",
    pCompact: "Compact",
    pCompactSub: "Smallest upload",
    pBw: "B&W Scan",
    pBwSub: "Clean white paper",
    paperSize: "Paper size",
    fitImage: "Fit to content",
    orientation: "Orientation",
    orientAuto: "Auto",
    orientPortrait: "Portrait",
    orientLandscape: "Landscape",
    margin: "Margin",
    marginNone: "None",
    marginSmall: "Small",
    marginNormal: "Normal",
    outputName: "Output name",
    optDeskewTitle: "Auto-Deskew pages",
    optDeskewSub: "Detects & straightens tilted scans",
    optFlattenTitle: "Flatten & remove shadows",
    optFlattenSub: "Turns gray/uneven lighting crisp white",
    optGrayTitle: "Clean grayscale (documents)",
    optGraySub: "Extra savings for text-only scans",
    optStripMetaTitle: "Strip hidden metadata",
    optStripMetaSub: "Removes author/software/edit traces",
    buildPdfBtn: "Create Compressed PDF",
    origSize: "Original",
    newSize: "Compressed",
    savedPct: "Saved",
    downloadPdf: "Download PDF",
    compareQuality: "Compare Quality",
    optDropTitle: "Drop an existing PDF to compress, deskew & flatten",
    optDropSub: "Lossless cleanup preserves 100% vector text. Scan mode streams page-by-page to save memory.",
    largePdfNote: "Large PDF detected. Smart page-by-page streaming will keep memory usage bounded while processing.",
    optSettings: "Optimization Mode",
    engineMode: "Processing mode",
    modeLossless: "Lossless Structural Cleanup (100% vector text)",
    modeSmart: "Smart Crisp Direct (Fast, keeps vector text + smaller file)",
    modeScan: "Scan Fix: Deskew + Flatten + Compress",
    targetDpi: "Target clarity (DPI)",
    qualityLabel: "Quality",
    optimizePdfBtn: "Optimize PDF Locally",
    cmpTitle: "Before / After Quality Check",
    beforeLabel: "Before",
    afterLabel: "After",
  },
  vi: {
    tagline: "Chuyển mọi tài liệu thành PDF nét nhẹ, nén file lớn, cân thẳng & làm phẳng — 100% offline",
    offlineBadge: "Không Upload · Chỉ Chạy Máy",
    tabConvert: "📄 Mọi tài liệu → PDF nén nét",
    tabOptimize: "✨ Nén PDF, Cân thẳng & Làm phẳng",
    convDropTitle: "Kéo thả 100+ ảnh, text, Markdown, HTML, SVG hoặc PDF",
    convDropSub: "Xử lý cuốn chiếu từng file ngay trên trình duyệt, không gửi dữ liệu đi đâu.",
    addMore: "+ Thêm file",
    clear: "Xóa hết",
    exportSettings: "Xuất & Nén thông minh",
    qualityPreset: "Chế độ nén",
    pLossless: "Gốc an toàn",
    pLosslessSub: "Nét tối đa",
    pCrisp: "Nét & Nhẹ",
    pCrispSub: "Khuyên dùng",
    pCompact: "Siêu nhẹ",
    pCompactSub: "Gửi email/web",
    pBw: "Scan Trắng Đen",
    pBwSub: "Nền giấy trắng sạch",
    paperSize: "Khổ giấy",
    fitImage: "Vừa nội dung",
    orientation: "Chiều giấy",
    orientAuto: "Tự động",
    orientPortrait: "Dọc",
    orientLandscape: "Ngang",
    margin: "Lề trang",
    marginNone: "Không lề",
    marginSmall: "Nhỏ",
    marginNormal: "Vừa",
    outputName: "Tên file xuất",
    optDeskewTitle: "Tự cân thẳng (Deskew)",
    optDeskewSub: "Nhận diện & xoay thẳng trang nghiêng",
    optFlattenTitle: "Làm phẳng & khử bóng xám",
    optFlattenSub: "Khử ánh sáng lệch, nền giấy trắng sạch",
    optGrayTitle: "Chuyển xám sạch (tài liệu chữ)",
    optGraySub: "Giảm dung lượng mạnh cho bản scan chữ",
    optStripMetaTitle: "Xóa metadata ẩn",
    optStripMetaSub: "Gỡ tên tác giả/phần mềm/dấu vết chỉnh sửa",
    buildPdfBtn: "Tạo PDF nén ngay",
    origSize: "Ban đầu",
    newSize: "Sau nén",
    savedPct: "Tiết kiệm",
    downloadPdf: "Tải PDF",
    compareQuality: "So sánh chất lượng",
    optDropTitle: "Kéo thả file PDF có sẵn để nén, cân thẳng & làm phẳng",
    optDropSub: "Chế độ Lossless giữ 100% chữ vector sắc nét. Chế độ scan xử lý từng trang tránh tràn RAM.",
    largePdfNote: "Phát hiện PDF dung lượng lớn. Chế độ xử lý cuốn chiếu từng trang sẽ giúp giữ RAM ổn định.",
    optSettings: "Chế độ tối ưu",
    engineMode: "Cách xử lý",
    modeLossless: "Lossless gọn cấu trúc (giữ 100% chữ vector)",
    modeSmart: "Nén nét thông minh (nhanh, giữ chữ vector + file nhỏ)",
    modeScan: "Sửa bản scan: Cân thẳng + Làm phẳng + Nén",
    targetDpi: "Độ nét (DPI)",
    qualityLabel: "Chất lượng",
    optimizePdfBtn: "Tối ưu PDF trên máy",
    cmpTitle: "So sánh chất lượng Trước / Sau",
    beforeLabel: "Trước",
    afterLabel: "Sau",
  },
};

function applyLang(lang) {
  const dict = I18N[lang] || I18N.en;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  localStorage.setItem("xspdf_lang", lang);
  updateConvCount();
}

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 2)} ${units[i]}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : filename + ".pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function setProgress(prefix, pct, text, state = "running") {
  const box = document.getElementById(prefix + "Progress");
  const wrap = document.getElementById(prefix + "BarWrap");
  const bar = document.getElementById(prefix + "Bar");
  const pctEl = document.getElementById(prefix + "ProgPct");
  const txtEl = document.getElementById(prefix + "ProgText");
  box.classList.add("show");
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  bar.style.width = clamped + "%";
  wrap.setAttribute("aria-valuenow", String(clamped));
  wrap.setAttribute("data-state", state);
  pctEl.textContent = clamped + "%";
  if (text) txtEl.textContent = text;
}

/* ================= Tabs / Theme / Season / Lang ================= */
const langSelect = document.getElementById("langSelect");
const savedLang = localStorage.getItem("xspdf_lang") || localStorage.getItem("crisppdf_lang") || "en";
langSelect.value = savedLang;
langSelect.addEventListener("change", () => applyLang(langSelect.value));

const seasonSelect = document.getElementById("seasonSelect");
const savedSeason = localStorage.getItem("crisppdf_season") || "minimal";
seasonSelect.value = savedSeason;
document.documentElement.setAttribute("data-season", savedSeason);
seasonSelect.addEventListener("change", () => {
  document.documentElement.setAttribute("data-season", seasonSelect.value);
  localStorage.setItem("crisppdf_season", seasonSelect.value);
});

const themeOrder = ["system", "light", "dark"];
let curTheme = localStorage.getItem("crisppdf_theme") || "system";
function applyTheme(t) {
  curTheme = t;
  document.documentElement.setAttribute("data-theme", t);
  const btn = document.getElementById("themeBtn");
  btn.textContent = t === "dark" ? "🌙 Dark" : t === "light" ? "☀️ Light" : "🌓 Auto";
  localStorage.setItem("crisppdf_theme", t);
}
applyTheme(curTheme);
document.getElementById("themeBtn").addEventListener("click", () => {
  const next = themeOrder[(themeOrder.indexOf(curTheme) + 1) % themeOrder.length];
  applyTheme(next);
});

function switchTab(tab) {
  document.querySelectorAll(".tab").forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
  });
  document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
  const target = document.getElementById("panel-" + tab);
  if (target) target.classList.add("active");
}
document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
if (location.hash === "#optimize") switchTab("optimize");

/* ================= Compare Modal ================= */
const cmpModal = document.getElementById("cmpModal");
const cmpBeforeImg = document.getElementById("cmpBeforeImg");
const cmpAfterImg = document.getElementById("cmpAfterImg");
const cmpAfterWrap = document.getElementById("cmpAfterWrap");
const cmpDivider = document.getElementById("cmpDivider");
const cmpRange = document.getElementById("cmpRange");

function updateCmp(val) {
  const v = Math.max(0, Math.min(100, Number(val)));
  cmpAfterWrap.style.clipPath = `inset(0 0 0 ${v}%)`;
  cmpDivider.style.left = v + "%";
}
cmpRange.addEventListener("input", () => updateCmp(cmpRange.value));
document.getElementById("cmpClose").addEventListener("click", () => cmpModal.classList.remove("open"));
cmpModal.addEventListener("click", (e) => { if (e.target === cmpModal) cmpModal.classList.remove("open"); });

function openCompare(beforeUrl, afterUrl) {
  if (!beforeUrl || !afterUrl) return;
  cmpBeforeImg.src = beforeUrl;
  cmpAfterImg.src = afterUrl;
  cmpRange.value = "50";
  updateCmp(50);
  cmpModal.classList.add("open");
}

/* ================= Dropzone helper ================= */
function bindDropzone(dropEl, inputEl, onFiles) {
  dropEl.addEventListener("click", () => inputEl.click());
  dropEl.addEventListener("dragover", (e) => { e.preventDefault(); dropEl.classList.add("dragover"); });
  dropEl.addEventListener("dragleave", () => dropEl.classList.remove("dragover"));
  dropEl.addEventListener("drop", (e) => {
    e.preventDefault();
    dropEl.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      onFiles(Array.from(e.dataTransfer.files));
    }
  });
  inputEl.addEventListener("change", () => {
    if (inputEl.files && inputEl.files.length) onFiles(Array.from(inputEl.files));
    inputEl.value = "";
  });
}

/* ================= TAB 1: ANYTHING -> CRISP PDF ================= */
let convItems = []; // { id, file, type, thumbUrl, rot }
let convPreset = "crisp";
let convOutputBlob = null;
let convCompareBefore = null;
let convCompareAfter = null;

function classifyFile(file) {
  const name = (file.name || "").toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif|svg)$/.test(name)) return "image";
  if (/\.(html?|xhtml)$/.test(name)) return "html";
  return "text";
}

function updateConvCount() {
  const lang = document.documentElement.lang;
  const totalBytes = convItems.reduce((s, x) => s + (x.file.size || 0), 0);
  document.getElementById("convCount").textContent =
    lang === "vi"
      ? `${convItems.length} file (${fmtBytes(totalBytes)})`
      : `${convItems.length} file${convItems.length === 1 ? "" : "s"} (${fmtBytes(totalBytes)})`;
  document.getElementById("convRunBtn").disabled = convItems.length === 0;
}

function renderConvQueue() {
  const list = document.getElementById("convQueue");
  list.innerHTML = "";
  // Show at most 120 preview rows for instant responsiveness on huge queues
  const limit = 120;
  convItems.slice(0, limit).forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "q-item";

    const thumb = document.createElement("div");
    thumb.className = "q-thumb";
    if (item.type === "image" && item.thumbUrl) {
      const img = document.createElement("img");
      img.src = item.thumbUrl;
      img.style.transform = `rotate(${item.rot}deg)`;
      thumb.appendChild(img);
    } else {
      thumb.textContent = item.type === "pdf" ? "📕" : item.type === "html" ? "🌐" : "📝";
    }

    const meta = document.createElement("div");
    meta.className = "q-meta";
    const nm = document.createElement("div");
    nm.className = "q-name";
    nm.textContent = `${idx + 1}. ${item.file.name}`;
    const inf = document.createElement("div");
    inf.className = "q-info";
    inf.textContent = `${item.type.toUpperCase()} · ${fmtBytes(item.file.size)}${item.rot ? ` · ${item.rot}°` : ""}`;
    meta.append(nm, inf);

    const acts = document.createElement("div");
    acts.className = "q-actions";
    if (item.type === "image") {
      const rotBtn = document.createElement("button");
      rotBtn.className = "ico-btn";
      rotBtn.type = "button";
      rotBtn.textContent = "↻";
      rotBtn.title = "Rotate 90°";
      rotBtn.onclick = () => { item.rot = (item.rot + 90) % 360; renderConvQueue(); };
      acts.appendChild(rotBtn);
    }
    const upBtn = document.createElement("button");
    upBtn.className = "ico-btn";
    upBtn.type = "button";
    upBtn.textContent = "↑";
    upBtn.onclick = () => {
      if (idx === 0) return;
      [convItems[idx - 1], convItems[idx]] = [convItems[idx], convItems[idx - 1]];
      renderConvQueue();
    };
    const delBtn = document.createElement("button");
    delBtn.className = "ico-btn del";
    delBtn.type = "button";
    delBtn.textContent = "✕";
    delBtn.onclick = () => {
      if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
      convItems.splice(idx, 1);
      renderConvQueue();
    };
    acts.append(upBtn, delBtn);

    row.append(thumb, meta, acts);
    list.appendChild(row);
  });
  if (convItems.length > limit) {
    const more = document.createElement("div");
    more.style.cssText = "font-size:12px;color:var(--muted);text-align:center;padding:6px;";
    more.textContent = `+ ${convItems.length - limit} more files queued`;
    list.appendChild(more);
  }
  updateConvCount();
}

function addConvFiles(files) {
  for (const file of files) {
    const type = classifyFile(file);
    const thumbUrl = type === "image" && convItems.length < 150 ? URL.createObjectURL(file) : null;
    convItems.push({ id: Math.random().toString(36).slice(2), file, type, thumbUrl, rot: 0 });
  }
  document.getElementById("convResult").classList.remove("show");
  renderConvQueue();
}

bindDropzone(document.getElementById("convDrop"), document.getElementById("convFileInput"), addConvFiles);
document.getElementById("convAddMore").addEventListener("click", () => document.getElementById("convFileInput").click());
document.getElementById("convClear").addEventListener("click", () => {
  convItems.forEach((it) => { if (it.thumbUrl) URL.revokeObjectURL(it.thumbUrl); });
  convItems = [];
  convOutputBlob = null;
  document.getElementById("convResult").classList.remove("show");
  renderConvQueue();
});

document.querySelectorAll("#convPresets .preset").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#convPresets .preset").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    convPreset = btn.dataset.preset;
    if (convPreset === "bwdoc") {
      document.getElementById("convFlatten").checked = true;
    }
  });
});

document.getElementById("convRunBtn").addEventListener("click", async () => {
  if (!convItems.length) return;
  const runBtn = document.getElementById("convRunBtn");
  runBtn.disabled = true;
  document.getElementById("convResult").classList.remove("show");

  const t0 = performance.now();
  const preset = IT.PRESETS[convPreset] || IT.PRESETS.crisp;
  const paper = document.getElementById("convPaper").value;
  const orientation = document.getElementById("convOrient").value;
  const marginPt = Number(document.getElementById("convMargin").value || 0);
  const doDeskew = document.getElementById("convDeskew").checked;
  const doFlatten = document.getElementById("convFlatten").checked || preset.flatten;
  const outName = document.getElementById("convFilename").value.trim() || "XsPDF-Output.pdf";
  const origBytes = convItems.reduce((s, it) => s + (it.file.size || 0), 0);

  if (convCompareBefore) URL.revokeObjectURL(convCompareBefore);
  if (convCompareAfter) URL.revokeObjectURL(convCompareAfter);
  convCompareBefore = null;
  convCompareAfter = null;

  try {
    const writer = new PdfStreamWriter({
      title: outName.replace(/\.pdf$/i, ""),
      creator: "XsPDF v1.1.0",
      producer: "XsPDF Offline Engine",
    });

    const total = convItems.length;
    for (let i = 0; i < total; i++) {
      const item = convItems[i];
      setProgress("conv", (i / total) * 95, `Processing ${i + 1}/${total}: ${item.file.name}`, "running");

      if (item.type === "image") {
        const img = await IT.loadImageFromFile(item.file);
        let canvas = IT.fitToMaxDim(img, preset.maxDim, item.rot);
        if (!convCompareBefore) {
          const bBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.98));
          if (bBlob) convCompareBefore = URL.createObjectURL(bBlob);
        }
        if (doDeskew) {
          const angle = IT.detectSkewAngle(canvas);
          if (angle !== 0) {
            const rotC = IT.rotateCanvas(canvas, angle);
            IT.releaseCanvas(canvas);
            canvas = rotC;
          }
        }
        if (doFlatten) {
          IT.flattenLighting(canvas, { grayscale: preset.grayscale, strength: 0.9, contrast: 1.2, whiten: 240 });
        } else if (preset.grayscale) {
          IT.applyGrayscale(canvas);
        }
        if (preset.sharpen && !doFlatten) IT.applyCrispBoost(canvas);

        const jpgBytes = await IT.canvasToJpegBytes(canvas, preset.quality);
        if (!convCompareAfter) {
          convCompareAfter = URL.createObjectURL(new Blob([jpgBytes], { type: "image/jpeg" }));
        }
        await writer.addImagePage({
          bytes: jpgBytes,
          format: "jpeg",
          width: canvas.width,
          height: canvas.height,
          paper,
          orientation,
          marginPt,
          dpi: 150,
        });
        IT.releaseCanvas(canvas);
      } else if (item.type === "text" || item.type === "html") {
        const raw = await item.file.text();
        const text = item.type === "html" ? IT.stripHtmlToText(raw) : raw;
        const canvases = IT.renderTextToCanvases(text, item.file.name);
        for (const c of canvases) {
          const jpgBytes = await IT.canvasToJpegBytes(c, Math.max(0.82, preset.quality));
          await writer.addImagePage({
            bytes: jpgBytes,
            format: "jpeg",
            width: c.width,
            height: c.height,
            paper: paper === "fit" ? "a4" : paper,
            orientation: "portrait",
            marginPt: 0,
            dpi: 150,
          });
          IT.releaseCanvas(c);
        }
      } else if (item.type === "pdf") {
        // Stream existing PDF pages one-by-one via pdf.js
        const buf = await item.file.arrayBuffer();
        const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        for (let p = 1; p <= pdfDoc.numPages; p++) {
          const page = await pdfDoc.getPage(p);
          const vp = page.getViewport({ scale: 150 / 72 });
          let c = IT.createCanvas(vp.width, vp.height);
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          if (doDeskew) {
            const angle = IT.detectSkewAngle(c);
            if (angle !== 0) {
              const rotC = IT.rotateCanvas(c, angle);
              IT.releaseCanvas(c);
              c = rotC;
            }
          }
          if (doFlatten) IT.flattenLighting(c, { grayscale: preset.grayscale });
          else if (preset.grayscale) IT.applyGrayscale(c);
          const jpgBytes = await IT.canvasToJpegBytes(c, preset.quality);
          await writer.addImagePage({
            bytes: jpgBytes,
            format: "jpeg",
            width: c.width,
            height: c.height,
            paper,
            orientation,
            marginPt,
            dpi: 150,
          });
          IT.releaseCanvas(c);
          page.cleanup();
        }
        await pdfDoc.destroy();
      }
      // Yield back to UI thread so progress bar stays silky smooth
      await new Promise((r) => setTimeout(r, 0));
    }

    setProgress("conv", 98, "Finalizing PDF…", "running");
    convOutputBlob = writer.finish();
    const dt = ((performance.now() - t0) / 1000).toFixed(2);
    const savedPct = origBytes > 0 ? Math.round((1 - convOutputBlob.size / origBytes) * 100) : 0;

    setProgress("conv", 100, `Done in ${dt}s`, "done");
    document.getElementById("convOrigSize").textContent = fmtBytes(origBytes);
    document.getElementById("convNewSize").textContent = fmtBytes(convOutputBlob.size);
    document.getElementById("convSaved").textContent = savedPct > 0 ? `-${savedPct}%` : savedPct < 0 ? `+${Math.abs(savedPct)}%` : "0%";
    document.getElementById("convCompareBtn").style.display = convCompareBefore && convCompareAfter ? "" : "none";
    document.getElementById("convResult").classList.add("show");
  } catch (err) {
    setProgress("conv", 0, "Error: " + (err && err.message ? err.message : err), "idle");
  } finally {
    runBtn.disabled = convItems.length === 0;
  }
});

document.getElementById("convDownloadBtn").addEventListener("click", () => {
  if (!convOutputBlob) return;
  const name = document.getElementById("convFilename").value.trim() || "XsPDF-Output.pdf";
  triggerDownload(convOutputBlob, name);
});
document.getElementById("convCompareBtn").addEventListener("click", () => openCompare(convCompareBefore, convCompareAfter));

/* ================= TAB 2: COMPRESS, DESKEW & FLATTEN PDF ================= */
let optFile = null;
let optOutputBlob = null;
let optCompareBefore = null;
let optCompareAfter = null;

function setOptModeUI() {
  const mode = document.getElementById("optMode").value;
  const isLossless = mode === "lossless";
  document.getElementById("optDpiRow").style.opacity = isLossless ? ".45" : "1";
  document.getElementById("optDpiRow").style.pointerEvents = isLossless ? "none" : "auto";
  if (mode === "scan") {
    document.getElementById("optDeskew").checked = true;
    document.getElementById("optFlatten").checked = true;
  }
}
document.getElementById("optMode").addEventListener("change", setOptModeUI);
document.getElementById("optQuality").addEventListener("input", (e) => {
  document.getElementById("optQualVal").textContent = e.target.value + "%";
});
setOptModeUI();

function loadOptFile(files) {
  const file = files && files[0];
  if (!file) return;
  optFile = file;
  optOutputBlob = null;
  document.getElementById("optResult").classList.remove("show");
  document.getElementById("optFileInfo").style.display = "block";
  document.getElementById("optFileName").textContent = file.name;
  document.getElementById("optFileMeta").textContent = fmtBytes(file.size);
  document.getElementById("optLargeNotice").style.display = file.size > 40 * 1024 * 1024 ? "block" : "none";
  document.getElementById("optRunBtn").disabled = false;
}

bindDropzone(document.getElementById("optDrop"), document.getElementById("optFileInput"), loadOptFile);
document.getElementById("optRemoveBtn").addEventListener("click", () => {
  optFile = null;
  optOutputBlob = null;
  document.getElementById("optFileInfo").style.display = "none";
  document.getElementById("optLargeNotice").style.display = "none";
  document.getElementById("optResult").classList.remove("show");
  document.getElementById("optRunBtn").disabled = true;
});

document.getElementById("optRunBtn").addEventListener("click", async () => {
  if (!optFile) return;
  const runBtn = document.getElementById("optRunBtn");
  runBtn.disabled = true;
  document.getElementById("optResult").classList.remove("show");

  const t0 = performance.now();
  const mode = document.getElementById("optMode").value;
  const dpi = Number(document.getElementById("optDpi").value || 200);
  const quality = Number(document.getElementById("optQuality").value || 82) / 100;
  const doDeskew = document.getElementById("optDeskew").checked;
  const doFlatten = document.getElementById("optFlatten").checked;
  const doGray = document.getElementById("optGray").checked;
  const stripMeta = document.getElementById("optStripMeta").checked;

  if (optCompareBefore) URL.revokeObjectURL(optCompareBefore);
  if (optCompareAfter) URL.revokeObjectURL(optCompareAfter);
  optCompareBefore = null;
  optCompareAfter = null;

  try {
    const rawBuf = await optFile.arrayBuffer();
    let deskewCount = 0;

    if (mode === "lossless" && !doDeskew && !doFlatten && !doGray) {
      setProgress("opt", 25, "Optimizing PDF structure (100% vector lossless)…", "running");
      const srcDoc = await PDFDocument.load(rawBuf, { ignoreEncryption: true });
      if (stripMeta) {
        srcDoc.setTitle("");
        srcDoc.setAuthor("");
        srcDoc.setSubject("");
        srcDoc.setKeywords([]);
        srcDoc.setCreator("XsPDF v1.1.0");
        srcDoc.setProducer("XsPDF v1.1.0");
      }
      setProgress("opt", 75, "Re-packing object streams…", "running");
      const outBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });
      optOutputBlob = new Blob([outBytes], { type: "application/pdf" });
      const estSaved = optFile.size > 0 ? Math.round((1 - optOutputBlob.size / optFile.size) * 100) : 0;
      const hint = estSaved < 5
        ? (document.documentElement.lang === "vi"
            ? " · PDF chủ yếu là ảnh nén sẵn, hãy chọn Nén nét thông minh để giảm 40–65%."
            : " · Mostly pre-compressed images — switch to Smart Crisp Direct to save 40–65%.")
        : "";
      document.getElementById("optDetailNote").textContent =
        `Lossless cleanup complete · ${srcDoc.getPageCount()} pages · 100% vector & pixels untouched${hint}`;
      document.getElementById("optCompareBtn").style.display = "none";
    } else if (mode === "smart" && !doDeskew && !doFlatten && optimizePdfDirect) {
      const res = await optimizePdfDirect(
        rawBuf,
        {
          targetDpi: dpi,
          quality,
          maxFallbackDim: Math.max(1600, Math.round(dpi * 11)),
          grayscale: doGray,
          stripMeta,
          appLabel: "XsPDF v1.1.0",
        },
        (pct, msg) => setProgress("opt", pct, msg, "running")
      );
      optOutputBlob = res.blob;
      if (res.compareBeforeBlob) optCompareBefore = URL.createObjectURL(res.compareBeforeBlob);
      if (res.compareAfterBlob) optCompareAfter = URL.createObjectURL(res.compareAfterBlob);
      const dimPart = res.sampleDim ? ` · ${res.sampleDim}` : "";
      document.getElementById("optDetailNote").textContent =
        `${res.pageCount} pages · Direct XObject (${res.replacedCount}/${res.imageCount} images${dimPart}) · ${dpi} DPI · ${Math.round(quality * 100)}% · vector text preserved` +
        (doGray ? " · grayscale" : "");
      document.getElementById("optCompareBtn").style.display = optCompareBefore && optCompareAfter ? "" : "none";
    } else {
      setProgress("opt", 5, "Opening PDF stream…", "running");
      const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(rawBuf) }).promise;
      const numPages = pdfDoc.numPages;
      const writer = new PdfStreamWriter({
        title: stripMeta ? "" : optFile.name.replace(/\.pdf$/i, ""),
        creator: "XsPDF v1.1.0",
        producer: "XsPDF Offline Engine",
      });

      const scale = dpi / 72;
      for (let p = 1; p <= numPages; p++) {
        setProgress("opt", ((p - 1) / numPages) * 95, `Optimizing page ${p}/${numPages}…`, "running");
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale });
        let canvas = IT.createCanvas(vp.width, vp.height);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        if (p === 1) {
          const bBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.96));
          if (bBlob) optCompareBefore = URL.createObjectURL(bBlob);
        }

        if (doDeskew) {
          const angle = IT.detectSkewAngle(canvas);
          if (angle !== 0) {
            deskewCount++;
            const rotC = IT.rotateCanvas(canvas, angle);
            IT.releaseCanvas(canvas);
            canvas = rotC;
          }
        }
        if (doFlatten) {
          IT.flattenLighting(canvas, { grayscale: doGray, strength: 0.92, contrast: 1.2, whiten: 240 });
        } else if (doGray) {
          IT.applyGrayscale(canvas);
        }

        const jpgBytes = await IT.canvasToJpegBytes(canvas, quality);
        if (p === 1) {
          optCompareAfter = URL.createObjectURL(new Blob([jpgBytes], { type: "image/jpeg" }));
        }

        await writer.addImagePage({
          bytes: jpgBytes,
          format: "jpeg",
          width: canvas.width,
          height: canvas.height,
          paper: "fit",
          orientation: "auto",
          marginPt: 0,
          dpi,
        });
        IT.releaseCanvas(canvas);
        page.cleanup();
        await new Promise((r) => setTimeout(r, 0));
      }
      await pdfDoc.destroy();
      setProgress("opt", 98, "Finalizing optimized PDF…", "running");
      optOutputBlob = writer.finish();
      document.getElementById("optDetailNote").textContent =
        `${numPages} pages · ${dpi} DPI · ${Math.round(quality * 100)}% quality` +
        (doDeskew ? ` · ${deskewCount} straightened` : "") +
        (doFlatten ? " · lighting flattened" : "");
      document.getElementById("optCompareBtn").style.display = optCompareBefore && optCompareAfter ? "" : "none";
    }

    const dt = ((performance.now() - t0) / 1000).toFixed(2);
    const savedPct = optFile.size > 0 ? Math.round((1 - optOutputBlob.size / optFile.size) * 100) : 0;
    setProgress("opt", 100, `Done in ${dt}s`, "done");
    document.getElementById("optOrigSize").textContent = fmtBytes(optFile.size);
    document.getElementById("optNewSize").textContent = fmtBytes(optOutputBlob.size);
    document.getElementById("optSaved").textContent = savedPct > 0 ? `-${savedPct}%` : savedPct < 0 ? `+${Math.abs(savedPct)}%` : "0%";
    document.getElementById("optResult").classList.add("show");
  } catch (err) {
    setProgress("opt", 0, "Error: " + (err && err.message ? err.message : err), "idle");
  } finally {
    runBtn.disabled = !optFile;
  }
});

document.getElementById("optDownloadBtn").addEventListener("click", () => {
  if (!optOutputBlob || !optFile) return;
  const base = optFile.name.replace(/\.pdf$/i, "");
  triggerDownload(optOutputBlob, `${base}-XsPDF.pdf`);
});
document.getElementById("optCompareBtn").addEventListener("click", () => openCompare(optCompareBefore, optCompareAfter));

applyLang(savedLang);
