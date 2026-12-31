# Universal Image Editor

A browser-based editor for scanned document pages, cards, screenshots, and other image-based documents. The editor runs locally in the browser; imported page images are not uploaded to an application server.

## Current workspace

- Import multiple PNG, JPG, and WEBP pages; navigate and reorder pages.
- Zoom, rotate, and crop a page while preserving the resulting pixel dimensions.
- OCR selection using Tesseract.js for English, Arabic, and Urdu. Detected text is selectable by line; use Manual Box when OCR misses an area.
- Edit replacement text with estimated font family, size, colour, weight, style, text direction, alignment, outline, and optional imported TTF/OTF fonts.
- Background cleanup uses OpenCV inpainting when its browser runtime is available, with a sampled-background fallback.
- Replace a selected object with an image/photo while preserving its aspect ratio; position and dimensions can be adjusted.
- Generate QR codes and Code 128 barcodes inside a selected object area.
- Per-page undo/redo, PNG/JPG export, multi-page PDF export, and print.

## Important image-format limitation

An image stores painted pixels, not the original editable text objects or their embedded font metadata. OCR can identify text and its location, but exact original font family, weight, and size cannot be recovered reliably from every image. Typography values are therefore estimates and can be adjusted, including importing a font file. Text removal on patterned or complex backgrounds depends on inpainting quality and may need manual review.

## Deployment

GitHub Pages is configured to deploy from the `main` branch root. Each push to `main` is published by GitHub Pages.

## External browser libraries

OCR (Tesseract.js), OpenCV.js, jsPDF, QRCode, JsBarcode, and web fonts are loaded from their public CDNs when required. An internet connection is needed for these libraries on first use.
