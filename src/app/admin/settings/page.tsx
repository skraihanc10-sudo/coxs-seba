import { Trash2 } from "lucide-react"
import { requireUser, getLocale } from "@/lib/auth"
import { ADMINS } from "@/lib/roles"
import { officeShop } from "@/lib/shops"
import { db } from "@/lib/db"
import { getSettings } from "@/lib/settings"
import { PAYMENT_PROVIDERS, gatewayReady } from "@/lib/payments"
import { smsProvider } from "@/lib/sms"
import { pick } from "@/lib/i18n"
import { deleteFaqAction, saveFaqAction, saveSettingsAction } from "@/actions/admin"
import { ActionForm, SubmitButton } from "@/components/forms"
import { PageHeader, Section } from "@/components/bits"

export default async function SettingsPage() {
  const [user, locale] = await Promise.all([requireUser(ADMINS, "/admin/settings"), getLocale()])
  const shop = await officeShop(user)
  const [s, faqs] = await Promise.all([getSettings(shop.id), db.faq.findMany({ orderBy: { sort: "asc" } })])
  const sms = smsProvider()
  return (
    <div className="space-y-4">
      <PageHeader title={pick(locale, "সেটিংস", "Settings")} sub={pick(locale, `এই সেটিংস শুধু ${shop.nameBn} শপের।`, `These settings apply to ${shop.name} only.`)} />
      <ActionForm action={saveSettingsAction} resetOnSuccess={false} className="grid gap-4 lg:grid-cols-2">
        <Section title={pick(locale, "যোগাযোগ", "Contact")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field k="helpline" label={pick(locale, "হেল্পলাইন নম্বর", "Helpline number")} value={s.helpline} />
            <Field k="whatsapp" label={pick(locale, "হোয়াটসঅ্যাপ নম্বর", "WhatsApp number")} value={s.whatsapp} />
            <Field k="emergency" label={pick(locale, "ইমার্জেন্সি নম্বর", "Emergency number")} value={s.emergency} />
            <Field k="supportEmail" label={pick(locale, "সাপোর্ট ইমেইল", "Support email")} type="email" value={s.supportEmail} />
            <Field k="facebook" label={pick(locale, "ফেসবুক পেজ লিংক", "Facebook page link")} value={s.facebook} />
            <Field k="instagram" label={pick(locale, "ইনস্টাগ্রাম লিংক", "Instagram link")} value={s.instagram} />
            <Field k="tiktok" label={pick(locale, "টিকটক লিংক", "TikTok link")} value={s.tiktok} />
            <Field k="youtube" label={pick(locale, "ইউটিউব চ্যানেল লিংক", "YouTube channel link")} value={s.youtube} />
            <Field k="googleMaps" label={pick(locale, "গুগল ম্যাপস / বিজনেস লিংক", "Google Maps / Business link")} value={s.googleMaps} />
            <Field k="officeHours" label={pick(locale, "অফিসের সময় (বাংলা)", "Office hours (Bangla)")} value={s.officeHours} />
            <Field k="officeHoursEn" label={pick(locale, "অফিসের সময় (ইংরেজি)", "Office hours (English)")} value={s.officeHoursEn} />
            <Field k="address" label={pick(locale, "ঠিকানা (বাংলা)", "Address (Bangla)")} value={s.address} />
            <Field k="addressEn" label={pick(locale, "ঠিকানা (ইংরেজি)", "Address (English)")} value={s.addressEn} />
          </div>
        </Section>
        <Section title={pick(locale, "হোমপেজ ও টাকা", "Homepage & money")}>
          <div className="grid gap-3">
            <Field k="heroBn" label={pick(locale, "হোমপেজ শিরোনাম (বাংলা)", "Homepage headline (Bangla)")} value={s.heroBn} />
            <Field k="heroEn" label={pick(locale, "হোমপেজ শিরোনাম (ইংরেজি)", "Homepage headline (English)")} value={s.heroEn} />
            <div><label className="label" htmlFor="bannerBn">{pick(locale, "হোমপেজ ব্যানার (বাংলা)", "Homepage banner (Bangla)")}</label><textarea id="bannerBn" name="bannerBn" defaultValue={s.bannerBn} className="field min-h-20" /></div>
            <div><label className="label" htmlFor="bannerEn">{pick(locale, "হোমপেজ ব্যানার (ইংরেজি)", "Homepage banner (English)")}</label><textarea id="bannerEn" name="bannerEn" defaultValue={s.bannerEn} className="field min-h-20" /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field k="workerShare" label={pick(locale, "কর্মীর ভাগ (% of job)", "Worker share (% of job)")} type="number" value={s.workerShare} />
              <Field k="partnerShare" label={pick(locale, "পার্টনারের ভাগ (ভাড়ার %)", "Partner share (% of rental)")} type="number" value={s.partnerShare} />
              <Field k="shipDailyLimit" label={pick(locale, "শিপ টিকিট দৈনিক সিট লিমিট", "Ship ticket daily seat limit")} type="number" value={s.shipDailyLimit} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field k="shipCounterBn" label={pick(locale, "শিপ টিকিট কাউন্টার (বাংলা)", "Ship ticket counter (Bangla)")} value={s.shipCounterBn} />
              <Field k="shipCounterEn" label={pick(locale, "শিপ টিকিট কাউন্টার (ইংরেজি)", "Ship ticket counter (English)")} value={s.shipCounterEn} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field k="shopDelivery" label={pick(locale, "শপ ডেলিভারি চার্জ (৳)", "Shop delivery charge (৳)")} type="number" value={s.shopDelivery} />
              <Field k="shopFreeAbove" label={pick(locale, "এর ওপরে ফ্রি ডেলিভারি (৳, ০ = নেই)", "Free delivery above (৳, 0 = never)")} type="number" value={s.shopFreeAbove} />
              <Field k="shopMinOrder" label={pick(locale, "শপ ন্যূনতম অর্ডার (৳)", "Shop minimum order (৳)")} type="number" value={s.shopMinOrder} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field k="laundryDelivery" label={pick(locale, "লন্ড্রি পিকআপ-ডেলিভারি চার্জ (৳)", "Laundry pickup & return charge (৳)")} type="number" value={s.laundryDelivery} />
              <Field k="laundryFreeAbove" label={pick(locale, "এর ওপরে ফ্রি পিকআপ (৳, ০ = নেই)", "Free pickup above (৳, 0 = never)")} type="number" value={s.laundryFreeAbove} />
              <Field k="laundryMinOrder" label={pick(locale, "লন্ড্রি ন্যূনতম অর্ডার (৳)", "Laundry minimum order (৳)")} type="number" value={s.laundryMinOrder} />
            </div>
            <div>
              <p className="label">{pick(locale, "পেমেন্টের ধরন", "Payment methods")}</p>
              <div className="flex flex-wrap gap-3">
                {PAYMENT_PROVIDERS.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name={p.setting} defaultChecked={s[p.setting] !== "0"} className="size-4 accent-[var(--brand)]" /> {locale === "bn" ? p.labelBn : p.label}{p.env.length ? <span className={`pill ${gatewayReady(p) ? "bg-emerald-100 text-emerald-800" : "bg-canvas text-muted-foreground"}`}>{gatewayReady(p) ? pick(locale, "গেটওয়ে চালু", "gateway live") : pick(locale, "শুধু রেকর্ড", "record only")}</span> : null}</label>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{pick(locale, `SMS: ${sms.live ? "লাইভ" : "ডেমো (OTP 123456)"} · আসল SMS চালু করতে .env-এ SMS_PROVIDER আর key বসান।`, `SMS: ${sms.live ? "live" : "demo (OTP 123456)"} · set SMS_PROVIDER and keys in .env to go live.`)}</p>
            </div>
          </div>
        </Section>
        <Section title={pick(locale, "হোমপেজ রিভিউ (ভিডিও ও স্ক্রিনশট)", "Homepage reviews (video & screenshots)")}>
          <input type="hidden" name="shotsForm" value="1" />
          <div className="grid gap-3">
            <div>
              <label className="label" htmlFor="reviewVideos">{pick(locale, "ইউটিউব ভিডিও লিংক (প্রতি লাইনে একটা; প্রথমটা হোমপেজে অটো চলবে)", "YouTube video links (one per line; the first plays on the homepage)")}</label>
              <textarea id="reviewVideos" name="reviewVideos" defaultValue={s.reviewVideos} className="field min-h-24 font-mono text-xs" placeholder="https://youtu.be/XXXXXXXXXXX" />
            </div>
            <div>
              <p className="label">{pick(locale, "রিভিউ স্ক্রিনশট (ফেসবুক/ইউটিউব কমেন্ট) · টিক তুলে দিলে বাদ যাবে", "Review screenshots (Facebook/YouTube) · untick to remove")}</p>
              {s.reviewShots ? (
                <div className="mb-2 flex flex-wrap gap-2">
                  {s.reviewShots.split(",").filter(Boolean).map((f) => (
                    <label key={f} className="relative block cursor-pointer">
                      <input type="checkbox" name="keepShot" value={f} defaultChecked className="absolute top-1 left-1 z-10 size-4 accent-[var(--brand)]" />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/uploads/${f}`} alt="" className="h-28 w-20 rounded-xl object-cover object-top ring-1 ring-line" />
                    </label>
                  ))}
                </div>
              ) : null}
              <input type="file" name="reviewShotsNew" accept="image/*" multiple className="field h-10 pt-1.5 text-sm" />
              <p className="mt-1 text-xs text-muted-foreground">{pick(locale, "একবারে সর্বোচ্চ ১২টা ছবি, প্রতিটা ৫ MB-এর কম। হোমপেজে সব একই সাইজে স্লাইড হবে।", "Up to 12 images at a time, under 5 MB each. They slide on the homepage at one size.")}</p>
            </div>
          </div>
        </Section>
        <Section title={pick(locale, "সোশ্যাল পিক্সেল ও Google Play Store (TWA)", "Social Pixels & Google Play Store (TWA)")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field k="metaPixelId" label={pick(locale, "Meta (Facebook) Pixel ID", "Meta (Facebook) Pixel ID")} value={s.metaPixelId} placeholder="123456789012345" />
            <Field k="metaDomainVerify" label={pick(locale, "Meta Domain Verification কোড", "Meta Domain Verification code")} value={s.metaDomainVerify} placeholder="abc123xyz..." />
            <Field k="gaMeasurementId" label={pick(locale, "Google Analytics (GA4 ID)", "Google Analytics (GA4 ID)")} value={s.gaMeasurementId} placeholder="G-XXXXXXXXXX" />
            <Field k="tiktokPixelId" label={pick(locale, "TikTok Pixel ID", "TikTok Pixel ID")} value={s.tiktokPixelId} placeholder="CXXXXXXXXXXXX" />
            <Field k="playPackageName" label={pick(locale, "Android Package Name", "Android Package Name")} value={s.playPackageName} placeholder="bd.handyo.app" />
            <Field k="playStoreUrl" label={pick(locale, "Google Play অ্যাপ লিংক (লাইভ হলে)", "Google Play Store URL (once live)")} value={s.playStoreUrl} placeholder="https://play.google.com/store/apps/details?id=bd.handyo.app" />
            <div className="sm:col-span-2">
              <label className="label" htmlFor="playSha256">{pick(locale, "Play App Signing SHA-256 Fingerprint(s) (কমা বা নতুন লাইনে)", "Play App Signing SHA-256 Fingerprint(s) (comma or newline)")}</label>
              <textarea id="playSha256" name="playSha256" defaultValue={s.playSha256} className="field min-h-20 font-mono text-xs" placeholder="AA:BB:CC:... (Play Console → App integrity → App signing key)" />
            </div>
            <div className="rounded-xl border border-dashed border-line bg-canvas p-3 font-mono text-[11px] text-muted-foreground sm:col-span-2">
              <p>Privacy Policy: https://handyo.bd/privacy</p>
              <p>Terms: https://handyo.bd/terms</p>
              <p>Delete Account: https://handyo.bd/delete-account</p>
              <p>AssetLinks (TWA): https://handyo.bd/.well-known/assetlinks.json</p>
            </div>
          </div>
          <SubmitButton className="btn-primary mt-4 w-full">{pick(locale, "সেটিংস সেভ", "Save settings")}</SubmitButton>
        </Section>
      </ActionForm>

      <Section title={pick(locale, "সাধারণ প্রশ্ন (FAQ) · সব শপের জন্য এক", "FAQ · shared by all shops")}>
        <p className="mb-3 text-xs text-muted-foreground">{pick(locale, "FAQ সব শপে একই দেখায়; এখানে বদলালে সব শপে বদলে যাবে।", "FAQs are global: a change here shows on every shop.")}</p>
        <div className="space-y-2">
          {faqs.map((f) => (
            <details key={f.id} className="rounded-xl bg-canvas p-3">
              <summary className="cursor-pointer list-none text-sm font-bold text-ink">{f.questionBn}</summary>
              <ActionForm action={saveFaqAction} resetOnSuccess={false} className="mt-2 grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="id" value={f.id} /><input type="hidden" name="sort" value={f.sort} />
                <input name="questionBn" defaultValue={f.questionBn} className="field h-9 text-sm" required />
                <input name="question" defaultValue={f.question} className="field h-9 text-sm" required />
                <textarea name="answerBn" defaultValue={f.answerBn} className="field min-h-16 text-sm" required />
                <textarea name="answer" defaultValue={f.answer} className="field min-h-16 text-sm" required />
                <SubmitButton className="btn-soft h-9 px-3 text-xs sm:col-span-2">{pick(locale, "সেভ", "Save")}</SubmitButton>
              </ActionForm>
              <form action={deleteFaqAction} className="mt-2 text-right"><input type="hidden" name="id" value={f.id} /><button className="btn-danger h-9 px-3 text-xs"><Trash2 className="size-4" /> {pick(locale, "মুছুন", "Delete")}</button></form>
            </details>
          ))}
        </div>
        <ActionForm action={saveFaqAction} className="mt-4 grid gap-2 sm:grid-cols-2">
          <input type="hidden" name="sort" value={faqs.length} />
          <input name="questionBn" className="field h-10" placeholder={pick(locale, "প্রশ্ন (বাংলা)", "Question (Bangla)")} required />
          <input name="question" className="field h-10" placeholder="Question (English)" required />
          <textarea name="answerBn" className="field min-h-16" placeholder={pick(locale, "উত্তর (বাংলা)", "Answer (Bangla)")} required />
          <textarea name="answer" className="field min-h-16" placeholder="Answer (English)" required />
          <SubmitButton className="btn-primary h-10 w-full sm:col-span-2">{pick(locale, "FAQ যোগ করুন", "Add FAQ")}</SubmitButton>
        </ActionForm>
      </Section>
    </div>
  )
}

function Field({ k, label, type = "text", value, placeholder }: { k: string; label: string; type?: string; value: string; placeholder?: string }) {
  return (
    <div><label className="label" htmlFor={k}>{label}</label><input id={k} name={k} type={type} defaultValue={value} placeholder={placeholder} className="field h-10" /></div>
  )
}
