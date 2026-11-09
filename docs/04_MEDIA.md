# 04 — Media: Own-Server Storage, Organised, Compressed Without Visible Quality Loss

## 1. Rules
- **All media is stored on our own server** in `UPLOAD_DIR`. No S3 or other cloud storage.
- **The original file is always kept unchanged.** Compression creates *additional* optimised files, so nothing is ever lost and every variant can be regenerated later.
- File names are clean and readable, so URLs are SEO-friendly (`/uploads/.../web-development-hero-1600.webp`).
- The files on disk and the `Media` table must always match. Every file on disk has a DB row.

## 2. Folder structure

```
uploads/                                   # UPLOAD_DIR
├─ sites/
│  └─ {siteKey}/                           # e.g. citc-main
│     ├─ images/
│     │  └─ {yyyy}/{mm}/
│     │     └─ {slug}-{shortId}/           # one folder per image
│     │        ├─ original.{ext}           # untouched original upload
│     │        ├─ {slug}.{ext}             # optimized master, same format, metadata stripped, ≤ maxDimension
│     │        ├─ {slug}-320.webp
│     │        ├─ {slug}-640.webp
│     │        ├─ {slug}-960.webp
│     │        ├─ {slug}-1280.webp
│     │        ├─ {slug}-1920.webp
│     │        ├─ {slug}-2560.webp         # only if original is wider
│     │        ├─ {slug}-640.avif ... (same widths in AVIF)
│     │        └─ {slug}-og.jpg            # 1200x630 crop by focal point (generated on demand for OG images)
│     ├─ svg/{yyyy}/{mm}/{slug}-{shortId}.svg            # sanitized + svgo-optimized
│     ├─ videos/{yyyy}/{mm}/{slug}-{shortId}/original.mp4 (+ optional optimized.mp4, poster.jpg)
│     ├─ documents/{yyyy}/{mm}/{slug}-{shortId}.pdf     # brochures, case-study PDFs
│     └─ branding/                          # logos, favicons (all sizes), og-default
│        ├─ logo-light-{shortId}/...
│        └─ favicon/{favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png}
├─ private/                                # NEVER publicly served
│  └─ {siteKey}/
│     ├─ resumes/{yyyy}/{mm}/{shortId}-{slug}.pdf
│     └─ form-attachments/{yyyy}/{mm}/...
└─ tmp/                                    # incoming uploads, cleaned hourly
```

- `slug` comes from the original file name: lowercased, transliterated, non-alphanumerics replaced by `-`, at most 60 characters. `shortId` is 6 random base36 characters, to avoid collisions.
- Folders in the admin media library (`MediaFolder`) are **virtual** and stored in the DB. The physical structure above never changes when a user moves files between virtual folders, so URLs never break.

## 3. Upload pipeline
1. `POST /admin/media/upload` uses multer disk storage and writes to `uploads/tmp/`.
2. **Validate:**
   - Detect the real type from magic bytes with `file-type`, not from the extension.
   - Allowlist: jpg, jpeg, png, webp, avif, gif, svg, mp4, webm, pdf, doc/docx (private only), ico.
   - Limits: images 25 MB, video 200 MB, documents 20 MB. These are configurable.
3. Compute `sha256`. If the same hash already exists for this site, return the existing Media row (dedupe) and delete the tmp file.
4. Move the original to its final folder as `original.{ext}`, create the Media row with `status=PROCESSING`, and respond immediately.
5. Enqueue `media:process-image`. The worker does the following with **sharp**:
   - `.rotate()` to auto-orient from EXIF, then strip EXIF/GPS metadata from all *derived* files (privacy). The colour profile is kept, converted to sRGB.
   - Read width and height, then generate the variants (below). The image is **never upscaled**.
   - Generate `blurDataUrl` (a 16px-wide webp as base64) and `dominantColor`.
   - Update the Media row with the variants, `optimizedBytes` and `status=READY`.
6. **SVG:** sanitise with DOMPurify (SVG profile) to remove scripts and event handlers, optimise with svgo, and keep the original.
7. **GIF:** keep the original. Animated GIFs are converted to animated WebP.
8. **Video (optional, toggle in settings):** if `ffmpeg` exists, create `optimized.mp4` (H.264, CRF 23, `-preset veryfast`, `+faststart`, max 1080p) and `poster.jpg`. Otherwise store as-is.
9. On failure: set `status=FAILED` with the error. The admin shows a retry button that calls `/regenerate`.

## 4. Compression settings ("no quality loss")
The Site setting `media.qualityMode` controls this. **The default is `visually-lossless`.**

| Mode | JPEG master | PNG master | WebP variants | AVIF variants |
|---|---|---|---|---|
| `lossless` | original bytes copied (no re-encode) | `compressionLevel 9, palette:false` (truly lossless) | `lossless: true` | `lossless: true` |
| **`visually-lossless`** (default) | `mozjpeg: true, quality: 90, chromaSubsampling: '4:4:4'` | lossless as above | `quality: 88, smartSubsample: true, effort: 5` | `quality: 70, effort: 5, chromaSubsampling: '4:4:4'` |
| `balanced` | `mozjpeg, quality 82` | `palette: true, quality 90` (photos only) | `quality 80` | `quality 60` |

Additional rules:
- **PNG with transparency, screenshots, logos and illustrations:** detect them (alpha channel or few colours) and use `nearLossless: true` for WebP, so text and edges stay crisp.
- `media.maxDimension` defaults to 2560px. It only limits the optimised master and variants. **The original stays full size.**
- If a variant ends up **larger** than the original-format master, do not keep it.
- Typical result: 60–85% smaller with no visible difference.

## 5. Serving
- **Production:** Caddy serves `/uploads/*` directly from the volume, except `/uploads/private/*`, which returns 404.
  - Headers: `Cache-Control: public, max-age=31536000, immutable`, plus `X-Content-Type-Options: nosniff`.
  - File names are never reused (shortId), so the immutable cache is safe.
- **Local:** the API serves the same folder at `http://localhost:4000/uploads` with the same headers. The private folder is blocked there too.
- **Private files** (resumes) are streamed only through `GET /admin/media/private/:id`, which checks the `applications.read` or `submissions.read` permission.

## 6. Frontend usage
`packages/ui` has a `<SmartImage media={...} sizes="..." priority? />` component that renders:
```html
<picture>
  <source type="image/avif" srcset="...-640.avif 640w, ...-1280.avif 1280w, ..." sizes="...">
  <source type="image/webp" srcset="...-640.webp 640w, ..." sizes="...">
  <img src="...-1280.webp" width="W" height="H" alt="{alt}" loading="lazy" decoding="async"
       style="background:{dominantColor}; object-position:{focalX*100}% {focalY*100}%">
</picture>
```
- The hero image or LCP element gets `priority`, which means `fetchpriority="high"`, no lazy loading, and a preload link.
- Width and height are always set, to prevent layout shift (CLS).
- We do *not* use the Next.js image optimiser, because our variants are pre-generated. Set `images.unoptimized` or use a custom loader that maps to the variants.

## 7. Admin media library features
Grid and list view, drag-and-drop multi-upload with a progress bar, virtual folders, search, filter by type/date/size, and bulk move or delete. Each file has an alt/title/caption editor, a **focal point picker**, a crop tool (which creates a new derived Media item and keeps the original), a copy-URL button, and a "where is this used" list from `MediaUsage`. Deleting an image that is still in use is blocked. A storage usage meter shows total, original and optimised sizes, and the space saved.

## 8. Maintenance
- Running `pnpm media:regenerate --site=citc-main` rebuilds all variants, for example after settings change.
- `pnpm media:verify` reports DB rows without files and files without DB rows.
- Backups include the `uploads` volume (see 13_DEVOPS).
