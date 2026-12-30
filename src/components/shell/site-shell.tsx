import Link from "next/link"
import { Phone, MessageCircle, UserRound, MapPin, Handshake, Mail, ShieldCheck } from "lucide-react"
import { Logo } from "@/components/logo"
import { LocaleSwitch } from "@/components/locale-switch"
import { ShopSwitch } from "@/components/shop-switch"
import { BottomNav, TopNav, type NavItem } from "./nav"
import { ScrollTop } from "@/components/scroll-top"
import { getLocale, getUser } from "@/lib/auth"
import { getSettings } from "@/lib/settings"
import { activeShops, coverageText, currentShop } from "@/lib/shops"
import { pick, words } from "@/lib/i18n"
import { telHref, whatsappHref } from "@/lib/format"
import { unreadNotices } from "@/lib/notify"
import { unreadMessages } from "@/lib/support"
import { homeFor } from "@/lib/roles"
import { brand } from "@/theme/brand"

const Facebook = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.4V14h2.8v8h3.3Z" /></svg>
)
const Instagram = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
)
const TikTok = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" /></svg>
)
const Youtube = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden><path d="M23 7.2a2.9 2.9 0 0 0-2-2C19.2 4.7 12 4.7 12 4.7s-7.2 0-9 .5a2.9 2.9 0 0 0-2 2A30 30 0 0 0 .5 12a30 30 0 0 0 .5 4.8 2.9 2.9 0 0 0 2 2c1.8.5 9 .5 9 .5s7.2 0 9-.5a2.9 2.9 0 0 0 2-2 30 30 0 0 0 .5-4.8 30 30 0 0 0-.5-4.8ZM9.7 15.1V8.9l6 3.1-6 3.1Z" /></svg>
)
const PlayIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden><path d="M3.6 2.4c-.3.3-.6.9-.6 1.6v16c0 .7.3 1.3.6 1.6l.1.1 9-9v-.2l-9-9-.1.1zm12 12.1-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1 0zm-1.1 1.1L12.7 13l-8.4 8.4c.3.3.9.4 1.6 0l8.6-5.8zm0-7.2L5.9 2.6c-.7-.4-1.3-.3-1.6 0L12.7 11l1.8-2.6z" /></svg>
)

/** Public site and customer area: top bar, phone tabs, footer. Everything shown is the current shop's. */
export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [locale, user, shop, shops] = await Promise.all([getLocale(), getUser(), currentShop(), activeShops()])
  const settings = await getSettings(shop.id)
  const t = words(locale)
  const bn = locale === "bn"
  const customer = user?.role === "CUSTOMER"
  const [notices, messages] = customer ? await Promise.all([unreadNotices(user.id), unreadMessages(user)]) : [0, 0]
  const helpline = shop.phone || settings.helpline
  const whatsapp = shop.whatsapp || settings.whatsapp
  const address = bn ? shop.addressBn || settings.address : shop.address || settings.addressEn
  const social = [
    settings.facebook ? { label: "Facebook", href: settings.facebook, external: true, icon: <Facebook className="size-5" /> } : null,
    settings.instagram ? { label: "Instagram", href: settings.instagram, external: true, icon: <Instagram className="size-5" /> } : null,
    settings.tiktok ? { label: "TikTok", href: settings.tiktok, external: true, icon: <TikTok className="size-5" /> } : null,
    settings.youtube ? { label: "YouTube", href: settings.youtube, external: true, icon: <Youtube className="size-5" /> } : null,
    settings.googleMaps ? { label: "Google Maps", href: settings.googleMaps, external: true, icon: <MapPin className="size-5" aria-hidden /> } : null,
    { label: "WhatsApp", href: whatsappHref(whatsapp), external: true, icon: <MessageCircle className="size-5" aria-hidden /> },
    { label: pick(locale, "ইমেইল", "Email"), href: `mailto:${settings.supportEmail || brand.supportEmail}`, external: false, icon: <Mail className="size-5" aria-hidden /> },
    { label: pick(locale, "হেল্পলাইন", "Helpline"), href: telHref(helpline), external: false, icon: <Phone className="size-5" aria-hidden /> },
  ].filter((x) => x !== null)
  const items: NavItem[] = [
    { href: "/", label: t.home, icon: "home", exact: true },
    { href: "/services", label: t.services, icon: "grid" },
    { href: "/bookings", label: t.bookings, icon: "list", badge: messages },
    { href: "/help", label: t.help, icon: "help" },
    { href: "/profile", label: t.profile, icon: "user", badge: notices },
  ]
  const shopOptions = shops.map((s) => ({ slug: s.slug, name: s.name, nameBn: s.nameBn, city: s.city, cityBn: s.cityBn }))
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="site-header">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4 md:h-16 md:gap-4 md:px-6">
          <Link href="/" aria-label={`${brand.name} ${pick(locale, "হোম", "home")}`}>
            <Logo bn={bn} short light />
          </Link>
          <nav aria-label={pick(locale, "প্রধান মেনু", "Main menu")} className="ml-4 hidden items-center gap-5 md:flex">
            <TopNav
              items={[
                { href: "/services", label: t.services },
                { href: "/shop", label: pick(locale, "দোকান", "Shop") },
                { href: "/how-it-works", label: pick(locale, "কীভাবে কাজ করে", "How it works") },
                { href: "/help", label: t.help },
              ]}
            />
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ShopSwitch shops={shopOptions} current={shop.slug} locale={locale} light />
            <Link href="/partner" className="btn-cyan inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs">
              <Handshake className="size-3.5 shrink-0" aria-hidden />
              <span className="sm:hidden">{pick(locale, "পার্টনার হোন", "Partner")}</span>
              <span className="hidden sm:inline">{pick(locale, "পার্টনার হোন", "Become a partner")}</span>
            </Link>
            <a href={telHref(helpline)} className="hidden size-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 sm:grid md:hidden" aria-label={`${t.call} ${helpline}`}>
              <Phone className="size-4" aria-hidden />
            </a>
            <LocaleSwitch locale={locale} light />
            {user ? (
              <Link href={customer ? "/profile" : homeFor(user.role)} className="hidden items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20 md:inline-flex">
                <UserRound className="size-4" aria-hidden /> {user.name.split(" ")[0]}
              </Link>
            ) : (
              <Link href="/login" className="hidden rounded-full bg-white px-4 py-2 text-sm font-extrabold text-ink shadow-sm transition hover:bg-white/90 md:inline-flex">
                {t.login}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-3 pt-3 pb-10 sm:px-4 md:px-6 md:pt-7 md:pb-16">{children}</main>

      <footer className="navy-glow mt-8 rounded-none md:mt-12" aria-label={pick(locale, "ফুটার", "Footer")}>
        <div className="relative mx-auto grid max-w-6xl gap-7 px-4 py-8 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.9fr_1.05fr_1.2fr] md:gap-8 md:px-6 md:py-14">
          <div>
            <Logo bn={bn} light />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/75">{bn ? brand.taglineBn : brand.tagline}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/15">
              <MapPin className="size-3.5 text-amber-300" aria-hidden /> {coverageText(shop, locale)}
            </p>
          </div>
          <div className="text-sm">
            <p className="font-extrabold text-white">{pick(locale, "দ্রুত লিংক", "Quick links")}</p>
            <ul className="mt-3 space-y-2 text-white/75">
              <li><Link href="/services" className="transition hover:text-white">{t.services}</Link></li>
              <li><Link href="/shop" className="transition hover:text-white">{pick(locale, "দোকান (শুঁটকি ও আচার)", "Shop (dried fish & pickles)")}</Link></li>
              <li><Link href="/how-it-works" className="transition hover:text-white">{pick(locale, "কীভাবে কাজ করে", "How it works")}</Link></li>
              <li><Link href="/partner" className="transition hover:text-amber-300">{pick(locale, "পার্টনার হোন", "Become a partner")}</Link></li>
              <li><Link href="/help" className="transition hover:text-white">{t.help}</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-extrabold">{pick(locale, "আমাদের সাথে থাকুন", "Stay connected")}</p>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label={pick(locale, "সোশ্যাল মিডিয়া ও যোগাযোগ", "Social media & contact")}>
              {social.map((x) => (
                <li key={x.label}>
                  <a href={x.href} target={x.external ? "_blank" : undefined} rel={x.external ? "noopener noreferrer" : undefined} title={x.label} aria-label={x.label} className="grid size-10 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-white hover:text-ink">
                    {x.icon}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-white/60">{pick(locale, "ফেসবুক · ইনস্টাগ্রাম · টিকটক · ইউটিউব · হোয়াটসঅ্যাপ", "Facebook · Instagram · TikTok · YouTube · WhatsApp")}</p>
            {settings.playStoreUrl && /^https?:\/\//i.test(settings.playStoreUrl) ? (
              <a href={settings.playStoreUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-ink shadow hover:bg-white/90">
                <PlayIcon className="size-4 text-brand" /> {pick(locale, "Google Play-তে অ্যাপ ডাউনলোড", "Get it on Google Play")}
              </a>
            ) : null}
          </div>
          <div className="text-sm">
            <p className="font-extrabold">{bn ? shop.nameBn : shop.name}</p>
            <address className="mt-3 not-italic text-white/75">{address}</address>
            <p className="mt-1 text-white/70">{bn ? settings.officeHours : settings.officeHoursEn}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-white/75"><Mail className="size-3.5 text-cyan" aria-hidden /> {settings.supportEmail || brand.supportEmail}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={telHref(helpline)} className="btn h-10 bg-white px-4 text-sm text-ink hover:bg-white/90">
                <Phone className="size-4" aria-hidden /> {helpline}
              </a>
              <a href={whatsappHref(whatsapp)} className="btn h-10 bg-white/10 px-4 text-sm text-white ring-1 ring-white/20 hover:bg-white/20">
                <MessageCircle className="size-4" aria-hidden /> {t.whatsapp}
              </a>
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-white/60 md:flex-row md:items-center md:justify-between md:px-6">
            <p>© {new Date().getFullYear()} {brand.name} · {shops.map((s) => (bn ? s.cityBn : s.city)).join(" · ")} · {pick(locale, "ডেভেলপ: Content Hunt", "Developed by Content Hunt")}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href="/privacy" className="hover:text-white">{pick(locale, "গোপনীয়তা নীতি", "Privacy Policy")}</Link>
              <span>·</span>
              <Link href="/terms" className="hover:text-white">{pick(locale, "শর্তাবলী", "Terms")}</Link>
              <span>·</span>
              <Link href="/delete-account" className="hover:text-white">{pick(locale, "অ্যাকাউন্ট মুছুন", "Delete Account")}</Link>
              <span className="hidden sm:inline">·</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-amber-300" aria-hidden /> {pick(locale, "যাচাই করা টিম ও পার্টনার", "Verified team & partners")}</span>
            </div>
          </div>
        </div>
        <div className="h-20 md:hidden" aria-hidden />
      </footer>

      <ScrollTop label={pick(locale, "উপরে যান", "Back to top")} />
      <BottomNav items={items} />
    </div>
  )
}
