// XsPDF v1.2.2 — Main Application Controller (100% Offline, MV3 CSP-safe)
import * as pdfjsLib from "./vendor/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "./vendor/pdf.worker.min.mjs";

const { PdfStreamWriter } = window.CrispPdfWriter;
const { optimizePdfDirect } = window.XsPdfOptimizer;
const { optimizePdfTurbo } = window.XsPdfTurbo || {};
const IT = window.CrispImageTools;
const { PDFDocument } = window.PDFLib;

/* ================= i18n ================= */
const I18N = {
  en: {
    tagline: "Convert to crisp PDF, compress large files, deskew & flatten — 100% offline",
    offlineBadge: "Zero Uploads · Offline",
    tabConvert: "📄 Make them PDF",
    tabOptimize: "✨ Compress, Deskew & Flatten",
    switchToCompressHint: "Need to shrink an existing PDF? Switch to the next tab:",
    switchToCompressBtn: "Compress, Deskew & Flatten →",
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
    starShort: "Star",
    donateShort: "Donate",
    starCta: "Star on GitHub",
    donateCta: "Donate",
    donateFooter: "☕ Buy me a coffee / Cake QR",
    donateTitle: "☕ Support XsPDF",
    donateSub: "XsPDF is free forever with zero ads or tracking. If it saved you time or megabytes, you can buy me a coffee or give the repo a star!",
    cakeScanHint: "Scan with banking app",
    saveAsLabel: "File name",
    quickShareLabel: "Save & Share",
    supportLabel: "Free Forever · MIT",
    saveDrive: "Save to Drive",
    sendGmail: "Gmail",
    quickShareHint: "Downloads once (never duplicates) & opens Drive/Gmail beside you to drop or attach.",
    starHint: "Saved you MBs? A quick ★ helps others find XsPDF.",
    estLabel: "Est. output",
    estInlineLabel: "Estimated size",
    cachedTag: "· Cached in RAM — instant re-run",
    rerunQuick: "↻ Apply & Re-run",
  },
  vi: {
    tagline: "Tạo PDF nét nhẹ, nén file lớn, cân thẳng & làm phẳng — 100% offline",
    offlineBadge: "Không Upload · Offline",
    tabConvert: "📄 Biến nó thành PDF",
    tabOptimize: "✨ Nén PDF, Cân thẳng & Làm phẳng",
    switchToCompressHint: "Cần nén giảm file PDF có sẵn? Đổi qua tab kế bên:",
    switchToCompressBtn: "Nén PDF, Cân thẳng & Làm phẳng →",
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
    starShort: "Star",
    donateShort: "Ủng hộ",
    starCta: "Star GitHub",
    donateCta: "Ủng hộ",
    donateFooter: "☕ Mời ly cafe / Cake QR",
    donateTitle: "☕ Ủng hộ XsPDF",
    donateSub: "XsPDF miễn phí trọn đời, không quảng cáo hay theo dõi. Nếu công cụ giúp sếp tiết kiệm thời gian & dung lượng, hãy tặng 1 star GitHub hoặc mời ly cafe nhé!",
    cakeScanHint: "Quét bằng app ngân hàng",
    saveAsLabel: "Tên file",
    quickShareLabel: "Lưu & Chia sẻ",
    supportLabel: "Miễn phí · MIT",
    saveDrive: "Lưu Drive",
    sendGmail: "Gmail",
    quickShareHint: "Tải đúng 1 lần (không tải trùng) & mở sẵn Drive/Gmail bên cạnh để kéo thả/đính kèm.",
    starHint: "Thấy hữu ích? Tặng 1 ★ giúp nhiều người biết đến XsPDF.",
    estLabel: "Ước tính sau nén",
    estInlineLabel: "Dung lượng ước tính",
    cachedTag: "· Đã giữ sẵn trong RAM — chạy lại siêu nhanh",
    rerunQuick: "↻ Áp dụng & Chạy lại",
  },
};

function applyLang(lang) {
  const dict = I18N[lang] || I18N.en;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  const langBtn = document.getElementById("langBtn");
  if (langBtn) {
    const cur = lang === "vi" ? "VI" : "EN";
    const alt = lang === "vi" ? "EN" : "VI";
    const cEl = langBtn.querySelector(".lang-code");
    const aEl = langBtn.querySelector(".lang-alt");
    if (cEl) cEl.textContent = cur;
    if (aEl) aEl.textContent = alt;
  }
  localStorage.setItem("xspdf_lang", lang);
  updateConvCount();
  if (typeof closeInfoPopover === "function") closeInfoPopover();
}

/* ================= Clickable (i) Info Popovers ================= */
const INFO_TIPS = {
  en: {
    convPreset: {
      title: "Compression preset",
      body: "Choose how tightly images are packed: Lossless Safe keeps max detail; Smart Crisp (recommended) gives sharp text & small files; Compact shrinks most for email/web; B&W Scan turns photos into clean white-paper documents.",
    },
    convPaper: {
      title: "Paper size",
      body: "Fit to content wraps each page tightly around the original image dimensions. A4, Letter, or Legal places every item onto a standard printable page size.",
    },
    convOrient: {
      title: "Orientation",
      body: "Auto picks portrait or landscape per item based on its shape. Force Portrait or Landscape to keep every page in the same orientation.",
    },
    convMargin: {
      title: "Margin",
      body: "Adds clean white border padding around content on A4/Letter/Legal pages. Pick None for edge-to-edge full-bleed layouts.",
    },
    convFilename: {
      title: "Output name",
      body: "Default filename for the exported PDF. You can also rename it directly in the result card before downloading or sharing.",
    },
    optMode: {
      title: "Processing mode",
      body: "Lossless Structural Cleanup tidies PDF objects without touching images or vector text. Smart Crisp Direct (recommended) deduplicates & re-encodes only oversized images while keeping 100% selectable vector text. Scan Fix re-renders pages to straighten & brighten tilted scans.",
    },
    optDpi: {
      title: "Target clarity (DPI)",
      body: "Sets max image resolution per inch. 120 DPI is smallest for screen reading; 150 DPI is balanced; 200 DPI (best default) looks razor-sharp even zoomed in; 300 DPI is ideal for high-end printing.",
    },
    optQuality: {
      title: "Image Quality (55%–96%)",
      body: "Controls JPEG compression level for images inside the PDF — NOT vector text (text always stays 100% sharp in Lossless & Smart Crisp modes). 85%–96% looks virtually identical to the original while saving huge space; 70%–84% shrinks more for uploads. At ≥78%, already-compact JPEGs (e.g. covers) are skipped untouched.",
    },
    deskew: {
      title: "Auto-Deskew",
      body: "Detects the dominant text angle on tilted document photos/scans and rotates them back to level automatically.",
    },
    flatten: {
      title: "Flatten & remove shadows",
      body: "Evens out uneven gray lighting, camera shadows, and paper creases so backgrounds look clean and bright white.",
    },
    gray: {
      title: "Clean grayscale",
      body: "Converts images to clean grayscale tones. Great for black-and-white textbooks or text-only scans to cut extra megabytes.",
    },
    stripMeta: {
      title: "Strip hidden metadata",
      body: "Removes embedded author, software, creator, and edit-history tags for cleaner privacy before sharing.",
    },
    estimate: {
      title: "Estimated output size",
      body: "Instant 0ms conservative estimate based on your file size, DPI, and quality settings. Actual compressed size is often even smaller after exact duplicate-image merging.",
    },
    quickShare: {
      title: "Save to Drive & Gmail (Zero-Upload Safe)",
      body: "Because XsPDF runs 100% offline with zero permissions or OAuth, browsers block apps from silently writing to Drive or auto-attaching local files into Gmail. XsPDF downloads your PDF only ONCE (no duplicates on repeat clicks) and opens Drive or Gmail beside you ready to drag, drop, or attach.",
    },
  },
  vi: {
    convPreset: {
      title: "Chế độ nén",
      body: "Chọn mức nén ảnh: Gốc an toàn giữ độ nét tối đa; Nét & Nhẹ (khuyên dùng) cân bằng chữ nét và file gọn; Siêu nhẹ tối ưu gửi email/web; Scan Trắng Đen làm sạch nền giấy như máy scan.",
    },
    convPaper: {
      title: "Khổ giấy",
      body: "Vừa nội dung sẽ tự ôm sát kích thước từng ảnh gốc. A4, Letter hoặc Legal sẽ đặt nội dung lên khổ giấy chuẩn để dễ in ấn.",
    },
    convOrient: {
      title: "Chiều giấy",
      body: "Tự động sẽ chọn Dọc hoặc Ngang theo từng trang ảnh. Chọn Dọc hoặc Ngang nếu sếp muốn toàn bộ file đồng nhất một chiều.",
    },
    convMargin: {
      title: "Lề trang",
      body: "Tạo khoảng viền trắng xung quanh nội dung trên khổ A4/Letter/Legal. Chọn Không lề nếu muốn tràn sát mép.",
    },
    convFilename: {
      title: "Tên file xuất",
      body: "Tên mặc định khi lưu PDF. Sếp vẫn có thể sửa lại trực tiếp ở khung kết quả trước khi tải hoặc chia sẻ.",
    },
    optMode: {
      title: "Cách xử lý",
      body: "Lossless gọn cấu trúc chỉ dọn rác bên trong PDF, không đụng ảnh hay chữ. Nén nét thông minh (khuyên dùng) gộp ảnh trùng & nén ảnh nặng nhưng giữ 100% chữ vector bôi đen được. Sửa bản scan sẽ dựng lại trang để cân thẳng & làm sáng nền.",
    },
    optDpi: {
      title: "Độ nét (DPI)",
      body: "Giới hạn độ phân giải ảnh trong trang: 120 DPI nhỏ nhất để xem màn hình; 150 DPI cân bằng; 200 DPI (mặc định tối ưu) rất nét kể cả khi zoom; 300 DPI dành cho in ấn chất lượng cao.",
    },
    optQuality: {
      title: "Chất lượng ảnh (55%–96%)",
      body: "Điều chỉnh mức nén JPEG của các hình ảnh bên trong PDF — KHÔNG làm mờ chữ vector (chữ vẫn nét 100% ở chế độ Lossless & Nén nét thông minh). Mức 85%–96% mắt thường gần như không phân biệt được với bản gốc nhưng nhẹ hơn rất nhiều; mức 70%–84% giảm mạnh hơn để gửi web/email. Từ 78% trở lên, ảnh đã nén sẵn (như trang bìa) sẽ được giữ nguyên.",
    },
    deskew: {
      title: "Tự cân thẳng (Deskew)",
      body: "Tự phát hiện góc nghiêng của trang chụp/scan tài liệu và xoay thẳng lại cho ngay ngắn.",
    },
    flatten: {
      title: "Làm phẳng & khử bóng xám",
      body: "Cân bằng ánh sáng lệch, khử bóng râm điện thoại và nếp gấp để nền giấy trắng sạch rõ chữ.",
    },
    gray: {
      title: "Chuyển xám sạch",
      body: "Chuyển hình ảnh sang tông xám sạch, giúp giảm thêm dung lượng rất tốt cho sách/tài liệu scan chỉ có chữ.",
    },
    stripMeta: {
      title: "Xóa metadata ẩn",
      body: "Gỡ bỏ thông tin tác giả, phần mềm tạo file và dấu vết chỉnh sửa ẩn bên trong PDF để đảm bảo riêng tư khi chia sẻ.",
    },
    estimate: {
      title: "Dung lượng ước tính",
      body: "Số ước tính an toàn tức thì (0ms) dựa trên dung lượng gốc, DPI và mức Quality. Kết quả thực tế thường còn nhỏ hơn nữa sau khi gộp các ảnh trùng lặp.",
    },
    quickShare: {
      title: "Lưu Drive & Gmail (An toàn 100% offline)",
      body: "Vì XsPDF chạy hoàn toàn trên máy (không xin quyền truy cập / không OAuth), trình duyệt chặn web & tiện ích tự đẩy file vào Drive hay tự đính kèm vào Gmail. XsPDF chỉ tải file PDF ĐÚNG 1 LẦN (không tải trùng khi bấm nhiều nút) và mở Drive/Gmail ngay bên cạnh để sếp kéo thả hoặc bấm kẹp giấy.",
    },
  },
};

let activeInfoBtn = null;
function closeInfoPopover() {
  const pop = document.getElementById("infoPopover");
  if (!pop) return;
  pop.hidden = true;
  if (activeInfoBtn) {
    activeInfoBtn.setAttribute("aria-expanded", "false");
    activeInfoBtn.classList.remove("open");
    activeInfoBtn = null;
  }
}

function openInfoPopover(btn) {
  const pop = document.getElementById("infoPopover");
  const titleEl = document.getElementById("infoPopoverTitle");
  const bodyEl = document.getElementById("infoPopoverBody");
  if (!pop || !titleEl || !bodyEl) return;

  if (activeInfoBtn === btn && !pop.hidden) {
    closeInfoPopover();
    return;
  }
  closeInfoPopover();

  const key = btn.getAttribute("data-info");
  const lang = document.documentElement.lang === "vi" ? "vi" : "en";
  const tip = (INFO_TIPS[lang] && INFO_TIPS[lang][key]) || (INFO_TIPS.en && INFO_TIPS.en[key]);
  if (!tip) return;

  titleEl.textContent = tip.title;
  bodyEl.textContent = tip.body;
  pop.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  btn.classList.add("open");
  activeInfoBtn = btn;

  const rect = btn.getBoundingClientRect();
  const popRect = pop.getBoundingClientRect();
  const pad = 10;
  let left = rect.left + rect.width / 2 - popRect.width / 2;
  left = Math.max(pad, Math.min(window.innerWidth - popRect.width - pad, left));
  let top = rect.bottom + 8;
  if (top + popRect.height + pad > window.innerHeight) {
    top = Math.max(pad, rect.top - popRect.height - 8);
  }
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest(".info-btn");
  if (btn) {
    e.preventDefault();
    e.stopPropagation();
    openInfoPopover(btn);
    return;
  }
  const pop = document.getElementById("infoPopover");
  if (pop && !pop.hidden && !pop.contains(e.target)) {
    closeInfoPopover();
  }
});
document.getElementById("infoPopoverClose")?.addEventListener("click", closeInfoPopover);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeInfoPopover();
});
window.addEventListener("resize", closeInfoPopover);
window.addEventListener("scroll", closeInfoPopover, true);

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 2)} ${units[i]}`;
}

function ensurePdfName(raw, fallback = "Output-XsPDF.pdf") {
  const clean = (raw || "").trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  if (!clean) return fallback;
  return /\.pdf$/i.test(clean) ? clean : clean + ".pdf";
}

function defaultXsPdfName(origName) {
  const base = (origName || "Document").replace(/\.pdf$/i, "");
  return /-XsPDF$/i.test(base) ? `${base}.pdf` : `${base}-XsPDF.pdf`;
}

function triggerDownload(blob, filename) {
  const safeName = ensurePdfName(filename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return safeName;
}

function fmtDurShort(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

async function copyTextQuiet(txt) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(txt);
    }
  } catch (_) {}
}

function setCloudButtonsEnabled(prefix, on) {
  const d = document.getElementById(prefix + "DriveBtn");
  const g = document.getElementById(prefix + "GmailBtn");
  if (d) d.disabled = !on;
  if (g) g.disabled = !on;
}

const savedBlobKeys = new Set();
function makeSavedKey(blob, safeName) {
  return `${safeName}|${blob ? blob.size : 0}`;
}

function downloadOnceIfNeeded(blob, rawName) {
  const safeName = ensurePdfName(rawName);
  const key = makeSavedKey(blob, safeName);
  if (savedBlobKeys.has(key)) {
    return { saved: safeName, alreadySaved: true };
  }
  triggerDownload(blob, safeName);
  savedBlobKeys.add(key);
  return { saved: safeName, alreadySaved: false };
}

function openSideBySide(url) {
  try {
    const sw = (window.screen && window.screen.availWidth) || 1440;
    const sh = (window.screen && window.screen.availHeight) || 900;
    const w = Math.max(520, Math.round(sw * 0.5));
    const h = Math.max(600, Math.round(sh * 0.92));
    const left = Math.max(0, sw - w);
    const win = window.open(url, "_blank", `noopener,noreferrer,popup=yes,width=${w},height=${h},left=${left},top=24`);
    if (win) return;
  } catch (_) {}
  window.open(url, "_blank", "noopener,noreferrer");
}

async function shareViaDrive(blob, rawName) {
  if (!blob) return;
  const { saved, alreadySaved } = downloadOnceIfNeeded(blob, rawName);
  await copyTextQuiet(saved);
  const isVi = document.documentElement.lang === "vi";
  showToast(
    alreadySaved
      ? (isVi
          ? `File "${saved}" đã có sẵn trong Downloads (không tải trùng) — kéo thả vào Drive bên cạnh!`
          : `"${saved}" is already downloaded (no duplicate) — drag it into Drive!`)
      : (isVi
          ? `Đã tải "${saved}" — chỉ cần kéo thả vào Google Drive vừa mở!`
          : `Saved "${saved}" once — drag it right into Google Drive!`)
  );
  openSideBySide("https://drive.google.com/drive/my-drive");
}

function shareViaGmail(blob, rawName, origBytes, newBytes) {
  if (!blob) return;
  const { saved, alreadySaved } = downloadOnceIfNeeded(blob, rawName);
  const isVi = document.documentElement.lang === "vi";
  const savedPct = origBytes > 0 ? Math.round((1 - newBytes / origBytes) * 100) : 0;
  const su = encodeURIComponent(saved.replace(/\.pdf$/i, ""));
  const body = encodeURIComponent(
    isVi
      ? `Gửi file PDF: ${saved}\nDung lượng: ${fmtBytes(origBytes)} → ${fmtBytes(newBytes)} (-${savedPct}% bằng XsPDF)`
      : `Attached PDF: ${saved}\nSize: ${fmtBytes(origBytes)} → ${fmtBytes(newBytes)} (-${savedPct}% via XsPDF)`
  );
  showToast(
    alreadySaved
      ? (isVi
          ? `File "${saved}" đã có sẵn trong Downloads (không tải trùng) — bấm kẹp giấy trong Gmail!`
          : `"${saved}" is already downloaded (no duplicate) — click the paperclip in Gmail!`)
      : (isVi
          ? `Đã tải "${saved}" — bấm kẹp giấy trong Gmail để đính kèm!`
          : `Saved "${saved}" once — click the paperclip in Gmail to attach!`)
  );
  openSideBySide(`https://mail.google.com/mail/?view=cm&fs=1&su=${su}&body=${body}`);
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
const langBtn = document.getElementById("langBtn");
const savedLang = localStorage.getItem("xspdf_lang") || localStorage.getItem("crisppdf_lang") || "en";
if (langBtn) {
  langBtn.addEventListener("click", () => {
    const next = document.documentElement.lang === "vi" ? "en" : "vi";
    applyLang(next);
  });
}
document.getElementById("jumpToOptimizeBtn")?.addEventListener("click", () => {
  const tab = document.querySelector('.tab[data-tab="optimize"]');
  if (tab) tab.click();
});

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

/* ================= Donate Modal (Ko-fi + Cake QR) ================= */
const donateModal = document.getElementById("donateModal");
const openDonateModal = () => donateModal && donateModal.classList.add("open");
const closeDonateModal = () => donateModal && donateModal.classList.remove("open");
document.getElementById("openDonateBtn")?.addEventListener("click", openDonateModal);
document.querySelectorAll("[data-open-donate]").forEach((el) => el.addEventListener("click", openDonateModal));
document.getElementById("donateClose")?.addEventListener("click", closeDonateModal);
donateModal?.addEventListener("click", (e) => { if (e.target === donateModal) closeDonateModal(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    cmpModal.classList.remove("open");
    closeDonateModal();
  }
});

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
let convLastOrigBytes = 0;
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
  convLastOrigBytes = 0;
  setCloudButtonsEnabled("conv", false);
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
      creator: "XsPDF v1.2.0",
      producer: "XsPDF Offline Engine",
    });

    const total = convItems.length;
    for (let i = 0; i < total; i++) {
      const item = convItems[i];
      const elapsedMs = performance.now() - t0;
      const isVi = document.documentElement.lang === "vi";
      const etaTail = i > 0
        ? (isVi
            ? ` · Đã chạy ${fmtDurShort(elapsedMs)} · Còn ~${fmtDurShort((elapsedMs / i) * (total - i))}`
            : ` · ${fmtDurShort(elapsedMs)} elapsed · ~${fmtDurShort((elapsedMs / i) * (total - i))} left`)
        : "";
      setProgress(
        "conv",
        (i / total) * 95,
        (isVi ? `Đang xử lý ${i + 1}/${total}: ` : `Processing ${i + 1}/${total}: `) + item.file.name + etaTail,
        "running"
      );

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

    convLastOrigBytes = origBytes;
    setProgress("conv", 100, `Done in ${dt}s`, "done");
    document.getElementById("convOrigSize").textContent = fmtBytes(origBytes);
    document.getElementById("convNewSize").textContent = fmtBytes(convOutputBlob.size);
    document.getElementById("convSaved").textContent = savedPct > 0 ? `-${savedPct}%` : savedPct < 0 ? `+${Math.abs(savedPct)}%` : "0%";
    document.getElementById("convSaveName").value = ensurePdfName(outName, "Output-XsPDF.pdf");
    document.getElementById("convCompareBtn").style.display = convCompareBefore && convCompareAfter ? "" : "none";
    document.getElementById("convResult").classList.add("show");
    setCloudButtonsEnabled("conv", true);
  } catch (err) {
    setProgress("conv", 0, "Error: " + (err && err.message ? err.message : err), "idle");
    setCloudButtonsEnabled("conv", false);
  } finally {
    runBtn.disabled = convItems.length === 0;
  }
});

document.getElementById("convDownloadBtn").addEventListener("click", () => {
  if (!convOutputBlob) return;
  const saveEl = document.getElementById("convSaveName");
  const name = ensurePdfName(saveEl.value || document.getElementById("convFilename").value, "Output-XsPDF.pdf");
  saveEl.value = name;
  triggerDownload(convOutputBlob, name);
  savedBlobKeys.add(makeSavedKey(convOutputBlob, name));
});
document.getElementById("convDriveBtn")?.addEventListener("click", () => {
  const name = ensurePdfName(document.getElementById("convSaveName").value, "Output-XsPDF.pdf");
  shareViaDrive(convOutputBlob, name);
});
document.getElementById("convGmailBtn")?.addEventListener("click", () => {
  const name = ensurePdfName(document.getElementById("convSaveName").value, "Output-XsPDF.pdf");
  shareViaGmail(convOutputBlob, name, convLastOrigBytes || convOutputBlob.size, convOutputBlob.size);
});
document.getElementById("convCompareBtn").addEventListener("click", () => openCompare(convCompareBefore, convCompareAfter));

/* ================= TAB 2: COMPRESS, DESKEW & FLATTEN PDF ================= */
let optFile = null;
let optCachedBuf = null; // keeps original PDF bytes in RAM for instant re-run (e.g. add Deskew/change DPI)
let optCachedFileKey = "";
let optOutputBlob = null;
let optCompareBefore = null;
let optCompareAfter = null;

function estimateOptSize(origBytes) {
  if (!origBytes || origBytes <= 0) return null;
  const mode = document.getElementById("optMode").value;
  const dpi = Number(document.getElementById("optDpi").value || 200);
  const quality = Number(document.getElementById("optQuality").value || 85) / 100;
  const doGray = document.getElementById("optGray").checked;
  const doFlatten = document.getElementById("optFlatten").checked;

  if (mode === "lossless" && !doGray && !doFlatten) {
    return Math.round(origBytes * 0.96);
  }
  const mb = origBytes / (1024 * 1024);
  // Conservative baseline intentionally slightly above real output (~10-25%) for a pleasant surprise
  const baseRatio = mb >= 150 ? 0.34 : mb >= 50 ? 0.46 : 0.62;
  const dpiRatio = Math.pow(dpi / 200, 1.35);
  const qualNorm = Math.max(0.05, Math.min(1, (quality - 0.50) / 0.46));
  const qualRatio = 0.48 + 0.62 * Math.pow(qualNorm, 1.25);
  const grayFactor = doGray ? 0.72 : 1.0;
  const scanFactor = mode === "scan" || doFlatten ? 1.04 : 1.0;
  const rawRatio = baseRatio * dpiRatio * qualRatio * grayFactor * scanFactor;
  const clamped = Math.max(0.14, Math.min(0.95, rawRatio));
  return Math.round(origBytes * clamped);
}

function updateOptEstimate() {
  const bar = document.getElementById("optEstBar");
  const inline = document.getElementById("optEstInline");
  if (!optFile) {
    if (bar) bar.style.display = "none";
    if (inline) inline.style.display = "none";
    return;
  }
  const est = estimateOptSize(optFile.size);
  if (est == null) return;
  const estPct = Math.max(0, Math.round((1 - est / optFile.size) * 100));
  const estStr = `~${fmtBytes(est)}`;
  const isVi = document.documentElement.lang === "vi";
  if (bar) {
    bar.style.display = "flex";
    document.getElementById("optEstSize").textContent = estStr;
    document.getElementById("optEstSaved").textContent =
      estPct > 0 ? (isVi ? `(-${estPct}% ước tính)` : `(~-${estPct}%)`) : "";
    const tag = document.getElementById("optCachedTag");
    if (tag) tag.style.display = optCachedBuf ? "inline" : "none";
  }
  if (inline) {
    inline.style.display = "flex";
    document.getElementById("optEstInlineVal").textContent = `${estStr}${estPct > 0 ? ` (-${estPct}%)` : ""}`;
  }
}

function setOptModeUI() {
  const mode = document.getElementById("optMode").value;
  const isLossless = mode === "lossless";
  document.getElementById("optDpiRow").style.opacity = isLossless ? ".45" : "1";
  document.getElementById("optDpiRow").style.pointerEvents = isLossless ? "none" : "auto";
  if (mode === "scan") {
    document.getElementById("optDeskew").checked = true;
    document.getElementById("optFlatten").checked = true;
  }
  updateOptEstimate();
}
document.getElementById("optMode").addEventListener("change", setOptModeUI);
document.getElementById("optDpi").addEventListener("change", updateOptEstimate);
document.getElementById("optGray").addEventListener("change", updateOptEstimate);
document.getElementById("optFlatten").addEventListener("change", updateOptEstimate);
document.getElementById("optQuality").addEventListener("input", (e) => {
  document.getElementById("optQualVal").textContent = e.target.value + "%";
  updateOptEstimate();
});
setOptModeUI();

function loadOptFile(files) {
  const file = files && files[0];
  if (!file) return;
  const key = `${file.name}|${file.size}|${file.lastModified}`;
  if (key !== optCachedFileKey) {
    optCachedBuf = null;
    optCachedFileKey = key;
  }
  optFile = file;
  optOutputBlob = null;
  document.getElementById("optResult").classList.remove("show");
  document.getElementById("optFileInfo").style.display = "block";
  document.getElementById("optFileName").textContent = file.name;
  document.getElementById("optFileMeta").textContent = fmtBytes(file.size);
  document.getElementById("optLargeNotice").style.display = file.size > 40 * 1024 * 1024 ? "block" : "none";
  document.getElementById("optSaveName").value = defaultXsPdfName(file.name);
  document.getElementById("optRunBtn").disabled = false;
  setCloudButtonsEnabled("opt", false);
  updateOptEstimate();
}

bindDropzone(document.getElementById("optDrop"), document.getElementById("optFileInput"), loadOptFile);
document.getElementById("optRemoveBtn").addEventListener("click", () => {
  optFile = null;
  optCachedBuf = null;
  optCachedFileKey = "";
  optOutputBlob = null;
  document.getElementById("optFileInfo").style.display = "none";
  document.getElementById("optLargeNotice").style.display = "none";
  document.getElementById("optResult").classList.remove("show");
  document.getElementById("optRunBtn").disabled = true;
  setCloudButtonsEnabled("opt", false);
  updateOptEstimate();
});

document.getElementById("optRunBtn").addEventListener("click", async () => {
  if (!optFile) return;
  const runBtn = document.getElementById("optRunBtn");
  runBtn.disabled = true;
  setCloudButtonsEnabled("opt", false);
  document.getElementById("optResult").classList.remove("show");

  const t0 = performance.now();
  const isVi = document.documentElement.lang === "vi";
  const mode = document.getElementById("optMode").value;
  const dpi = Number(document.getElementById("optDpi").value || 200);
  const quality = Number(document.getElementById("optQuality").value || 85) / 100;
  const doDeskew = document.getElementById("optDeskew").checked;
  const doFlatten = document.getElementById("optFlatten").checked;
  const doGray = document.getElementById("optGray").checked;
  const stripMeta = document.getElementById("optStripMeta").checked;

  if (optCompareBefore) URL.revokeObjectURL(optCompareBefore);
  if (optCompareAfter) URL.revokeObjectURL(optCompareAfter);
  optCompareBefore = null;
  optCompareAfter = null;

  try {
    let wasCached = Boolean(optCachedBuf);
    if (!optCachedBuf) {
      optCachedBuf = await optFile.arrayBuffer();
      optCachedFileKey = `${optFile.name}|${optFile.size}|${optFile.lastModified}`;
      updateOptEstimate();
    }
    const rawBuf = optCachedBuf;
    let deskewCount = 0;

    if (mode === "lossless" && !doDeskew && !doFlatten && !doGray) {
      setProgress("opt", 25, isVi ? "Đang tối ưu cấu trúc PDF (giữ 100% vector)…" : "Optimizing PDF structure (100% vector lossless)…", "running");
      const srcDoc = await PDFDocument.load(rawBuf, { ignoreEncryption: true });
      if (stripMeta) {
        srcDoc.setTitle("");
        srcDoc.setAuthor("");
        srcDoc.setSubject("");
        srcDoc.setKeywords([]);
        srcDoc.setCreator("XsPDF v1.2.2");
        srcDoc.setProducer("XsPDF v1.2.2");
      }
      setProgress("opt", 75, isVi ? "Đang đóng gói lại luồng đối tượng…" : "Re-packing object streams…", "running");
      const outBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });
      optOutputBlob = new Blob([outBytes], { type: "application/pdf" });
      const estSaved = optFile.size > 0 ? Math.round((1 - optOutputBlob.size / optFile.size) * 100) : 0;
      const hint = estSaved < 5
        ? (isVi
            ? " · PDF chủ yếu là ảnh nén sẵn, hãy chọn Nén nét thông minh để giảm 40–65%."
            : " · Mostly pre-compressed images — switch to Smart Crisp Direct to save 40–65%.")
        : "";
      document.getElementById("optDetailNote").textContent =
        `Lossless cleanup complete · ${srcDoc.getPageCount()} pages · 100% vector & pixels untouched${hint}`;
      document.getElementById("optCompareBtn").style.display = "none";
    } else if (mode === "smart" && !doDeskew && !doFlatten && (optimizePdfTurbo || optimizePdfDirect)) {
      const optOpts = {
        targetDpi: dpi,
        quality,
        maxFallbackDim: Math.max(1600, Math.round(dpi * 11)),
        grayscale: doGray,
        stripMeta,
        appLabel: "XsPDF v1.2.2",
        lang: isVi ? "vi" : "en",
      };
      const progCb = (pct, msg) => setProgress("opt", pct, msg, "running");
      let res = null;
      if (optimizePdfTurbo) {
        try {
          res = await optimizePdfTurbo(rawBuf, optOpts, progCb);
        } catch (_) {
          res = null;
        }
      }
      if (!res && optimizePdfDirect) {
        res = await optimizePdfDirect(rawBuf, optOpts, progCb);
      }
      optOutputBlob = res.blob;
      if (res.compareBeforeBlob) optCompareBefore = URL.createObjectURL(res.compareBeforeBlob);
      if (res.compareAfterBlob) optCompareAfter = URL.createObjectURL(res.compareAfterBlob);
      const dimPart = res.sampleDim ? ` · ${res.sampleDim}` : "";
      const dedupPart = res.dedupCount > 0
        ? (isVi
            ? ` · gộp ${res.dedupCount} ảnh trùng (-${fmtBytes(res.dedupSavedBytes)})`
            : ` · ${res.dedupCount} dupes merged (-${fmtBytes(res.dedupSavedBytes)})`)
        : "";
      document.getElementById("optDetailNote").textContent =
        `${res.pageCount} pages · Direct XObject (${res.replacedCount}/${res.imageCount} images${dedupPart}${dimPart}) · ${dpi} DPI · ${Math.round(quality * 100)}% · vector text preserved` +
        (doGray ? " · grayscale" : "") +
        (wasCached ? (isVi ? " · chạy lại từ RAM" : " · instant RAM re-run") : "");
      document.getElementById("optCompareBtn").style.display = optCompareBefore && optCompareAfter ? "" : "none";
    } else {
      setProgress("opt", 5, isVi ? "Đang mở luồng PDF…" : "Opening PDF stream…", "running");
      // Copy buffer before handing to pdf.js worker so optCachedBuf stays usable for instant re-runs
      const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(rawBuf.slice(0)) }).promise;
      const numPages = pdfDoc.numPages;
      const writer = new PdfStreamWriter({
        title: stripMeta ? "" : optFile.name.replace(/\.pdf$/i, ""),
        creator: "XsPDF v1.2.2",
        producer: "XsPDF Offline Engine",
      });

      const scale = dpi / 72;
      const scanStart = performance.now();
      for (let p = 1; p <= numPages; p++) {
        const elapsedMs = performance.now() - scanStart;
        const etaTail = p > 1
          ? (isVi
              ? ` · Đã chạy ${fmtDurShort(elapsedMs)} · Còn ~${fmtDurShort((elapsedMs / (p - 1)) * (numPages - p + 1))}`
              : ` · ${fmtDurShort(elapsedMs)} elapsed · ~${fmtDurShort((elapsedMs / (p - 1)) * (numPages - p + 1))} left`)
          : "";
        setProgress(
          "opt",
          ((p - 1) / numPages) * 95,
          (isVi ? `Đang tối ưu trang ${p}/${numPages}` : `Optimizing page ${p}/${numPages}`) + etaTail,
          "running"
        );
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale });
        let canvas = IT.createCanvas(vp.width, vp.height);
        const ctx = canvas.getContext("2d", { alpha: false });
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
      setProgress("opt", 98, isVi ? "Đang hoàn tất PDF…" : "Finalizing optimized PDF…", "running");
      optOutputBlob = writer.finish();
      document.getElementById("optDetailNote").textContent =
        `${numPages} pages · ${dpi} DPI · ${Math.round(quality * 100)}% quality` +
        (doDeskew ? ` · ${deskewCount} straightened` : "") +
        (doFlatten ? " · lighting flattened" : "");
      document.getElementById("optCompareBtn").style.display = optCompareBefore && optCompareAfter ? "" : "none";
    }

    const dt = ((performance.now() - t0) / 1000).toFixed(2);
    const savedPct = optFile.size > 0 ? Math.round((1 - optOutputBlob.size / optFile.size) * 100) : 0;
    setProgress("opt", 100, (isVi ? `Hoàn tất trong ${dt}s` : `Done in ${dt}s`), "done");
    document.getElementById("optOrigSize").textContent = fmtBytes(optFile.size);
    document.getElementById("optNewSize").textContent = fmtBytes(optOutputBlob.size);
    document.getElementById("optSaved").textContent = savedPct > 0 ? `-${savedPct}%` : savedPct < 0 ? `+${Math.abs(savedPct)}%` : "0%";
    document.getElementById("optSaveName").value = defaultXsPdfName(optFile.name);
    document.getElementById("optResult").classList.add("show");
    setCloudButtonsEnabled("opt", true);
  } catch (err) {
    setProgress("opt", 0, "Error: " + (err && err.message ? err.message : err), "idle");
    setCloudButtonsEnabled("opt", false);
  } finally {
    runBtn.disabled = !optFile;
  }
});

document.getElementById("optDownloadBtn").addEventListener("click", () => {
  if (!optOutputBlob || !optFile) return;
  const saveEl = document.getElementById("optSaveName");
  const name = ensurePdfName(saveEl.value, defaultXsPdfName(optFile.name));
  saveEl.value = name;
  triggerDownload(optOutputBlob, name);
  savedBlobKeys.add(makeSavedKey(optOutputBlob, name));
});
document.getElementById("optDriveBtn")?.addEventListener("click", () => {
  if (!optOutputBlob || !optFile) return;
  const saveEl = document.getElementById("optSaveName");
  const name = ensurePdfName(saveEl.value, defaultXsPdfName(optFile.name));
  saveEl.value = name;
  shareViaDrive(optOutputBlob, name);
});
document.getElementById("optGmailBtn")?.addEventListener("click", () => {
  if (!optOutputBlob || !optFile) return;
  const saveEl = document.getElementById("optSaveName");
  const name = ensurePdfName(saveEl.value, defaultXsPdfName(optFile.name));
  saveEl.value = name;
  shareViaGmail(optOutputBlob, name, optFile.size, optOutputBlob.size);
});
document.getElementById("optCompareBtn").addEventListener("click", () => openCompare(optCompareBefore, optCompareAfter));
document.getElementById("optRerunBtn")?.addEventListener("click", () => {
  if (!optFile) return;
  document.getElementById("optRunBtn").click();
});

applyLang(savedLang);
