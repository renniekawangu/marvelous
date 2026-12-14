# Birthday Wishes Collection — v2

A responsive React website where visitors submit a name, birthday message and photo.

## Setup

1. Create an unsigned Cloudinary upload preset.
2. Copy `.env.example` to `.env`.
3. Add the Cloudinary cloud name and upload preset.
4. Enable public delivery of the `birthday-wishes-v2` resource tag in Cloudinary's security settings.
5. Install and run:

```bash
npm install
npm run dev
```

## Cloudinary configuration

Create an unsigned upload preset under **Settings → Upload**. The preset must be unsigned because uploads come directly from the browser.

Each wish is stored as a Cloudinary image resource with:

- Tag: `birthday-wishes-v2`
- Context metadata: name, message and submission time
- Photo: the Cloudinary image URL

The app retrieves tagged resources from Cloudinary's public tag-list JSON endpoint. Enable resource-list delivery for this tag/type in your Cloudinary security settings. Cloudinary tags/context are suitable for a small public collection, but they are not a database and public listing must be tested against your Cloudinary account settings.

## Vercel deployment

Add these environment variables in Vercel:

- `VITE_CLOUDINARY_CLOUD_NAME`
- `VITE_CLOUDINARY_UPLOAD_PRESET`

Build command: `npm run build`

Output directory: `dist`

## Browser cache

Recent submissions are cached locally in `localStorage` for the submitting browser. The Cloudinary tag/context resource list is the shared source when public resource listing is enabled.
# marvelous
