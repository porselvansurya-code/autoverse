/* AUTOVERSE – extra features (test drives, variants, on-road price, dealers, shop, finder, wishlist,
   smart compare, fuel cost, reviews, AR/3D, QR, Tamil, Max assistant, PWA).
   Loaded before app.js. app.js calls FX.init() once its own helpers ($, car, P, route …) exist. */
const FX = (() => {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const S = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const rs = n => "₹" + Math.round(n).toLocaleString("en-IN");
  const seatMax = c => Math.max(...(String(c.seating).match(/\d+/g) || [5]).map(Number));
  const carName = c => c.brand + " " + c.name;
  const ist = () => new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const hm = m => { const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0"); return ((h + 11) % 12 + 1) + ":" + mm + (h < 12 ? " am" : " pm"); };
  const slotLabel = s => { const [h, m] = s.split(":").map(Number); return hm(h * 60 + m); };
  const hdr = (title, sub, crumb) => `<div class="crumb"><a href="#home">Home</a> / ${crumb || title}</div><h1 class="h2" style="font-size:34px">${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}`;
  const stars = n => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
  let lang = "en", uid = 0;

  /* =====================================================  VARIANTS + ON-ROAD  ===================================================== */
  const V = { id: 0, vi: 0, eng: 0, opt: { warranty: false, kit: false } };

  function variantsOf(c) {
    if (c.variants) return c.variants;                       // you can hand-write real variants in data.js
    const names = TRIMS[c.brand] || ["Base", "Mid", "Top"], n = names.length;
    const eng = c.engine.split(" / "), tr = c.transmission.split(" / ");
    return names.map((name, i) => {
      const part = (i + 1) / n, k = Math.max(1, Math.ceil(c.features.length * part));
      const engines = eng.slice(0, Math.max(1, Math.ceil(eng.length * part)));
      if (c.fuel.includes("CNG") && i <= 1) engines.push("CNG (factory-fitted)");
      return {
        name, price: +(c.min + (c.max - c.min) * (n > 1 ? i / (n - 1) : 1)).toFixed(2),
        engines, trans: tr.slice(0, Math.max(1, Math.ceil(tr.length * part))).join(" / "),
        features: [...TRIM_GENERIC.slice(0, Math.min(i + 1, TRIM_GENERIC.length)), ...c.features.slice(0, k)]
      };
    });
  }
  function onRoad(lakh, opt) {
    const ex = lakh * 1e5, big = ex > 1e6;
    const rows = [["Ex-showroom price", ex],
      ["Road tax (Tamil Nadu, " + (big ? 15 : 10) + "%)", ex * (big ? TAX.rtoHigh : TAX.rtoLow)],
      ["Registration, smart card and hypothecation", TAX.reg],
      ["Insurance (comprehensive, approx.)", ex * (big ? TAX.insHigh : TAX.insLow)],
      ["Handling and logistics", TAX.handling], ["FASTag", TAX.fastag]];
    if (big) rows.push(["TCS (1% on cars above ₹10 lakh)", ex * TAX.tcs]);
    if (opt.warranty) rows.push(["Extended warranty (approx. 2.5%)", ex * TAX.warranty]);
    if (opt.kit) rows.push(["Accessories kit", TAX.kit]);
    return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
  }
  function varPanel(c) {
    const vs = variantsOf(c), v = vs[V.vi], p = vs[V.vi - 1];
    const eng = Math.min(V.eng, v.engines.length - 1), add = p ? v.features.filter(f => !p.features.includes(f)) : [];
    const o = onRoad(v.price, V.opt);
    return `<div class="vcols"><div><h3>${esc(c.name)} ${esc(v.name)}</h3><div class="pr" style="margin:6px 0 12px">₹${v.price} lakh<span>Ex-showroom, approximate</span></div>
      <fieldset class="chipset"><legend>Engine</legend>${v.engines.map((e, i) => `<label class="chp"><input type="radio" name="veng" value="${i}" ${i == eng ? "checked" : ""}><span>${esc(e)}</span></label>`).join("")}</fieldset>
      <table><tr><th>Engine</th><td>${esc(v.engines[eng])}</td></tr><tr><th>Fuel</th><td>${/cng/i.test(v.engines[eng]) ? "CNG" : /diesel/i.test(v.engines[eng]) ? "Diesel" : "Petrol"}</td></tr><tr><th>Transmission</th><td>${esc(v.trans)}</td></tr><tr><th>Seating</th><td>${esc(c.seating)}</td></tr></table>
      <h4 style="margin:16px 0 4px">${p ? "Adds over " + esc(p.name) : "Included"}</h4><ul class="ck">${(p ? add : v.features).map(f => `<li>${esc(f)}</li>`).join("") || "<li>Same features as the lower variant</li>"}</ul></div>
      <div><h3>On-road price in Tamil Nadu</h3><div class="tw"><table class="orp">${o.rows.map(r => `<tr><th>${r[0]}</th><td>${rs(r[1])}</td></tr>`).join("")}
      <tr class="tot"><th>Estimated on-road price</th><td>${rs(o.total)}</td></tr></table></div>
      <div class="chips" style="margin:12px 0"><label class="chp"><input type="checkbox" data-opt="warranty" ${V.opt.warranty ? "checked" : ""}><span>Extended warranty</span></label><label class="chp"><input type="checkbox" data-opt="kit" ${V.opt.kit ? "checked" : ""}><span>Accessories kit</span></label></div>
      <p class="note">Approximate figures for a private car in Tamil Nadu. Road tax, insurance and dealer charges change with the insurer, city rules and current offers. Please confirm the final price with the dealer.</p></div></div>`;
  }
  function variantBlock(c) {
    V.id = c.id; V.vi = 0; V.eng = 0;
    const vs = variantsOf(c);
    return `<section class="fx" id="vbox" data-car="${c.id}"><h2 class="h2" style="font-size:24px">Choose a variant</h2>
      <div class="tabs" role="tablist" id="vtabs">${vs.map((v, i) => `<button role="tab" aria-selected="${i == 0}" data-var="${i}" class="${i == 0 ? "on" : ""}">${esc(v.name)} · ₹${v.price}L</button>`).join("")}</div>
      <div id="vp">${varPanel(c)}</div><p class="note">Variant names and prices are indicative, spread across the model's listed price range. Confirm exact variant details with the dealer.</p></section>`;
  }
  function refreshVar() {
    const c = car(V.id), vb = $("#vbox"); if (!c || !vb) return;
    $("#vp").innerHTML = varPanel(c); translate($("#vp"));
    $$("#vtabs button").forEach((b, i) => { b.classList.toggle("on", i == V.vi); b.setAttribute("aria-selected", i == V.vi); });
    const ep = $("#ep"); if (ep) { ep.value = Math.round(variantsOf(c)[V.vi].price * 1e5); emiCalc(); }
  }

  /* =====================================================  FUEL COST  ===================================================== */
  const KMPL = { Hatchback: { Petrol: 19, Diesel: 22, CNG: 26 }, SUV: { Petrol: 15, Diesel: 18, CNG: 21 }, Sedan: { Petrol: 16, Diesel: 20, CNG: 24 }, MPV: { Petrol: 14, Diesel: 17, CNG: 20 } };
  const kmpl = (c, f) => (KMPL[c.body] || KMPL.SUV)[f] * (["BMW", "Audi"].includes(c.brand) ? 0.85 : 1);
  function fuelBox(c) {
    return `<div class="fcx" id="fcbox" data-car="${c.id}"><div><div class="f"><label>Distance per day (km): <span id="fc-kv">40</span></label><input id="fc-km" type="range" min="5" max="150" step="5" value="40"></div>
      <div class="f"><label>Days driven per month</label><input id="fc-days" type="number" min="1" max="31" value="26"></div>
      <div class="chips" style="gap:12px;flex-wrap:wrap">${c.fuel.map(f => `<div class="f" style="min-width:120px"><label>${f} price (₹/${f == "CNG" ? "kg" : "litre"})</label><input class="fc-pr" data-f="${f}" type="number" step="0.1" min="1" value="${CFG.fuelPrice[f]}"></div>`).join("")}</div></div>
      <div id="fc-out" aria-live="polite"></div></div>
      <p class="note">Running cost uses typical real-world mileage assumptions for the body type (not manufacturer claims). Fuel prices are editable and change often.</p>`;
  }
  function fcCalc() {
    const box = $("#fcbox"); if (!box) return; const c = car(box.dataset.car); if (!c) return;
    const km = +$("#fc-km").value, days = +$("#fc-days").value || 0; $("#fc-kv").textContent = km;
    const res = c.fuel.map(f => {
      const p = +$(`.fc-pr[data-f="${f}"]`).value || 0, m = kmpl(c, f), per = p / m, mo = per * km * days;
      return { f, m, per, mo };
    }), best = Math.min(...res.map(r => r.mo));
    $("#fc-out").innerHTML = `<div class="fcg">${res.map(r => `<div class="fcc ${r.mo == best && res.length > 1 ? "best" : ""}"><b>${r.f}</b>${r.mo == best && res.length > 1 ? '<span class="bd">Lowest</span>' : ""}
      <div class="big2">${rs(r.mo)}<small>/month</small></div><div>${rs(r.mo * 12)} per year</div><div>${rs(r.per)} per km · ~${r.m.toFixed(1)} ${r.f == "CNG" ? "km/kg" : "km/l"}</div></div>`).join("")}</div>
      ${res.length > 1 ? `<p style="margin-top:10px">Choosing the cheapest fuel saves about <b>${rs((Math.max(...res.map(r => r.mo)) - best) * 12)}</b> a year at this usage.</p>` : ""}`;
  }
  const fuelPage = id => { const c = car(id) || car(1); return `<div class="w">${hdr("Fuel cost calculator", "See what a car costs to run each month, and compare petrol, diesel and CNG versions where offered.", "Fuel cost")}
    <div class="f" style="max-width:420px;margin-bottom:18px"><label for="fc-car">Choose a car</label><select id="fc-car">${CARS.map(x => `<option value="${x.id}" ${x.id == c.id ? "selected" : ""}>${esc(carName(x))}</option>`).join("")}</select></div>
    <div id="fcwrap" class="rv">${fuelBox(c)}</div><p style="margin-top:18px"><a class="btn o" href="#car-${c.id}">View ${esc(c.name)}</a></p></div><div style="height:64px"></div>`; };

  /* =====================================================  REVIEWS  ===================================================== */
  const reviews = id => (S.get("av_rev", {})[id] || []);
  function reviewsBlock(c) {
    const r = reviews(c.id), avg = r.length ? r.reduce((a, x) => a + x.stars, 0) / r.length : 0;
    return `<section class="fx" id="rvbox" data-car="${c.id}"><h2 class="h2" style="font-size:24px">Reviews &amp; ratings</h2>
      <p class="avg">${r.length ? `<span class="st" aria-hidden="true">${stars(avg)}</span> <b>${avg.toFixed(1)}</b> out of 5 · ${r.length} review${r.length > 1 ? "s" : ""}` : "No reviews yet. Be the first to review this car."}</p>
      <div class="dt"><div>${r.slice().reverse().map(x => `<div class="rv" style="margin-bottom:12px"><span class="st" role="img" aria-label="${x.stars} out of 5 stars">${stars(x.stars)}</span><p>${esc(x.text)}</p><b>${esc(x.name)}</b><span>${new Date(x.at).toLocaleDateString("en-IN")}</span></div>`).join("") || ""}</div>
      <form id="rvf" class="rv" novalidate><h3 style="margin-bottom:10px">Write a review</h3>
      <fieldset class="starin"><legend>Your rating</legend>${[1, 2, 3, 4, 5].map(i => `<label><input type="radio" name="stars" value="${i}"><span aria-hidden="true">★</span><span class="sr">${i} star${i > 1 ? "s" : ""}</span></label>`).join("")}</fieldset><div class="er" data-e="stars"></div>
      <div class="f"><label for="rv-n">Your name</label><input id="rv-n" name="name" maxlength="40"><div class="er" data-e="name"></div></div>
      <div class="f"><label for="rv-t">Your review</label><textarea id="rv-t" name="text" rows="3" maxlength="400"></textarea><div class="er" data-e="text"></div></div>
      <button class="btn" type="submit">Submit review</button><p class="note" style="margin-top:8px">Reviews are saved in this browser only (demo).</p></form></div></section>`;
  }

  /* =====================================================  WISHLIST / RECENT  ===================================================== */
  const wish = () => S.get("av_wish", []);
  function wishBtn(id, big) {
    const on = wish().includes(+id);
    return `<button class="btn ${big ? "o" : "s o"} hbtn" data-wish="${id}" aria-pressed="${on}" aria-label="${on ? "Remove from wishlist" : "Add to wishlist"}"><span aria-hidden="true">${on ? "♥" : "♡"}</span>${big ? `<span> ${on ? "Saved" : "Save"}</span>` : ""}</button>`;
  }
  function syncWish() {
    const w = wish(); $$("[data-wish]").forEach(b => { const on = w.includes(+b.dataset.wish), big = b.textContent.trim().length > 1 || b.querySelector("span + span");
      b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Remove from wishlist" : "Add to wishlist"); b.innerHTML = `<span aria-hidden="true">${on ? "♥" : "♡"}</span>${big ? `<span> ${on ? "Saved" : "Save"}</span>` : ""}`; });
    const n = $("#wn"); if (n) n.textContent = w.length ? w.length : "";
    translate(document.body);
  }
  function toggleWish(id) { id = +id; let w = wish(); const on = w.includes(id); w = on ? w.filter(x => x != id) : [...w, id]; S.set("av_wish", w); toast(on ? "Removed from wishlist" : "Saved to wishlist"); syncWish(); if (location.hash == "#wishlist") route(); }
  const track = id => { S.set("av_recent", [+id, ...S.get("av_recent", []).filter(x => x != id)].slice(0, 8)); };
  function recentBlock(ex) {
    const r = S.get("av_recent", []).filter(x => x != ex && car(x)).slice(0, 4); if (!r.length) return "";
    return `<section class="fx"><h2 class="h2" style="font-size:24px">Recently viewed</h2><div class="grid">${r.map(id => card(car(id))).join("")}</div></section>`;
  }
  const wishPage = () => { const w = wish().filter(car); return `<div class="w">${hdr("Wishlist", "Cars you saved. They stay in this browser.")}${w.length ? `<div class="grid">${w.map(id => card(car(id))).join("")}</div>` : `<div class="emp">Nothing saved yet. Tap the ♡ on any car.<br><br><a class="btn" href="#cars">Browse cars</a></div>`}${recentBlock(0)}</div><div style="height:64px"></div>`; };

  /* =====================================================  3D / AR / QR  ===================================================== */
  const glbCache = {};
  async function glbFor(id) {
    if (id in glbCache) return glbCache[id];
    let src = null;
    try {
      const m = typeof MODEL_DATA !== "undefined" && MODEL_DATA[id];
      if (typeof m === "string" && m) src = /^(data:|https?:|models\/|\/)/.test(m) ? m : URL.createObjectURL(new Blob([Uint8Array.from(atob(m), ch => ch.charCodeAt(0))], { type: "model/gltf-binary" }));
    } catch (e) {}
    if (!src) {
      const u = "models/car" + String(id).padStart(2, "0") + ".glb";
      try { const r = await fetch(u, { method: "HEAD" }); if (r.ok && !/html/.test(r.headers.get("content-type") || "")) src = u; } catch (e) {}
    }
    return (glbCache[id] = src);
  }
  const mvBox = (c, ar) => `<div class="mvb" data-mv="${c.id}" ${ar ? 'data-ar="1"' : ""}><img src="${c.image}" alt="${esc(carName(c))} photo" loading="lazy">${ar ? `<p class="note mvn">Photo shown. The 3D model appears here when <code>models/car${String(c.id).padStart(2, "0")}.glb</code> is added.</p>` : ""}</div>`;
  async function hydrate() {
    for (const b of $$("[data-mv]")) {
      if (b.dataset.done) continue; b.dataset.done = 1;
      const c = car(b.dataset.mv), src = await glbFor(c.id); if (!src || !b.isConnected) continue;
      const mv = document.createElement("model-viewer");
      mv.setAttribute("src", src); mv.setAttribute("poster", c.image); mv.setAttribute("alt", "3D model of " + carName(c));
      ["camera-controls", "auto-rotate", "touch-action"].forEach(a => mv.setAttribute(a, a == "touch-action" ? "pan-y" : ""));
      mv.setAttribute("shadow-intensity", "1"); mv.setAttribute("loading", "lazy"); mv.setAttribute("reveal", "auto");
      if (b.dataset.ar) { mv.setAttribute("ar", ""); mv.setAttribute("ar-modes", "webxr scene-viewer quick-look"); mv.setAttribute("ar-placement", "floor");
        mv.innerHTML = '<button slot="ar-button" class="btn s arbtn">View in your space (AR)</button>'; }
      mv.addEventListener("load", () => applyColor(mv));
      b.innerHTML = ""; b.appendChild(mv); b.classList.add("live");
      b.insertAdjacentHTML("beforeend", b.dataset.ar ? '<p class="note">Drag to rotate. On a phone, tap “View in your space” to place it in your driveway (needs https).</p>' : "");
    }
  }
  let curColor = null;
  function applyColor(mv) {
    if (!curColor || !mv.model) return;
    const hex = curColor.replace("#", ""), rgba = [0, 2, 4].map(i => parseInt(hex.substr(i, 2), 16) / 255).concat(1);
    const mats = mv.model.materials, t = mats.find(m => /body|paint|car/i.test(m.name || "")) || mats[0];
    if (t) t.pbrMetallicRoughness.setBaseColorFactor(rgba);
  }
  function setColor(hex) { curColor = hex; const mvs = $$("model-viewer"); if (!mvs.length) return false; mvs.forEach(applyColor); return true; }
  function arBlock(c) { return `<section class="fx"><h2 class="h2" style="font-size:24px">3D &amp; AR view</h2><div class="mvbig">${mvBox(c, true)}</div></section>`; }
  const carUrl = id => location.href.split("#")[0] + "#car-" + id;
  function drawQR(el, id, size) { if (!el || el.dataset.done) return; el.dataset.done = 1;
    if (window.QRCode) new QRCode(el, { text: carUrl(id), width: size, height: size, colorDark: "#111111", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
    else el.innerHTML = `<a href="${carUrl(id)}">${carUrl(id)}</a>`; }
  const qrBlock = c => `<section class="fx"><div class="qrb"><div class="qrc" data-qr="${c.id}" data-size="150"></div><div><h3>Scan to open this car</h3><p style="color:var(--mu);margin:6px 0 12px">Point a phone camera at the code to open the ${esc(c.name)} page, with its 3D and AR view, directly.</p>
    <button class="btn s o" data-qrdl="${c.id}">Download QR</button> <a class="btn s o" href="#qrcodes">All QR codes</a></div></div></section>`;
  const qrPage = () => `<div class="w">${hdr("QR codes", "Print these and place one next to each car in the showroom. Each opens that car's page.", "QR codes")}<p class="noprint" style="margin-bottom:18px"><button class="btn" onclick="print()">Print this page</button></p>
    <div class="qrg">${CARS.map(c => `<figure><div class="qrc" data-qr="${c.id}" data-size="120"></div><figcaption><b>${esc(carName(c))}</b></figcaption></figure>`).join("")}</div></div><div style="height:64px"></div>`;

  /* =====================================================  CAR PAGE HOOKS  ===================================================== */
  function carMid(c) { track(c.id); return arBlock(c) + variantBlock(c) + `<section class="fx"><h2 class="h2" style="font-size:24px">Fuel cost calculator</h2><div class="rv">${fuelBox(c)}</div></section>`; }
  function carEnd(c) { return qrBlock(c) + reviewsBlock(c) + recentBlock(c.id); }

  /* =====================================================  HOME EXTRAS  ===================================================== */
  function homeExtra() {
    const tiles = [["🎯", "Find my car", "Answer four questions and get three matches.", "#finder"], ["📅", "Book a test drive", "Pick a date and time slot at a branch near you.", "#testdrive"],
      ["⛽", "Fuel cost calculator", "Monthly running cost for petrol, diesel and CNG.", "#fuelcost"], ["📍", "Our branches in Chennai", "Maps, opening hours and click-to-call.", "#dealers"],
      ["🧰", "Accessories & service", "Price list with an add-to-enquiry button.", "#accessories"], ["⚖️", "Compare cars", "Side by side, with the best value highlighted.", "#compare"]];
    return `<section class="sec"><div class="w"><h2 class="h2">Tools</h2><p class="sub">Everything you need to decide, in one place.</p><div class="g3">${tiles.map(t => `<a class="tile" href="${t[3]}"><i>${t[0]}</i><b>${t[1]}</b><p>${t[2]}</p></a>`).join("")}</div></div></section>${S.get("av_recent", []).length ? `<section class="sec soft"><div class="w">${recentBlock(0).replace("<section class=\"fx\">", "<div>").replace("</section>", "</div>")}</div></section>` : ""}`;
  }

  /* =====================================================  COMPARE  ===================================================== */
  function comparePage() {
    const L = CMP.map(car).filter(Boolean), many = L.length > 1;
    const best = (fn, low) => { if (!many) return () => false; const v = L.map(fn), t = low ? Math.min(...v) : Math.max(...v); return c => v.some(x => x != v[0]) && fn(c) == t; };
    const row = (t, f, fn, low) => { const b = fn ? best(fn, low) : () => false; return `<tr><th scope="row">${t}</th>${L.map(c => `<td class="${b(c) ? "bt" : ""}">${f(c)}${b(c) ? ' <span class="bd">Best</span>' : ""}</td>`).join("")}</tr>`; };
    const vpl = c => +(c.features.length / (c.min / 10)).toFixed(2);
    return `<div class="w">${hdr("Compare cars", "Choose up to three cars. The best value in each row is highlighted and marked “Best”.", "Compare")}
    ${L.length ? `<div class="tw"><table class="cmp"><tr><th></th>${L.map(c => `<td style="min-width:230px"><b>${esc(carName(c))}</b><br><button class="btn s o" style="margin-top:8px" data-cmp="${c.id}" data-rm="1">Remove</button> <a class="btn s" href="#car-${c.id}">Details</a></td>`).join("")}</tr>
    <tr><th scope="row">3D view</th>${L.map(c => `<td>${mvBox(c, false)}</td>`).join("")}</tr>
    ${row("Starting price", c => c.price, c => c.min, true)}${row("Top price (₹ lakh)", c => c.max, c => c.max, true)}${row("Seating", c => c.seating, seatMax, false)}
    ${row("Fuel options", c => c.fuel.join(" / "), c => c.fuel.length, false)}${row("Features listed", c => c.features.length, c => c.features.length, false)}
    ${row("Features per ₹10 lakh", c => vpl(c), vpl, false)}${row("Body type", c => c.body)}${row("Engine", c => esc(c.engine))}${row("Transmission", c => esc(c.transmission))}${row("Key features", c => c.features.map(esc).join(", "))}</table></div>
    <p class="note" style="margin-top:10px">“Best” means lowest price, or the highest count. Equal values are not marked. “Features per ₹10 lakh” is a simple value indicator based on the features listed in our data.</p>` : `<div class="emp">No cars selected yet.</div>`}
    ${L.length < 3 ? `<h3 style="margin:30px 0 12px">Add a car</h3><div class="tabs">${CARS.filter(c => !CMP.includes(c.id)).map(c => `<button data-cmp="${c.id}" data-rm="1">+ ${esc(carName(c))}</button>`).join("")}</div>` : ""}</div><div style="height:64px"></div>`;
  }

  /* =====================================================  FINDER QUIZ  ===================================================== */
  const finderPage = () => `<div class="w">${hdr("Find my perfect car", "Tell us what matters. We rank all " + CARS.length + " cars and show your top three.", "Find my car")}
    <form id="qzf" class="rv qz"><div class="f"><label for="qz-b">Your budget</label><select id="qz-b" name="budget"><option value="8">Up to ₹8 lakh</option><option value="12" selected>Up to ₹12 lakh</option><option value="20">Up to ₹20 lakh</option><option value="35">Up to ₹35 lakh</option><option value="60">Up to ₹60 lakh</option><option value="100">Up to ₹1 crore</option><option value="999">No limit</option></select></div>
    <div class="f"><label for="qz-t">Body type</label><select id="qz-t" name="body"><option value="">Any</option>${uniq("body").map(x => `<option>${x}</option>`).join("")}</select></div>
    <div class="f"><label for="qz-f">Fuel</label><select id="qz-f" name="fuel"><option value="">Any</option>${FUELS.map(x => `<option>${x}</option>`).join("")}</select></div>
    <div class="f"><label for="qz-s">Seats needed</label><select id="qz-s" name="seats"><option value="4">4 or more</option><option value="5" selected>5 or more</option><option value="7">7 or more</option></select></div>
    <button class="btn" type="submit">Show my matches</button></form><div id="qzr" aria-live="polite"></div></div><div style="height:64px"></div>`;
  function finderRun(a) {
    const B = +a.budget, N = +a.seats;
    const sc = CARS.map(c => {
      const r = [], inB = c.min <= B; let s = 0;
      if (inB) { s += 40; r.push(c.max <= B ? "Every variant fits your budget" : "Starts at " + c.price.split("–")[0]); } else if (c.min <= B * 1.1) { s += 12; r.push("Just above your budget"); }
      if (!a.body || c.body == a.body) { s += 25; if (a.body) r.push(c.body + " body"); }
      if (!a.fuel || c.fuel.includes(a.fuel)) { s += 20; if (a.fuel) r.push(a.fuel + " available"); }
      if (seatMax(c) >= N) { s += 15; r.push("Seats " + seatMax(c)); }
      return { c, s, r, v: c.features.length / c.min };
    }).filter(x => x.s >= 40).sort((x, y) => y.s - x.s || y.v - x.v).slice(0, 3);
    $("#qzr").innerHTML = sc.length ? `<h2 class="h2" style="margin:34px 0 14px;font-size:26px">Your top ${sc.length} match${sc.length > 1 ? "es" : ""}</h2><div class="grid">${sc.map((x, i) => `<div class="fm"><span class="bd big">#${i + 1} · ${x.s}% match</span>${card(x.c)}<p class="why">${x.r.map(esc).join(" · ")}</p></div>`).join("")}</div>
      <p style="margin-top:18px"><a class="btn o" href="#compare" id="qzc">Compare these three</a></p>` : `<div class="emp">No car matches all of that. Try a higher budget or fewer filters.</div>`;
    window.__qz = sc.map(x => x.c.id); translate($("#qzr"));
  }

  /* =====================================================  TEST DRIVE + ADMIN  ===================================================== */
  const bookings = () => S.get("av_book", []);
  function tdPage(id) {
    const c = car(id), t = ist(), mn = ymd(t), mx = ymd(new Date(t.getTime() + CFG.bookingDays * 864e5));
    return `<div class="w">${hdr("Book a test drive", "Choose a car, branch, date and time. You get a booking ID straight away and our team calls to reconfirm.", "Test drive")}
    <div class="dt"><div id="tdw"><form id="tdf" class="rv" novalidate>
    <div class="f"><label for="td-car">Car</label><select id="td-car" name="car">${CARS.map(x => `<option value="${x.id}" ${c && c.id == x.id ? "selected" : ""}>${esc(carName(x))}</option>`).join("")}</select></div>
    <div class="f"><label for="td-br">Branch</label><select id="td-br" name="branch">${BRANCHES.filter(b => b.sales).map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("")}</select></div>
    <div class="f"><label for="td-date">Date</label><input id="td-date" name="date" type="date" min="${mn}" max="${mx}"><div class="er" data-e="date"></div></div>
    <div class="f"><label id="td-sl">Time slot</label><div id="slots" class="slots" role="radiogroup" aria-labelledby="td-sl"><p class="note">Pick a date to see available slots.</p></div><div class="er" data-e="slot"></div></div>
    <div class="f"><label for="td-n">Full name</label><input id="td-n" name="name" autocomplete="name"><div class="er" data-e="name"></div></div>
    <div class="f"><label for="td-p">Phone</label><input id="td-p" name="phone" type="tel" autocomplete="tel"><div class="er" data-e="phone"></div></div>
    <div class="f"><label for="td-e">Email</label><input id="td-e" name="email" type="email" autocomplete="email"><div class="er" data-e="email"></div></div>
    <div class="f"><label class="chk"><input type="checkbox" name="lic"> I hold a valid driving licence and will bring it.</label><div class="er" data-e="lic"></div></div>
    <button class="btn" type="submit">Confirm booking</button></form></div>
    <div><h2 class="h2" style="font-size:24px">What to expect</h2><ul class="ck"><li>20–30 minute drive with a product adviser</li><li>Closed Sundays. Slots are hourly, 10 am to 6 pm</li><li>Bring your driving licence</li><li>Free cancellation: just call us</li></ul>
    <p style="margin-top:16px"><a class="btn s o" href="tel:${CFG.phone}">Call ${CFG.phoneText}</a></p></div></div></div><div style="height:64px"></div>`;
  }
  function renderSlots() {
    const f = $("#tdf"); if (!f) return; const d = f.date.value, box = $("#slots"), br = f.branch.value; if (!d) return;
    const dt = new Date(d + "T00:00:00"), n = ist();
    if (dt.getDay() == 0) { box.innerHTML = '<p class="note">We are closed on Sundays. Please pick another date.</p>'; return; }
    const taken = {}; bookings().filter(b => b.date == d && b.branch == br && b.status != "Cancelled").forEach(b => taken[b.time] = (taken[b.time] || 0) + 1);
    box.innerHTML = CFG.slots.map(s => {
      const [h, m] = s.split(":").map(Number), past = d == ymd(n) && h * 60 + m <= n.getHours() * 60 + n.getMinutes() + 30, full = (taken[s] || 0) >= CFG.slotCapacity;
      return `<label class="sl ${past || full ? "off" : ""}"><input type="radio" name="slot" value="${s}" ${past || full ? "disabled" : ""}><span>${slotLabel(s)}${full ? "<small>Full</small>" : past ? "<small>Passed</small>" : ""}</span></label>`;
    }).join(""); translate(box);
  }
  function tdSubmit(f) {
    const v = n => (f[n] && f[n].value || "").trim(), err = {};
    if (!v("date")) err.date = "Choose a date"; else if (new Date(v("date") + "T00:00:00").getDay() == 0) err.date = "We are closed on Sundays";
    const slot = (f.querySelector("[name=slot]:checked") || {}).value; if (!slot) err.slot = "Choose a time slot";
    if (v("name").length < 2) err.name = "Please enter your name";
    if (!/^[+\d][\d\s()-]{7,}$/.test(v("phone"))) err.phone = "Enter a valid phone number";
    if (!/^\S+@\S+\.\S+$/.test(v("email"))) err.email = "Enter a valid email address";
    if (!f.lic.checked) err.lic = "Please confirm you hold a licence";
    $$(".er", f).forEach(e => e.textContent = err[e.dataset.e] || "");
    if (Object.keys(err).length) { const first = $(".er:not(:empty)", f); if (first) first.parentElement.querySelector("input,select")?.focus(); return; }
    const taken = bookings().filter(b => b.date == v("date") && b.branch == v("branch") && b.time == slot && b.status != "Cancelled").length;
    if (taken >= CFG.slotCapacity) { toast("Sorry, that slot was just taken. Please pick another."); renderSlots(); return; }
    const c = car(v("car")), br = BRANCHES.find(b => b.id == v("branch"));
    const b = { id: "TD-" + Math.random().toString(36).slice(2, 7).toUpperCase(), carId: c.id, car: carName(c), branch: br.id, branchName: br.name, date: v("date"), time: slot, name: v("name"), phone: v("phone"), email: v("email"), status: "Pending", at: new Date().toISOString() };
    const all = bookings(); all.push(b); S.set("av_book", all);
    $("#tdw").innerHTML = `<div class="rv ok" role="status"><h2 class="h2" style="font-size:26px">Booking confirmed ✓</h2><p>Thank you, ${esc(b.name)}. Your test drive is booked.</p>
      <table><tr><th>Booking ID</th><td><b>${b.id}</b></td></tr><tr><th>Car</th><td>${esc(b.car)}</td></tr><tr><th>Branch</th><td>${esc(b.branchName)}<br><small>${esc(br.addr)}</small></td></tr>
      <tr><th>When</th><td>${new Date(b.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${slotLabel(b.time)}</td></tr></table>
      <p class="note" style="margin:12px 0">Our team will call ${esc(b.phone)} to reconfirm. Please carry your driving licence.</p>
      <div class="row"><button class="btn s" data-ics="${b.id}">Add to calendar</button><a class="btn s o" href="#testdrive">Book another</a><a class="btn s o" href="#cars">Browse cars</a></div></div>`;
    translate($("#tdw")); toast("Test drive booked: " + b.id); scrollTo(0, 0);
  }
  function downloadICS(id) {
    const b = bookings().find(x => x.id == id); if (!b) return; const s = b.date.replace(/-/g, "") + "T" + b.time.replace(":", "") + "00", [h, m] = b.time.split(":").map(Number);
    const e = b.date.replace(/-/g, "") + "T" + String(h + 1).padStart(2, "0") + String(m).padStart(2, "0") + "00", br = BRANCHES.find(x => x.id == b.branch) || {};
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AUTOVERSE//EN", "BEGIN:VEVENT", "UID:" + b.id + "@autoverse", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART;TZID=Asia/Kolkata:" + s, "DTEND;TZID=Asia/Kolkata:" + e,
      "SUMMARY:Test drive: " + b.car, "LOCATION:" + (br.addr || b.branchName), "DESCRIPTION:Booking " + b.id + ". Bring your driving licence.", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    dl(new Blob([ics], { type: "text/calendar" }), "test-drive-" + b.id + ".ics");
  }
  function dl(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  const isAdmin = () => { try { return sessionStorage.getItem("av_admin") == "1"; } catch (e) { return false; } };
  function adminPage() {
    if (!isAdmin()) return `<div class="w">${hdr("Admin", "Staff only (demo).", "Admin")}<form id="adf" class="rv" style="max-width:380px"><div class="f"><label for="ad-p">PIN</label><input id="ad-p" type="password" inputmode="numeric" autocomplete="off"><div class="er"></div></div><button class="btn" type="submit">Sign in</button>
      <p class="note" style="margin-top:10px">Demo PIN is in js/extras-data.js. This screen reads data stored in this browser only; a real site needs a server.</p></form></div><div style="height:64px"></div>`;
    const bk = bookings().slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), enq = S.get("av_enq", []).slice().reverse(), today = ymd(ist());
    return `<div class="w">${hdr("Admin", "Test-drive bookings and enquiries saved in this browser.", "Admin")}
    <div class="g3 stats"><div class="rv"><b>${bk.length}</b><span>Total bookings</span></div><div class="rv"><b>${bk.filter(b => b.date == today && b.status != "Cancelled").length}</b><span>Today</span></div><div class="rv"><b>${bk.filter(b => b.status == "Pending").length}</b><span>Pending</span></div><div class="rv"><b>${enq.length}</b><span>Enquiries</span></div></div>
    <div class="row" style="margin:18px 0"><button class="btn s" data-csv="book">Export bookings (CSV)</button><button class="btn s o" data-csv="enq">Export enquiries (CSV)</button><button class="btn s o" data-adout="1">Sign out</button></div>
    <h2 class="h2" style="font-size:22px;margin-bottom:10px">Test-drive bookings</h2>${bk.length ? `<div class="tw"><table class="adt"><tr><th>ID</th><th>When</th><th>Car</th><th>Branch</th><th>Customer</th><th>Status</th><th></th></tr>${bk.map(b => `<tr><td>${b.id}</td><td>${b.date}<br>${slotLabel(b.time)}</td><td>${esc(b.car)}</td><td>${esc(b.branchName)}</td><td>${esc(b.name)}<br><a href="tel:${esc(b.phone)}">${esc(b.phone)}</a><br>${esc(b.email)}</td>
      <td><select data-bst="${b.id}" aria-label="Status for ${b.id}">${["Pending", "Confirmed", "Completed", "Cancelled"].map(s => `<option ${b.status == s ? "selected" : ""}>${s}</option>`).join("")}</select></td><td><button class="btn s o" data-bdel="${b.id}">Delete</button></td></tr>`).join("")}</table></div>` : '<p class="emp">No bookings yet.</p>'}
    <h2 class="h2" style="font-size:22px;margin:30px 0 10px">Enquiries</h2>${enq.length ? `<div class="tw"><table class="adt"><tr><th>When</th><th>Name</th><th>Contact</th><th>Car</th><th>Type</th><th>Message</th></tr>${enq.map(q => `<tr><td>${new Date(q.at).toLocaleString("en-IN")}</td><td>${esc(q.name)}</td><td>${esc(q.phone)}<br>${esc(q.email || "")}</td><td>${esc(q.car || "")}</td><td>${esc(q.kind || "")}</td><td>${esc(q.message || "")}</td></tr>`).join("")}</table></div>` : '<p class="emp">No enquiries yet.</p>'}</div><div style="height:64px"></div>`;
  }
  function csv(kind) {
    const rows = kind == "book" ? bookings() : S.get("av_enq", []); if (!rows.length) return toast("Nothing to export");
    const keys = [...new Set(rows.flatMap(Object.keys))], q = x => '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"';
    dl(new Blob([[keys.join(",")].concat(rows.map(r => keys.map(k => q(r[k])).join(","))).join("\n")], { type: "text/csv" }), "autoverse-" + (kind == "book" ? "bookings" : "enquiries") + ".csv");
  }

  /* =====================================================  DEALERS  ===================================================== */
  const inRange = r => { if (!r) return false; const n = ist(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes(); return d >= 1 && d <= 6 && m >= r[0] && m < r[1]; };
  const mapSrc = b => `https://www.openstreetmap.org/export/embed.html?bbox=${b.lng - 0.012}%2C${b.lat - 0.007}%2C${b.lng + 0.012}%2C${b.lat + 0.007}&layer=mapnik&marker=${b.lat}%2C${b.lng}`;
  function branchCard(b, on) {
    const so = inRange(b.sales), se = inRange(b.service);
    return `<article class="br ${on ? "on" : ""}"><button class="brn" data-br="${b.id}" aria-pressed="${on}"><b>${esc(b.name)}</b><small>${esc(b.tag)}</small></button><p>${esc(b.addr)}</p>
      <ul class="hrs">${b.sales ? `<li>Sales: Mon–Sat ${hm(b.sales[0])} – ${hm(b.sales[1])} <span class="pill ${so ? "go" : "no"}">${so ? "Open now" : "Closed now"}</span></li>` : ""}${b.service ? `<li>Service: Mon–Sat ${hm(b.service[0])} – ${hm(b.service[1])} <span class="pill ${se ? "go" : "no"}">${se ? "Open now" : "Closed now"}</span></li>` : ""}</ul>
      <div class="row"><a class="btn s" href="tel:${b.phone}">Call</a><a class="btn s o" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}">Directions</a>${b.sales ? `<a class="btn s o" href="#testdrive">Book a test drive</a>` : ""}</div></article>`;
  }
  const dealersPage = () => `<div class="w">${hdr("Our branches in Chennai", "Showrooms and service centres with opening hours. Tap a branch to see it on the map. Times are Indian Standard Time.", "Dealers")}
    <div class="dl"><div id="brl">${BRANCHES.map((b, i) => branchCard(b, i == 0)).join("")}</div><div class="mp"><iframe id="mpf" title="Map of AUTOVERSE branch" loading="lazy" src="${mapSrc(BRANCHES[0])}"></iframe><p class="note"><a id="mpl" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${BRANCHES[0].lat}&mlon=${BRANCHES[0].lng}#map=16/${BRANCHES[0].lat}/${BRANCHES[0].lng}">View larger map</a> · Map data © OpenStreetMap contributors. Branch details are demo data.</p></div></div></div><div style="height:64px"></div>`;
  function pickBranch(id) { const b = BRANCHES.find(x => x.id == id); if (!b) return; $("#brl").innerHTML = BRANCHES.map(x => branchCard(x, x.id == id)).join(""); $("#mpf").src = mapSrc(b);
    $("#mpl").href = `https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=16/${b.lat}/${b.lng}`; translate($("#brl")); }

  /* =====================================================  ACCESSORIES SHOP  ===================================================== */
  let accCat = "All";
  const cart = () => S.get("av_cart", []);
  function accPage() {
    const cats = ["All", ...new Set(ACCESSORIES.map(a => a.cat))];
    return `<div class="w">${hdr("Accessories & service", "Approximate prices. Add what you need to your enquiry and our team will confirm fitting charges and availability.", "Accessories")}
    <div class="tabs" id="acats">${cats.map(c => `<button data-acat="${c}" class="${c == accCat ? "on" : ""}">${c}</button>`).join("")}</div>
    <div class="ex acx"><div id="acl" class="grid">${accList()}</div><aside class="fs" id="acq" aria-live="polite">${accCart()}</aside></div></div><div style="height:64px"></div>`;
  }
  const accList = () => ACCESSORIES.filter(a => accCat == "All" || a.cat == accCat).map(a => { const on = cart().includes(a.id);
    return `<article class="cd"><div class="cb"><small>${a.cat}</small><h3>${a.name}</h3><p style="color:var(--mu);font-size:14px">${a.desc}</p><div class="pr">${rs(a.price)}<span>Approximate, fitted</span></div>
    <div class="row"><button class="btn s ${on ? "d" : ""}" data-acc="${a.id}" aria-pressed="${on}">${on ? "✓ Added" : "Add to enquiry"}</button></div></div></article>`; }).join("");
  function accCart() {
    const items = cart().map(id => ACCESSORIES.find(a => a.id == id)).filter(Boolean), tot = items.reduce((s, a) => s + a.price, 0);
    return `<h3 style="margin-bottom:10px">Your enquiry</h3>${items.length ? `<ul class="ci">${items.map(a => `<li><span>${a.name}</span><b>${rs(a.price)}</b><button class="btn s o" data-acc="${a.id}" aria-label="Remove ${a.name}">Remove</button></li>`).join("")}</ul><p class="ctot">Estimated total <b>${rs(tot)}</b></p>
    <form id="acf" novalidate><div class="f"><label for="ac-c">Your car (optional)</label><select id="ac-c"><option value="">Not sure</option>${CARS.map(x => `<option>${esc(carName(x))}</option>`).join("")}</select></div>
    <div class="f"><label for="ac-n">Your name</label><input id="ac-n" name="name"><div class="er" data-e="name"></div></div><div class="f"><label for="ac-p">Phone</label><input id="ac-p" name="phone" type="tel"><div class="er" data-e="phone"></div></div><button class="btn" type="submit">Send enquiry</button></form>` : `<p style="color:var(--mu)">Nothing added yet.</p>`}`;
  }
  function accRefresh() { $("#acl").innerHTML = accList(); $("#acq").innerHTML = accCart(); $$("#acats button").forEach(b => b.classList.toggle("on", b.dataset.acat == accCat)); translate($("#app")); }

  /* =====================================================  LANGUAGE  ===================================================== */
  let tObs = null, busy = false;
  function translate(root) {
    root = root || document.body; if (!root) return; busy = true;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) || n.parentNode.closest("[data-notr]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) {
      if (lang == "ta") { const t = n.data.trim(); if (t && TA[t]) { n.__o = n.__o == null ? n.data : n.__o; n.data = n.data.replace(t, TA[t]); } }
      else if (n.__o != null) { n.data = n.__o; n.__o = null; }
    }
    $$("[placeholder]", root).forEach(e => { const o = e.dataset.o || e.getAttribute("placeholder"); if (lang == "ta" && TA_ATTR[o]) { e.dataset.o = o; e.placeholder = TA_ATTR[o]; } else if (e.dataset.o) { e.placeholder = e.dataset.o; delete e.dataset.o; } });
    setTimeout(() => busy = false, 0);
  }
  function setLang(l, quiet) {
    lang = l; S.set("av_lang", l); document.documentElement.lang = l == "ta" ? "ta" : "en";
    const b = $("#lg"); if (b) { b.textContent = l == "ta" ? "English" : "தமிழ்"; b.setAttribute("aria-label", l == "ta" ? "Switch to English" : "Switch to Tamil"); }
    translate(document.body); if (!quiet) toast(l == "ta" ? "மொழி: தமிழ்" : "Language: English");
    if (rec) rec.lang = l == "ta" ? "ta-IN" : "en-IN";
  }

  /* =====================================================  MAX: ASSISTANT + VOICE  ===================================================== */
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  function findCars(t) {
    t = t.toLowerCase(); const hits = [];
    const find = cand => { const m = new RegExp("(^|[^a-z0-9])" + cand.split("").join("[\\s\\-]?") + "(?![a-z0-9])").exec(t); return m ? m.index + m[1].length : -1; };
    CARS.forEach(c => {
      const n = norm(c.name), short = norm(c.name.replace(/ (long wheelbase|gran coupe|clavis)$/i, ""));
      const pos = [norm(carName(c)), n, short].map(find).filter(x => x >= 0);
      if (pos.length) hits.push({ c, pos: Math.min(...pos), len: n.length });
    });
    return hits.filter(h => !hits.some(o => o != h && o.len > h.len && norm(o.c.name).includes(norm(h.c.name)))).sort((a, b) => a.pos - b.pos).map(h => h.c);
  }
  const link = c => `<a href="#car-${c.id}">${esc(carName(c))}</a>`;
  const PAGES = { home: "home", cars: "cars", showroom: "showroom", compare: "compare", contact: "contact", about: "about", dealers: "dealers", dealer: "dealers", branches: "dealers", branch: "dealers", accessories: "accessories", shop: "accessories", finder: "finder", quiz: "finder", wishlist: "wishlist", favourites: "wishlist", favorites: "wishlist", admin: "admin" };
  function money(t) { const m = t.match(/(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|l|crore|crores|cr)\b/); return m ? +m[1] * (/^cr/.test(m[2]) ? 100 : 1) : null; }
  function maxReply(q) {
    const t = q.toLowerCase().trim(), cs = findCars(t), c0 = cs[0], go = h => { location.hash = h; };
    if (!t) return "Ask me about prices, features, test drives or finance.";
    if (/\b(tamil|தமிழ்)\b/.test(t) && /(switch|change|speak|language|in tamil|மாற்று)/.test(t)) { setLang("ta"); return "Switched to Tamil."; }
    if (/\benglish\b/.test(t) && /(switch|change|speak|language)/.test(t)) { setLang("en"); return "Switched to English."; }
    if (/^(hi|hello|hey|vanakkam|good (morning|afternoon|evening))\b/.test(t)) return "Hello! I'm Max. Ask me about prices, features, comparisons, test drives, EMI or our branches.";
    if (/(help|what can you do)/.test(t)) return "Try: “show the Thar in red”, “compare Creta and Seltos”, “SUVs under 15 lakh”, “price of Nexon”, “book a test drive for Harrier” or “where is your showroom?”";
    const col = Object.keys(COLORS).find(k => new RegExp("\\b" + k + "\\b").test(t));
    if (c0 && /\b(show|open|view|see|display|take me|go to)\b/.test(t)) { go("#car-" + c0.id); if (col) { curColor = COLORS[col]; setTimeout(() => { if (!setColor(COLORS[col])) toast("Colour changes work on 3D models. Add models/car" + String(c0.id).padStart(2, "0") + ".glb to enable it."); }, 1500); }
      return `Opening ${link(c0)}${col ? ` in ${col}. Colour change needs the car's 3D model (models/car${String(c0.id).padStart(2, "0")}.glb).` : "."}`; }
    const pg = Object.keys(PAGES).find(k => new RegExp("^(go to|open|take me to|show me|show)\\s+(the\\s+)?(our\\s+)?" + k + "\\b").test(t));
    if (pg) { go("#" + PAGES[pg]); return "Opening " + PAGES[pg] + "."; }
    if (/(test ?drive|book)/.test(t)) { go("#testdrive" + (c0 ? "-" + c0.id : "")); return c0 ? `Let's book a test drive for ${link(c0)}. Pick a date and slot.` : "Opening the test drive booking page."; }
    if (/(compare|\bvs\b|versus)/.test(t) && cs.length >= 2) { CMP.length = 0; cs.slice(0, 3).forEach(c => CMP.push(c.id)); ls.set("av_cmp", CMP); cn(); go("#compare"); return `Comparing ${cs.slice(0, 3).map(link).join(", ")}.`; }
    if (/(save|wishlist|favou?rite)/.test(t) && c0) { if (!wish().includes(c0.id)) toggleWish(c0.id); return `Saved ${link(c0)} to your wishlist.`; }
    if (/on.?road/.test(t) && c0) { const o = onRoad(c0.min, {}); return `${link(c0)} starts at ₹${c0.min} lakh ex-showroom. Estimated on-road in Tamil Nadu is about ${rs(o.total)} for the base variant (approximate).`; }
    if (/(price|cost|how much|rate)/.test(t) && c0) return `${link(c0)}: ${c0.price} (ex-showroom, approximate). See the variant picker on its page for on-road price.`;
    if (/(emi|loan|finance)/.test(t)) return `Every car page has an EMI calculator. ${c0 ? `Open ${link(c0)} to try it.` : `Try it on any <a href="#cars">car page</a>.`}`;
    if (/(fuel cost|running cost|mileage|per month)/.test(t)) { go("#fuelcost" + (c0 ? "-" + c0.id : "")); return "Opening the fuel cost calculator."; }
    if (c0 && /(feature|tell|about|detail|engine|spec|seat|fuel|transmission|what is|info)/.test(t)) return `${link(c0)} is a ${esc(c0.body)}. ${esc(c0.description)} Engine: ${esc(c0.engine)}. Fuel: ${c0.fuel.join(", ")}. Seats: ${esc(c0.seating)}. Price: ${c0.price}.`;
    if (/(hour|timing|open|address|where|location|visit|branch)/.test(t)) return `We have ${BRANCHES.length} branches in Chennai. Main showroom: ${BRANCHES[0].addr}. Sales hours: Mon–Sat ${hm(BRANCHES[0].sales[0])}–${hm(BRANCHES[0].sales[1])}. <a href="#dealers">See all branches and map</a>.`;
    if (/(call|phone|number|contact)/.test(t)) return `Call us on <a href="tel:${CFG.phone}">${CFG.phoneText}</a> or use the <a href="#contact">contact form</a>.`;
    if (/(accessor|service|servicing)/.test(t)) return `See prices on the <a href="#accessories">accessories and service page</a> and add items to your enquiry.`;
    const b = money(t), body = uniq("body").find(x => t.includes(x.toLowerCase())) || (/\bsuvs\b/.test(t) ? "SUV" : null), fuel = FUELS.find(x => t.includes(x.toLowerCase())), sn = (t.match(/(\d)\s*[- ]?\s*seater/) || [])[1];
    if (b || body || fuel || sn || /(cheapest|affordable|lowest|family|best)/.test(t)) {
      let a = CARS.filter(c => (!b || c.min <= b) && (!body || c.body == body) && (!fuel || c.fuel.includes(fuel)) && (!sn || seatMax(c) >= +sn) && (!/family/.test(t) || seatMax(c) >= 6));
      a = a.sort((x, y) => /(cheapest|affordable|lowest)/.test(t) ? x.min - y.min : y.features.length / y.min - x.features.length / x.min).slice(0, 5);
      if (!a.length) return "I couldn't find a match. Try a higher budget or fewer filters, or use the <a href='#finder'>car finder</a>.";
      return `Here are some options${b ? " under ₹" + b + " lakh" : ""}:<br>` + a.map(c => `• ${link(c)} (${c.price})`).join("<br>") + `<br><a href="#finder">Refine with the car finder</a>`;
    }
    if (c0) return `${link(c0)}: ${c0.price}. What would you like to know: features, price, on-road cost, or a test drive?`;
    return "I'm not sure about that. I can help with car prices, features, comparisons, EMI, test drives and branch timings. Try “SUVs under 15 lakh”.";
  }
  let rec = null, listening = false;
  function chat() {
    const box = document.createElement("div");
    box.innerHTML = `<button id="maxb" class="maxb" aria-expanded="false" aria-controls="maxp"><span aria-hidden="true">💬</span> Ask Max</button>
    <section id="maxp" class="maxp" hidden role="dialog" aria-label="Max, the AUTOVERSE assistant"><div class="maxh"><b>Max</b><span>AUTOVERSE assistant</span><button id="maxv" class="maxi" aria-label="Speak to Max" title="Speak">🎤</button><button id="maxx" class="maxi" aria-label="Close chat">✕</button></div>
    <div id="maxm" class="maxm" aria-live="polite"></div><div class="maxq">${["SUVs under 15 lakh", "Compare Creta and Seltos", "Show the Thar in red", "Where is your showroom?"].map(x => `<button data-maxq="${x}">${x}</button>`).join("")}</div>
    <form id="maxf"><input id="maxi" placeholder="Ask about cars, prices, test drives…" autocomplete="off" aria-label="Message for Max"><button class="btn s" type="submit">Send</button></form></section>`;
    document.body.append(...box.children);
    say("bot", "Hi, I'm Max. Ask me about cars, prices, comparisons, test drives or our branches. You can also tap 🎤 and speak.");
  }
  function say(who, html) { const m = $("#maxm"); if (!m) return; const d = document.createElement("div"); d.className = "msg " + who; if (who == "me") { d.setAttribute("data-notr", 1); d.textContent = html; } else d.innerHTML = html; m.appendChild(d); m.scrollTop = m.scrollHeight; if (who == "bot") translate(d); }
  function ask(q) { say("me", q); const r = maxReply(q); setTimeout(() => say("bot", r), 250); if (listening) { try { const u = new SpeechSynthesisUtterance(r.replace(/<[^>]+>/g, " ")); u.lang = lang == "ta" ? "ta-IN" : "en-IN"; speechSynthesis.speak(u); } catch (e) {} } }
  function openChat(on) { const p = $("#maxp"), b = $("#maxb"); p.hidden = !on; b.setAttribute("aria-expanded", on); if (on) $("#maxi").focus(); }
  function voice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say("bot", "Voice input isn't supported in this browser. Try Chrome or Edge, or type your question."); return; }
    if (rec && listening) { rec.stop(); return; }
    rec = new SR(); rec.lang = lang == "ta" ? "ta-IN" : "en-IN"; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onstart = () => { listening = true; $("#maxv").classList.add("on"); $("#maxv").setAttribute("aria-label", "Stop listening"); };
    rec.onend = () => { setTimeout(() => listening = false, 4000); $("#maxv").classList.remove("on"); $("#maxv").setAttribute("aria-label", "Speak to Max"); };
    rec.onerror = e => say("bot", e.error == "not-allowed" ? "Microphone access was blocked. Allow it in the browser settings (needs https)." : "I didn't catch that. Please try again.");
    rec.onresult = e => ask(e.results[0][0].transcript);
    try { rec.start(); } catch (e) {}
  }

  /* =====================================================  A11Y + PWA + INIT  ===================================================== */
  function a11y() {
    $$("label:not([for])").forEach(l => { if (l.querySelector("input,select,textarea")) return; const ctl = l.parentElement.querySelector("input,select,textarea"); if (ctl) { ctl.id = ctl.id || "fx" + (++uid); l.htmlFor = ctl.id; } });
    $$("[data-lb],#zm").forEach(e => { e.tabIndex = 0; e.setAttribute("role", "button"); if (!e.getAttribute("aria-label")) e.setAttribute("aria-label", e.id == "zm" ? "Zoom photo" : "Enlarge photo"); });
    $$("#nav a.on").forEach(a => a.setAttribute("aria-current", "page")); $$("#nav a:not(.on)").forEach(a => a.removeAttribute("aria-current"));
    $("#mb") && $("#mb").setAttribute("aria-expanded", $("#nav").classList.contains("open"));
  }
  function registerSW() {
    if ("serviceWorker" in navigator && (location.protocol == "https:" || location.hostname == "localhost" || location.hostname == "127.0.0.1")) navigator.serviceWorker.register("sw.js").catch(() => {});
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); window.__pwa = e; const b = $("#ib"); if (b) b.hidden = false; });
  }
  function after(h, quiet) {
    hydrate(); $$("[data-qr]").forEach(el => drawQR(el, el.dataset.qr, +el.dataset.size || 150));
    if ($("#fcbox")) fcCalc();
    syncWish(); a11y(); translate($("#app")); translate($("header"));
    const m = $("#app"); if (!quiet && m) { if (after.first) m.focus({ preventScroll: true }); after.first = 1; }
  }
  function init() {
    lang = S.get("av_lang", "en");
    Object.assign(P, { testdrive: tdPage, admin: adminPage, dealers: dealersPage, accessories: accPage, finder: finderPage, wishlist: wishPage, fuelcost: fuelPage, compare: comparePage, qrcodes: qrPage });
    chat(); registerSW(); setLang(lang, true); syncWish();
    tObs = new MutationObserver(() => { if (busy || lang != "ta") return; busy = true; requestAnimationFrame(() => { translate(document.body); }); });
    tObs.observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener("click", onClick); document.addEventListener("change", onChange); document.addEventListener("input", onInput);
    document.addEventListener("submit", onSubmit); document.addEventListener("keydown", onKey);
    const ib = $("#ib"); if (ib) ib.hidden = true;
  }

  /* =====================================================  EVENTS  ===================================================== */
  function onClick(e) {
    const t = e.target.closest("button,a,[role=button]"); if (!t) return; const d = t.dataset;
    if (t.id == "mb") setTimeout(a11y, 0);
    if (d.wish) toggleWish(d.wish);
    if (d.var !== undefined) { V.vi = +d.var; V.eng = 0; refreshVar(); }
    if (d.br) pickBranch(d.br);
    if (d.acat) { accCat = d.acat; accRefresh(); }
    if (d.acc) { let c = cart(); c = c.includes(d.acc) ? c.filter(x => x != d.acc) : [...c, d.acc]; S.set("av_cart", c); accRefresh(); }
    if (d.ics) downloadICS(d.ics);
    if (d.csv) csv(d.csv);
    if (d.adout) { try { sessionStorage.removeItem("av_admin"); } catch (er) {} route(); }
    if (d.bdel && confirm("Delete this booking?")) { S.set("av_book", bookings().filter(b => b.id != d.bdel)); route(); }
    if (d.maxq) { openChat(true); ask(d.maxq); }
    if (d.qrdl) { const cv = $(`[data-qr="${d.qrdl}"] canvas`); if (cv) { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = "qr-car-" + d.qrdl + ".png"; a.click(); } else toast("QR code is not ready yet"); }
    if (t.id == "maxb") openChat($("#maxp").hidden);
    if (t.id == "maxx") { openChat(false); $("#maxb").focus(); }
    if (t.id == "maxv") voice();
    if (t.id == "lg") setLang(lang == "ta" ? "en" : "ta");
    if (t.id == "ib" && window.__pwa) { window.__pwa.prompt(); window.__pwa = null; t.hidden = true; }
    if (t.id == "qzc" && window.__qz) { CMP.length = 0; window.__qz.forEach(id => CMP.push(id)); ls.set("av_cmp", CMP); cn(); }
  }
  function onChange(e) {
    const t = e.target;
    if (t.name == "veng") { V.eng = +t.value; refreshVar(); }
    if (t.dataset && t.dataset.opt) { V.opt[t.dataset.opt] = t.checked; refreshVar(); }
    if (t.id == "td-date" || t.id == "td-br") renderSlots();
    if (t.dataset && t.dataset.bst) { S.set("av_book", bookings().map(b => b.id == t.dataset.bst ? Object.assign(b, { status: t.value }) : b)); toast("Status updated"); }
    if (t.id == "fc-car") { const c = car(t.value); $("#fcwrap").innerHTML = fuelBox(c); fcCalc(); history.replaceState(null, "", "#fuelcost-" + c.id); translate($("#fcwrap")); }
    if (t.name == "stars") $$(".starin label").forEach((l, i) => l.classList.toggle("on", i < +t.value));
  }
  function onInput(e) { const t = e.target; if (t.id == "fc-km" || t.id == "fc-days" || (t.classList && t.classList.contains("fc-pr"))) fcCalc(); }
  function onSubmit(e) {
    const f = e.target;
    if (f.id == "tdf") tdSubmit(f);
    if (f.id == "qzf") finderRun({ budget: f.budget.value, body: f.body.value, fuel: f.fuel.value, seats: f.seats.value });
    if (f.id == "maxf") { const i = $("#maxi"), q = i.value.trim(); if (q) { i.value = ""; ask(q); } }
    if (f.id == "adf") { if ($("#ad-p").value == CFG.adminPin) { try { sessionStorage.setItem("av_admin", "1"); } catch (er) {} route(); } else $(".er", f).textContent = "Incorrect PIN"; }
    if (f.id == "rvf") {
      const v = n => (f[n].value || "").trim(), s = (f.querySelector("[name=stars]:checked") || {}).value, err = {};
      if (!s) err.stars = "Choose a star rating"; if (v("name").length < 2) err.name = "Please enter your name"; if (v("text").length < 5) err.text = "Please write a few words";
      $$(".er", f).forEach(x => x.textContent = err[x.dataset.e] || ""); if (Object.keys(err).length) return;
      const id = $("#rvbox").dataset.car, all = S.get("av_rev", {}); (all[id] = all[id] || []).push({ stars: +s, name: v("name"), text: v("text"), at: new Date().toISOString() }); S.set("av_rev", all);
      const c = car(id); $("#rvbox").outerHTML = reviewsBlock(c); translate($("#rvbox")); toast("Thanks for your review!");
    }
    if (f.id == "acf") {
      const n = $("#ac-n").value.trim(), p = $("#ac-p").value.trim(), er = $$(".er", f); er[0].textContent = n.length > 1 ? "" : "Please enter your name"; er[1].textContent = /^[+\d][\d\s()-]{7,}$/.test(p) ? "" : "Enter a valid phone number";
      if (n.length < 2 || !/^[+\d][\d\s()-]{7,}$/.test(p)) return;
      const items = cart().map(id => ACCESSORIES.find(a => a.id == id)).filter(Boolean), a = S.get("av_enq", []);
      a.push({ name: n, email: "", phone: p, car: $("#ac-c").value, kind: "Accessories & service enquiry", message: items.map(x => x.name + " (" + rs(x.price) + ")").join("; "), at: new Date().toISOString() });
      S.set("av_enq", a); S.set("av_cart", []); accRefresh(); toast("Enquiry sent. Our team will call you.");
    }
  }
  function onKey(e) {
    const t = e.target;
    if ((e.key == "Enter" || e.key == " ") && t.matches && t.matches("[data-lb],#zm") && !t.matches("button,a,input")) { e.preventDefault(); t.click(); }
    if (e.key == "Escape") { const p = $("#maxp"); if (p && !p.hidden) { openChat(false); $("#maxb").focus(); } const l = $(".lb"); if (l) l.remove(); const n = $("#nav"); if (n) n.classList.remove("open"); }
  }

  return { init, after, carMid, carEnd, homeExtra, wishBtn, track };
})();
