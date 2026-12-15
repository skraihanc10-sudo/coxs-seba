// Generates a 7-day, 28-post (4 posts/day) HANDYO Facebook content pack
// using the exact HANDYO website fonts (Nikosh + Noto Sans Bengali + Plus Jakarta Sans)
// and real service/product photos from public/.
// Usage: node scripts/generate-social-week.mjs [--start=2026-12-14] [--stage-dir=...]
import fs from "node:fs"
import path from "node:path"
import { chromium } from "playwright"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..")
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")))
const startDateStr = args.start || "2026-12-14"
const stageDir = args["stage-dir"] || ""

const outDir = path.join(root, "design", "social-media", `week-${startDateStr}`)
fs.mkdirSync(outDir, { recursive: true })
if (stageDir) fs.mkdirSync(stageDir, { recursive: true })

const b64 = (rel, mime = "image/jpeg") => {
  const full = path.join(root, rel)
  return `data:${mime};base64,${fs.readFileSync(full).toString("base64")}`
}

const iconB64 = b64("public/brand/icon-512.png", "image/png")
const logoWhiteB64 = b64("public/brand/logo-white.png", "image/png")
const logoDarkB64 = b64("public/brand/logo.png", "image/png")
const nikoshB64 = b64("src/fonts/Nikosh.woff2", "font/woff2")

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">`
const BASE_STYLE = `
@font-face{font-family:"Nikosh";src:url("${nikoshB64}") format("woff2");font-weight:400;font-style:normal;font-display:block}
*{box-sizing:border-box}
body{margin:0;width:1080px;height:1080px;overflow:hidden;font-family:"Noto Sans Bengali","Plus Jakarta Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.display{font-family:"Plus Jakarta Sans","Nikosh","Noto Sans Bengali",sans-serif;font-weight:400;line-height:1.18;letter-spacing:0}
.latin{font-family:"Plus Jakarta Sans",sans-serif}
.ic{width:22px;height:22px;flex:none;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}`

const SVG = {
  globe: `<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  check: `<svg class="ic" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>`,
  arrow: `<svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  shield: `<svg class="ic" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>`,
  spark: `<svg class="ic" viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>`,
}

// 4 daily slots (Asia/Dhaka)
const SLOTS = [
  { key: "slot1", time24: "10:00", hour12: "10", minute: "00", meridiem: "AM", tpl: "service" },
  { key: "slot2", time24: "14:00", hour12: "02", minute: "00", meridiem: "PM", tpl: "system" },
  { key: "slot3", time24: "18:00", hour12: "06", minute: "00", meridiem: "PM", tpl: "travel" },
  { key: "slot4", time24: "21:30", hour12: "09", minute: "30", meridiem: "PM", tpl: "solution" },
]

function addDays(isoDate, n) {
  const [y, m, d] = isoDate.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + n))
  return dt.toISOString().slice(0, 10)
}

const POSTS = [
  // DAY 1
  {
    day: 0, slot: 0,
    badge: "সেন্ট মার্টিন শিপ টিকিট",
    title: "সেন্ট মার্টিন শিপ টিকিট,<br>সরাসরি আসল রেটে!",
    sub: "দালাল বা বাড়তি ঝামেলা ছাড়াই কর্ণফুলী, বে ওয়ান ও বার আউলিয়া শিপের সিট বুক করুন।",
    points: ["সরাসরি সিট ও রেট", "কোনো লুকানো চার্জ নেই", "তাৎক্ষণিক কনফার্মেশন"],
    photo: "public/services/saint-martin.jpg",
    cta: "টিকিট দেখুন: handyo.bd",
    caption: `সেন্ট মার্টিন যাওয়ার প্ল্যান করছেন? এখন দালাল বা অতিরিক্ত ঝামেলা ছাড়াই সরাসরি আসল রেটে শিপ টিকিট বুক করুন HANDYO-তে! 🚢🌊\n\n✅ কর্ণফুলী এক্সপ্রেস, বে ওয়ান ও বার আউলিয়া\n✅ বুকিংয়ের আগেই সিট ও ভাড়া স্পষ্ট দেখা যায়\n✅ কোনো লুকানো চার্জ নেই · ক্যাশ, বিকাশ ও নগদ পেমেন্ট\n\n🌐 এখনই বুক করুন: https://handyo.bd\n📩 ইমেইল: hello@handyo.bd\n\n#HANDYO #HandyoBD #SaintMartin #সেন্টমার্টিন #ShipTicket #CoxsBazar`,
  },
  {
    day: 0, slot: 1,
    badge: "HANDYO সিস্টেম · স্বচ্ছ মূল্য",
    title: "কাজ শুরুর আগেই দাম জানুন,<br>কোনো লুকানো চার্জ নেই!",
    sub: "বুকিং করার আগেই প্রতিটি সার্ভিসের স্পষ্ট রেট দেখে নিশ্চিন্তে অর্ডার করুন।",
    cards: [
      ["০১", "স্পষ্ট রেট কার্ড", "ঘরের সেবা থেকে গাড়ি ভাড়া — প্রতিটি রেট আগে থেকেই লেখা"],
      ["০২", "কোনো দরদামের ঝামেলা নেই", "কাজ শেষে বাড়তি বিল বা সারপ্রাইজ চার্জ নয়"],
      ["০৩", "ডিজিটাল রসিদ", "প্রতিটি বুকিংয়ের পূর্ণ বিবরণ ও হিসাব আপনার অ্যাকাউন্টে"],
    ],
    cta: "দাম দেখুন: handyo.bd",
    caption: `সার্ভিস নেওয়ার পর বাড়তি বিলের দুশ্চিন্তা আর নয়! HANDYO-তে প্রতিটি কাজের দাম বুকিংয়ের আগেই স্পষ্টভাবে লেখা থাকে। 💙✨\n\n✅ ১০০% স্বচ্ছ রেট কার্ড\n✅ দরদামের ঝামেলা ছাড়াই ন্যায্য মূল্য\n✅ কাজ শেষে ডিজিটাল রসিদ ও গ্যারান্টিড সার্ভিস\n\nঘরের সেবা, গাড়ি, রিসোর্ট বা শুঁটকি-আচার — যা দরকার, ভরসায় বুক করুন।\n🌐 ভিজিট করুন: https://handyo.bd\n\n#HANDYO #HandyoBD #TransparentPricing #CoxsBazar #Bangladesh`,
  },
  {
    day: 0, slot: 2,
    badge: "মেরিন ড্রাইভ স্পেশাল",
    title: "চান্দের গাড়ি ও জিপে ঘুরুন<br>পুরো মেরিন ড্রাইভ!",
    sub: "হিমছড়ি, ইনানী, পাটুয়ারটেক ও টেকনাফ — অভিজ্ঞ ড্রাইভারসহ যাচাইকৃত গাড়ি।",
    points: ["ড্রাইভারসহ নিরাপদ ভ্রমণ", "গ্রুপ ও ফ্যামিলি ট্যুর", "আগেই নির্ধারিত ভাড়া"],
    photo: "public/demo/vehicles/chander-gari-long-yellow.jpg",
    cta: "গাড়ি বুক করুন: handyo.bd",
    caption: `কক্সবাজারের আসল আনন্দ মেরিন ড্রাইভের খোলা বাতাসে চান্দের গাড়ি ভ্রমণ! 🚙🌴\n\nহিমছড়ি, ইনানী বিচ, পাটুয়ারটেক কিংবা টেকনাফ — পরিবার বা বন্ধুদের গ্রুপ ট্যুরের জন্য যাচাইকৃত চান্দের গাড়ি ও জিপ বুক করুন এক ক্লিকেই।\n\n✅ অভিজ্ঞ ও যাচাইকৃত ড্রাইভার\n✅ আগেই নির্ধারিত ভাড়া · কোনো বাড়তি ঝামেলা নেই\n✅ সকাল ৮টা – রাত ১০টা সাপোর্ট\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #MarineDrive #ChanderGari #চান্দেরগাড়ি #CoxsBazarTour`,
  },
  {
    day: 0, slot: 3,
    badge: "দ্রুত হোম সার্ভিস",
    title: "হঠাৎ এসি বা ফ্রিজ নষ্ট?<br>দক্ষ টেকনিশিয়ান দরজায়!",
    sub: "এসি সার্ভিসিং, গ্যাস রিফিল, ইন্সটলেশন ও ফ্রিজ মেরামতে নির্ভরযোগ্য সমাধান।",
    points: ["এসি ক্লিনিং ও গ্যাস রিফিল", "সব ব্র্যান্ডের ফ্রিজ মেরামত", "যাচাইকৃত অভিজ্ঞ টেকনিশিয়ান"],
    photo: "public/services/ac-fridge.jpg",
    cta: "সার্ভিস নিন: handyo.bd",
    caption: `বাসার এসি ঠান্ডা হচ্ছে না বা ফ্রিজ হঠাৎ বন্ধ হয়ে গেছে? এখন আর লোক খুঁজতে সময় নষ্ট নয়! ❄️🔧\n\nHANDYO-তে যাচাইকৃত টেকনিশিয়ান বুক করুন কয়েক সেকেন্ডেই:\n✅ এসি ডিপ সার্ভিসিং ও ওয়াশ\n✅ এসি গ্যাস রিফিল ও ইন্সটলেশন\n✅ ফ্রিজ কম্প্রেসার ও কুলিং মেরামত\n\n🌐 এখনই বুক করুন: https://handyo.bd\n\n#HANDYO #ACService #FridgeRepair #HomeServices #CoxsBazar`,
  },

  // DAY 2
  {
    day: 1, slot: 0,
    badge: "ডোর-টু-ডোর লন্ড্রি",
    title: "কাপড় ধোয়া ও ইস্ত্রি এখন<br>বাসা থেকেই পিকআপ-ডেলিভারি!",
    sub: "ওয়াশ, আয়রন, ড্রাই ক্লিনিং, কম্বল ও পর্দা — পরিপাটি হয়ে সময়মতো আপনার দরজায়।",
    points: ["রাইডার বাসা থেকে নিয়ে যাবে", "ড্রাই ক্লিনিং ও স্যুট কেয়ার", "হোটেল লিনেন সার্ভিস"],
    photo: "public/services/laundry.jpg",
    cta: "লন্ড্রি অর্ডার: handyo.bd",
    caption: `ব্যস্ত জীবনে কাপড় ধোয়া-ইস্ত্রির ঝামেলা ছেড়ে দিন HANDYO-এর ওপর! 👔🧺\n\nরাইডার সরাসরি আপনার বাসা বা হোটেল থেকে কাপড় পিকআপ করবে এবং পরিষ্কার-ইস্ত্রি করে সময়মতো পৌঁছে দেবে।\n\n✅ পিস অনুযায়ী স্পষ্ট রেট\n✅ শার্ট, প্যান্ট, শাড়ি, স্যুট, কম্বল ও পর্দা ক্লিনিং\n✅ ৫০০ টাকার ওপর অর্ডারে ফ্রি পিকআপ-ডেলিভারি সুবিধা\n\n🌐 অর্ডার করুন: https://handyo.bd\n\n#HANDYO #LaundryService #DryCleaning #লন্ড্রি #CoxsBazar`,
  },
  {
    day: 1, slot: 1,
    badge: "HANDYO সিস্টেম · সহজ পেমেন্ট",
    title: "ক্যাশ, বিকাশ বা নগদ —<br>আপনার সুবিধামতো পেমেন্ট!",
    sub: "সার্ভিস হোক বা শুঁটকি-আচার অর্ডার, পেমেন্ট সিস্টেম একদম সহজ ও নিরাপদ।",
    cards: [
      ["ক্যাশ", "কাজ শেষে সরাসরি পেমেন্ট", "সার্ভিস বুঝে পেয়ে নিশ্চিন্তে ক্যাশ পেমেন্ট করুন"],
      ["বিকাশ", "দ্রুত মোবাইল ব্যাংকিং", "বুকিং বা শপ অর্ডারে সহজ bKash পেমেন্ট"],
      ["নগদ", "তাৎক্ষণিক ডিজিটাল পেমেন্ট", "সারা দেশের অর্ডারে নিরাপদ Nagad সুবিধা"],
    ],
    cta: "অর্ডার করুন: handyo.bd",
    caption: `অনলাইন সার্ভিস বা প্রোডাক্ট অর্ডারে পেমেন্ট নিয়ে কোনো ঝামেলা নেই! 💳✨\n\nHANDYO-তে আপনি পাচ্ছেন:\n✅ কাজ শেষে ক্যাশ অন ডেলিভারি / ক্যাশ পেমেন্ট\n✅ বিকাশ (bKash) ও নগদ (Nagad) পেমেন্ট সুবিধা\n✅ স্পেশাল কুপন কোডে ছাড় পাওয়ার সুযোগ\n\n🌐 ভিজিট করুন: https://handyo.bd\n\n#HANDYO #bKash #Nagad #CashOnDelivery #HandyoBD`,
  },
  {
    day: 1, slot: 2,
    badge: "সারা দেশে হোম ডেলিভারি",
    title: "কক্সবাজারের আসল শুঁটকি,<br>এখন সরাসরি আপনার বাসায়!",
    sub: "লইট্টা, ছুরি, ইলিশ, লাক্ষা ও চ্যাপা — কেমিক্যালমুক্ত খাঁটি স্বাদ, নিরাপদ প্যাকিংয়ে।",
    points: ["১০০% বাছাইকৃত ও পরিষ্কার", "স্বাস্থ্যসম্মত সিলড প্যাক", "সারা বাংলাদেশে হোম ডেলিভারি"],
    photo: "public/services/shutki.jpg",
    cta: "শুঁটকি অর্ডার: handyo.bd",
    caption: `কক্সবাজারের আসল, কেমিক্যালমুক্ত শুঁটকির স্বাদ এখন পাবেন দেশের যেকোনো প্রান্তে বসেই! 🐟✨\n\nআমাদের সংগ্রহে থাকছে:\n✅ প্রিমিয়াম লইট্টা ও ছুরি শুঁটকি\n✅ ইলিশ, লাক্ষা, চ্যাপা ও চিংড়ি শুঁটকি\n✅ রেডি শুঁটকি ভর্তা ও স্পেশাল কম্বো প্যাক\n\nসারা বাংলাদেশে নিরাপদ হোম ডেলিভারি।\n🌐 অর্ডার করুন: https://handyo.bd\n\n#HANDYO #CoxsBazarShutki #শুঁটকি #DriedFish #HomeDeliveryBD`,
  },
  {
    day: 1, slot: 3,
    badge: "জরুরি ইলেকট্রিশিয়ান",
    title: "ফ্যান, লাইট, ওয়্যারিং বা<br>IPS সমস্যা? দ্রুত সমাধান!",
    sub: "বাসা বা অফিসের যেকোনো ইলেকট্রিক কাজে প্রশিক্ষিত ও যাচাইকৃত ইলেকট্রিশিয়ান।",
    points: ["ফ্যান-লাইট ও সুইচবোর্ড", "IPS ও মিটার কানেকশন", "নিরাপদ শর্ট-সার্কিট মেরামত"],
    photo: "public/services/electrician.jpg",
    cta: "ইলেকট্রিশিয়ান ডাকুন: handyo.bd",
    caption: `বাসার সুইচবোর্ড পুড়ে গেছে, ফ্যান চলছে না বা IPS কানেকশনে সমস্যা? ঝুঁকি না নিয়ে ডাকুন HANDYO-র যাচাইকৃত ইলেকট্রিশিয়ান! ⚡🔧\n\n✅ ফ্যান, লাইট ও ঝাড়বাতি ইন্সটলেশন\n✅ নতুন ওয়্যারিং ও সার্কিট ব্রেকার চেক\n✅ IPS, ইনভার্টার ও সাব-মিটার সেটআপ\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #Electrician #HomeRepair #ইলেকট্রিশিয়ান #CoxsBazar`,
  },

  // DAY 3 — 16 DECEMBER VICTORY DAY & WINTER TOUR SPECIAL
  {
    day: 2, slot: 0,
    badge: "১৬ ডিসেম্বর · শীতকালীন ট্যুর",
    title: "বিজয় দিবসের ছুটিতে<br>সেরা রিসোর্ট ও হোটেল বুকিং!",
    sub: "কলাতলী, সুগন্ধা ও মেরিন ড্রাইভে যাচাইকৃত হোটেল-রিসোর্ট সরাসরি সেরা রেটে।",
    points: ["আসল ছবি ও যাচাইকৃত রুম", "পরিবার ও কাপল-ফ্রেন্ডলি", "সহজ অনলাইন বুকিং"],
    photo: "public/services/resort-booking.jpg",
    cta: "রিসোর্ট দেখুন: handyo.bd",
    caption: `মহান বিজয় দিবসের শুভেচ্ছা! 🇧🇩✨ ছুটিতে কক্সবাজার ঘুরতে আসছেন? ঝামেলা ছাড়াই যাচাইকৃত রিসোর্ট ও হোটেল রুম বুক করুন HANDYO-তে!\n\n✅ কলাতলী, সুগন্ধা ও ইনানীতে সেরা লোকেশন\n✅ আসল ছবি, স্পষ্ট ভাড়া ও কোনো হিডেন চার্জ নেই\n✅ পরিবার, কাপল ও গ্রুপের জন্য নিরাপদ রিসোর্ট\n\n🌐 রিসোর্ট দেখুন: https://handyo.bd\n\n#HANDYO #VictoryDay #CoxsBazarResort #HotelBooking #কক্সবাজার`,
  },
  {
    day: 2, slot: 1,
    badge: "HANDYO সিস্টেম · নিরাপত্তা ও ভরসা",
    title: "১০০% যাচাইকৃত টিম ও<br>বিশ্বস্ত পার্টনার নেটওয়ার্ক!",
    sub: "আপনার বাসা হোক বা পরিবারের ভ্রমণ — নিরাপত্তাই আমাদের প্রথম অগ্রাধিকার।",
    cards: [
      ["যাচাইকৃত কর্মী", "পরিচয় ও দক্ষতা যাচাই", "প্রতিটি টেকনিশিয়ান ও কর্মী রেজিস্টার্ড ও অভিজ্ঞ"],
      ["যাচাইকৃত পার্টনার", "হোটেল, গাড়ি ও দোকান", "সেরা মানের পার্টনারদের সাথেই আমাদের সরাসরি চুক্তি"],
      ["রিভিউ ও মান নিয়ন্ত্রণ", "প্রতিটি কাজের পর ফিডব্যাক", "গ্রাহকের সন্তুষ্টি নিশ্চিত করতে নিয়মিত মনিটরিং"],
    ],
    cta: "বিস্তারিত: handyo.bd",
    caption: `অচেনা কাউকে বাসায় ডাকা বা ভ্রমণে গাড়ি-রিসোর্ট বুক করায় সবচেয়ে বড় বিষয় হলো ভরসা! 🛡️💙\n\nHANDYO-তে প্রতিটি টেকনিশিয়ান, ড্রাইভার, রিসোর্ট ও শপ পার্টনার আমাদের নিজস্ব টিম দ্বারা যাচাইকৃত।\n\n✅ নিরাপদ ও ভদ্র ব্যবহার\n✅ প্রতিশ্রুত সময়ে সেবা\n✅ কাজ শেষে রিভিউ ও সাপোর্ট সিস্টেম\n\n🌐 ভিজিট করুন: https://handyo.bd\n\n#HANDYO #TrustedService #VerifiedPartners #HandyoBD`,
  },
  {
    day: 2, slot: 2,
    badge: "বাইক ও স্কুটার রেন্টাল",
    title: "স্কুটার বা বাইক ভাড়ায়<br>স্বাধীনভাবে ঘুরুন কক্সবাজার!",
    sub: "মেরিন ড্রাইভের সূর্যাস্ত উপভোগ করুন পছন্দের স্কুটার বা বাইকে — ঘণ্টা বা দিনভিত্তিক।",
    points: ["Dio, RayZR, FZ, R15 ও Gixxer", "হেলমেট ও কাগজপত্রসহ ফিট গাড়ি", "সহজ শর্তে দ্রুত ডেলিভারি"],
    photo: "public/demo/vehicles/scooter-dio.jpg",
    cta: "বাইক বুক করুন: handyo.bd",
    caption: `নিজের মতো করে মেরিন ড্রাইভ ও কক্সবাজার ঘুরে দেখতে চান? HANDYO থেকে ভাড়া নিন ফিট ও ক্লিন স্কুটার অথবা বাইক! 🛵🌊\n\n✅ স্কুটার (Dio, RayZR) এবং স্পোর্টস বাইক (FZ, Gixxer, R15)\n✅ ঘণ্টাভিত্তিক ও সারাদিনের সাশ্রয়ী প্যাকেজ\n✅ হেলমেট ও বৈধ কাগজপত্রসহ সম্পূর্ণ নিরাপদ\n\n🌐 এখনই বুক করুন: https://handyo.bd\n\n#HANDYO #BikeRental #ScooterRent #CoxsBazar #MarineDrive`,
  },
  {
    day: 2, slot: 3,
    badge: "জরুরি প্লাম্বিং সার্ভিস",
    title: "কল লিক, বেসিন জাম বা<br>পানির পাম্পে সমস্যা?",
    sub: "বাসা, ফ্ল্যাট বা হোটেলের যেকোনো প্লাম্বিং কাজে অভিজ্ঞ মিস্ত্রি পৌঁছে যাবে দ্রুত।",
    points: ["ট্যাপ, বেসিন ও শাওয়ার ফিটিং", "কমোড ও ড্রেন লাইন ক্লিন", "ওয়াটার পাম্প ও ট্যাংক লাইন"],
    photo: "public/services/plumber.jpg",
    cta: "প্লাম্বার ডাকুন: handyo.bd",
    caption: `বাথরুমের কল থেকে পানি পড়ছে, বেসিন জ্যাম বা পানির মোটর কাজ করছে না? 🚰🔧\n\nএখনই HANDYO-তে অভিজ্ঞ প্লাম্বার বুক করুন:\n✅ ট্যাপ, মিক্সার ও বেসিন ইন্সটলেশন\n✅ পানির লাইন লিকেজ ও কমোড মেরামত\n✅ ওয়াটার পাম্প ও ওভারহেড ট্যাংক সার্ভিস\n\n🌐 অর্ডার করুন: https://handyo.bd\n\n#HANDYO #Plumber #PlumbingService #প্লাম্বার #HomeService`,
  },

  // DAY 4
  {
    day: 3, slot: 0,
    badge: "প্রফেশনাল হোম ক্লিনিং",
    title: "বাসা, কিচেন ও সোফা হবে<br>আগের মতো ঝকঝকে পরিষ্কার!",
    sub: "দীর্ঘদিনের জেদি দাগ ও ধুলোবালি দূর করতে দক্ষ ক্লিনিং টিম ও আধুনিক সরঞ্জাম।",
    points: ["ফুল হোম ডিপ ক্লিনিং", "কিচেন ও বাথরুম স্যানিটাইজ", "সোফা ও কার্পেট ওয়াশ"],
    photo: "public/services/home-cleaning.jpg",
    cta: "ক্লিনিং বুক করুন: handyo.bd",
    caption: `বাসার কিচেন, বাথরুম বা সোফা-কার্পেট পরিষ্কার করতে হিমশিম খাচ্ছেন? ✨🧹\n\nHANDYO-র দক্ষ হোম ক্লিনিং টিম আধুনিক সরঞ্জাম নিয়ে আপনার পুরো বাসা করে দেবে একদম ঝকঝকে ও স্বাস্থ্যকর!\n\n✅ ফুল ফ্ল্যাট ডিপ ক্লিনিং\n✅ কিচেন তেলচিটে ও বাথরুম দাগ দূর\n✅ সোফা, ম্যাট্রেস ও কার্পেট শ্যাম্পু ওয়াশ\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #HomeCleaning #DeepCleaning #বাসাপরিষ্কার #CoxsBazar`,
  },
  {
    day: 3, slot: 1,
    badge: "HANDYO সিস্টেম · লাইভ ট্র্যাকিং",
    title: "বুকিং থেকে কাজ শেষ —<br>সব আপডেট দেখুন ফোনেই!",
    sub: "অর্ডার কোথায় আছে, কে আসছেন ও কত টাকা বিল — সবকিছু রিয়েল-টাইমে ট্র্যাক করুন।",
    cards: [
      ["কনফার্মেশন", "বুকিং করার সাথে সাথেই", "আপনার অর্ডার নম্বর ও নির্ধারিত সময় দেখতে পাবেন"],
      ["কর্মী অ্যাসাইন", "কে আসছেন আগেই জানুন", "দায়িত্বপ্রাপ্ত কর্মী বা পার্টনারের তথ্য অ্যাপেই"],
      ["সরাসরি চ্যাট", "অর্ডার থ্রেডে মেসেজ", "যেকোনো নির্দেশনা সরাসরি অর্ডারের ভেতরেই দিন"],
    ],
    cta: "অর্ডার ট্র্যাক: handyo.bd",
    caption: `বুকিং করার পর বারবার ফোন করে খোঁজ নিতে হবে না! 📱⚡\n\nHANDYO-র স্মার্ট বুকিং সিস্টেমে আপনি ফোনেই দেখতে পাবেন:\n✅ বুকিং কনফার্মেশন ও রিয়েল-টাইম স্ট্যাটাস\n✅ কোন টেকনিশিয়ান বা পার্টনার আসছেন\n✅ অর্ডারের ভেতরেই সরাসরি চ্যাট ও ডিজিটাল বিল\n\n🌐 ভিজিট করুন: https://handyo.bd\n\n#HANDYO #SmartBooking #LiveTracking #HandyoBD #Bangladesh`,
  },
  {
    day: 3, slot: 2,
    badge: "কক্সবাজারের জনপ্রিয় স্বাদ",
    title: "জিভে জল আনা বার্মিজ আচার<br>ও ঝাল নাগা বালাচাও!",
    sub: "বড়ই, আমড়া, রসুন, জলপাই, শুঁটকি আচার ও বালাচাও — সারা দেশে হোম ডেলিভারি।",
    points: ["ঘরোয়া ও খাঁটি মসলায় তৈরি", "নাগা বালাচাও ও শুঁটকি ভর্তা", "কম্বো প্যাকে বিশেষ সাশ্রয়"],
    photo: "public/services/achar.jpg",
    cta: "আচার অর্ডার: handyo.bd",
    caption: `কক্সবাজারের আসল বার্মিজ আচার আর ঝাল নাগা বালাচাও ছাড়া ভাত বা খিচুড়ি কি জমে? 🌶️🫙\n\nএখন ঘরে বসেই অর্ডার করুন:\n✅ বড়ই, আমড়া, রসুন ও পাঁচমিশালি আচার\n✅ সিগনেচার নাগা ও মিক্স বালাচাও\n✅ শুঁটকি আচার ও লোভনীয় কম্বো প্যাক\n\nসারা বাংলাদেশে হোম ডেলিভারি (ক্যাশ অন ডেলিভারি সুবিধা)।\n🌐 অর্ডার করুন: https://handyo.bd\n\n#HANDYO #BurmeseAchar #Balachao #আচার #বালাচাও #CoxsBazar`,
  },
  {
    day: 3, slot: 3,
    badge: "ওয়াইফাই ও নেটওয়ার্ক সাপোর্ট",
    title: "ওয়াইফাই স্লো বা রাউটারে<br>সমস্যা? সমাধান আজই!",
    sub: "নতুন রাউটার কনফিগারেশন, ক্যাবল মেরামত, রেঞ্জ এক্সটেন্ডার ও অফিস নেটওয়ার্ক।",
    points: ["রাউটার সেটআপ ও সিকিউরিটি", "অফিস ও হোটেল ওয়াইফাই", "দ্রুত লাইন ট্রাবলশুটিং"],
    photo: "public/services/wifi.jpg",
    cta: "টেকনিশিয়ান ডাকুন: handyo.bd",
    caption: `জরুরি কাজের সময় ওয়াইফাই ডিসকানেক্ট হচ্ছে বা পুরো বাসায় সিগন্যাল পাচ্ছে না? 📶💻\n\nHANDYO-র নেটওয়ার্ক টেকনিশিয়ান সমাধান দেবে দ্রুত:\n✅ নতুন রাউটার সেটআপ ও পাসওয়ার্ড সুরক্ষা\n✅ মেশ ওয়াইফাই / রেঞ্জ এক্সটেন্ডার কনফিগার\n✅ হোটেল ও অফিস নেটওয়ার্ক ক্যাবলিং\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #WiFiSetup #RouterSupport #ওয়াইফাই #CoxsBazar`,
  },

  // DAY 5 — FRIDAY WEEKEND SPECIAL
  {
    day: 4, slot: 0,
    badge: "ফ্যামিলি ও গ্রুপ রেন্ট-এ-কার",
    title: "প্রাইভেট কার ও হাইয়েস ভাড়া,<br>আরামদায়ক ও নিরাপদ যাত্রা!",
    sub: "এয়ারপোর্ট পিকআপ, ফ্যামিলি ট্যুর বা কর্পোরেট ভ্রমণ — নোয়া, অ্যালিয়ন, প্রিমিও ও হাইয়েস।",
    points: ["এসি-চালিত পরিপাটি গাড়ি", "সময়নিষ্ঠ অভিজ্ঞ ড্রাইভার", "স্বচ্ছ প্যাকেজ ও ফিক্সড রেট"],
    photo: "public/demo/vehicles/car-noah.jpg",
    cta: "গাড়ি ভাড়া নিন: handyo.bd",
    caption: `পরিবার নিয়ে কক্সবাজার ঘুরতে বা এয়ারপোর্ট পিকআপ-ড্রপের জন্য নির্ভরযোগ্য গাড়ি খুঁজছেন? 🚘✨\n\nHANDYO-তে পাচ্ছেন:\n✅ নোয়া, হাইয়েস মাইক্রোবাস (গ্রুপ ও ফ্যামিলি)\n✅ প্রিমিও, অ্যালিয়ন ও সুইফট প্রাইভেট কার\n✅ পরিচ্ছন্ন এসি গাড়ি ও ভদ্র অভিজ্ঞ ড্রাইভার\n\n🌐 রেট দেখে বুক করুন: https://handyo.bd\n\n#HANDYO #RentACar #CoxsBazarCarRental #HiAce #Noah`,
  },
  {
    day: 4, slot: 1,
    badge: "HANDYO পার্টনার প্রোগ্রাম",
    title: "আপনার গাড়ি, রিসোর্ট বা দোকান<br>আছে? পার্টনার হয়ে আয় বাড়ান!",
    sub: "HANDYO প্ল্যাটফর্মে যুক্ত হয়ে প্রতিদিন নতুন কাস্টমার ও নিশ্চিত বুকিং পান।",
    cards: [
      ["৯০% পর্যন্ত আয়", "স্বচ্ছ পার্টনার শেয়ার", "প্রতিটি সফল অর্ডারে ন্যায্য ও দ্রুত পেমেন্ট"],
      ["নিজস্ব ড্যাশবোর্ড", "মোবাইলেই সব হিসাব", "অর্ডার, আয় ও রুম/গাড়ি শিডিউল সহজে ম্যানেজ করুন"],
      ["বড় কাস্টমার নেটওয়ার্ক", "সারা দেশের ভিজিটর", "কক্সবাজার ও ঢাকার গ্রাহকদের কাছে সরাসরি পৌঁছান"],
    ],
    cta: "পার্টনার হোন: handyo.bd",
    caption: `আপনার কি রেন্ট-এ-কার, বাইক, চান্দের গাড়ি, রিসোর্ট/হোটেল, লন্ড্রি বা শুঁটকি-আচারের ব্যবসা আছে? 🤝📈\n\nযুক্ত হোন HANDYO পার্টনার নেটওয়ার্কে এবং আপনার ব্যবসা নিয়ে যান অনলাইনে!\n\n✅ প্রতিদিন নতুন গ্রাহক ও অর্ডার\n✅ স্বচ্ছ ড্যাশবোর্ড ও হিসাব-নিকাশ\n✅ দ্রুত রেজিস্ট্রেশন ও সম্পূর্ণ সাপোর্ট\n\n🌐 আজই আবেদন করুন: https://handyo.bd\n\n#HANDYO #BecomeAPartner #CoxsBazarBusiness #HandyoBD`,
  },
  {
    day: 4, slot: 2,
    badge: "হোটেল ও রিসোর্ট সলিউশন",
    title: "রিসোর্ট ও হোটেল ক্লিনিংয়ের<br>দক্ষ প্রফেশনাল টিম!",
    sub: "পিক সিজনে দ্রুত রুম টার্নওভার, লবি ও ইভেন্ট ক্লিনআপে প্রশিক্ষিত ক্লিনিং টিম।",
    points: ["দ্রুত চেক-আউট রুম রেডি", "টিম ডিপ ক্লিনিং প্যাকেজ", "ইভেন্ট ও পার্টি পরবর্তী ক্লিনআপ"],
    photo: "public/services/resort-cleaning.jpg",
    cta: "টিম বুক করুন: handyo.bd",
    caption: `ট্যুরিস্ট পিক সিজনে হোটেল বা রিসোর্টের রুম দ্রুত পরিষ্কার করতে বাড়তি দক্ষ টিম দরকার? 🏨✨\n\nHANDYO-র প্রশিক্ষিত রিসোর্ট ক্লিনিং টিম আছে আপনার পাশে:\n✅ গেস্ট চেক-আউট রুম টার্নওভার\n✅ ফুল ফ্লোর ও লবি ডিপ ক্লিনিং\n✅ বিচ ইভেন্ট বা প্রোগ্রাম পরবর্তী ক্লিনআপ\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #ResortCleaning #HotelHousekeeping #CoxsBazarHotels`,
  },
  {
    day: 4, slot: 3,
    badge: "ঝামেলামুক্ত বাসা বদল",
    title: "বাসা বা অফিস শিফটিং?<br>নিরাপদে মালামাল পৌঁছে দেব!",
    sub: "আসবাবপত্র প্যাকিং, লোডিং-আনলোডিং ও অভিজ্ঞ হেল্পার টিম একসাথেই।",
    points: ["ফার্নিচার নিরাপদে স্থানান্তর", "অভিজ্ঞ লোডিং-আনলোডিং টিম", "সময়মতো পিকআপ ও ডেলিভারি"],
    photo: "public/services/shifting.jpg",
    cta: "শিফটিং বুক করুন: handyo.bd",
    caption: `বাসা বদল বা ভারী ফার্নিচার এক জায়গা থেকে আরেক জায়গায় নিতে দুশ্চিন্তা? 🚚📦\n\nHANDYO-র শিফটিং টিম সব ঝামেলা করে দেবে সহজ:\n✅ বাসা ও অফিস শিফটিং সার্ভিস\n✅ যত্নসহকারে ফার্নিচার লোডিং ও আনলোডিং\n✅ সময়মতো ও নিরাপদ ডেলিভারি\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #HouseShifting #Movers #বাসাবদল #CoxsBazar`,
  },

  // DAY 6
  {
    day: 5, slot: 0,
    badge: "হেল্পার ও দৈনিক কর্মী",
    title: "বাসা, বাগান বা ছাদের কাজে<br>দক্ষ হেল্পার ও কর্মী!",
    sub: "ঘণ্টাভিত্তিক হেল্পার বা সারাদিনের জন্য বিশ্বস্ত দৈনিক শ্রমিক এখন সহজেই বুক করুন।",
    points: ["ঘণ্টাভিত্তিক বা দৈনিক রেট", "বাগান ও ছাদ পরিষ্কার", "যাচাইকৃত ও কর্মঠ কর্মী"],
    photo: "public/services/labour.jpg",
    cta: "হেল্পার বুক করুন: handyo.bd",
    caption: `বাসার ভারী কাজ, ছাদ-বাগান পরিষ্কার বা অনুষ্ঠানের প্রস্তুতিতে নির্ভরযোগ্য হেল্পার খুঁজছেন? 💪🌿\n\nHANDYO থেকে সহজেই বুক করুন:\n✅ ঘণ্টাভিত্তিক হেল্পার\n✅ সারাদিনের দক্ষ শ্রমিক\n✅ বাগান, গ্যারেজ ও ছাদ পরিষ্কারের কর্মী\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #DayLabour #HelperService #HomeSupport #CoxsBazar`,
  },
  {
    day: 5, slot: 1,
    badge: "HANDYO সিস্টেম · ৭ দিন সাপোর্ট",
    title: "সপ্তাহের ৭ দিন, সকাল ৮টা<br>থেকে রাত ১০টা আপনার পাশে!",
    sub: "শুক্রবার হোক বা ছুটির দিন — বুকিং, পরামর্শ বা যেকোনো সহায়তায় আমরা আছি প্রতিদিন।",
    cards: [
      ["প্রতিদিন খোলা", "সকাল ৮:০০ – রাত ১০:০০", "সাপ্তাহিক ছুটির দিনেও নিরবচ্ছিন্ন সার্ভিস ও সাপোর্ট"],
      ["দ্রুত রেসপন্স", "অনলাইন কেয়ার চ্যাট", "ওয়েবসাইট থেকেই সরাসরি সাপোর্ট টিমের সাথে কথা বলুন"],
      ["ইমেইল সাপোর্ট", "hello@handyo.bd", "যেকোনো কর্পোরেট বা বড় অর্ডারের জন্য সরাসরি যোগাযোগ"],
    ],
    cta: "সাপোর্ট নিন: handyo.bd",
    caption: `প্রয়োজন কি আর ছুটির দিন মানে? তাই HANDYO খোলা থাকে সপ্তাহের ৭ দিনই — প্রতিদিন সকাল ৮টা থেকে রাত ১০টা পর্যন্ত! ⏰💙\n\n✅ অনলাইন বুকিং ও সরাসরি কেয়ার চ্যাট\n✅ ঘরের জরুরি সেবা থেকে ভ্রমণ সহায়তা\n✅ প্রতিটি সমস্যার দ্রুত ও আন্তরিক সমাধান\n\n🌐 ভিজিট করুন: https://handyo.bd\n📩 hello@handyo.bd\n\n#HANDYO #CustomerCare #HandyoBD #AlwaysReady`,
  },
  {
    day: 5, slot: 2,
    badge: "বেস্টসেলার গিফট কম্বো",
    title: "শুঁটকি ও আচারের স্পেশাল<br>কম্বো প্যাকে বাড়তি সাশ্রয়!",
    sub: "পরিবার বা প্রিয়জনের জন্য কক্সবাজারের সেরা স্বাদগুলো এক বক্সেই — সারা দেশে ডেলিভারি।",
    points: ["৬৫০, ১০৫০ ও ১৪৯৯ টাকার কম্বো", "আসল শুঁটকি, বালাচাও ও আচার", "নিরাপদ প্যাকেজিং ও হোম ডেলিভারি"],
    photo: "public/demo/shop/combo-1499.jpg",
    cta: "কম্বো অর্ডার: handyo.bd",
    caption: `কক্সবাজারের সেরা শুঁটকি, ঝাল বালাচাও আর বার্মিজ আচার — সব একসাথে পেতে চান? 🎁🐟🌶️\n\nHANDYO শপে পাচ্ছেন দারুণ সব সাশ্রয়ী কম্বো প্যাক:\n✅ ফ্যামিলি কম্বো ও ভর্তা স্পেশাল প্যাক\n✅ প্রিয়জনকে উপহার পাঠানোর সেরা আয়োজন\n✅ সারা বাংলাদেশে নিরাপদ হোম ডেলিভারি\n\n🌐 শপ ভিজিট করুন: https://handyo.bd\n\n#HANDYO #ShutkiCombo #AcharCombo #GiftBoxBD #CoxsBazarShop`,
  },
  {
    day: 5, slot: 3,
    badge: "প্রিমিয়াম ট্যুর গাড়ি",
    title: "মেরিন ড্রাইভে প্রিমিয়াম জিপ<br>ও SUV-তে লাক্সারি ভ্রমণ!",
    sub: "ফ্যামিলি বা ভিআইপি গেস্টদের জন্য আরামদায়ক জিপ ও SUV গাড়ি অভিজ্ঞ চালকসহ।",
    points: ["CR-V, Fortuner ও প্রিমিয়াম জিপ", "পরিচ্ছন্ন ইন্টেরিয়র ও ফুল এসি", "সারা দিন বা রুটভিত্তিক বুকিং"],
    photo: "public/demo/vehicles/jeep-marine.jpg",
    cta: "প্রিমিয়াম গাড়ি: handyo.bd",
    caption: `কক্সবাজার ও মেরিন ড্রাইভ ভ্রমণকে আরও আরামদায়ক ও স্মরণীয় করতে চান? 🚙✨\n\nফ্যামিলি, কাপল বা কর্পোরেট গেস্টদের জন্য HANDYO-তে বুক করুন প্রিমিয়াম জিপ ও SUV!\n\n✅ ফুল এসি ও আরামদায়ক সিটিং\n✅ অভিজ্ঞ ও প্রফেশনাল চালক\n✅ হোটেল বা এয়ারপোর্ট থেকে সরাসরি পিকআপ\n\n🌐 বুক করুন: https://handyo.bd\n\n#HANDYO #PremiumCarRental #MarineDriveJeep #CoxsBazarLuxury`,
  },

  // DAY 7
  {
    day: 6, slot: 0,
    badge: "কক্সবাজার ও ঢাকা",
    title: "কক্সবাজার থেকে ঢাকা —<br>ভরসার সেবা এখন দুই শহরেই!",
    sub: "ঘরের সব সেবা, গাড়ি ভাড়া, রিসোর্ট, শিপ টিকিট ও সারা দেশে শুঁটকি-আচার ডেলিভারি।",
    points: ["১৬টি ক্যাটাগরিতে ১০০+ সার্ভিস", "কক্সবাজার ও ঢাকা — ২টি হাব", "সারা দেশে প্রোডাক্ট ডেলিভারি"],
    photo: "public/services/rent-a-car.jpg",
    cta: "সব সেবা দেখুন: handyo.bd",
    caption: `একটি প্ল্যাটফর্মেই ১৬টি ক্যাটাগরির ১০০টিরও বেশি নির্ভরযোগ্য সার্ভিস! 🚀💙\n\nকক্সবাজার সদর থেকে ঢাকা — HANDYO এখন আপনার দৈনন্দিন ও ভ্রমণের সব প্রয়োজনে বিশ্বস্ত সঙ্গী।\n\n✅ ঘরের সেবা (এসি, ফ্রিজ, প্লাম্বার, ইলেকট্রিশিয়ান, ক্লিনিং, লন্ড্রি)\n✅ ভ্রমণ (শিপ টিকিট, গাড়ি-বাইক, রিসোর্ট বুকিং)\n✅ শপ (খাঁটি শুঁটকি ও আচার সারা দেশে ডেলিভারি)\n\n🌐 ঘুরে আসুন: https://handyo.bd\n\n#HANDYO #HandyoBD #CoxsBazar #Dhaka #AllInOneService`,
  },
  {
    day: 6, slot: 1,
    badge: "HANDYO সিস্টেম · মাত্র ৩ ধাপ",
    title: "মাত্র ১ মিনিটেই বুকিং করুন<br>সহজ ৩ ধাপে!",
    sub: "কোনো জটিল ফর্ম নেই — ফোন থেকেই যেকোনো সার্ভিস অর্ডার করুন ঝটপট।",
    cards: [
      ["ধাপ ১", "সার্ভিস ও রেট বাছুন", "handyo.bd-এ গিয়ে পছন্দের সার্ভিস ও স্পষ্ট দাম দেখুন"],
      ["ধাপ ২", "সময় ও ঠিকানা দিন", "কবে ও কোথায় সেবা দরকার — শুধু সময়টুকু সিলেক্ট করুন"],
      ["ধাপ ৩", "কনফার্ম ও রিল্যাক্স!", "আমাদের যাচাইকৃত টিম নির্ধারিত সময়েই পৌঁছে যাবে"],
    ],
    cta: "এখনই ট্রাই করুন: handyo.bd",
    caption: `HANDYO-তে সার্ভিস বুক করা একদম পানির মতো সহজ — মাত্র ৩ ধাপে! ⚡📱\n\n1️⃣ handyo.bd-এ ঢুকে সার্ভিস ও দাম দেখুন\n2️⃣ আপনার সুবিধামতো তারিখ, সময় ও ঠিকানা দিন\n3️⃣ বুকিং কনফার্ম করুন — আমাদের যাচাইকৃত টিম হাজির!\n\n🌐 আজই ট্রাই করুন: https://handyo.bd\n\n#HANDYO #EasyBooking #3Steps #HandyoBD #HomeServicesBD`,
  },
  {
    day: 6, slot: 2,
    badge: "কমপ্লিট কক্সবাজার ট্যুর",
    title: "রিসোর্ট, গাড়ি ও শিপ টিকিট —<br>পুরো ট্রিপ এক জায়গায়!",
    sub: "আলাদা আলাদা জায়গায় খোঁজাখুঁজি বন্ধ করুন; কক্সবাজার ভ্রমণের সব বুকিং এক প্ল্যাটফর্মেই।",
    points: ["রিসোর্ট ও হোটেল রুম", "এয়ারপোর্ট গাড়ি ও মেরিন ড্রাইভ জিপ", "সেন্ট মার্টিন শিপ টিকিট"],
    photo: "public/demo/vehicles/car-fortuner.jpg",
    cta: "ট্যুর প্ল্যান: handyo.bd",
    caption: `কক্সবাজার ট্যুরের জন্য হোটেল এক জায়গা থেকে, গাড়ি আরেক জায়গা থেকে আর শিপ টিকিটের জন্য দালালের পেছনে ছোটা — এসব দিন শেষ! 🌴🚢🏨\n\nএখন পুরো কক্সবাজার ট্রিপের সবকিছু বুক করুন এক প্ল্যাটফর্মেই — HANDYO-তে!\n\n✅ যাচাইকৃত রিসোর্ট ও হোটেল\n✅ এয়ারপোর্ট পিকআপ, গাড়ি, বাইক ও চান্দের গাড়ি\n✅ সেন্ট মার্টিন শিপ টিকিট ও আসল শুঁটকি-আচার\n\n🌐 প্ল্যান করুন: https://handyo.bd\n\n#HANDYO #CoxsBazarTrip #CompleteTour #SaintMartin #BangladeshTravel`,
  },
  {
    day: 6, slot: 3,
    badge: "কাস্টম সার্ভিস রিকোয়েস্ট",
    title: "লিস্টের বাইরে বিশেষ কোনো<br>কাজ দরকার? আমরা আছি!",
    sub: "ছোট-বড় যেকোনো বিশেষ কাজ বা কর্পোরেট প্রয়োজনে সরাসরি কাস্টম রিকোয়েস্ট পাঠান।",
    points: ["কাস্টম হোম বা অফিস কাজ", "ইভেন্ট ও গ্রুপ সাপোর্ট", "দ্রুত কোটেশন ও সমাধান"],
    photo: "public/services/other.jpg",
    cta: "রিকোয়েস্ট দিন: handyo.bd",
    caption: `আপনার এমন কোনো কাজ দরকার যা সাধারণ তালিকায় নেই? চিন্তা নেই — HANDYO-তে আছে "অন্যান্য / কাস্টম সার্ভিস" অপশন! 💡🤝\n\nকাজটা কী, কবে এবং কোথায় দরকার তা লিখে পাঠিয়ে দিন — আমাদের টিম দ্রুত যাচাই করে সেরা সমাধান ও রেট জানিয়ে দেবে।\n\n🌐 রিকোয়েস্ট পাঠান: https://handyo.bd\n📩 hello@handyo.bd\n\n#HANDYO #CustomService #HandyoBD #CoxsBazar #AlwaysHere`,
  },
]

function renderServiceTpl(p, photoData) {
  return `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 82% 16%,rgba(255,154,26,.28),transparent 42%),linear-gradient(148deg,#06152e 0%,#0b3286 54%,#1259e8 100%);color:#fff;padding:56px 60px;display:flex;flex-direction:column;justify-content:space-between;position:relative">
    <div style="position:absolute;inset:0;opacity:.07;background-image:radial-gradient(#fff 1.4px,transparent 1.4px);background-size:26px 26px"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;position:relative">
      <img src="${logoWhiteB64}" style="height:54px;object-fit:contain">
      <span style="background:rgba(255,154,26,.22);border:1px solid rgba(255,190,80,.55);padding:9px 22px;border-radius:99px;font-size:19px;font-weight:600;color:#fff7ed">${p.badge}</span>
    </div>
    <div style="position:relative;border-radius:30px;overflow:hidden;height:408px;border:2px solid rgba(255,255,255,.22);box-shadow:0 28px 70px rgba(3,12,30,.45)">
      <img src="${photoData}" style="width:100%;height:100%;object-fit:cover;display:block">
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(6,21,46,.72) 100%)"></div>
      <div style="position:absolute;left:24px;bottom:20px;display:flex;flex-wrap:wrap;gap:10px">
        ${p.points.map((pt) => `<span style="display:inline-flex;align-items:center;gap:7px;background:rgba(6,21,46,.78);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.24);padding:8px 16px;border-radius:99px;font-size:16.5px;font-weight:600;color:#fff"><span style="color:#fbbf24;display:grid">${SVG.check}</span>${pt}</span>`).join("")}
      </div>
    </div>
    <div style="position:relative">
      <h1 class="display" style="margin:0;font-size:66px;line-height:1.15;color:#fff">${p.title}</h1>
      <p style="margin:14px 0 0;font-size:23px;color:#dbeafe;line-height:1.42;font-weight:500">${p.sub}</p>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;background:#fff;color:#0b1f3a;border-radius:20px;padding:18px 26px;position:relative;box-shadow:0 16px 40px rgba(3,12,30,.32)">
      <div style="display:inline-flex;align-items:center;gap:12px;font-size:23px;font-weight:700"><span style="color:#1259e8;display:grid">${SVG.globe}</span><span>${p.cta}</span></div>
      <span class="latin" style="font-size:19px;font-weight:800;color:#1259e8;background:#eff6ff;padding:7px 16px;border-radius:99px">@handyobd</span>
    </div>
  </div>`
}

function renderSystemTpl(p) {
  return `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 18% 82%,rgba(34,211,238,.22),transparent 42%),radial-gradient(circle at 86% 14%,rgba(255,154,26,.25),transparent 40%),linear-gradient(155deg,#051226 0%,#0b2868 55%,#1046b8 100%);color:#fff;padding:60px 64px;display:flex;flex-direction:column;justify-content:space-between;position:relative">
    <div style="position:absolute;inset:0;opacity:.07;background-image:radial-gradient(#fff 1.4px,transparent 1.4px);background-size:28px 28px"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;position:relative">
      <img src="${logoWhiteB64}" style="height:56px;object-fit:contain">
      <span style="display:inline-flex;align-items:center;gap:8px;background:rgba(34,211,238,.16);border:1px solid rgba(103,232,249,.45);padding:9px 22px;border-radius:99px;font-size:19px;font-weight:600;color:#e0f2fe">${SVG.shield}${p.badge}</span>
    </div>
    <div style="position:relative">
      <h1 class="display" style="margin:0;font-size:72px;line-height:1.15;color:#fff">${p.title}</h1>
      <p style="margin:18px 0 0;font-size:24px;color:#dbeafe;line-height:1.45;font-weight:500">${p.sub}</p>
      <div style="display:flex;flex-direction:column;gap:16px;margin-top:34px">
        ${p.cards
          .map(
            ([tag, head, desc]) => `<div style="display:flex;align-items:center;gap:20px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);border-radius:22px;padding:22px 26px">
              <div style="min-width:118px;text-align:center;background:linear-gradient(135deg,#f59e0b,#fbbf24);color:#06152e;padding:12px 16px;border-radius:14px;font-size:21px;font-weight:700;flex:none">${tag}</div>
              <div><div class="display" style="font-size:32px;line-height:1.18;color:#fff">${head}</div><div style="font-size:19px;color:#bae6fd;margin-top:4px;font-weight:500">${desc}</div></div>
            </div>`,
          )
          .join("")}
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.24);border-radius:20px;padding:18px 26px;position:relative">
      <div style="display:inline-flex;align-items:center;gap:12px;font-size:24px;font-weight:600"><span style="color:#fde68a;display:grid">${SVG.globe}</span><span>${p.cta}</span></div>
      <div class="latin" style="font-size:21px;font-weight:700;color:#fde68a">@handyobd</div>
    </div>
  </div>`
}

function renderTravelTpl(p, photoData) {
  return `<div style="width:1080px;height:1080px;background:#06152e;color:#fff;position:relative;overflow:hidden">
    <img src="${photoData}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.92) saturate(1.08)">
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,21,46,.76) 0%,rgba(6,21,46,.18) 38%,rgba(6,21,46,.82) 66%,rgba(6,21,46,.97) 100%)"></div>
    <div style="position:relative;height:100%;padding:56px 60px;display:flex;flex-direction:column;justify-content:space-between">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <img src="${logoWhiteB64}" style="height:56px;object-fit:contain;filter:drop-shadow(0 4px 12px rgba(0,0,0,.4))">
        <span style="display:inline-flex;align-items:center;gap:8px;background:rgba(245,158,11,.92);color:#06152e;padding:10px 22px;border-radius:99px;font-size:19px;font-weight:700">${SVG.spark}${p.badge}</span>
      </div>
      <div>
        <h1 class="display" style="margin:0;font-size:70px;line-height:1.15;color:#fff;text-shadow:0 4px 20px rgba(0,0,0,.45)">${p.title}</h1>
        <p style="margin:16px 0 0;font-size:23px;color:#e2e8f0;line-height:1.45;font-weight:500">${p.sub}</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:24px">
          ${p.points.map((pt) => `<span style="display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);padding:10px 18px;border-radius:99px;font-size:18px;font-weight:600;color:#fff"><span style="color:#fbbf24;display:grid">${SVG.check}</span>${pt}</span>`).join("")}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:linear-gradient(90deg,#1259e8,#0b3ea8);border:1px solid rgba(255,255,255,.28);border-radius:20px;padding:18px 26px;margin-top:28px">
          <div style="display:inline-flex;align-items:center;gap:12px;font-size:24px;font-weight:700">${SVG.globe}<span>${p.cta}</span></div>
          <span class="latin" style="font-size:20px;font-weight:800;color:#fde68a">@handyobd</span>
        </div>
      </div>
    </div>
  </div>`
}

function renderSolutionTpl(p, photoData) {
  return `<div style="width:1080px;height:1080px;background:radial-gradient(circle at 90% 10%,rgba(18,89,232,.11),transparent 42%),radial-gradient(circle at 12% 88%,rgba(245,158,11,.12),transparent 40%),#f8fafc;color:#0b1f3a;padding:56px 60px;display:flex;flex-direction:column;justify-content:space-between;position:relative">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <img src="${logoDarkB64}" style="height:52px;object-fit:contain">
      <span style="background:#dbeafe;color:#1d4ed8;border:1px solid #bfdbfe;padding:9px 22px;border-radius:99px;font-size:19px;font-weight:700">${p.badge}</span>
    </div>
    <div>
      <h1 class="display" style="margin:0;font-size:68px;line-height:1.15;color:#071a3a">${p.title}</h1>
      <p style="margin:14px 0 0;font-size:23px;color:#475569;line-height:1.45;font-weight:500">${p.sub}</p>
    </div>
    <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:22px;align-items:stretch">
      <div style="border-radius:26px;overflow:hidden;height:360px;border:1px solid #cbd5e1;box-shadow:0 18px 40px rgba(7,26,58,.12)">
        <img src="${photoData}" style="width:100%;height:100%;object-fit:cover;display:block">
      </div>
      <div style="display:flex;flex-direction:column;justify-content:center;gap:14px">
        ${p.points.map((pt) => `<div style="display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #dbe4f0;border-radius:18px;padding:18px 20px;box-shadow:0 6px 18px rgba(7,26,58,.05)"><span style="width:36px;height:36px;border-radius:10px;background:#eff6ff;color:#1259e8;display:grid;place-items:center;flex:none">${SVG.check}</span><span style="font-size:20px;font-weight:600;color:#0f172a;line-height:1.3">${pt}</span></div>`).join("")}
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;background:linear-gradient(135deg,#071a3a,#1259e8);color:#fff;border-radius:20px;padding:20px 28px;box-shadow:0 16px 36px rgba(18,89,232,.25)">
      <div style="display:inline-flex;align-items:center;gap:12px;font-size:24px;font-weight:700"><span style="color:#fde68a;display:grid">${SVG.globe}</span><span>${p.cta}</span></div>
      <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.16);padding:8px 18px;border-radius:99px;font-size:19px;font-weight:700"><span class="latin">@handyobd</span>${SVG.arrow}</div>
    </div>
  </div>`
}

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" })
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 1 })

const manifest = []
for (let i = 0; i < POSTS.length; i++) {
  const p = POSTS[i]
  const slot = SLOTS[p.slot]
  const date = addDays(startDateStr, p.day)
  const num = String(i + 1).padStart(2, "0")
  const file = `handyo-post-${num}.jpg`
  const outPath = path.join(outDir, file)
  const photoData = p.photo ? b64(p.photo, p.photo.endsWith(".png") ? "image/png" : "image/jpeg") : ""

  let html = ""
  if (slot.tpl === "service") html = renderServiceTpl(p, photoData)
  else if (slot.tpl === "system") html = renderSystemTpl(p)
  else if (slot.tpl === "travel") html = renderTravelTpl(p, photoData)
  else html = renderSolutionTpl(p, photoData)

  await page.setContent(`<!doctype html><html lang="bn"><head>${FONTS}<style>${BASE_STYLE}</style></head><body>${html}</body></html>`, { waitUntil: "networkidle" })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(120)
  await page.screenshot({ path: outPath, type: "jpeg", quality: 92 })
  if (stageDir) fs.copyFileSync(outPath, path.join(stageDir, file))

  manifest.push({
    index: i + 1,
    file,
    date,
    time24: slot.time24,
    hour12: slot.hour12,
    minute: slot.minute,
    meridiem: slot.meridiem,
    template: slot.tpl,
    badge: p.badge,
    caption: p.caption,
  })
  console.log(`[${num}/28] ${date} ${slot.time24} (${slot.tpl}) -> ${file} (${Math.round(fs.statSync(outPath).size / 1024)} KB)`)
}

await browser.close()
const manifestPath = path.join(outDir, "schedule.json")
fs.writeFileSync(manifestPath, JSON.stringify({ startDate: startDateStr, timezone: "Asia/Dhaka", total: manifest.length, posts: manifest }, null, 2))
console.log(`DONE: ${manifest.length} posters & schedule.json written to ${outDir}`)
