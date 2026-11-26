# AUTOVERSE – update pack

Drop these files into your project, keeping the folder structure. Your own `data.js`, `ferrari-model.js`,
`models.js` and `showroom.js` are **not** included and are not changed.

```
index.html            (replaced)
manifest.json, sw.js  (new – installable app)
icons/                (new)
css/style.css         (replaced – accent colour darkened for contrast)
css/features.css      (new)
js/app.js             (replaced – small hooks only)
js/features.js        (new – all the logic)
js/extras-data.js     (new – edit PIN, branches, prices, tax rates, Tamil text here)
```

## What was added
Test-drive booking + admin (`#admin`, demo PIN 1234) · variant picker · Tamil Nadu on-road price · branch map + click-to-call (`#dealers`) ·
accessories/service price list with add-to-enquiry (`#accessories`) · car finder quiz (`#finder`) · wishlist + recently viewed ·
smarter compare with "Best" badges and 3D row · fuel cost calculator (`#fuelcost`) · reviews · 3D/AR viewer · QR codes (`#qrcodes`) ·
English/Tamil switch · "Max" chat + voice assistant · PWA · keyboard/screen-reader fixes.

## Things to replace with real data
- `extras-data.js`: branch addresses/coordinates/phones, accessory prices, fuel prices, tax rates, admin PIN.
- **Variants** are generated from each car's min–max price and feature list (e.g. Nexon: Smart/Pure/Creative/Fearless). For real
  variants, add a `variants: [{name, price (lakh), engines:[...], trans, features:[...]}]` array to a car in `data.js`.
- Tamil text in `TA` should be reviewed by a native speaker.

## 3D and AR
Add one file per car: `models/car01.glb`, `models/car02.glb`, … (number = car id, two digits). The car page then shows a rotatable
model with a "View in your space (AR)" button on phones. AR needs **https** and a supported phone (Android Chrome, iPhone Safari).
Until a model exists, the photo is shown. Compress before uploading:

    npm i -g @gltf-transform/cli
    gltf-transform optimize in.glb models/car01.glb --compress draco --texture-compress webp

Your 2.2 MB `ferrari-model.js` (base64) is the heaviest file. Using `models/ferrari.glb` directly instead of the base64 text
will make first load much faster.

## Voice and chat ("Max")
This is a new rule-based assistant that answers from `data.js` (no API key). Voice uses the browser's speech recognition
(Chrome/Edge; needs https). Colour commands ("show the Thar in red") change the model colour once that car has a `.glb`.

## Hosting
**GitHub Pages:** push the folder to a repo → Settings → Pages → Deploy from branch → `main` / root.
**Netlify:** drag the folder onto app.netlify.com/drop. Both give https, which AR, voice and PWA install need.
When you change files, bump `VERSION` in `sw.js` so visitors get the update.

## Honest limits
- Bookings, reviews, wishlist and the admin view live in each visitor's browser (`localStorage`). The admin page only shows
  bookings made in that same browser, and the PIN is not real security. A shared admin needs a backend (e.g. Firebase or Supabase).
- On-road price, fuel cost and mileage are approximations for demonstration, labelled as such on the page.
