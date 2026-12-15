// Generates official HANDYO Google Play Store graphics & Social Media Brand Kit
// using public/brand/logo-white.png and public/brand/icon-512.png.
import fs from "node:fs"
import path from "node:path"
import { chromium } from "playwright"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..")
const pubBrand = path.join(root, "public", "brand")
const playDir = path.join(root, "design", "play-store")
const socialDir = path.join(root, "design", "social-media")
fs.mkdirSync(playDir, { recursive: true })
fs.mkdirSync(socialDir, { recursive: true })

const iconB64 = `data:image/png;base64,${fs.readFileSync(path.join(pubBrand, "icon-512.png")).toString("base64")}`
const logoWhiteB64 = `data:image/png;base64,${fs.readFileSync(path.join(pubBrand, "logo-white.png")).toString("base64")}`
const nikoshB64 = `data:font/woff2;base64,${fs.readFileSync(path.join(root, "src", "fonts", "Nikosh.woff2")).toString("base64")}`

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">`
const BASE_STYLE = `
@font-face{font-family:"Nikosh";src:url("${nikoshB64}") format("woff2");font-weight:400;font-style:normal;font-display:block}
*{box-sizing:border-box}
body{margin:0;font-family:"Noto Sans Bengali","Plus Jakarta Sans",system-ui,sans-serif;overflow:hidden;-webkit-font-smoothing:antialiased}
.display{font-family:"Plus Jakarta Sans","Nikosh","Noto Sans Bengali",sans-serif;font-weight:400;line-height:1.22;letter-spacing:0}
.latin{font-family:"Plus Jakarta Sans",sans-serif}
.ic{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`

const SVG = {
  globe: `<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  ship: `<svg class="ic" viewBox="0 0 24 24"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/></svg>`,
  car: `<svg class="ic" viewBox="0 0 24 24"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
  hotel: `<svg class="ic" viewBox="0 0 24 24"><path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/></svg>`,
  wrench: `<svg class="ic" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  bag: `<svg class="ic" viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  partner: `<svg class="ic" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
}

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" })

async function shot(w, h, html, outPath) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await p.setContent(`<!doctype html><html lang="bn"><head>${FONTS}<style>${BASE_STYLE}</style></head><body>${html}</body></html>`, { waitUntil: "networkidle" })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(200)
  await p.screenshot({ path: outPath })
  await p.close()
  console.log(path.relative(root, outPath), fs.statSync(outPath).size, "bytes")
}

// 1. Maskable PWA icon (512x512) & Google Play Icon (512x512) — crisp white badge inside deep navy+blue brand backdrop
const iconTileHtml = (size) => `
<div style="width:${size}px;height:${size}px;background:radial-gradient(circle at 25% 20%,#1b6ef3 0%,#0b2e7a 55%,#071834 100%);display:grid;place-items:center;position:relative">
  <div style="width:${Math.round(size * 0.66)}px;height:${Math.round(size * 0.66)}px;border-radius:${Math.round(size * 0.16)}px;background:#fff;display:grid;place-items:center;box-shadow:0 ${Math.round(size * 0.04)}px ${Math.round(size * 0.12)}px rgba(3,12,30,.45)">
    <img src="${iconB64}" style="width:${Math.round(size * 0.5)}px;height:${Math.round(size * 0.5)}px;object-fit:contain">
  </div>
</div>`

await shot(512, 512, iconTileHtml(512), path.join(pubBrand, "icon-maskable-512.png"))
await shot(512, 512, iconTileHtml(512), path.join(playDir, "play-icon-512x512.png"))

// 2. Social Profile Avatar (1080x1080) — circular crop safe zone with official mark + HANDYO label
await shot(
  1080,
  1080,
  `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 25% 18%,#1b6ef3 0%,#0b2e7a 55%,#071834 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">
    <div style="width:520px;height:520px;border-radius:132px;background:#fff;display:grid;place-items:center;box-shadow:0 36px 90px rgba(3,12,30,.5)">
      <img src="${iconB64}" style="width:390px;height:390px;object-fit:contain">
    </div>
    <img src="${logoWhiteB64}" style="height:86px;object-fit:contain">
  </div>`,
  path.join(socialDir, "profile-avatar-1080x1080.png"),
)

// 3. Google Play Feature Graphic (1024x500)
await shot(
  1024,
  500,
  `<div style="width:1024px;height:500px;background:radial-gradient(circle at 82% 18%,rgba(255,154,26,.28),transparent 42%),linear-gradient(135deg,#06152e 0%,#0b3286 55%,#1259e8 100%);color:#fff;display:flex;align-items:center;padding:0 58px;gap:42px;position:relative">
    <div style="position:absolute;inset:0;opacity:.09;background-image:radial-gradient(#fff 1.2px,transparent 1.2px);background-size:24px 24px"></div>
    <div style="flex:1;position:relative">
      <img src="${logoWhiteB64}" style="height:56px;object-fit:contain;margin-bottom:20px;display:block">
      <h1 class="display" style="margin:0;font-size:48px;line-height:1.18">কক্সবাজারে যা দরকার,<br>সব এক অ্যাপে।</h1>
      <p style="margin:12px 0 0;font-size:17px;color:#dbeafe;font-weight:600">Home Services · Car & Bike Rental · Resorts · Ship Tickets · Shutki & Achar</p>
      <div style="display:flex;flex-wrap:wrap;gap:9px;margin-top:20px">
        <span style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);padding:7px 14px;border-radius:99px;font-size:13.5px;font-weight:700">✓ যাচাইকৃত টিম ও পার্টনার</span>
        <span style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);padding:7px 14px;border-radius:99px;font-size:13.5px;font-weight:700">✓ দাম আগেই লেখা</span>
        <span style="background:rgba(255,154,26,.25);border:1px solid rgba(255,180,60,.45);padding:7px 14px;border-radius:99px;font-size:13.5px;font-weight:700;color:#fff7ed">handyo.bd</span>
      </div>
    </div>
    <div style="width:296px;background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.22);border-radius:26px;padding:22px;position:relative;box-shadow:0 24px 60px rgba(3,12,30,.45)">
      <div style="font-size:12.5px;color:#bae6fd;font-weight:700;margin-bottom:12px">জনপ্রিয় সেবাসমূহ · কক্সবাজার ও সারা দেশ</div>
      ${[
        ["শিপ টিকিট (সেন্ট মার্টিন)", "সহজ বুকিং"],
        ["গাড়ি, বাইক ও চান্দের গাড়ি", "যাচাইকৃত"],
        ["রিসোর্ট ও হোটেল বুকিং", "সেরা রেট"],
        ["ঘরের সেবা ও লন্ড্রি", "দরজায় সেবা"],
        ["কক্সবাজারের শুঁটকি ও আচার", "সারা দেশে"],
      ]
        .map(
          ([a, b]) =>
            `<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.1);margin-bottom:8px;font-size:13px;font-weight:700"><span>${a}</span><span style="color:#fde68a;font-size:11.5px">${b}</span></div>`,
        )
        .join("")}
    </div>
  </div>`,
  path.join(playDir, "feature-graphic-1024x500.png"),
)

// 4. Facebook Page Cover (1640x924 — safe center band for desktop + mobile, website Nikosh + Noto Sans Bengali + Plus Jakarta Sans)
await shot(
  1640,
  924,
  `<div style="width:1640px;height:924px;background:radial-gradient(circle at 80% 22%,rgba(255,154,26,.3),transparent 42%),linear-gradient(135deg,#06152e 0%,#0b3286 52%,#1259e8 100%);color:#fff;display:flex;align-items:center;justify-content:center;padding:120px 140px;position:relative">
    <div style="position:absolute;inset:0;opacity:.08;background-image:radial-gradient(#fff 1.5px,transparent 1.5px);background-size:28px 28px"></div>
    <div style="width:100%;max-width:1280px;display:flex;align-items:center;justify-content:space-between;gap:56px;position:relative">
      <div style="flex:1">
        <img src="${logoWhiteB64}" style="height:82px;object-fit:contain;margin-bottom:26px;display:block">
        <h1 class="display" style="margin:0;font-size:74px;line-height:1.16">কক্সবাজারে যা দরকার,<br>সব এক জায়গায়।</h1>
        <p style="margin:20px 0 0;font-size:25px;color:#dbeafe;font-weight:500;line-height:1.45">ঘরের সেবা · গাড়ি-বাইক-চান্দের গাড়ি · রিসোর্ট · শিপ টিকিট · শুঁটকি ও আচার</p>
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:32px">
          <span class="latin" style="display:inline-flex;align-items:center;gap:10px;background:#fff;color:#0b1f3a;padding:13px 28px;border-radius:99px;font-size:22px;font-weight:800">${SVG.globe}handyo.bd</span>
          <span class="latin" style="display:inline-flex;align-items:center;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);padding:13px 26px;border-radius:99px;font-size:21px;font-weight:700">@handyobd</span>
        </div>
      </div>
      <div style="width:360px;height:360px;border-radius:84px;background:#fff;display:grid;place-items:center;box-shadow:0 36px 90px rgba(3,12,30,.5)">
        <img src="${iconB64}" style="width:268px;height:268px;object-fit:contain">
      </div>
    </div>
  </div>`,
  path.join(socialDir, "facebook-cover-1640x924.png"),
)

// 5. YouTube Channel Banner (2560x1440 — strict 1546x423 center safe zone!)
await shot(
  2560,
  1440,
  `<div style="width:2560px;height:1440px;background:radial-gradient(circle at 75% 30%,rgba(255,154,26,.24),transparent 38%),linear-gradient(135deg,#051226 0%,#0b3286 55%,#1259e8 100%);color:#fff;display:grid;place-items:center;position:relative">
    <div style="position:absolute;inset:0;opacity:.07;background-image:radial-gradient(#fff 1.6px,transparent 1.6px);background-size:32px 32px"></div>
    <div style="width:1440px;height:380px;display:flex;align-items:center;justify-content:space-between;gap:56px;position:relative;padding:0 36px">
      <div style="width:270px;height:270px;border-radius:64px;background:#fff;display:grid;place-items:center;box-shadow:0 28px 70px rgba(3,12,30,.5);flex:none">
        <img src="${iconB64}" style="width:200px;height:200px;object-fit:contain">
      </div>
      <div style="flex:1">
        <img src="${logoWhiteB64}" style="height:84px;object-fit:contain;margin-bottom:18px;display:block">
        <div class="display" style="font-size:52px;line-height:1.2">ভরসার সেবা, সারা বাংলাদেশে · কক্সবাজার থেকে</div>
        <div class="latin" style="margin-top:14px;font-size:24px;color:#dbeafe;font-weight:600">Home Services · Car & Bike Rental · Resorts · Ship Tickets · Shutki & Achar · handyo.bd</div>
      </div>
    </div>
  </div>`,
  path.join(socialDir, "youtube-banner-2560x1440.png"),
)

// 6. Launch Post / Pinned Post (1080x1080 — Facebook & Instagram, exact website Nikosh + Noto Sans Bengali + Plus Jakarta Sans)
await shot(
  1080,
  1080,
  `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 82% 16%,rgba(255,154,26,.3),transparent 42%),linear-gradient(150deg,#06152e 0%,#0b3286 52%,#1259e8 100%);color:#fff;padding:70px;display:flex;flex-direction:column;justify-content:space-between;position:relative">
    <div style="position:absolute;inset:0;opacity:.08;background-image:radial-gradient(#fff 1.5px,transparent 1.5px);background-size:28px 28px"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;position:relative">
      <img src="${logoWhiteB64}" style="height:64px;object-fit:contain">
      <span style="background:rgba(255,154,26,.22);border:1px solid rgba(255,190,80,.5);padding:10px 22px;border-radius:99px;font-size:20px;font-weight:600;color:#fff7ed">কক্সবাজার · সারা বাংলাদেশ</span>
    </div>
    <div style="position:relative">
      <h1 class="display" style="margin:0;font-size:80px;line-height:1.15">কক্সবাজারে যা দরকার,<br>সব এখন <span class="latin" style="font-weight:800;font-size:66px;color:#fbbf24;letter-spacing:-0.02em">HANDYO</span>-তে!</h1>
      <p style="margin:20px 0 0;font-size:25px;color:#dbeafe;font-weight:500;line-height:1.45">যাচাই করা টিম ও পার্টনার · কোনো লুকানো চার্জ নেই · ক্যাশ, বিকাশ ও নগদ পেমেন্ট</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:34px">
        ${[
          [SVG.ship, "সেন্ট মার্টিন শিপ টিকিট", "সরাসরি সিট ও রেট"],
          [SVG.car, "গাড়ি, বাইক ও চান্দের গাড়ি", "ড্রাইভারসহ / সেলফ"],
          [SVG.hotel, "রিসোর্ট ও হোটেল বুকিং", "যাচাইকৃত হোটেল"],
          [SVG.wrench, "ঘরের সব সেবা ও লন্ড্রি", "দরজায় দ্রুত সার্ভিস"],
          [SVG.bag, "কক্সবাজারের শুঁটকি ও আচার", "সারা দেশে হোম ডেলিভারি"],
          [SVG.partner, "পার্টনার হোন", "গাড়ি, রিসোর্ট বা দোকান"],
        ]
          .map(
            ([ic, a, b]) =>
              `<div style="display:flex;align-items:flex-start;gap:14px;background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.22);border-radius:20px;padding:18px 20px"><span style="width:42px;height:42px;border-radius:12px;background:rgba(251,191,36,.18);color:#fde68a;display:grid;place-items:center;flex:none;margin-top:2px">${ic}</span><div><div class="display" style="font-size:27px;line-height:1.2;color:#fff">${a}</div><div style="font-size:17px;color:#bae6fd;margin-top:4px;font-weight:500">${b}</div></div></div>`,
          )
          .join("")}
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.24);border-radius:22px;padding:20px 28px;position:relative">
      <div style="display:inline-flex;align-items:center;gap:12px;font-size:26px;font-weight:600">${SVG.globe}<span>ভিজিট করুন:</span> <span class="latin" style="font-weight:800;color:#fde68a">handyo.bd</span></div>
      <div class="latin" style="font-size:22px;font-weight:700;color:#e0f2fe">@handyobd</div>
    </div>
  </div>`,
  path.join(socialDir, "social-launch-post-1080x1080.png"),
)

await browser.close()
console.log("ALL HANDYO BRAND KIT & PLAY STORE ASSETS READY")
