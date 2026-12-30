# Security & Verification

Every official release of **CrispPDF Studio** includes a SHA-256 checksum so you can verify file integrity before loading it in your browser.

Verify `CrispPDF-v1.0.1.zip`:

- **Windows (PowerShell):**
  ```powershell
  Get-FileHash CrispPDF-v1.0.1.zip -Algorithm SHA256
  ```
- **macOS / Linux:**
  ```bash
  sha256sum CrispPDF-v1.0.1.zip
  ```

Compare the output with [`SHA256SUMS.txt`](SHA256SUMS.txt). Because the complete extension source lives in [`extension/`](extension/), you can also load it directly from the repository at any time.
