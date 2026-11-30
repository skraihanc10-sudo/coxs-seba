# HANDYO — Google Play Store পাবলিশিং সম্পূর্ণ লিগ্যাল গাইড (২০২৬)

এই গাইডটি **HANDYO (`https://handyo.bd`)** অ্যান্ড্রয়েড অ্যাপ Google Play Store-এ প্রথমবারেই কোনো রিজেকশন ছাড়া পাবলিক করার জন্য তৈরি।

---

## ১. অ্যাপে আগে থেকেই রেডি থাকা বাধ্যতামূলক Play Store কমপ্লায়েন্স
- **Privacy Policy URL:** `https://handyo.bd/privacy` (বাংলা + ইংরেজি, লাইভ ঠিকানা/ফোনসহ)
- **Terms of Service URL:** `https://handyo.bd/terms`
- **Account & Data Deletion URL (বাধ্যতামূলক):** `https://handyo.bd/delete-account` (ওয়েব থেকে মোবাইল OTP দিয়ে ডিলিট + অ্যাপের ভেতর `/profile` → অ্যাকাউন্ট স্থায়ীভাবে মুছুন!)
- **Digital Asset Links (TWA ফুল-স্ক্রিন):** `https://handyo.bd/.well-known/assetlinks.json` (অ্যাডমিন প্যানেল থেকে `bd.handyo.app` ও SHA-256 বসালেই চালু!)
- **PWA Manifest + Service Worker:** `https://handyo.bd/manifest.webmanifest` + `/sw.js` + `/offline`
- **Ready Graphic Assets (`design/play-store/`):**
  - App Icon (`512×512 PNG`): `design/play-store/play-icon-512x512.png`
  - Feature Graphic (`1024×500 PNG`): `design/play-store/feature-graphic-1024x500.png`

---

## ২. পাবলিশ করার আগে ১টি অত্যন্ত জরুরি চেক (লাইভ SMS OTP!)
- বর্তমানে `.env`-এ `SMS_PROVIDER` সেট না থাকলে ডেমো OTP (`123456`) চলে।
- **Play Store-এ পাবলিক করার আগে:**
  1. `handyo.bd`-এর Coolify এনভায়রনমেন্টে আসল SMS গেটওয়ে (`SMS_PROVIDER` + API Key) বসিয়ে লাইভ OTP চালু করুন, অথবা
  2. Google Play Reviewer-এর জন্য একটি নির্দিষ্ট টেস্ট মোবাইল নম্বর/অ্যাকাউন্ট **App Access** সেকশনে দিয়ে দিন (যেমন একটি ডেমো কাস্টমার অ্যাকাউন্ট বা `SHOW_DEMO_LOGINS=0` রেখে Reviewer-এর জন্য একটি স্থায়ী টেস্ট ইমেইল+পাসওয়ার্ড/OTP ইনস্ট্রাকশন)।
- `handyo.bd/admin/settings`-এ আসল **হেল্পলাইন নম্বর**, **হোয়াটসঅ্যাপ নম্বর**, **সাপোর্ট ইমেইল** ও **অফিসের ঠিকানা** সেভ করে নিন (যাতে `/privacy` পেজে ডেমো নম্বর `09610-000000` না দেখায়!)।

---

## ৩. Android ভার্সন ও `.aab` বিল্ড সেটিংস (২০২৬ অফিসিয়াল নিয়ম)
- **Package Name (স্থায়ী):** `bd.handyo.app`
- **Format:** `.aab` (Android App Bundle) via Google-এর অফিসিয়াল **Bubblewrap TWA**
- **`targetSdkVersion`:** **36 (Android 16)** — আগস্ট ৩১, ২০২৬ থেকে বাধ্যতামূলক
- **`minSdkVersion`:** **24 (Android 7.0)**
- **`versionCode`:** `1`, **`versionName`:** `"1.0.0"`

### Bubblewrap দিয়ে `.aab` তৈরির কমান্ড
```bash
npm install -g @bubblewrap/cli
mkdir handyo-android && cd handyo-android
bubblewrap init --manifest="https://handyo.bd/manifest.webmanifest"
# Package ID: bd.handyo.app
# Keystore তৈরি করে অত্যন্ত নিরাপদে ব্যাকআপ রাখুন!
bubblewrap build
# আউটপুট: app-release-bundle.aab
```
আপলোডের পর Play Console → **Setup → App integrity → App signing** থেকে **SHA-256 fingerprint** কপি করে `https://handyo.bd/admin/settings` → **Play App Signing SHA-256** ঘরে বসিয়ে সেভ করলেই অ্যাপটি ১০০% নেটিভ ফুল-স্ক্রিনে চলবে।

---

## ৪. Google Play Console ফর্মের কপি-পেস্ট উত্তর

### Store Listing
- **App Name (<=30 chars):** `HANDYO: Cox's Bazar & Services`
- **Short Description (<=80 chars):**
  - `Home services, car & bike rental, resorts, ship tickets & shutki in Cox's Bazar`
- **Full Description:**
  > **HANDYO (handyo.bd)** brings everything you need in Cox's Bazar and across Bangladesh into one trusted app — verified staff & partners, up-front pricing, and Cash / bKash / Nagad payment.
  >
  > **What you can book & order:**
  > - **Saint Martin Ship Tickets:** Browse ships, seat classes, and live fares with quick booking.
  > - **Car, Bike, Scooter & Chander Gari Rental:** Marine Drive tours, airport pickup, and daily rentals with verified owners.
  > - **Resorts & Hotel Booking:** Verified stays across Kolatoli, Laboni, Himchari, and Marine Drive.
  > - **Home Services & Laundry:** Electrician, plumber, AC/fridge repair, home & resort cleaning, shifting, and doorstep laundry pickup & delivery.
  > - **Cox's Bazar Shutki & Burmese Achar Shop:** Authentic dried fish, balachao, and pickles delivered nationwide.
  >
  > **Why HANDYO:**
  > - Verified team & local partners
  > - Transparent up-front pricing — no hidden charges
  > - Live booking tracking, in-app support chat & instant alerts
  > - Bangla & English support
- **Category:** `Lifestyle` (অথবা `Travel & Local`)

### App Content & Policy Declarations
1. **Privacy Policy:** `https://handyo.bd/privacy`
2. **Ads:** `No, my app does not contain ads`
3. **Target Audience:** `18 and over` (কারণ বুকিং ও পেমেন্ট ১৮+ এর জন্য — Under-13 কখনো সিলেক্ট করবেন না!)
4. **Content Rating (IARC):** Utility/Marketplace → সব Violence/Gambling/Adult প্রশ্নে `No` → রেটিং **Everyone / 3+** (অথবা Parental Guidance যদি ইউজার-রিভিউ টিক দেন)।
5. **Financial Features Declaration:** **`My app doesn't provide any financial features`** (কারণ HANDYO কোনো ব্যাংক বা ঋণদাতা নয়; ক্যাশ/বিকাশ/নগদ দিয়ে নিজের সেবা বুক করা হয়)।
6. **Data Safety Form:**
   - Collects user data: **Yes** | Encrypted in transit (HTTPS): **Yes**
   - Account creation: **Yes** | **Delete Account URL:** `https://handyo.bd/delete-account`
   - **Collected (Shared = No except service fulfillment):**
     - Personal info: Name, Phone number, Email (optional), Address → *App functionality, Account management*
     - Photos (optional user-uploaded booking photos) → *App functionality*
     - Messages (in-app booking/support chat) → *App functionality*
7. **নতুন Personal অ্যাকাউন্টে ১২ জন টেস্টার (১৪ দিন):** Closed Testing ট্র্যাকে কমপক্ষে ১৫ জন পরিচিত অ্যান্ড্রয়েড ইউজারকে ১৪ দিন opted-in রেখে **Apply for Production** করবেন; অথবা Organization অ্যাকাউন্ট (D-U-N-S) হলে সরাসরি Production-এ দেওয়া যাবে।
8. **অ্যাপ পাবলিশ হওয়ার পর:** Google Play Store-এর লাইভ লিংকটি (`https://play.google.com/store/apps/details?id=bd.handyo.app`) `https://handyo.bd/admin/settings`-এর **Google Play অ্যাপ লিংক** ঘরে বসিয়ে সেভ করলেই ওয়েবসাইটের ফুটারে **"Google Play-তে অ্যাপ ডাউনলোড"** বাটন অটো চলে আসবে!
