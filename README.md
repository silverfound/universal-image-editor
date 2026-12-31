# Universal Image Editor

A browser-based, image-first document editor for editing scanned document pages and exporting them as images or PDF.

## Project rules
- Independent project: `silverfound/universal-image-editor`.
- Production branch: `main`.
- Hosting target: GitHub Pages only.
- Do not connect this project to Vercel or Supabase.
- Keep the Universal PDF Editor repository and its finalized text-editing behaviour untouched.

## Product scope
- Multi-page image import and page ordering.
- OCR-assisted text detection and direct text replacement.
- Manual region selection when OCR misses text.
- Background restoration/inpainting and replacement text rendering.
- Arabic/Urdu shaping, RTL support, and layout-aware alignment.
- QR/barcode replacement and photo/image replacement.
- Crop, rotate, zoom, sizing, undo/redo.
- PNG/JPG export, multi-page PDF export, and printing.

## Current foundation
The first browser foundation provides local image import, page navigation, canvas preview, zoom, rotation, and PNG export. OCR, document-aware text editing, restoration, and PDF export are planned implementation stages and are not represented as complete yet.

## Run locally
Open `index.html` in a modern browser. No server is required for the initial foundation.

## Privacy
Images are processed locally in the browser in this foundation. Do not upload secrets, credentials, or private documents to this public repository.
