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
    title: pick(locale, "গোপনীয়তা নীতি (Privacy Policy)", "Privacy Policy"),
    description: pick(locale, "HANDYO কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষা করে।", "How HANDYO collects, uses, and protects your data."),
    path: "/privacy",
  })
}

export default async function PrivacyPage() {
  const [locale, shop] = await Promise.all([getLocale(), currentShop()])
  const s = await getSettings(shop.id)
  const bn = locale === "bn"
  const phone = shop.phone || s.helpline || brand.supportPhone
  const email = shop.email || s.supportEmail || brand.supportEmail
  const address = bn ? shop.addressBn || s.address || brand.addressBn : shop.address || s.addressEn || brand.address

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title={pick(locale, "HANDYO গোপনীয়তা নীতি (Privacy Policy)", "HANDYO Privacy Policy")}
        sub={pick(locale, "কার্যকর তারিখ: ৩০ নভেম্বর ২০২৬ · ওয়েবসাইট: https://handyo.bd", "Effective date: 30 November 2026 · Website: https://handyo.bd")}
      />

      {bn ? (
        <Section title="সংক্ষিপ্ত বিবরণ">
          <div className="space-y-4 text-sm leading-relaxed text-ink">
            <p><strong>HANDYO</strong> (<code>https://handyo.bd</code>) — <strong>Content Hunt</strong> কর্তৃক ডেভেলপকৃত এবং <strong>MK Roofing LLC</strong> কর্তৃক পরিচালিত কক্সবাজার-ভিত্তিক একটি সেবা ও বুকিং প্ল্যাটফর্ম। এখানে ঘরের সেবা (ইলেকট্রিশিয়ান, প্লাম্বার, এসি-ফ্রিজ, ক্লিনিং, লন্ড্রি, শিফটিং), গাড়ি-বাইক ভাড়া, রিসোর্ট-হোটেল বুকিং, সেন্ট মার্টিন শিপ টিকিট এবং শুঁটকি-আচারের দোকান এক জায়গায় পাওয়া যায়। ওয়েবসাইট বা অ্যান্ড্রয়েড অ্যাপ ব্যবহার করলে আপনি এই গোপনীয়তা নীতিতে সম্মত হচ্ছেন।</p>
            <div>
              <h3 className="font-extrabold text-brand">১. আমরা কী তথ্য সংগ্রহ করি</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
                <li><strong>অ্যাকাউন্ট তথ্য:</strong> নাম, মোবাইল নম্বর, ইমেইল (ঐচ্ছিক) ও হ্যাশ করা পাসওয়ার্ড (আসল পাসওয়ার্ড আমরা দেখতে পাই না)।</li>
                <li><strong>ঠিকানা ও বুকিং:</strong> এলাকা, বাসার ঠিকানা, ল্যান্ডমার্ক, বুকিং বা অর্ডারের বিবরণ, ছবি, চ্যাট বার্তা ও রিভিউ।</li>
                <li><strong>পার্টনার/কর্মী তথ্য:</strong> যাচাইয়ের জন্য জাতীয় পরিচয়পত্র/পাসপোর্ট/ড্রাইভিং লাইসেন্স, ট্রেড লাইসেন্স, গাড়ি/রিসোর্ট/দোকানের ছবি ও পেমেন্ট নম্বর।</li>
                <li><strong>পেমেন্ট:</strong> ক্যাশ, বিকাশ বা নগদ পেমেন্টের পরিমাণ ও ট্রানজ্যাকশন রেফারেন্স। আমরা কখনো আপনার বিকাশ/নগদ পিন, ওটিপি বা কার্ড নম্বর চাই না বা সংরক্ষণ করি না।</li>
                <li><strong>কুকি ও লগ:</strong> লগইন সেশন (<code>nc_session</code>), ভাষা (<code>nc_locale</code>), শাখা (<code>nc_shop</code>) এবং নিরাপত্তার জন্য সার্ভার লগ।</li>
              </ul>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">২. তথ্য যেভাবে ব্যবহার করা হয়</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>আপনার বুকিং, অর্ডার, টিকিট ও ডেলিভারি সম্পন্ন করতে এবং যাচাইকৃত কর্মী বা পার্টনার পাঠাতে।</li>
                <li>ওটিপি লগইন, নিরাপত্তা যাচাই, অর্ডার আপডেট, সাপোর্ট ও বিরোধ নিষ্পত্তির জন্য।</li>
                <li>আমরা কখনো আপনার ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি করি না।</li>
              </ul>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">৩. কার সাথে শেয়ার করা হয়</h3>
              <p className="mt-1 text-muted-foreground">শুধুমাত্র আপনার বুকিং সম্পন্ন করার জন্য প্রয়োজনীয় তথ্য (নাম, ফোন, ঠিকানা ও অর্ডার বিবরণ) নিয়োজিত কর্মী বা পার্টনার এবং অনুমোদিত অফিস স্টাফ দেখতে পারেন। এছাড়া SMS গেটওয়ে ও হোস্টিং সেবা প্রদানকারী কেবল সেবা সচল রাখার প্রয়োজনে কাজ করে।</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">৪. তথ্য সংরক্ষণ ও অ্যাকাউন্ট মুছে ফেলার অধিকার</h3>
              <p className="mt-1 text-muted-foreground">আপনি যেকোনো সময় অ্যাপের <Link href="/profile" className="font-bold text-brand underline">প্রোফাইল</Link> থেকে অথবা <Link href="/delete-account" className="font-bold text-brand underline">অ্যাকাউন্ট ডিলিট পেজ</Link> থেকে আপনার অ্যাকাউন্ট ও ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলতে পারেন। আইনি ও হিসাব-সংক্রান্ত ইনভয়েস রেকর্ড ব্যতীত আপনার নাম, ফোন, ইমেইল ও ঠিকানা তাৎক্ষণিকভাবে মুছে বা পরিচয়হীন করা হয়।</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">৫. শিশুদের গোপনীয়তা</h3>
              <p className="mt-1 text-muted-foreground">HANDYO-তে বুকিং করতে কমপক্ষে ১৮ বছর বয়স হতে হয়। জেনেশুনে ১৩ বা ১৮ বছরের নিচের কারো অ্যাকাউন্ট রাখা হয় না।</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">৬. যোগাযোগ ও প্রতিষ্ঠান</h3>
              <p className="mt-1 text-muted-foreground">{shop.nameBn} · ঠিকানা: {address} · ফোন: {phone} · ইমেইল: <a href={`mailto:${email}`} className="font-bold text-brand underline">{email}</a></p>
              <p className="mt-1 text-xs text-muted-foreground">ডেভেলপার: <strong>Content Hunt</strong> · পরিচালনাকারী প্রতিষ্ঠান: <strong>MK Roofing LLC</strong>, 1209 Mountain Road Pl NE, STE R, Albuquerque, NM 87110, USA</p>
            </div>
          </div>
        </Section>
      ) : (
        <Section title="Overview & Data Protection">
          <div className="space-y-4 text-sm leading-relaxed text-ink">
            <p><strong>HANDYO</strong> (<code>https://handyo.bd</code>) is developed by <strong>Content Hunt</strong> and operated by <strong>MK Roofing LLC</strong>, offering home services, car/bike/jeep rentals, resort &amp; hotel bookings, Saint Martin ship tickets, and dried fish &amp; pickle stores from Cox&apos;s Bazar, Bangladesh. By using our website or Android app, you agree to this Privacy Policy.</p>
            <div>
              <h3 className="font-extrabold text-brand">1. Data We Collect</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
                <li><strong>Account Info:</strong> Name, mobile number, optional email, and cryptographically hashed password.</li>
                <li><strong>Addresses &amp; Bookings:</strong> Delivery/service address, area, booking details, attached photos, support chats, and reviews.</li>
                <li><strong>Partner/Worker Verification:</strong> NID/passport/driving licence, trade licence, vehicle/resort/store photos, and payout mobile number.</li>
                <li><strong>Payments:</strong> Payment method (Cash, bKash, Nagad), amount, and transaction reference. We never ask for or store your bKash/Nagad PIN, OTP, or card details.</li>
                <li><strong>Cookies &amp; Security Logs:</strong> Essential session cookies (<code>nc_session</code>, <code>nc_locale</code>, <code>nc_shop</code>) and limited server logs for fraud prevention.</li>
              </ul>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">2. How We Use Data</h3>
              <p className="mt-1 text-muted-foreground">We use your information strictly to fulfill bookings, verify OTP sign-ins, send order notifications, coordinate assigned workers/partners, and provide customer support. We never sell your personal data.</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">3. Data Sharing &amp; Security</h3>
              <p className="mt-1 text-muted-foreground">All traffic is encrypted via HTTPS/TLS. Only the assigned worker/partner and authorized branch staff see the details required to complete your booking. Uploaded IDs and photos are protected behind authenticated access.</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">4. Account &amp; Data Deletion</h3>
              <p className="mt-1 text-muted-foreground">You can erase your account and personal data anytime inside <Link href="/profile" className="font-bold text-brand underline">Profile</Link> or via our web portal at <Link href="/delete-account" className="font-bold text-brand underline">/delete-account</Link>. Your personal identifiers, saved addresses, and notifications are removed immediately (only legally required billing records remain anonymized).</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">5. Children&apos;s Privacy</h3>
              <p className="mt-1 text-muted-foreground">HANDYO is intended for adults (18+) and does not knowingly collect personal information from children under 13.</p>
            </div>
            <div>
              <h3 className="font-extrabold text-brand">6. Contact &amp; Organization</h3>
              <p className="mt-1 text-muted-foreground">{shop.name} · Address: {address} · Phone: {phone} · Email: <a href={`mailto:${email}`} className="font-bold text-brand underline">{email}</a></p>
              <p className="mt-1 text-xs text-muted-foreground">Developed by: <strong>Content Hunt</strong> · Legal Operator: <strong>MK Roofing LLC</strong>, 1209 Mountain Road Pl NE, STE R, Albuquerque, NM 87110, USA</p>
            </div>
          </div>
        </Section>
      )}
    </div>
  )
}
