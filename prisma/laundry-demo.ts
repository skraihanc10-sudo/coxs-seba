/**
 * Per-piece laundry price list split into 4 customer-friendly categories:
 *   - পুরুষ (Male)
 *   - নারী (Female)
 *   - শিশু (Baby)
 *   - হোটেল (Hotel)
 * Each garment is a Product on its category shelf; its variants are the
 * services offered for it (wash & iron, iron only, dry clean) with a price
 * each. Photos live in public/demo/laundry. The seed creates them once and
 * migrates items from the legacy single shelf without overwriting prices
 * edited in the admin panel.
 */
export const LAUNDRY_STORE = {
  slug: "handyo-laundry",
  nameBn: "HANDYO লন্ড্রি",
  name: "HANDYO Laundry",
  addressBn: "কলাতলী, কক্সবাজার",
  address: "Kolatoli, Cox's Bazar",
  detailBn: "আমাদের নিজের লন্ড্রি। রাইডার কাপড় নিয়ে যায়, পরিষ্কার করে ফেরত দেয়।",
  detail: "Our own laundry. A rider collects, we clean, the rider brings it back.",
}

export type LaundryGroupSlug = "laundry-male" | "laundry-female" | "laundry-baby" | "laundry-hotel"

export const LAUNDRY_LEGACY_GROUP_SLUG = "laundry-items"

export const LAUNDRY_GROUPS: Array<{ slug: LaundryGroupSlug; nameBn: string; name: string; sort: number }> = [
  { slug: "laundry-male", nameBn: "পুরুষ", name: "Male", sort: 51 },
  { slug: "laundry-female", nameBn: "নারী", name: "Female", sort: 52 },
  { slug: "laundry-baby", nameBn: "শিশু", name: "Baby", sort: 53 },
  { slug: "laundry-hotel", nameBn: "হোটেল", name: "Hotel", sort: 54 },
]

export const LAUNDRY_SERVICES = { wash: "ওয়াশ ও আয়রন", iron: "শুধু আয়রন", dry: "ড্রাই ক্লিন" } as const

type Item = {
  slug: string
  group: LaundryGroupSlug
  name: string
  nameBn: string
  wash?: number
  iron?: number
  dry?: number
  badge?: string
  photo?: string
}

export const LAUNDRY_ITEMS: Item[] = [
  // পুরুষ (Male)
  { slug: "shirt", group: "laundry-male", name: "Shirt", nameBn: "শার্ট", wash: 60, iron: 20, dry: 150, badge: "জনপ্রিয়" },
  { slug: "tshirt", group: "laundry-male", name: "T-shirt", nameBn: "টি-শার্ট", wash: 50, iron: 15 },
  { slug: "pant", group: "laundry-male", name: "Trousers / jeans", nameBn: "প্যান্ট / জিন্স", wash: 70, iron: 25, dry: 180 },
  { slug: "panjabi", group: "laundry-male", name: "Panjabi", nameBn: "পাঞ্জাবি", wash: 80, iron: 30, dry: 250 },
  { slug: "lungi", group: "laundry-male", name: "Lungi", nameBn: "লুঙ্গি", wash: 40, iron: 15 },
  { slug: "shorts", group: "laundry-male", name: "Shorts", nameBn: "হাফপ্যান্ট / শর্টস", wash: 40, iron: 15 },
  { slug: "jacket", group: "laundry-male", name: "Jacket", nameBn: "জ্যাকেট", wash: 200, dry: 350 },
  { slug: "suit", group: "laundry-male", name: "Suit / blazer", nameBn: "স্যুট / ব্লেজার", dry: 450 },
  { slug: "hoodie", group: "laundry-male", name: "Hoodie / sweatshirt", nameBn: "হুডি / সোয়েটশার্ট", wash: 100, iron: 30 },
  { slug: "bag", group: "laundry-male", name: "Bag / backpack", nameBn: "ব্যাগ / ব্যাকপ্যাক", wash: 150, dry: 250 },
  { slug: "shoes", group: "laundry-male", name: "Shoe cleaning (pair)", nameBn: "জুতা ক্লিনিং (জোড়া)", wash: 200 },

  // নারী (Female)
  { slug: "saree", group: "laundry-female", name: "Saree", nameBn: "শাড়ি", wash: 120, iron: 50, dry: 350, badge: "জনপ্রিয়" },
  { slug: "three-piece", group: "laundry-female", name: "Three-piece", nameBn: "থ্রি-পিস", wash: 120, iron: 40, dry: 300 },
  { slug: "salwar-kameez", group: "laundry-female", name: "Salwar kameez (set)", nameBn: "সালোয়ার কামিজ (সেট)", wash: 110, iron: 40, dry: 300 },
  { slug: "kurti", group: "laundry-female", name: "Kurti / tops", nameBn: "কুর্তি / টপস", wash: 60, iron: 20, dry: 160 },
  { slug: "scarf", group: "laundry-female", name: "Scarf / hijab / orna", nameBn: "ওড়না / হিজাব / স্কার্ফ", wash: 40, iron: 15 },
  { slug: "sweater", group: "laundry-female", name: "Sweater / cardigan", nameBn: "সোয়েটার / কার্ডিগান", wash: 120, dry: 250 },
  { slug: "borka", group: "laundry-female", name: "Borka / abaya", nameBn: "বোরকা / আবায়া", wash: 100, iron: 35, dry: 250, photo: "scarf" },

  // শিশু (Baby)
  { slug: "kids", group: "laundry-baby", name: "Kids' clothes (per piece)", nameBn: "বাচ্চাদের পোশাক (প্রতি পিস)", wash: 35, iron: 10, badge: "জনপ্রিয়" },
  { slug: "school-uniform", group: "laundry-baby", name: "School uniform (set)", nameBn: "স্কুল ইউনিফর্ম (সেট)", wash: 60, iron: 25 },
  { slug: "baby-set", group: "laundry-baby", name: "Baby outfit set", nameBn: "বেবি জামা-প্যান্ট সেট", wash: 45, iron: 15, photo: "kids" },
  { slug: "baby-frock", group: "laundry-baby", name: "Baby frock / party dress", nameBn: "বেবি ফ্রক / পার্টি ড্রেস", wash: 55, iron: 20, dry: 120, photo: "kids" },
  { slug: "baby-blanket", group: "laundry-baby", name: "Baby blanket / kantha", nameBn: "বাচ্চাদের কম্বল / কাঁথা", wash: 120, dry: 200, photo: "blanket" },

  // হোটেল (Hotel)
  { slug: "bedsheet", group: "laundry-hotel", name: "Bedsheet (with pillow covers)", nameBn: "বেডশিট (পিলো কভারসহ)", wash: 100, iron: 40, badge: "জনপ্রিয়" },
  { slug: "towel", group: "laundry-hotel", name: "Bath towel", nameBn: "টাওয়েল", wash: 40 },
  { slug: "pillow-cover", group: "laundry-hotel", name: "Pillow cover (pair)", nameBn: "বালিশের কভার (জোড়া)", wash: 40, iron: 15 },
  { slug: "blanket", group: "laundry-hotel", name: "Blanket / quilt", nameBn: "কম্বল / লেপ", wash: 350, dry: 500 },
  { slug: "curtain", group: "laundry-hotel", name: "Curtain (per panel)", nameBn: "পর্দা (প্রতি পিস)", wash: 250, dry: 400 },
  { slug: "sofa-cover", group: "laundry-hotel", name: "Sofa cover (set)", nameBn: "সোফা কভার (সেট)", wash: 400, dry: 600 },
  { slug: "mosquito-net", group: "laundry-hotel", name: "Mosquito net", nameBn: "মশারি", wash: 120 },
  { slug: "hotel-duvet", group: "laundry-hotel", name: "Hotel duvet / comforter cover", nameBn: "হোটেল ডুভেট / কমফোর্টার কভার", wash: 160, iron: 60, photo: "bedsheet" },
  { slug: "hotel-tablecloth", group: "laundry-hotel", name: "Hotel table cloth / napkin", nameBn: "হোটেল টেবিল ক্লথ / ন্যাপকিন", wash: 80, iron: 30, photo: "towel" },
]

export function laundryVariants(it: Item) {
  const out: Array<{ label: string; price: number; oldPrice: number }> = []
  if (it.wash) out.push({ label: LAUNDRY_SERVICES.wash, price: it.wash, oldPrice: 0 })
  if (it.iron) out.push({ label: LAUNDRY_SERVICES.iron, price: it.iron, oldPrice: 0 })
  if (it.dry) out.push({ label: LAUNDRY_SERVICES.dry, price: it.dry, oldPrice: 0 })
  return out
}
