# Security & Verification

Every official release of **XsPDF** includes a SHA-256 checksum so you can verify file integrity before loading it in your browser.

Verify `XsPDF-v1.3.0.zip`:

- **Windows (PowerShell):**
  ```powershell
  Get-FileHash XsPDF-v1.3.0.zip -Algorithm SHA256
  ```
- **macOS / Linux:**
  ```bash
  sha256sum XsPDF-v1.3.0.zip
  ```

Compare the output with [`SHA256SUMS.txt`](SHA256SUMS.txt). Because the complete extension source lives in [`extension/`](extension/), you can also load it directly from the repository at any time.
