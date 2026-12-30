import type { Metadata } from "next"
import Link from "next/link"
import { getLocale } from "@/lib/auth"
import { currentShop } from "@/lib/shops"
import { getSettings } from "@/lib/settings"
import { pick } from "@/lib/i18n"
import { pageMeta } from "@/lib/seo"
import { PageHeader, Section } from "@/components/bits"
import { brand } from "@/theme/brand"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return pageMeta({
    locale,
    title: pick(locale, "ব্যবহারের শর্তাবলী (Terms of Service)", "Terms of Service"),
    description: pick(locale, "HANDYO সেবা, বুকিং, পেমেন্ট ও রিফান্ড নীতিমালা।", "HANDYO service booking, payment, cancellation, and refund terms."),
    path: "/terms",
  })
}

export default async function TermsPage() {
  const [locale, shop] = await Promise.all([getLocale(), currentShop()])
  const s = await getSettings(shop.id)
  const bn = locale === "bn"
  const email = shop.email || s.supportEmail || brand.supportEmail

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title={pick(locale, "ব্যবহারের শর্তাবলী (Terms of Service)", "Terms of Service")}
        sub={pick(locale, "HANDYO প্ল্যাটফর্ম ব্যবহারের নিয়মাবলী · কার্যকর: ৩০ নভেম্বর ২০২৬", "Rules for using HANDYO · Effective: 30 November 2026")}
      />
      <Section title={pick(locale, "মূল শর্তাবলী", "Core Terms")}>
        {bn ? (
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p><strong className="text-ink">১. সেবা ও বুকিং:</strong> HANDYO (<strong>Content Hunt</strong> কর্তৃক ডেভেলপকৃত এবং <strong>MK Roofing LLC</strong> কর্তৃক পরিচালিত) প্ল্যাটফর্মে প্রদর্শিত ঘরের সেবা, গাড়ি/বাইক ভাড়া, রিসোর্ট বুকিং, সেন্ট মার্টিন শিপ টিকিট এবং শুঁটকি-আচার অর্ডার আমাদের নিজস্ব টিম অথবা যাচাইকৃত পার্টনারদের মাধ্যমে সরবরাহ করা হয়।</p>
            <p><strong className="text-ink">২. মূল্য ও পেমেন্ট:</strong> বুকিং কনফার্ম করার আগেই মূল্য স্পষ্টভাবে দেখানো হয়। পেমেন্ট ক্যাশ, বিকাশ বা নগদে পরিশোধযোগ্য। কোনো লুকানো চার্জ নেই।</p>
            <p><strong className="text-ink">৩. বাতিল ও রিফান্ড:</strong> কর্মী রওনা হওয়ার আগে অথবা হোটেল/শিপ টিকিট ইস্যু হওয়ার আগে বাতিল করলে সম্পূর্ণ রিফান্ড বা পুনঃনির্ধারণ করা যাবে। শিপ টিকিট ও রিসোর্ট বুকিংয়ে সংশ্লিষ্ট অপারেটরের সময়সীমা প্রযোজ্য।</p>
            <p><strong className="text-ink">৪. ব্যবহারকারীর দায়িত্ব:</strong> সঠিক মোবাইল নম্বর, ঠিকানা এবং ভদ্র আচরণ বজায় রাখা আবশ্যক। ভুয়া বুকিং বা অপব্যবহারের ক্ষেত্রে অ্যাকাউন্ট স্থগিত করা হতে পারে।</p>
            <p><strong className="text-ink">৫. গোপনীয়তা ও অ্যাকাউন্ট ডিলিট:</strong> আপনার তথ্যের ব্যবহার <Link href="/privacy" className="font-bold text-brand underline">গোপনীয়তা নীতি</Link> অনুযায়ী পরিচালিত হয় এবং আপনি যেকোনো সময় <Link href="/delete-account" className="font-bold text-brand underline">অ্যাকাউন্ট মুছে</Link> ফেলতে পারবেন।</p>
            <p><strong className="text-ink">৬. যোগাযোগ:</strong> যেকোনো অভিযোগ বা সহায়তার জন্য লিখুন: <a href={`mailto:${email}`} className="font-bold text-brand underline">{email}</a></p>
          </div>
        ) : (
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p><strong className="text-ink">1. Services &amp; Bookings:</strong> Home services, vehicle rentals, resort stays, Saint Martin ship tickets, and shop orders listed on HANDYO (developed by <strong>Content Hunt</strong> and operated by <strong>MK Roofing LLC</strong>) are fulfilled by our verified staff or approved local partners.</p>
            <p><strong className="text-ink">2. Pricing &amp; Payments:</strong> Up-front pricing is shown before confirmation. Payments may be settled via Cash, bKash, or Nagad with no hidden charges.</p>
            <p><strong className="text-ink">3. Cancellations &amp; Refunds:</strong> Bookings canceled prior to dispatch or ticket/room issuance qualify for cancellation or rescheduling. Operator cutoff rules apply to ship tickets and resort bookings.</p>
            <p><strong className="text-ink">4. User Conduct:</strong> Customers agree to provide accurate contact/address information and treat staff and partners respectfully. Fraudulent bookings may result in account suspension.</p>
            <p><strong className="text-ink">5. Privacy &amp; Account Deletion:</strong> Use of your data is governed by our <Link href="/privacy" className="font-bold text-brand underline">Privacy Policy</Link>. You may erase your account anytime at <Link href="/delete-account" className="font-bold text-brand underline">/delete-account</Link>.</p>
            <p><strong className="text-ink">6. Support:</strong> Questions or disputes? Contact <a href={`mailto:${email}`} className="font-bold text-brand underline">{email}</a>.</p>
          </div>
        )}
      </Section>
    </div>
  )
}
