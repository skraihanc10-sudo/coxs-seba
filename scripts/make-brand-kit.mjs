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

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@500;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">`
const BASE_STYLE = `*{box-sizing:border-box}body{margin:0;font-family:"Plus Jakarta Sans","Noto Sans Bengali",system-ui,sans-serif;overflow:hidden}`

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" })

async function shot(w, h, html, outPath) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await p.setContent(`<!doctype html><html><head>${FONTS}<style>${BASE_STYLE}</style></head><body>${html}</body></html>`, { waitUntil: "networkidle" })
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
      <h1 style="margin:0;font-size:41px;line-height:1.2;font-weight:800">কক্সবাজারে যা দরকার,<br>সব এক অ্যাপে।</h1>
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

// 4. Facebook Page Cover (1640x924 — safe center band for desktop + mobile)
await shot(
  1640,
  924,
  `<div style="width:1640px;height:924px;background:radial-gradient(circle at 80% 22%,rgba(255,154,26,.3),transparent 42%),linear-gradient(135deg,#06152e 0%,#0b3286 52%,#1259e8 100%);color:#fff;display:flex;align-items:center;justify-content:center;padding:120px 140px;position:relative">
    <div style="position:absolute;inset:0;opacity:.08;background-image:radial-gradient(#fff 1.5px,transparent 1.5px);background-size:28px 28px"></div>
    <div style="width:100%;max-width:1280px;display:flex;align-items:center;justify-content:space-between;gap:56px;position:relative">
      <div style="flex:1">
        <img src="${logoWhiteB64}" style="height:82px;object-fit:contain;margin-bottom:26px;display:block">
        <h1 style="margin:0;font-size:58px;line-height:1.18;font-weight:800">কক্সবাজারে যা দরকার,<br>সব এক জায়গায়।</h1>
        <p style="margin:18px 0 0;font-size:24px;color:#dbeafe;font-weight:600">ঘরের সেবা · গাড়ি-বাইক-চান্দের গাড়ি · রিসোর্ট · শিপ টিকিট · শুঁটকি ও আচার</p>
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:30px">
          <span style="background:#fff;color:#0b1f3a;padding:12px 26px;border-radius:99px;font-size:22px;font-weight:800">🌐 handyo.bd</span>
          <span style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);padding:12px 24px;border-radius:99px;font-size:21px;font-weight:700">@handyobd</span>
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
        <div style="font-size:42px;font-weight:800;line-height:1.2">ভরসার সেবা, সারা বাংলাদেশে · কক্সবাজার থেকে</div>
        <div style="margin-top:14px;font-size:25px;color:#dbeafe;font-weight:600">Home Services · Car & Bike Rental · Resorts · Ship Tickets · Shutki & Achar · handyo.bd</div>
      </div>
    </div>
  </div>`,
  path.join(socialDir, "youtube-banner-2560x1440.png"),
)

// 6. Launch Post / Pinned Post (1080x1080 — Facebook & Instagram)
await shot(
  1080,
  1080,
  `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 82% 16%,rgba(255,154,26,.3),transparent 42%),linear-gradient(150deg,#06152e 0%,#0b3286 52%,#1259e8 100%);color:#fff;padding:74px;display:flex;flex-direction:column;justify-content:space-between;position:relative">
    <div style="position:absolute;inset:0;opacity:.08;background-image:radial-gradient(#fff 1.5px,transparent 1.5px);background-size:28px 28px"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;position:relative">
      <img src="${logoWhiteB64}" style="height:64px;object-fit:contain">
      <span style="background:rgba(255,154,26,.22);border:1px solid rgba(255,190,80,.5);padding:10px 22px;border-radius:99px;font-size:20px;font-weight:800;color:#fff7ed">কক্সবাজার · সারা বাংলাদেশ</span>
    </div>
    <div style="position:relative">
      <h1 style="margin:0;font-size:66px;line-height:1.18;font-weight:800">কক্সবাজারে যা দরকার,<br>সব এখন <span style="color:#fbbf24">HANDYO</span>-তে!</h1>
      <p style="margin:22px 0 0;font-size:26px;color:#dbeafe;line-height:1.45">যাচাই করা টিম ও পার্টনার · কোনো লুকানো চার্জ নেই · ক্যাশ, বিকাশ ও নগদ পেমেন্ট</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:38px">
        ${[
          ["🚢 সেন্ট মার্টিন শিপ টিকিট", "সরাসরি সিট ও রেট"],
          ["🚗 গাড়ি, বাইক ও চান্দের গাড়ি", "ড্রাইভারসহ / সেলফ"],
          ["🏨 রিসোর্ট ও হোটেল বুকিং", "যাচাইকৃত হোটেল"],
          ["🔧 ঘরের সব সেবা ও লন্ড্রি", "দরজায় দ্রুত সার্ভিস"],
          ["🐟 কক্সবাজারের শুঁটকি ও আচার", "সারা দেশে হোম ডেলিভারি"],
          ["🤝 পার্টনার হোন", "গাড়ি, রিসোর্ট বা দোকান"],
        ]
          .map(
            ([a, b]) =>
              `<div style="background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:18px 20px"><div style="font-size:22px;font-weight:800">${a}</div><div style="font-size:17px;color:#bae6fd;margin-top:4px;font-weight:600">${b}</div></div>`,
          )
          .join("")}
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:22px;padding:20px 28px;position:relative">
      <div style="font-size:26px;font-weight:800">🌐 ভিজিট করুন: <span style="color:#fde68a">handyo.bd</span></div>
      <div style="font-size:22px;font-weight:700;color:#e0f2fe">@handyobd</div>
    </div>
  </div>`,
  path.join(socialDir, "social-launch-post-1080x1080.png"),
)

await browser.close()
console.log("ALL HANDYO BRAND KIT & PLAY STORE ASSETS READY")
