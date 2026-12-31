<div align="center">
  <img src="assets/icon128.png" width="92" alt="XsPDF" />
  <h1>XsPDF</h1>
  <p><strong>Free Forever · Open Source · 100% Offline PDF Toolkit for Everyone</strong></p>
  <p>Convert images, notes, Markdown, HTML &amp; PDFs into crisp, compact PDFs — shrink heavy files fast while preserving vector text, straighten tilted scans, and brighten shadowy pages right inside your browser. No uploads. No accounts. No paywalls.</p>

  <p>
    <a href="https://github.com/HugoNguyenAn/CrispPDF"><img src="https://img.shields.io/badge/GitHub-XsPDF%20Home-2563eb?style=for-the-badge" alt="GitHub Home" /></a>
    <a href="https://github.com/HugoNguyenAn/CrispPDF/releases/latest"><img src="https://img.shields.io/badge/Release-v1.3.0-0891b2?style=for-the-badge" alt="Release v1.3.0" /></a>
    <img src="https://img.shields.io/badge/License-MIT%20(Free%20Forever)-15803d?style=for-the-badge" alt="MIT License" />
    <img src="https://img.shields.io/badge/Privacy-100%25%20Offline-0f766e?style=for-the-badge" alt="100% Offline" />
  </p>

  <p>
    <a href="https://github.com/HugoNguyenAn/CrispPDF"><strong>🏠 Repository Home</strong></a> ·
    <a href="https://github.com/HugoNguyenAn/CrispPDF/releases/latest"><strong>⬇ Download v1.3.0</strong></a> ·
    <a href="GUIDE.md"><strong>📖 How to Use (EN)</strong></a> ·
    <a href="GUIDE.vi.md"><strong>📖 HDSD (VI)</strong></a> ·
    <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
  </p>
</div>

---

## 💙 Free Forever. Truly Open Source.

**XsPDF** is built for everyday people — students turning lecture photos into clean PDFs, office teams shrinking contracts before emailing, teachers organizing handouts, and anyone who doesn't want to upload personal documents to a random website just to compress a file.

- **Free forever** — no subscriptions, no "3 files per day" limit, no watermarks, no locked features.
- **Open source (MIT License)** — the full Chrome extension code is right here in [`extension/`](extension/) so anyone can inspect it, verify there is zero tracking, and learn from or improve it.
- **100% offline & private** — everything runs locally on your own computer. Even if you turn off Wi-Fi, XsPDF keeps working.

---

## ✨ What You Can Do With XsPDF

### 1. Turn Anything Into a Crisp, Compact PDF
- Drop **100+ photos** (JPG, PNG, WebP, BMP, GIF, SVG), **plain text**, **Markdown**, **HTML**, or **existing PDFs** into one queue.
- Reorder pages, rotate sideways photos (`↻`), pick paper size (**Fit to content**, **A4**, **Letter**, **Legal**), orientation (**Auto / Portrait / Landscape**), and margins.
- Choose a compression preset so your PDF comes out **small and sharp** on the very first try:
  - **Lossless Safe** — maximum clarity for important documents and printouts.
  - **Smart Crisp** *(recommended)* — crisp, readable text and photos with much smaller file sizes.
  - **Compact** — smallest file size for email attachments and strict upload portals.
  - **B&W Scan** — clean black-and-white document look with bright white backgrounds.

### 2. Compress, Straighten & Brighten Existing PDFs
- **Lossless Structural Cleanup** — trims hidden bloat and metadata while keeping **100% original vector text** razor-sharp and searchable.
- **Turbo Smart Crisp Direct *(v1.3.0)*** — zero-copy binary `xref` engine + **dynamic multi-core Web Worker pool (scales up to 28 threads, LPT largest-first scheduling & reused `OffscreenCanvas`)** compresses a **664.6 MiB PDF down to 153.22 MiB (-77%) in just 12.93s** *(12.3× faster than v1.2.0, 18% faster than v1.2.2)*, with **exact Image XObject deduplication**, **pixel-weighted ETA**, **0ms estimated file size**, **inline `(i)` help popovers**, **instant RAM re-run**, and **automatic `pdf-lib` fallback** for encrypted/compressed-xref PDFs, keeping **100% vector text, links & bookmarks intact**. Beats desktop PDF24 (`162.1 MB`) by **~9 MB**.
- **Folder Drop & Smart Natural Sort *(v1.3.0)*** — drag entire folders (including subfolders) or click **`+ Folder`**; files are auto-sorted naturally (`page_1, page_2, …, page_10`) with system junk filtered out. Pure zero-permission offline UI (no OAuth, no cloud shortcut clutter).
- **Scan Fix (Deskew + Flatten + Compress)** — automatically straightens tilted pages (**Auto-Deskew**) and removes gray shadows, curved-page darkening, and yellow desk lighting (**Flatten & Remove Shadows**).
- **Large-PDF Friendly** — processes pages one at a time so your browser stays responsive and doesn't hog memory.

**Verified real-world benchmark** (44-page medical slide deck, `4000×2250` images, Chromium offline):
| Mode | Output size | Saved | Time |
| :--- | :---: | :---: | :---: |
| Original PDF | `21.43 MB` | — | — |
| **Smart Crisp Direct (200 DPI · 82% · default)** | **`10.22 MB`** | **`-52%`** | **`8.05s`** |
| Smart Crisp Direct (150 DPI · 82%) | `6.79 MB` | `-68%` | `6.72s` |

### 3. Check Quality Before You Save
- **Before / After Comparison Slider** — drag left and right inside the extension to verify clarity before downloading.
- **Clear Size Summary** — instantly see Original size → New size → `% Saved`.
- **Comfortable Design** — Light / Dark / Auto theme, optional seasonal themes (**Minimal**, **Tết 2027**, **Noel**), and instant **English / Vietnamese** language switching.

---

## 🆚 XsPDF vs. Typical Free PDF Websites

| What matters to you | XsPDF | Typical Online PDF Sites |
| :--- | :---: | :---: |
| **Price & limits** | ✅ Free forever, unlimited | ❌ Daily caps, paywalls, watermarks |
| **Your privacy** | ✅ 0 bytes uploaded (works offline) | ❌ Files sent to external servers |
| **Account required** | ✅ No sign-up ever | ❌ Often required to download |
| **Tilt fix (Auto-Deskew)** | ✅ Built-in | ❌ Separate paid feature |
| **Shadow removal (Flatten)** | ✅ Built-in | ❌ Rarely included |
| **Before / After preview** | ✅ Interactive slider | ❌ Download first to find out |
| **Vector-safe lossless mode** | ✅ Included | ❌ Often turns pages into blurry images |
| **Open source & auditable** | ✅ MIT License (`extension/`) | ❌ Closed black box |

---

## 🚀 Quick Start (Install in 30 Seconds)

Works on **Google Chrome, Microsoft Edge, Brave, Cốc Cốc, and Arc**.

1. **Download** [`XsPDF-v1.3.0.zip`](https://github.com/HugoNguyenAn/CrispPDF/releases/download/v1.3.0/XsPDF-v1.3.0.zip) from the [latest release](https://github.com/HugoNguyenAn/CrispPDF/releases/latest) and **unzip** it to a folder you will keep (for example `Documents\XsPDF`).
2. Open your browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Cốc Cốc: `coccoc://extensions`
3. Turn **Developer mode** ON (top-right toggle).
4. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.
5. Click the puzzle icon 🧩 in your toolbar and **pin XsPDF** for one-click access.

> **Updating later?** Replace the files inside that same folder and click the **Reload ↻** icon on the extension card — your language and theme settings stay intact.

---

## 📖 Full User Guide & Troubleshooting

For step-by-step instructions tailored for everyday users — including which preset to pick for homework, contracts, email, or printing — read:

- **English:** [GUIDE.md — Complete How-to-Use Guide](GUIDE.md)
- **Tiếng Việt:** [GUIDE.vi.md — Hướng dẫn sử dụng đầy đủ](GUIDE.vi.md)

---

## 🗂 Repository Overview

| Path | Description |
| :--- | :--- |
| [`extension/`](extension/) | Complete, ready-to-load Chrome MV3 extension source code |
| [`index.html`](index.html) | Local HTML overview page (mirrors repository info) |
| [`GUIDE.md`](GUIDE.md) / [`GUIDE.vi.md`](GUIDE.vi.md) | Step-by-step user guides (English & Vietnamese) |
| [`PRIVACY.md`](PRIVACY.md) | Zero-upload privacy commitment |
| [`SECURITY.md`](SECURITY.md) | Checksum verification guide |
| [`SHA256SUMS.txt`](SHA256SUMS.txt) | Official SHA-256 fingerprint for the release ZIP |
| [`LICENSE`](LICENSE) | MIT License (free forever, open source) |

---

## 🔐 Privacy & Security Promise

- **Zero host permissions** — the extension cannot read websites you visit.
- **Zero uploads, zero telemetry, zero ads** — inspect every line yourself in [`extension/`](extension/).
- Verify downloads anytime with [`SHA256SUMS.txt`](SHA256SUMS.txt) (see [SECURITY.md](SECURITY.md)).

---

<div align="center">
  <p>Made for the community · Free forever under the <a href="LICENSE">MIT License</a>.</p>
  <p><sub>If XsPDF helped you save time or space, consider giving this repo a ⭐ so more people can find it!</sub></p>
</div>
