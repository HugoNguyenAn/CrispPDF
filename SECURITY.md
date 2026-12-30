# Security & Verification

Every official release of **CrispPDF Studio** includes a SHA-256 checksum so you can verify file integrity before loading it in your browser.

Verify `CrispPDF-v1.0.0.zip`:

- **Windows (PowerShell):**
  ```powershell
  Get-FileHash CrispPDF-v1.0.0.zip -Algorithm SHA256
  ```
- **macOS / Linux:**
  ```bash
  sha256sum CrispPDF-v1.0.0.zip
  ```

Compare the output with [`SHA256SUMS.txt`](SHA256SUMS.txt). Only download releases from `https://github.com/HugoNguyenAn/CrispPDF/releases`.
