import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BadgeCheck, Building2, Car, Clock3, Fish, Handshake, Layers, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, Star, Store } from "lucide-react"
import { getLocale } from "@/lib/auth"
import { getSettings } from "@/lib/settings"
import { activeAreas, activeCategories, activeFaqs, categoryPriceLine, publishedReviews } from "@/lib/catalog"
import { coverageText, currentShop } from "@/lib/shops"
import { named, pick, words } from "@/lib/i18n"
import { num, taka, telHref, whatsappHref } from "@/lib/format"
import { unitLabel } from "@/lib/pricing"
import { clip, pageMeta } from "@/lib/seo"
import { shipDailyLimitFrom } from "@/lib/tickets"
import { marketVehicles } from "@/lib/vehicles"
import { marketProperties } from "@/lib/stays"
import { liveProducts } from "@/lib/shop"
import { CategoryIcon } from "@/components/category-icon"
import { HeroShowcase } from "@/components/hero-showcase"
import { MarketTiles } from "@/components/market-tiles"
import { Reveal } from "@/components/reveal"
import { VideoReviews } from "@/components/video-reviews"
import { ReviewShots } from "@/components/review-shots"
import { youtubeIds } from "@/lib/youtube"
import { SearchBox } from "@/components/search-box"
import { faqLd, JsonLd, localBusiness, organization } from "@/components/seo/json-ld"
import { brand } from "@/theme/brand"

export async function generateMetadata(): Promise<Metadata> {
  const [locale, shop] = await Promise.all([getLocale(), currentShop()])
  const settings = await getSettings(shop.id)
  return pageMeta({
    locale,
    title: pick(locale, "HANDYO · কক্সবাজারে যা দরকার, সব এক অ্যাপে", "HANDYO · Everything you need in Cox's Bazar"),
    description: clip(
      pick(
        locale,
        `${shop.cityBn}: ঘরের সেবা, গাড়ি-বাইক-চান্দের গাড়ি ভাড়া, রিসোর্ট ও হোটেল বুকিং আর শুঁটকি-আচারের দোকান – যাচাই করা টিম ও পার্টনার, দাম আগেই লেখা। ${settings.bannerBn}`,
        `Laundry, electricians, plumbers, cleaning, AC, moving and car & bike rental in ${shop.city}: our own verified team, prices listed up front. ${settings.bannerEn}`,
      ),
    ),
    path: "/",
  })
}

export default async function HomePage() {
  const [locale, shop, faqs] = await Promise.all([getLocale(), currentShop(), activeFaqs()])
  const [settings, categories, reviews, areas] = await Promise.all([getSettings(shop.id), activeCategories(shop.id), publishedReviews(shop.id), activeAreas(shop.id)])
  const t = words(locale)
  const bn = locale === "bn"
  const rental = categories.find((c) => c.slug === "rent-a-car")
  const MARKET_SLUGS = ["saint-martin-ship", "rent-a-car", "resort-booking", "shutki", "achar"]
  const shipCat = categories.find((c) => c.slug === "saint-martin-ship")
  const markets = MARKET_SLUGS.map((slug) => categories.find((c) => c.slug === slug)).filter((c): c is NonNullable<typeof c> => Boolean(c))
  const homeServices = categories.filter((c) => !MARKET_SLUGS.includes(c.slug))
  const stay = categories.find((c) => c.slug === "resort-booking")
  const shutki = categories.find((c) => c.slug === "shutki")
  const achar = categories.find((c) => c.slug === "achar")
  const [liveVehicles, liveStays, shutkiItems, acharItems] = await Promise.all([
    rental ? marketVehicles().then((xs) => xs.filter((v) => v.status === "APPROVED")) : [],
    stay ? marketProperties().then((xs) => xs.filter((p) => p.status === "APPROVED")) : [],
    shutki ? liveProducts(shop.id, shutki.id) : [],
    achar ? liveProducts(shop.id, achar.id) : [],
  ])
  // Dried fish and pickles are one shop; home and resort cleaning are one door.
  const CLEANING = ["home-cleaning", "resort-cleaning"]
  const shopChip = shutki ? { key: "shop", href: "/shop", icon: "store", label: pick(locale, "দোকান", "Shop") } : null
  const quick = [
    ...markets.filter((c) => c.slug !== "shutki" && c.slug !== "achar").map((c) => ({ key: c.id, href: `/services/${c.slug}`, icon: c.icon, label: named(locale, c) })),
    ...(shopChip ? [shopChip] : []),
    ...homeServices.filter((c) => !CLEANING.includes(c.slug)).slice(0, 3).map((c) => ({ key: c.id, href: `/services/${c.slug}`, icon: c.icon, label: named(locale, c) })),
  ]
  const cleaning = homeServices.filter((c) => CLEANING.includes(c.slug))
  type HomeTile = { key: string; href: string; image: string; icon: string; name: string; price: string }
  const homeList: HomeTile[] = []
  if (rental) {
    const hourly = liveVehicles.map((v) => v.pricePerHour).filter((p) => p > 0)
    const daily = liveVehicles.flatMap((v) => [v.pricePerDay, ...v.routes.map((r) => r.price)]).filter((p) => p > 0)
    const rentalPrice = hourly.length
      ? pick(locale, `শুরু ${taka(Math.min(...hourly), locale)}/ঘণ্টা`, `From ${taka(Math.min(...hourly), locale)}/hour`)
      : daily.length
        ? pick(locale, `শুরু ${taka(Math.min(...daily), locale)}/দিন`, `From ${taka(Math.min(...daily), locale)}/day`)
        : categoryPriceLine(rental, locale, taka, unitLabel)
    homeList.push({ key: rental.id, href: `/services/${rental.slug}`, image: rental.image, icon: rental.icon, name: named(locale, rental), price: rentalPrice })
  }
  if (stay) {
    const nightly = liveStays.flatMap((p) => p.rooms.map((r) => r.pricePerNight)).filter((p) => p > 0)
    const stayPrice = nightly.length
      ? pick(locale, `শুরু ${taka(Math.min(...nightly), locale)}/রাত`, `From ${taka(Math.min(...nightly), locale)}/night`)
      : categoryPriceLine(stay, locale, taka, unitLabel)
    homeList.push({ key: stay.id, href: `/services/${stay.slug}`, image: stay.image, icon: stay.icon, name: named(locale, stay), price: stayPrice })
  }
  const shopDoor = shutki ?? achar
  if (shopDoor) {
    const seen = new Set<string>()
    const prods = [...shutkiItems, ...acharItems].filter((p) => !seen.has(p.id) && seen.add(p.id))
    const prices = prods.flatMap((p) => p.variants.filter((v) => v.active).map((v) => v.price)).filter((p) => p > 0)
    const shopPrice = prices.length
      ? pick(locale, `শুরু ${taka(Math.min(...prices), locale)}`, `From ${taka(Math.min(...prices), locale)}`)
      : pick(locale, "সারা দেশে ডেলিভারি", "Delivered nationwide")
    homeList.push({
      key: "shop-door",
      href: "/shop",
      image: shopDoor.image,
      icon: "store",
      name: pick(locale, "দোকান: শুঁটকি, আচার ও আরও", "Shop: dried fish, pickles & more"),
      price: shopPrice,
    })
  }
  for (const c of homeServices) {
    if (CLEANING.includes(c.slug)) {
      if (c.slug === cleaning[0]?.slug) homeList.push({ key: "cleaning", href: "/services/cleaning", image: c.image, icon: c.icon, name: pick(locale, "ক্লিনিং (বাসা ও রিসোর্ট)", "Cleaning (home & resort)"), price: pick(locale, "কথা বলে দাম ঠিক হয়", "Price agreed with you") })
      continue
    }
    homeList.push({ key: c.id, href: `/services/${c.slug}`, image: c.image, icon: c.icon, name: named(locale, c), price: categoryPriceLine(c, locale, taka, unitLabel) })
  }
  const videoIds = youtubeIds(settings.reviewVideos ?? "")
  const shots = (settings.reviewShots ?? "").split(",").map((f) => f.trim()).filter(Boolean).map((f) => `/api/uploads/${f}`)
  const totalOfferings = categories.reduce((sum, c) => sum + c.offerings.length, 0)
  const shipLimit = shipDailyLimitFrom(settings)

  return (
    <div className="space-y-6 md:space-y-12">
      <JsonLd data={[organization([settings.facebook, settings.instagram, settings.tiktok, settings.youtube, settings.googleMaps]), localBusiness(shop, settings, areas), ...(faqs.length ? [faqLd(faqs.map((f) => ({ question: bn ? f.questionBn : f.question, answer: bn ? f.answerBn : f.answer })))] : [])]} />

      {/* Hero + search */}
      <section aria-labelledby="hero-title" className="navy-glow flex flex-col rounded-2xl px-3 py-3 shadow-[0_20px_50px_rgba(6,21,46,0.28)] ring-1 ring-white/15 md:rounded-[2rem] md:px-10 md:py-11 lg:grid lg:grid-cols-[1.06fr_0.94fr] lg:items-center lg:gap-x-10">
        <div className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden />
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/10 blur-3xl" aria-hidden />
        <div className="relative">
          <p className="pill glass inline-flex items-center gap-1 text-[9.5px] text-white md:gap-1.5 md:text-xs"><MapPin className="size-3 text-amber-300 md:size-3.5" aria-hidden /> {coverageText(shop, locale)}</p>
          <h1 id="hero-title" className="display mt-1.5 max-w-2xl text-[1.22rem] leading-snug sm:text-[1.7rem] md:mt-4 md:text-[3.05rem] md:leading-tight">
            {bn ? settings.heroBn : settings.heroEn}
          </h1>
          <p className="mt-2 hidden max-w-xl text-[12.5px] leading-relaxed text-white/82 sm:block md:mt-3.5 md:text-base">{bn ? settings.bannerBn : settings.bannerEn}</p>
          <div className="mt-2 md:mt-6"><SearchBox locale={locale} variant="hero" buttonText={t.search} /></div>
          <div className="mt-2 -mx-3 scroll-x px-3 md:mx-0 md:mt-5 md:flex-wrap md:px-0" aria-label={pick(locale, "জনপ্রিয় সেবা", "Popular services")}>
            {quick.map((c) => (
              <Link key={c.key} href={c.href} className="glass inline-flex h-6.5 shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-ink md:h-9 md:gap-1.5 md:px-3.5 md:text-[13px]">
                {c.icon === "store" ? <Store className="size-3 md:size-3.5" aria-hidden /> : <CategoryIcon name={c.icon} className="size-3 md:size-3.5" />} {c.label}
              </Link>
            ))}
            <Link href="/partner" className="btn-cyan inline-flex h-6.5 shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-extrabold md:h-9 md:gap-1.5 md:px-3.5 md:text-[13px]">
              <Handshake className="size-3 md:size-3.5" aria-hidden /> {pick(locale, "পার্টনার হোন", "Become a partner")}
            </Link>
          </div>
        </div>
        {/* Featured-services board: rotating illustrated cards, one per category. On phones it is the first thing on screen, above the search. */}
        <div className="relative order-first mb-3 lg:order-none lg:row-span-2 lg:mb-0">
          <HeroShowcase
            locale={locale}
            items={categories
              .filter((c) => c.image)
              .map((c) => {
                if (c.slug === "saint-martin-ship") {
                  const oneWay = c.offerings.filter((o) => o.slug.includes("oneway") && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
                  const rt = c.offerings.filter((o) => (o.slug.includes("round") || o.slug.includes("standing")) && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
                  const shipPrice =
                    oneWay.length && rt.length
                      ? pick(locale, `একমুখী ${taka(Math.min(...oneWay), locale)} · আসা-যাওয়া ${taka(Math.min(...rt), locale)} থেকে`, `One Way ${taka(Math.min(...oneWay), locale)} · Round Trip from ${taka(Math.min(...rt), locale)}`)
                      : rt.length
                        ? pick(locale, `আসা-যাওয়া ${taka(Math.min(...rt), locale)}/জন থেকে`, `Round trip from ${taka(Math.min(...rt), locale)}/person`)
                        : categoryPriceLine(c, locale, taka, unitLabel)
                  return {
                    slug: c.slug,
                    name: "ST Nijhum Dwip Cruise · Saint Martin Ship",
                    nameBn: "ST Nijhum Dwip Cruise · সেন্ট মার্টিন শিপ",
                    badge: pick(locale, `অফিশিয়াল শিপ · প্রতি তারিখে ${num(shipLimit, locale)} সিট`, `Official Ship · ${shipLimit} seats / date`),
                    image: c.image,
                    blurb: bn ? c.blurbBn : c.blurb,
                    priceLine: shipPrice,
                  }
                }
                return {
                  slug: c.slug,
                  name: c.name,
                  nameBn: c.nameBn,
                  image: c.image,
                  blurb: bn ? c.blurbBn : c.blurb,
                  priceLine: categoryPriceLine(c, locale, taka, unitLabel),
                }
              })}
          />
        </div>
        <ul className="relative mt-3 hidden max-w-xl grid-cols-3 gap-2 text-left sm:grid md:mt-6 md:gap-2.5" aria-label={pick(locale, "আমাদের প্রতিশ্রুতি", "Our promises")}>
          {[
            [ShieldCheck, pick(locale, "যাচাই করা", "Verified"), pick(locale, "কর্মী ও পার্টনার", "team & partners")],
            [BadgeCheck, pick(locale, "দাম আগেই", "Price up front"), pick(locale, "লুকানো চার্জ নেই", "no hidden charges")],
            [Clock3, pick(locale, "দ্রুত সেবা", "Fast service"), pick(locale, "ক্যাশ / বিকাশ / নগদ", "cash / bKash / Nagad")],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof ShieldCheck
            return (
              <li key={title as string} className="glass flex items-center gap-2 rounded-xl px-2.5 py-2 md:block md:rounded-2xl md:px-3.5 md:py-2.5">
                <I className="size-3.5 shrink-0 text-amber-300 md:size-4" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-extrabold leading-tight md:mt-1.5 md:text-[13px]">{title as string}</span>
                  <span className="block truncate text-[10px] text-white/75 md:text-[11px]">{body as string}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Our Services — front and center right after Hero so mobile users immediately tap services */}
      {homeList.length ? (
        <section aria-labelledby="services-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">{pick(locale, "আমাদের সেবাসমূহ", "Our services")}</p>
              <h2 id="services-title" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">{pick(locale, "আপনার সব দরকারি সেবা এক জায়গায়", "Our Services")}</h2>
            </div>
            <Link href="/services" className="shrink-0 text-xs font-bold text-brand hover:underline sm:text-sm">{t.seeAll} →</Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
            {homeList.map((c) => (
              <Link key={c.key} href={c.href} className="card card-lift group flex flex-col overflow-hidden">
                {c.image ? (
                  <span className="relative block aspect-[5/3] w-full overflow-hidden bg-brand-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-lg bg-white/95 text-brand shadow-sm sm:top-2 sm:left-2 sm:size-8 sm:rounded-xl" aria-hidden>{c.key === "cleaning" ? <Sparkles className="size-3 sm:size-4" /> : c.icon === "store" ? <Store className="size-3 sm:size-4" /> : <CategoryIcon name={c.icon} className="size-3 sm:size-4" />}</span>
                  </span>
                ) : null}
                <span className="flex flex-1 flex-col gap-0.5 p-2 sm:gap-1 sm:p-3.5">
                  <span className="text-[0.9rem] font-extrabold leading-snug text-ink transition-colors group-hover:text-brand sm:text-[15px]">{c.name}</span>
                  <span className="mt-auto flex items-center justify-between gap-1 pt-0.5 text-[0.78rem] font-bold text-brand sm:pt-1 sm:text-xs">
                    <span className="truncate">{c.price}</span>
                    <ArrowRight className="size-3 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100 sm:size-3.5" aria-hidden />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Featured Ship Ticket Banner */}
      {shipCat ? (
        <Reveal>
          <section aria-labelledby="markets-title">
            <div className="section-head">
              <div>
                <p className="eyebrow">{pick(locale, "অফিশিয়াল শিপ টিকিট", "Official ship tickets")}</p>
                <h2 id="markets-title" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">{pick(locale, "সেন্ট মার্টিন শিপ বুকিং", "Saint Martin ship booking")}</h2>
              </div>
              <Link href="/services/saint-martin-ship" className="shrink-0 text-xs font-bold text-brand hover:underline sm:text-sm">{pick(locale, "সব টিকিট", "All tickets")} →</Link>
            </div>
            <MarketTiles locale={locale} shopId={shop.id} categories={categories} />
          </section>
        </Reveal>
      ) : null}

      {/* Live platform metrics ribbon — placed cleanly below actionable services & ship booking */}
      <Reveal>
        <section aria-label={pick(locale, "এক নজরে HANDYO", "HANDYO at a glance")} className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:gap-3.5">
          {[
            [Layers, `${num(categories.length, locale)}+`, pick(locale, "সেবার ক্যাটাগরি", "Service categories"), pick(locale, "এক অ্যাপেই সব সেবা", "Everything in one app")],
            [Sparkles, `${num(totalOfferings, locale)}+`, pick(locale, "সার্ভিস অপশন", "Service options"), pick(locale, "স্বচ্ছ ও নির্দিষ্ট রেট", "Clear up-front pricing")],
            [MapPin, `${num(areas.length, locale)}+`, pick(locale, "সক্রিয় এলাকা", "Active areas"), pick(locale, `${shop.cityBn} ও সারা দেশ`, `${shop.city} & nationwide`)],
            [Clock3, pick(locale, "৮টা–১০টা", "8am–10pm"), pick(locale, "প্রতিদিন খোলা", "Open 7 days"), pick(locale, "সপ্তাহের প্রতিদিন সাপোর্ট", "Live support every day")],
          ].map(([Icon, val, label, hint]) => {
            const I = Icon as typeof Layers
            return (
              <div key={label as string} className="stat-tile flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand sm:size-10" aria-hidden>
                  <I className="size-4 sm:size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-base font-extrabold leading-none text-ink tabular-nums md:text-xl">{val as string}</p>
                  <p className="mt-1 truncate text-xs font-bold text-ink">{label as string}</p>
                  <p className="hidden truncate text-[11px] text-muted-foreground sm:block">{hint as string}</p>
                </div>
              </div>
            )
          })}
        </section>
      </Reveal>

      {/* Three promo panels */}
      <Reveal>
        <section aria-label={pick(locale, "বিশেষ অফার", "Highlights")} className="grid gap-2.5 md:grid-cols-3 md:gap-4">
          {rental ? (
            <Link href={`/services/${rental.slug}`} className="promo rounded-2xl p-4 md:rounded-3xl md:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/services/rent-a-car.jpg" alt="" loading="lazy" decoding="async" />
              <span className="promo-shade" aria-hidden />
              <Car className="pointer-events-none absolute -right-5 -bottom-5 size-28 text-cyan/15 md:size-32" aria-hidden />
              <p className="pill glass text-white">{named(locale, rental)}</p>
              <h2 className="display mt-2 text-base leading-tight md:mt-3 md:text-2xl">{pick(locale, "মেরিন ড্রাইভে চান্দের গাড়ি, কার বা বাইক", "Chander gari, car or bike for Marine Drive")}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-white/85 md:mt-2 md:line-clamp-none md:text-sm">{pick(locale, "ছবি ও রুট-প্যাকেজ দেখে বুক করুন। ড্রাইভারসহ অপশন আছে।", "See photos and route packages, then book. Driver options included.")}</p>
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-xs font-extrabold ring-1 ring-white/25 transition group-hover:bg-white group-hover:text-ink md:mt-4 md:px-3.5 md:py-1.5 md:text-sm">{pick(locale, "গাড়ি দেখুন", "See vehicles")} <ArrowRight className="size-3.5 text-amber-300 md:size-4" aria-hidden /></span>
            </Link>
          ) : null}
          {stay ? (
            <Link href={`/services/${stay.slug}`} className="promo rounded-2xl p-4 md:rounded-3xl md:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/services/resort-booking.jpg" alt="" loading="lazy" decoding="async" />
              <span className="promo-shade" aria-hidden />
              <Building2 className="pointer-events-none absolute -right-5 -bottom-5 size-28 text-cyan/15 md:size-32" aria-hidden />
              <p className="pill glass text-white">{named(locale, stay)}</p>
              <h2 className="display mt-2 text-base leading-tight md:mt-3 md:text-2xl">{pick(locale, "সৈকতের পাশে রিসোর্ট, হোটেল ও কটেজ", "Resorts, hotels and cottages by the beach")}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-white/85 md:mt-2 md:line-clamp-none md:text-sm">{pick(locale, "পার্টনার রিসোর্টের রুম ও রাতপ্রতি দাম এক জায়গায়। তারিখ দিন, বুক হয়ে যাবে।", "Partner resorts' rooms and nightly prices in one place. Pick dates and book.")}</p>
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-xs font-extrabold ring-1 ring-white/25 md:mt-4 md:px-3.5 md:py-1.5 md:text-sm">{pick(locale, "রুম দেখুন", "See rooms")} <ArrowRight className="size-3.5 text-amber-300 md:size-4" aria-hidden /></span>
            </Link>
          ) : null}
          {shutki ? (
            <Link href="/shop" className="promo rounded-2xl p-4 md:rounded-3xl md:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/services/achar.jpg" alt="" loading="lazy" decoding="async" />
              <span className="promo-shade" aria-hidden />
              <Fish className="pointer-events-none absolute -right-5 -bottom-5 size-28 text-cyan/15 md:size-32" aria-hidden />
              <p className="pill glass text-white">{pick(locale, "দোকান", "Shop")}</p>
              <h2 className="display mt-2 text-base leading-tight md:mt-3 md:text-2xl">{pick(locale, "শুঁটকি, আচার ও আরও, সারা দেশে ডেলিভারি", "Dried fish, pickles and more, delivered nationwide")}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-white/85 md:mt-2 md:line-clamp-none md:text-sm">{pick(locale, "সব পার্টনার দোকান এক জায়গায়; দোকান বেছে দেখুন কে কী বিক্রি করে, এক কার্টে নিন।", "Every partner store in one place; pick a store to see what it sells, one cart for all.")}</p>
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-xs font-extrabold ring-1 ring-white/25 md:mt-4 md:px-3.5 md:py-1.5 md:text-sm">{pick(locale, "দোকানে যান", "Shop now")} <ArrowRight className="size-3.5 text-amber-300 md:size-4" aria-hidden /></span>
            </Link>
          ) : null}
        </section>
      </Reveal>

      {/* How it works */}
      <Reveal>
        <section aria-labelledby="how-title" className="card relative overflow-hidden p-4 md:p-8">
          <div className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-brand-soft blur-3xl" aria-hidden />
          <p className="eyebrow">{pick(locale, "৩ ধাপে", "3 steps")}</p>
          <h2 id="how-title" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">{pick(locale, "কীভাবে কাজ করে", "How it works")}</h2>
          <ol className="relative mt-3.5 grid gap-2.5 md:mt-6 md:grid-cols-3 md:gap-5">
            {[
              [pick(locale, "সেবা বেছে নিন", "Pick a service"), pick(locale, "সেবা আর অপশন বাছুন, আনুমানিক দাম সাথে সাথে দেখুন।", "Choose the service and options and see the estimate right away.")],
              [pick(locale, "ঠিকানা আর সময় দিন", "Add address & time"), pick(locale, `${shop.cityBn} এলাকা, বাড়ির ঠিকানা আর পছন্দের সময় দিন। মোবাইল নম্বর দিলেই হবে।`, `Your ${shop.city} area, address and a time slot. A mobile number is all you need.`)],
              [pick(locale, "কর্মী আসবেন", "The worker arrives"), pick(locale, "আমাদের যাচাই করা কর্মী সময়মতো আসবেন। কাজ শেষে ক্যাশ, বিকাশ বা নগদে দিন।", "Our verified worker comes on time. Pay cash, bKash or Nagad when it's done.")],
            ].map(([title, body], i) => (
              <li key={title} className="relative flex gap-3 rounded-xl bg-canvas/75 p-3 ring-1 ring-line/80 transition hover:bg-paper hover:shadow-sm md:gap-4 md:rounded-2xl md:p-4">
                <span className="step-dot" aria-hidden>{num(i + 1, locale)}</span>
                <div>
                  <p className="text-sm font-extrabold text-ink md:text-base">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground md:mt-1 md:text-sm">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2 md:mt-6">
            <Link href="/services" className="btn-primary h-9 px-4 text-xs md:h-11 md:px-5 md:text-sm">{pick(locale, "সেবা বেছে নিন", "Pick a service")} <ArrowRight className="size-3.5 md:size-4" aria-hidden /></Link>
            <Link href="/how-it-works" className="btn-ghost h-9 bg-paper px-4 text-xs md:h-11 md:px-5 md:text-sm">{pick(locale, "বিস্তারিত দেখুন", "Read more")}</Link>
          </div>
        </section>
      </Reveal>

      {/* Why us + Live Coverage Areas */}
      <Reveal>
        <section aria-labelledby="why-title">
          <p className="eyebrow">{pick(locale, "ভরসা", "Trust")}</p>
          <h2 id="why-title" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">{pick(locale, "কেন HANDYO", "Why HANDYO")}</h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3 md:mt-4 md:gap-3">
            {[
              [ShieldCheck, pick(locale, "যাচাই করা কর্মী", "Verified workers"), pick(locale, "প্রতিটা কর্মীর NID যাচাই করা, আমাদের নিজের টিম।", "Every worker is NID-checked and on our own team.")],
              [BadgeCheck, pick(locale, "নির্দিষ্ট দাম", "Fixed prices"), pick(locale, "দাম আগেই লেখা। লুকানো চার্জ নেই।", "Prices are listed up front. No hidden charges.")],
              [Clock3, pick(locale, "দ্রুত আসি", "We come fast"), pick(locale, "আজকেরটা আজই, বেশিরভাগ কাজ ২ ঘণ্টার স্লটে।", "Same-day for most jobs, in 2-hour slots.")],
            ].map(([Icon, title, body]) => {
              const I = Icon as typeof ShieldCheck
              return (
                <div key={title as string} className="card card-lift p-3.5 md:p-5">
                  <span className="icon-tile" aria-hidden><I className="size-4 md:size-5" /></span>
                  <p className="mt-2 text-sm font-extrabold text-ink md:mt-3 md:text-base">{title as string}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground md:mt-1 md:text-sm">{body as string}</p>
                </div>
              )
            })}
          </div>
          {areas.length ? (
            <div className="card mt-4 p-4 md:p-5">
              <p className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-brand uppercase">
                <MapPin className="size-3.5" aria-hidden /> {pick(locale, `${shop.cityBn}-এর যেসব এলাকায় এখন সেবা চলছে`, `Active service areas in ${shop.city}`)}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {areas.map((a) => (
                  <Link key={a.id} href="/services" className="inline-flex items-center gap-1 rounded-full bg-canvas px-3 py-1 text-xs font-bold text-ink ring-1 ring-line transition hover:bg-brand-soft hover:text-brand hover:ring-brand/30">
                    {named(locale, a)}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </Reveal>

      {/* Video reviews from our YouTube channel */}
      {videoIds.length ? (
        <section aria-labelledby="video-title">
          <p className="eyebrow">{pick(locale, "ভিডিও রিভিউ", "Video reviews")}</p>
          <h2 id="video-title" className="display mt-1 text-2xl font-extrabold text-ink md:text-3xl">{pick(locale, "কাস্টমাররা নিজেরাই বলছেন", "Customers in their own words")}</h2>
          <div className="mt-4"><VideoReviews ids={videoIds} locale={locale} /></div>
        </section>
      ) : null}

      {/* Screenshots of reviews from our Facebook page and YouTube */}
      {shots.length ? (
        <section aria-labelledby="shots-title">
          <p className="eyebrow">{pick(locale, "ফেসবুক ও ইউটিউব থেকে", "From Facebook & YouTube")}</p>
          <h2 id="shots-title" className="display mt-1 text-2xl font-extrabold text-ink md:text-3xl">{pick(locale, "আমাদের পেজে যা লিখেছেন", "What people wrote on our page")}</h2>
          <div className="mt-4"><ReviewShots photos={shots} label={pick(locale, "রিভিউ স্ক্রিনশট", "Review screenshot")} /></div>
        </section>
      ) : null}

      {/* Reviews */}
      {reviews.length ? (
        <section aria-labelledby="reviews-title">
          <p className="eyebrow">{pick(locale, "রিভিউ", "Reviews")}</p>
          <h2 id="reviews-title" className="display mt-1 text-2xl font-extrabold text-ink md:text-3xl">{pick(locale, "কাস্টমাররা যা বলেন", "What customers say")}</h2>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
            {reviews.map((r) => (
              <figure key={r.id} className="card card-lift flex w-72 shrink-0 flex-col p-5 md:w-auto">
                <blockquote className="text-sm text-ink md:text-[15px]">“{r.comment}”</blockquote>
                <figcaption className="mt-3 text-xs text-muted-foreground">
                  <span className="font-bold text-ink">{r.customer.name}</span> · {named(locale, r.booking.offering)} · {named(locale, r.booking.area)}
                </figcaption>
                <div className="mt-auto flex gap-0.5 pt-3 text-amber-400" aria-label={pick(locale, `${r.rating} তারা`, `${r.rating} stars`)} role="img">
                  {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="size-4 fill-current" aria-hidden />)}
                </div>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Partner CTA — always visible without scroll-reveal opacity trap */}
      <section aria-labelledby="partner-title" className="navy-glow relative overflow-hidden rounded-2xl px-4 py-5 text-white shadow-[0_24px_60px_rgba(6,21,46,0.26)] md:rounded-[2rem] md:px-10 md:py-10">
        <div className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden />
        <div className="relative grid gap-4 md:grid-cols-[1.2fr_1fr] md:items-center md:gap-6">
          <div>
            <p className="pill glass inline-flex items-center gap-1.5 text-white"><Handshake className="size-3.5 text-amber-300" aria-hidden /> {pick(locale, "পার্টনার হোন", "Become a partner")}</p>
            <h2 id="partner-title" className="display mt-2 text-lg leading-tight md:mt-3 md:text-3xl">{pick(locale, "আপনার গাড়ি, রিসোর্ট, দোকান বা শিপ এজেন্সি HANDYO-তে আনুন", "Bring your vehicle, resort, store or ship agency to HANDYO")}</h2>
            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-white/80 md:mt-2.5 md:text-base">{pick(locale, "আপনি দাম ও স্টক ঠিক করেন; অর্ডার, চ্যাট আর পেমেন্ট আমরা সামলাই। ফ্রি সাইন-আপ, অফিস যাচাই করে চালু করে।", "You set prices and stock; we handle orders, chat and payment. Free to sign up; the office verifies and switches you on.")}</p>
            <Link href="/partner" className="btn-cyan mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold md:mt-5 md:h-11 md:gap-2 md:px-6 md:text-sm">
              <Handshake className="size-3.5 md:size-4" aria-hidden /> {pick(locale, "পার্টনার হিসেবে আবেদন করুন", "Become a partner")} <ArrowRight className="size-3.5 md:size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid gap-2 md:gap-2.5">
            {[
              ["/partner?type=vehicle", Car, pick(locale, "গাড়ি ভাড়া দিন", "Rent out your vehicle"), pick(locale, "বাইক, কার, চান্দের গাড়ি, বাস", "Bike, car, chander gari, bus")],
              ["/partner?type=stay", Building2, pick(locale, "রিসোর্ট যুক্ত করুন", "List your resort"), pick(locale, "রুম ও রাতপ্রতি দাম আপনার হাতে", "Rooms and nightly prices, your call")],
              ["/partner?type=store", Fish, pick(locale, "দোকান খুলুন", "Open a store"), pick(locale, "শুঁটকি, আচার, লন্ড্রি: সারা দেশে অর্ডার", "Dried fish, pickles, laundry: orders nationwide")],
            ].map(([href, Icon, title, body]) => {
              const I = Icon as typeof Car
              return (
                <Link key={href as string} href={href as string} className="glass group flex items-center gap-2.5 rounded-xl p-2.5 transition hover:-translate-y-0.5 hover:bg-white hover:text-ink md:gap-3 md:rounded-2xl md:p-3.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/15 group-hover:bg-brand-soft group-hover:text-brand md:size-10 md:rounded-xl" aria-hidden><I className="size-4 md:size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-extrabold md:text-sm">{title as string}</span>
                    <span className="block text-[0.78rem] opacity-75 md:text-xs">{body as string}</span>
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 transition group-hover:translate-x-0.5 md:size-4" aria-hidden />
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Helpline */}
      <Reveal>
        <section aria-label={pick(locale, "হেল্পলাইন", "Helpline")} className="card flex flex-col gap-3 bg-[linear-gradient(135deg,#eaf1ff,#f7f9fe)] p-4 ring-1 ring-brand/15 md:flex-row md:items-center md:justify-between md:gap-4 md:p-8">
          <div>
            <p className="display text-lg text-ink md:text-2xl">{pick(locale, "কথা বলতে চান?", "Want to talk first?")}</p>
            <p className="mt-0.5 text-xs text-muted-foreground md:mt-1 md:text-sm">{bn ? settings.officeHours : settings.officeHoursEn} · {settings.helpline}</p>
          </div>
          <div className="flex gap-2">
            <a href={telHref(settings.helpline)} className="btn-primary flex-1 md:flex-none"><Phone className="size-3.5 md:size-4" aria-hidden /> {t.call}</a>
            <a href={whatsappHref(settings.whatsapp, pick(locale, "আসসালামু আলাইকুম, HANDYO থেকে একটা সেবা নিতে চাই।", "Hi, I'd like to book a service with HANDYO."))} className="btn-ghost flex-1 bg-paper md:flex-none"><MessageCircle className="size-3.5 md:size-4" aria-hidden /> {t.whatsapp}</a>
          </div>
        </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
        <section aria-labelledby="faq-title">
          <p className="eyebrow">{pick(locale, "প্রশ্নোত্তর", "FAQ")}</p>
          <h2 id="faq-title" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">{pick(locale, "সাধারণ প্রশ্ন", "Common questions")}</h2>
          <div className="mt-3 space-y-2 md:mt-4 md:space-y-2.5">
            {faqs.map((f) => (
              <details key={f.id} className="card group px-3.5 py-3 transition open:ring-brand/30 md:px-5 md:py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2.5 text-sm font-extrabold text-ink md:gap-3 md:text-base">
                  {bn ? f.questionBn : f.question}
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand transition group-open:rotate-45 md:size-7" aria-hidden>+</span>
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground md:mt-2.5 md:text-sm">{bn ? f.answerBn : f.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{brand.name} · {bn ? shop.nameBn : shop.name} · {pick(locale, `${shop.cityBn}, বাংলাদেশ`, `${shop.city}, Bangladesh`)}</p>
        </section>
      </Reveal>
    </div>
  )
}
