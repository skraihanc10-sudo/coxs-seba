import type { Metadata } from "next"
import { getLocale } from "@/lib/auth"
import { activeCategories, categoryPriceLine, CLEANING_SLUGS } from "@/lib/catalog"
import { currentShop } from "@/lib/shops"
import { named, pick, words } from "@/lib/i18n"
import { taka } from "@/lib/format"
import { unitLabel } from "@/lib/pricing"
import { pageMeta } from "@/lib/seo"
import { ofBn } from "@/lib/bangla"
import { PageHeader, EmptyState } from "@/components/bits"
import { breadcrumbs, JsonLd } from "@/components/seo/json-ld"
import { SearchBox } from "@/components/search-box"
import { SearchResults } from "@/components/search-results"
import { ServicesBrowser, type ServiceCardItem } from "@/components/services-browser"
import { search, suggestions } from "@/lib/search"

export async function generateMetadata(): Promise<Metadata> {
  const [locale, shop] = await Promise.all([getLocale(), currentShop()])
  return pageMeta({
    locale,
    title: pick(locale, `সব সেবা ও দাম · ${shop.cityBn}`, `All services & prices · ${shop.city}`),
    description: pick(
      locale,
      `${ofBn(shop.cityBn)} যেকোনো এলাকায় ঘরের সেবা, গাড়ি-বাইক-চান্দের গাড়ি ভাড়া, রিসোর্ট বুকিং আর শুঁটকি-আচারের দোকান: দাম আগেই লেখা, যাচাই করা টিম ও পার্টনার।`,
      `Home services, car & bike rental, resort booking and dried-fish & pickle stores anywhere in ${shop.city}: prices up front, verified team and partners.`,
    ),
    path: "/services",
  })
}

/** Marketplace categories list real things (vehicles, rooms, products) on their own page, not price rows here. */
const MARKET: Record<string, { bn: string; en: string }> = {
  RENTAL: { bn: "গাড়ি, বাইক, চান্দের গাড়ি ও বাস – ছবি ও ভাড়া দেখে বুক করুন", en: "Cars, bikes, chander gari and buses: see photos and rates, then book" },
  STAY: { bn: "রিসোর্ট, হোটেল ও কটেজ – রুম ও রাতপ্রতি দাম দেখে বুক করুন", en: "Resorts, hotels and cottages: see rooms and nightly prices, then book" },
  SHOP: { bn: "পার্টনার দোকানের পণ্য – কার্টে নিয়ে সারা দেশে ডেলিভারি", en: "Partner stores' products: add to cart, delivered nationwide" },
}

/** The services list shows one door per group, like the home page: every SHOP-flow category is one shop, and home + resort cleaning is one cleaning door. */
type Cat = Awaited<ReturnType<typeof activeCategories>>[number]
type Door = Cat & { href?: string; priceOverride?: { bn: string; en: string }; pills?: boolean }
function mergeDoors(categories: Cat[]): Door[] {
  const out: Door[] = []
  let shopDone = false
  let cleaningDone = false
  for (const c of categories) {
    if (c.flow === "SHOP") {
      if (shopDone) continue
      shopDone = true
      out.push({ ...c, slug: "shop", icon: "store", name: "Shop: dried fish, pickles and more", nameBn: "দোকান: শুঁটকি, আচার ও আরও", blurb: "Every partner store in one place: dried fish, pickles, chutney and more. Pick a store to see what it sells; courier nationwide.", blurbBn: "সব পার্টনার দোকান এক জায়গায়: শুঁটকি, আচার, চাটনি ও আরও। দোকান বেছে দেখুন কে কী বিক্রি করে; সারা দেশে কুরিয়ার।", href: "/shop" })
      continue
    }
    if (CLEANING_SLUGS.includes(c.slug)) {
      if (cleaningDone) continue
      cleaningDone = true
      out.push({ ...c, slug: "cleaning", name: "Cleaning: home and resort/hotel", nameBn: "ক্লিনিং: বাসা ও রিসোর্ট-হোটেল", blurb: "Home deep cleans, kitchen and bathroom; full crews for resorts and hotels. We look at the job and agree the price with you.", blurbBn: "বাসার ডিপ ক্লিন, কিচেন-বাথরুম; রিসোর্ট-হোটেলের জন্য পুরো টিম। কাজ দেখে কথা বলে দাম ঠিক হয়।", href: "/services/cleaning", priceOverride: { bn: "কথা বলে দাম ঠিক হয়", en: "Price agreed after a look" }, pills: false })
      continue
    }
    out.push(c)
  }
  return out
}

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q = "" }, locale, shop] = await Promise.all([searchParams, getLocale(), currentShop()])
  const categories = await activeCategories(shop.id)
  const t = words(locale)
  const bn = locale === "bn"
  const needle = q.trim()
  const hits = needle ? await search(shop.id, needle, 40) : []
  const soft = needle && !hits.length ? await suggestions(shop.id, 8) : []
  const list = needle ? [] : mergeDoors(categories)
  return (
    <div>
      <JsonLd data={breadcrumbs([{ name: "HANDYO", path: "/" }, { name: pick(locale, "সব সেবা", "All services"), path: "/services" }])} />
      <PageHeader title={pick(locale, "সব সেবা", "All services")} sub={pick(locale, `${ofBn(shop.cityBn)} যেকোনো এলাকায় – যাচাই করা টিম ও পার্টনার, দাম আগেই লেখা।`, `Anywhere in ${shop.city}: verified team and partners, prices up front.`)} />
      <div className="mb-3 md:mb-5"><SearchBox locale={locale} initial={q} buttonText={t.search} /></div>
      {needle && hits.length ? (
        <SearchResults locale={locale} q={needle} hits={hits} />
      ) : needle ? (
        <div className="space-y-5">
          <EmptyState
            title={pick(locale, `“${needle}” এর মতো কিছু পাইনি`, `Nothing close to “${needle}”`)}
            body={pick(locale, "বানান একটু অন্যরকম লিখে দেখুন, বা নিচের থেকে বেছে নিন। তালিকায় নেই এমন কাজ হলে “অন্যান্য” সেবায় লিখুন, আমরা কল দিয়ে দাম জানাব।", "Try another spelling or pick from the list below. Not on the list? Use “Something else” and describe it; we'll call with a price.")}
            href="/services/other"
            action={pick(locale, "আপনার কাজটা লিখুন", "Describe your job")}
          />
          <SearchResults locale={locale} q={needle} hits={soft} soft />
        </div>
      ) : !list.length ? (
        <EmptyState
          title={pick(locale, "কিছু পাওয়া যায়নি", "Nothing matched")}
          body={pick(locale, "তালিকায় নেই এমন কাজ? “অন্যান্য” সেবায় নিজের ভাষায় লিখুন, আমরা কল দিয়ে দাম জানাব।", "Not on the list? Use “Something else” and describe it; we'll call with a price.")}
          href="/services/other"
          action={pick(locale, "আপনার কাজটা লিখুন", "Describe your job")}
        />
      ) : (
        <ServicesBrowser
          locale={locale}
          items={list.map((c): ServiceCardItem => {
            const market = MARKET[c.flow]
            const priceLine = c.priceOverride ? (bn ? c.priceOverride.bn : c.priceOverride.en) : categoryPriceLine(c, locale, taka, unitLabel)
            const href = c.href ?? `/services/${c.slug}`
            const pillsAll = c.pills === false ? [] : c.offerings.filter((o) => o.slug !== "by-item")
            const group: ServiceCardItem["group"] =
              c.flow === "SHOP"
                ? "shop"
                : c.flow === "RENTAL" || c.flow === "STAY" || c.slug === "saint-martin-ship"
                  ? "travel"
                  : "home"
            return {
              id: c.id,
              slug: c.slug,
              icon: c.icon,
              image: c.image,
              name: named(locale, c),
              blurb: bn ? c.blurbBn : c.blurb,
              priceLine,
              marketNote: market ? (bn ? market.bn : market.en) : null,
              href,
              group,
              pills: pillsAll.slice(0, 3).map((o) => ({
                id: o.id,
                href: `/book/${c.slug}/${o.slug}`,
                name: named(locale, o),
                priceText: o.pricing === "QUOTE" ? pick(locale, "· দেখে দাম", "· quote") : `· ${taka(o.price, locale)}/${unitLabel(o.pricing, locale)}`,
              })),
              moreCount: Math.max(0, pillsAll.length - 3),
            }
          })}
        />
      )}
    </div>
  )
}
