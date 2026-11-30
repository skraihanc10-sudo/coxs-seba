import type { Metadata } from "next"
import Link from "next/link"
import { getLocale } from "@/lib/auth"
import { currentShop } from "@/lib/shops"
import { getSettings } from "@/lib/settings"
import { pick } from "@/lib/i18n"
import { pageMeta } from "@/lib/seo"
import { PageHeader, Section } from "@/components/bits"
import { brand } from "@/theme/brand"
import { DeleteWebForm } from "./delete-web-form"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return pageMeta({
    locale,
    title: pick(locale, "অ্যাকাউন্ট ও তথ্য মুছুন (Delete Account)", "Delete Account & Data"),
    description: pick(locale, "HANDYO থেকে আপনার অ্যাকাউন্ট ও ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলার নিয়ম ও ফর্ম।", "How to permanently delete your HANDYO account and personal data."),
    path: "/delete-account",
  })
}

export default async function DeleteAccountPage() {
  const [locale, shop] = await Promise.all([getLocale(), currentShop()])
  const s = await getSettings(shop.id)
  const email = shop.email || s.supportEmail || brand.supportEmail

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title={pick(locale, "অ্যাকাউন্ট ও তথ্য স্থায়ীভাবে মুছুন", "Delete HANDYO Account & Data")}
        sub={pick(locale, "আপনি অ্যাপের ভেতর থেকে অথবা সরাসরি এই ওয়েব পেজ থেকে অ্যাকাউন্ট মুছতে পারবেন।", "Delete your account anytime inside the app or directly from this web portal.")}
      />

      <Section title={pick(locale, "কী কী তথ্য মুছে ফেলা হয়", "What Data Gets Deleted")}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>{pick(locale, "আপনার নাম, মোবাইল নম্বর, ইমেইল, পাসওয়ার্ড, সংরক্ষিত সব ঠিকানা ও নোটিফিকেশন তাৎক্ষণিকভাবে স্থায়ীভাবে মুছে ফেলা হয়।", "Your name, mobile number, email, password, saved addresses, and notifications are permanently erased immediately.")}</li>
          <li>{pick(locale, "কোনো বুকিং বা অর্ডার না থাকলে পুরো অ্যাকাউন্ট রেকর্ড ডাটাবেস থেকে মুছে ফেলা হয়।", "If you have no order history, your entire account row is permanently deleted.")}</li>
          <li>{pick(locale, "পূর্ববর্তী সম্পন্ন বুকিং থাকলে কেবল আইন ও হিসাবের প্রয়োজনে পরিচয়হীন (Anonymized) ইনভয়েস রেকর্ড সংরক্ষিত থাকে — আপনার ব্যক্তিগত পরিচয় আর যুক্ত থাকে না।", "If you have completed bookings, only legally required invoices remain anonymized with zero personal identifiers attached.")}</li>
          <li>{pick(locale, "অ্যাপের ভেতর থেকে মুছতে: প্রোফাইল → অ্যাকাউন্ট স্থায়ীভাবে মুছুন।", "In-app option: Open HANDYO → Profile → Permanently Delete Account.")}</li>
        </ul>
      </Section>

      <Section title={pick(locale, "ওয়েব থেকে সরাসরি অ্যাকাউন্ট মুছুন (মোবাইল OTP)", "Delete Directly via Mobile OTP")}>
        <DeleteWebForm locale={locale} />
        <p className="mt-4 text-xs text-muted-foreground">
          {pick(locale, "পার্টনার বা কর্মী অ্যাকাউন্ট মুছতে অথবা সহায়তার জন্য ইমেইল করুন: ", "For partner/worker account removal or assistance, email: ")}
          <a href={`mailto:${email}`} className="font-bold text-brand underline">{email}</a> ·{" "}
          <Link href="/privacy" className="font-bold text-brand underline">{pick(locale, "গোপনীয়তা নীতি", "Privacy Policy")}</Link>
        </p>
      </Section>
    </div>
  )
}
