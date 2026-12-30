# CrispPDF Studio — Complete User Guide (How to Use)

Welcome! This guide walks you through everything **CrispPDF Studio** can do in plain, everyday language — no technical background needed.

---

## Table of Contents

1. [Install in 30 Seconds](#1-install-in-30-seconds)
2. [How to Open CrispPDF Studio](#2-how-to-open-crisppdf-studio)
3. [Task 1: Turn Photos, Notes or Files Into 1 Crisp PDF](#3-task-1-turn-photos-notes-or-files-into-1-crisp-pdf)
4. [Task 2: Shrink an Existing PDF Without Losing Clarity](#4-task-2-shrink-an-existing-pdf-without-losing-clarity)
5. [Task 3: Fix Tilted or Shadowy Scanned PDFs](#5-task-3-fix-tilted-or-shadowy-scanned-pdfs)
6. [Task 4: Check Quality With the Before / After Slider](#6-task-4-check-quality-with-the-before--after-slider)
7. [Which Preset Should I Pick?](#7-which-preset-should-i-pick)
8. [Customize Language & Themes](#8-customize-language--themes)
9. [How to Update Later](#9-how-to-update-later)
10. [Frequently Asked Questions (FAQ)](#10-frequently-asked-questions-faq)

---

## 1. Install in 30 Seconds

CrispPDF Studio works on **Google Chrome, Microsoft Edge, Brave, Cốc Cốc, and Arc**.

1. Download **`CrispPDF-v1.0.1.zip`** from the [Releases page](https://github.com/HugoNguyenAn/CrispPDF/releases/latest).
2. Right-click the ZIP file and select **Extract All…** (or unzip it) into a folder you will keep — e.g., `Documents\CrispPDF`.  
   *(Don't delete this folder after installing, because your browser reads the extension from it.)*
3. Open your browser and type `chrome://extensions` into the address bar (or `edge://extensions` / `brave://extensions`).
4. Turn on **Developer mode** (toggle switch in the top-right corner).
5. Click **Load unpacked** and choose the unzipped folder containing `manifest.json`.
6. Click the puzzle-piece icon 🧩 near the top-right of your browser and click the **pin 📌** next to **CrispPDF Studio**.

---

## 2. How to Open CrispPDF Studio

Click the **CrispPDF Studio** icon in your toolbar. A small popup appears with two shortcuts:

- **Anything → Crisp PDF** — combine images, text, Markdown, HTML, SVG, or PDFs into one clean PDF.
- **Compress, Deskew & Flatten** — shrink an existing PDF, straighten crooked pages, or brighten dark/shadowy scans.

Each shortcut opens the spacious full-tab workspace so you can drag and drop files comfortably.

---

## 3. Task 1: Turn Photos, Notes or Files Into 1 Crisp PDF

Perfect for turning **100+ lecture photos**, **receipts**, **homework pages**, **Markdown notes**, or **mixed files** into one neat PDF.

1. Make sure you are on the **Anything → Crisp PDF** tab.
2. **Drag and drop** your files into the big box (or click it to browse). Supported formats:
   - Images: `JPG`, `PNG`, `WebP`, `BMP`, `GIF`, `SVG`
   - Documents: `TXT`, `MD` (Markdown), `HTML`
   - Existing `PDF` files (to merge them together)
3. **Arrange your queue:**
   - Click **`↑`** to move a file earlier in the PDF.
   - Click **`↻`** on any image to rotate it 90° clockwise.
   - Click **`✕`** to remove a file, or **Clear** to start over.
   - Need more files? Click **`+ Add files`** anytime.
4. **Pick your Compression Preset** (see [table below](#7-which-preset-should-i-pick)):
   - For most tasks, keep **Smart Crisp** selected.
5. **Choose layout settings:**
   - **Paper size:** `A4` (most common worldwide), `Letter` (US), `Legal`, or `Fit to content` (keeps each image's exact shape).
   - **Orientation:** `Auto` automatically turns wide photos landscape and tall pages portrait.
   - **Margin:** `None`, `Small`, or `Normal`.
   - **Output name:** Give your PDF a friendly filename (e.g., `Biology-Notes.pdf`).
6. *(Optional)* Toggle **Auto-Deskew pages** if any photo is slightly crooked, or **Flatten & remove shadows** if the paper looks gray or unevenly lit.
7. Click **Create Compressed PDF**. Watch the paper-flip progress bar run across each file.
8. When finished, inspect the size savings, click **Compare Quality** (if you included images) to double-check crispness, and click **Download PDF**.

---

## 4. Task 2: Shrink an Existing PDF Without Losing Clarity

1. Switch to the **Compress, Deskew & Flatten** tab.
2. **Drag and drop** your PDF into the drop zone (or click to pick it).
3. Choose the right **Processing mode**:
   - **Lossless Structural Cleanup (100% vector text)**  
     Best for digital PDFs created from Word, Google Docs, or design apps. Removes hidden bloat and optional metadata while keeping every letter, link, and line **100% original and searchable**.
   - **Smart Crisp Compress**  
     Best for heavy PDFs packed with large images or scanned pages. Dramatically reduces file size while keeping text and diagrams clear.
   - **Scan Fix: Deskew + Flatten + Compress**  
     Automatically turns on straightening and shadow removal — ideal for phone-scanned books, forms, or whiteboards.
4. *(For Smart Crisp / Scan Fix)* Adjust **Target clarity (DPI)** and **Quality**:
   - **120 DPI** — smallest file for quick email/messaging.
   - **150 DPI** *(default)* — balanced clarity for screens and everyday printing.
   - **200 DPI** — extra crisp for dense text or small tables.
   - **300 DPI** — print-grade sharpness.
5. Keep **Strip hidden metadata** checked if you want to remove hidden author/software traces before sharing.
6. Click **Optimize PDF Locally**, wait for the page-by-page progress bar to complete, then click **Download PDF**.

---

## 5. Task 3: Fix Tilted or Shadowy Scanned PDFs

1. Open the **Compress, Deskew & Flatten** tab and drop your scanned PDF.
2. Select **Scan Fix: Deskew + Flatten + Compress** (this automatically checks **Auto-Deskew** and **Flatten & remove shadows**).
3. *(Optional)* Turn on **Clean grayscale (documents)** if the document is mostly black text on paper — this makes files even smaller and cleaner.
4. Click **Optimize PDF Locally**. CrispPDF Studio checks each page individually, rotates tilted pages straight, whitens uneven gray backgrounds, and saves everything into a compact PDF.

---

## 6. Task 4: Check Quality With the Before / After Slider

After converting images or optimizing a PDF (in Smart Crisp / Scan Fix mode):

1. Click **Compare Quality** in the green results card.
2. Drag the slider left and right:
   - **Left side = Before** (original quality)
   - **Right side = After** (compressed/deskewed/flattened result)
3. Check small text, numbers, and borders. If you want even sharper output, raise **Quality** (e.g., `90%`) or **DPI** (`200 DPI`) and run again.

---

## 7. Which Preset Should I Pick?

| Scenario | Best Tab & Setting |
| :--- | :--- |
| **Homework / lecture photos → 1 PDF** | Anything → PDF · **Smart Crisp** · A4 · Auto |
| **Phone photos of paper forms / receipts** | Anything → PDF · **B&W Scan** · Deskew + Flatten ON |
| **Official contract from Word/Google Docs** | Compress tab · **Lossless Structural Cleanup** |
| **Huge scanned PDF to upload on a portal** | Compress tab · **Smart Crisp** · 150 DPI · 78–84% |
| **Crooked book scan with dark spine shadow** | Compress tab · **Scan Fix** · Grayscale ON |
| **High-quality printing** | Anything → PDF · **Lossless Safe** (or Compress · **300 DPI**) |

---

## 8. Customize Language & Themes

In the top-right bar of CrispPDF Studio:

- **Language (`EN` / `VI`)** — switch instantly between English and Vietnamese.
- **Season Style (`Minimal` / `Tết 2027` / `Noel`)** — keep it minimal or enjoy festive palettes.
- **Theme (`Auto` / `Light` / `Dark`)** — match your system or choose what's easiest on your eyes.

Your choices are remembered automatically on your computer.

---

## 9. How to Update Later

1. Download the newest `CrispPDF-vX.X.X.zip` from [Releases](https://github.com/HugoNguyenAn/CrispPDF/releases/latest).
2. Extract and **replace** the files inside your existing CrispPDF folder.
3. Open `chrome://extensions` and click the **Reload ↻** icon on **CrispPDF Studio**.

---

## 10. Frequently Asked Questions (FAQ)

**Is CrispPDF Studio really free forever?**  
Yes! It is released under the MIT License with zero paywalls, zero subscriptions, and zero daily limits.

**Are my files uploaded anywhere?**  
Never. CrispPDF Studio requests zero website/network permissions and processes every file inside your own browser. Turn off Wi-Fi and it works exactly the same.

**Why did a small PDF barely shrink in Lossless mode?**  
If a PDF was already tightly optimized, there is very little hidden bloat left to remove without altering pixels. CrispPDF Studio never destroys quality just to force a smaller number — switch to **Smart Crisp** (e.g., 150 DPI) if you need a much smaller file.

**Can it handle 100+ photos at once?**  
Yes! Files are processed one by one and cleared from memory right after being written into the PDF, keeping memory usage low.

**What about very large PDFs (100 MB+)?**  
Smart page-by-page streaming keeps memory bounded so the tab stays stable. Very large files simply take a bit longer depending on your computer's CPU speed.

**Where do I report a bug or request a feature?**  
Open an issue on the [GitHub Issues page](https://github.com/HugoNguyenAn/CrispPDF/issues).
