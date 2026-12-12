// NED SPEND — researched supplier candidates, DRAFT / import-queue only.
// SERVER/ADMIN ONLY: wholesale costs must never reach shopper HTML.
// Source: supplier audits 2026-12-11 (CJdropshipping, Printful,
// Wholesale2B, TopDawg, Doba batches 1–2 (200 audited + 8 Kole draft candidates)). Costs/shipping/stock are as shown
// in those audits; null = platform hid it (never guessed). NOTHING here
// is published: photo + resale permission must be confirmed in writing
// per supplier/product before any listing goes live.

import type { SupplierCandidate } from "./supplier-candidates";

export interface ResearchedCandidate extends SupplierCandidate {
  status: "draft";
  batch: string;
  note?: string;
}

const cj = (
  name: string, category: string, wholesaleCents: number, shippingCents: number,
  retailCents: number, stockQuantity: number | null, batch: string, note?: string,
): ResearchedCandidate => ({
  name, supplier: "CJdropshipping", category, wholesaleCents, shippingCents,
  warehouse: "US Warehouse", deliveryDaysMin: 3, deliveryDaysMax: 7,
  stockQuantity, retailCents, photoPermissionConfirmed: false,
  resalePermissionConfirmed: false, status: "draft", batch, note,
});

const hiddenShip = (
  supplier: string, name: string, category: string, wholesaleCents: number,
  retailCents: number, batch: string, note?: string,
): ResearchedCandidate => ({
  name, supplier, category, wholesaleCents, shippingCents: null,
  warehouse: "USA (ships-from shown; exact shipping locked on free tier)",
  deliveryDaysMin: null, deliveryDaysMax: null, stockQuantity: null,
  retailCents, photoPermissionConfirmed: supplier === "TopDawg",
  resalePermissionConfirmed: supplier === "TopDawg",
  status: "draft", batch,
  note: note ?? (supplier === "TopDawg"
    ? "TopDawg terms permit retailer image/content use; verify per product + MAP before publish"
    : undefined),
});


const cand = (
  supplier: string, name: string, category: string,
  wholesaleCents: number | null, shippingCents: number | null,
  retailCents: number | null, batch: string, note?: string,
  compareAtCents?: number | null,
): ResearchedCandidate => ({
  name, supplier, category, wholesaleCents, shippingCents, retailCents,
  compareAtCents: compareAtCents ?? null,
  warehouse:
    supplier === "CJdropshipping" ? "US Warehouse" :
    supplier === "Printful" ? "Printful US fulfillment" :
    supplier === "Doba" ? "US shipping shown at audit; exact warehouse locked" :
    "USA ships-from shown; exact shipping locked on free tier",
  deliveryDaysMin: supplier === "CJdropshipping" ? 3 : supplier === "Printful" ? 6 : null,
  deliveryDaysMax: supplier === "CJdropshipping" ? 7 : supplier === "Printful" ? 21 : null,
  stockQuantity: null,
  // TopDawg/Doba terms permit retailer image/content use (verify per
  // product/channel/MAP). Everyone else: unconfirmed, blocks publish.
  photoPermissionConfirmed: supplier === "TopDawg" || supplier === "Doba",
  resalePermissionConfirmed: supplier === "TopDawg" || supplier === "Doba",
  status: "draft", batch,
  note: note ?? (supplier === "TopDawg" || supplier === "Doba"
    ? "Terms permit retailer image/content use; verify per product before publish"
    : undefined),
});

export const RESEARCHED_CANDIDATES: ResearchedCandidate[] = [
  // CJdropshipping batch 1 (US warehouse, verified wholesale/shipping)
  cj("Car Vacuum Cleaner", "Car Accessories", 2763, 0, 5999, null, "CJ batch 1"),
  cj("Car Jump Starter + Air Compressor", "Car Accessories", 3057, 0, 6499, null, "CJ batch 1"),
  cj("Dash Cam 1080P", "Car Accessories", 2108, 0, 4499, null, "CJ batch 1"),
  cj("Trunk Organizer 40L", "Car Accessories", 1464, 0, 3499, null, "CJ batch 1"),
  cj("Wireless Charging Phone Mount", "Car Accessories", 1419, 0, 3499, null, "CJ batch 1"),
  cj("Retractable Car Charger", "Car Accessories", 1771, 0, 3999, null, "CJ batch 1"),
  cj("Automatic Pet Feeder + Water", "Pet Supplies", 2550, 0, 5499, null, "CJ batch 1", "Description mismatch — verify SKU"),
  cj("Gravity Pet Feeder", "Pet Supplies", 2080, 0, 4499, null, "CJ batch 1", "Low stock at audit"),
  cj("Pet Water Dispenser 3.5L", "Pet Supplies", 2730, 0, 5999, null, "CJ batch 1"),
  cj("Dog Ramp / Stairs", "Pet Supplies", 822, 0, 3499, null, "CJ batch 1"),
  cj("Cat Tree House", "Pet Supplies", 2480, 0, 5499, null, "CJ batch 1"),
  cj("Cutlery Holder", "Home & Kitchen", 1250, 0, 3299, null, "CJ batch 1"),
  cj("Over-Door Pantry Organizer", "Home & Kitchen", 2792, 0, 5999, null, "CJ batch 1", "Vevor brand — trademark check"),
  cj("Cabinet Spice Rack", "Home & Kitchen", 2472, 0, 5499, null, "CJ batch 1"),
  cj("Hanging Storage Bag", "Home & Kitchen", 1240, 0, 3299, null, "CJ batch 1"),
  cj("Clothes Storage Bags 2-pc", "Home & Kitchen", 2366, 0, 4999, null, "CJ batch 1"),
  cj("Shoe Rack Organizer", "Home & Kitchen", 1977, 0, 4499, null, "CJ batch 1"),
  cj("Portable Closet Wardrobe", "Home & Kitchen", 2374, 0, 5499, null, "CJ batch 1"),
  // CJdropshipping batch 2
  cj("Vacuum Storage Bags 20-pack + Pump", "Home & Kitchen", 1432, 0, 3999, 230, "CJ batch 2", "Vevor trademark check"),
  cj("Bathroom Corner Shelf with Hooks", "Home & Kitchen", 1528, 0, 3799, 618, "CJ batch 2"),
  cj("Vegetable Chopper Dicer 15-in-1", "Home & Kitchen", 2100, 0, 4799, 100, "CJ batch 2"),
  cj("Motion-Sensor Cabinet Light 2-pack", "Home & Kitchen", 2253, 0, 4999, 70, "CJ batch 2", "Verify variant price"),
  cj("Solar Outdoor Motion Wall Light 100 LED", "Home & Kitchen", 2225, 0, 4999, 100, "CJ batch 2"),
  cj("Glass Spice Jars 12-pc Bamboo Lids", "Home & Kitchen", 1922, 0, 4299, 94, "CJ batch 2"),
  cj("Baseball Cap Organizer 3-pack", "Home & Kitchen", 900, 0, 3299, 105, "CJ batch 2"),
  cj("Velvet Flocked Suit Hangers 30ct", "Home & Kitchen", 1315, 0, 3499, 211, "CJ batch 2"),
  cj("Pet Carrier Backpack", "Pet Supplies", 1033, 0, 3499, 178, "CJ batch 2", "4,489 Lists demand signal at audit"),
  cj("Rechargeable Steam Cat Grooming Brush", "Pet Supplies", 1160, 0, 3499, 475, "CJ batch 2"),
  cj("Pet Grooming Kit 7-pc", "Pet Supplies", 2000, 0, 4499, 140, "CJ batch 2"),
  cj("Foldable Cat Scratcher Ball", "Pet Supplies", 1121, 0, 3499, 450, "CJ batch 2"),
  cj("Airtight Pet Food Storage Container 20L", "Pet Supplies", 2312, 0, 4999, 230, "CJ batch 2", "Vevor check"),
  cj("Windshield Sun Shade Umbrella 57in", "Car Accessories", 1142, 0, 3499, 1009, "CJ batch 2"),
  cj("Car LED Interior Ambient Strip Bluetooth", "Car Accessories", 1440, 0, 3999, 30, "CJ batch 2"),
  // Printful batch 2 (merch; shipping per Printful US rates at audit)
  { name: "NED SPEND Classic Tee (Gildan 5000)", supplier: "Printful", category: "Clothing", wholesaleCents: 944, shippingCents: 495, warehouse: "Printful US fulfillment", deliveryDaysMin: 6, deliveryDaysMax: 21, stockQuantity: null, retailCents: 3299, photoPermissionConfirmed: false, resalePermissionConfirmed: false, status: "draft", batch: "Printful batch 2", note: "Bestseller at audit; needs NED SPEND artwork + mockup permission" },
  { name: "NED SPEND Premium Pullover Hoodie", supplier: "Printful", category: "Clothing", wholesaleCents: 2784, shippingCents: 879, warehouse: "Printful US fulfillment", deliveryDaysMin: 6, deliveryDaysMax: 21, stockQuantity: null, retailCents: 6999, photoPermissionConfirmed: false, resalePermissionConfirmed: false, status: "draft", batch: "Printful batch 2", note: "Bestseller at audit; needs artwork" },
  { name: "NED SPEND Classic Dad Hat", supplier: "Printful", category: "Accessories", wholesaleCents: 1402, shippingCents: 469, warehouse: "Printful US fulfillment", deliveryDaysMin: 6, deliveryDaysMax: 21, stockQuantity: null, retailCents: 3499, photoPermissionConfirmed: false, resalePermissionConfirmed: false, status: "draft", batch: "Printful batch 2", note: "Bestseller at audit; needs artwork" },
  { name: "NED SPEND Eco Tote Bag", supplier: "Printful", category: "Accessories", wholesaleCents: 1587, shippingCents: 469, warehouse: "Printful US fulfillment", deliveryDaysMin: 6, deliveryDaysMax: 21, stockQuantity: null, retailCents: 3999, photoPermissionConfirmed: false, resalePermissionConfirmed: false, status: "draft", batch: "Printful batch 2", note: "Bestseller at audit; needs artwork" },
  // Wholesale2B batch 2 (exact shipping locked on free tier)
  hiddenShip("Wholesale2B", "Quad USB Car Charger", "Car Accessories", 1299, 3499, "Wholesale2B batch 2"),
  hiddenShip("Wholesale2B", "Ceramic Cat Water Fountain", "Pet Supplies", 2470, 4499, "Wholesale2B batch 2", "1-day ship shown at audit"),
  hiddenShip("Wholesale2B", "Guardian Gear Dog Harness", "Pet Supplies", 1369, 3299, "Wholesale2B batch 2"),
  hiddenShip("Wholesale2B", "Brentwood Stand Mixer", "Home & Kitchen", 3079, 5499, "Wholesale2B batch 2"),
  hiddenShip("Wholesale2B", "Kitchen Gadgets Set 18-pc", "Home & Kitchen", 1979, 3999, "Wholesale2B batch 2"),
  hiddenShip("Wholesale2B", "Dish Drying Rack", "Home & Kitchen", 1319, 3499, "Wholesale2B batch 2"),
  // TopDawg batch 1–2 (terms permit image/resale; shipping locked free)
  hiddenShip("TopDawg", "Dog Car Seat (Oxford)", "Pet Supplies", 2820, 6999, "TopDawg batch 1"),
  hiddenShip("TopDawg", "Car Backseat Organizer", "Car Accessories", 1794, 5499, "TopDawg batch 1"),
  hiddenShip("TopDawg", "Calming Donut Dog Bed", "Pet Supplies", 2220, 5999, "TopDawg batch 1"),
  hiddenShip("TopDawg", "Under-Sink Storage Shelf", "Home & Kitchen", 2314, 6499, "TopDawg batch 1"),
  hiddenShip("TopDawg", "Jespet Deshedding Brush", "Pet Supplies", 1252, 3999, "TopDawg batch 2"),
  hiddenShip("TopDawg", "Paw Cleaning Cup", "Pet Supplies", 1440, 4499, "TopDawg batch 2"),
  hiddenShip("TopDawg", "Magnetic Car Phone Mount", "Car Accessories", 1194, 3999, "TopDawg batch 2"),
  hiddenShip("TopDawg", "Bamboo Drawer Dividers 4-pack", "Home & Kitchen", 3473, 7499, "TopDawg batch 2"),
  hiddenShip("TopDawg", "Weighted Blanket", "Home & Kitchen", 2791, 6499, "TopDawg batch 2"),
  // Import-everything expansion 2026-12-11: remaining audited batches
  cand("CJdropshipping", "Dog Car Seat Cover", "Pet Supplies", 1425, 1438, 5999, "CJ batch 1"),
  cand("CJdropshipping", "Mushroom Cat Bed", "Pet Supplies", 1999, 1438, 6999, "CJ batch 1"),
  cand("CJdropshipping", "Lockable Jewelry Box Glass Window", "Accessories", 1866, 0, 4499, "CJ batch 2", "Low stock INV15 at audit"),
  cand("CJdropshipping", "100-Slot Ring/Jewelry Display Case", "Accessories", 982, 0, 3299, "CJ batch 2", "INV15 at audit"),
  cand("CJdropshipping", "Hanger Connector Hooks 40-pc", "Home & Kitchen", 851, 1063, 3999, "CJ batch 2"),
  cand("CJdropshipping", "Pet Car Seat-Belt Safety Leash", "Pet Supplies", 1022, 0, 3299, "CJ batch 2", "Bundle/2-pack recommended"),
  cand("CJdropshipping", "Windshield Frost/Ice/Snow Cover 12 Magnets", "Car Accessories", 1800, 0, 4299, "CJ batch 2", "Seasonal winter"),
  cand("Printful", "All-Over Print Suitcase", "Accessories", 13279, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Columbia Soft Shell Jacket", "Clothing", 9657, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Stanley/Stella Sherpa Jacket", "Clothing", 7649, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Duffle Bag", "Accessories", 6629, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Champion Tie-Dye Hoodie", "Clothing", 6438, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Sherpa Vest", "Clothing", 6299, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Columbia Fleece Jacket", "Clothing", 6255, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Adidas Quarter-Zip", "Clothing", 6242, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Track Jacket", "Clothing", 6241, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Under Armour Backpack", "Accessories", 6237, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Under Armour Hoodie", "Clothing", 6125, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Knitted Crewneck Sweater", "Clothing", 5900, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Columbia Button-Up Shirt", "Clothing", 5888, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Varsity Jacket", "Clothing", 5888, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Knitted Quarter Zip", "Clothing", 5795, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Letterman Jacket", "Clothing", 5770, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Oversized Hoodie", "Clothing", 5610, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Knitted Hoodie", "Clothing", 5595, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Carry-All Tote", "Accessories", 5543, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Knitted Turtleneck", "Clothing", 5500, null, null, "Printful batch 1", "Premium merch; base cost above $35 target, brand/trademark + artwork check"),
  cand("Printful", "Bella + Canvas 3001 Tee", "Clothing", 1192, 495, 3499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Women's Relaxed Tee", "Clothing", 1396, 495, 3499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Comfort Colors Tee", "Clothing", 1560, 495, 3999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Organic Cotton Tee", "Clothing", 2152, 495, 4499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Premium Sweatshirt", "Clothing", 2453, 879, 5999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Retro Trucker Hat", "Accessories", 1356, 469, 3499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Vintage Cap", "Accessories", 1631, 469, 3999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Classic Snapback", "Accessories", 1723, 469, 3999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Distressed Dad Hat", "Accessories", 1498, 469, 3499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Bucket Hat", "Accessories", 1586, 469, 3999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Foam Trucker Hat", "Accessories", 1273, 469, 3299, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Cuffed Beanie", "Accessories", 1305, 469, 3299, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Knit Beanie", "Accessories", 1434, 469, 3499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "All-Over Print Flag", "Home & Kitchen", 2325, null, 4999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Yoga Leggings", "Clothing", 3012, null, 6499, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Printful", "Fleece Sweatpants", "Clothing", 2998, null, 6999, "Printful batch 2", "Bestseller at audit; needs NED SPEND artwork"),
  cand("Wholesale2B", "Lisle Pro Shear Socket", "Car Accessories", 2722, null, 5900, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Haltec Turret Valve", "Car Accessories", 3215, null, 6900, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "K Tool Serpentine Belt Tool", "Car Accessories", 1999, null, 4600, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Lisle Oil Filter Pliers", "Car Accessories", 2716, null, 6300, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Lisle Snap Ring Pliers", "Car Accessories", 1543, null, 3500, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Esco Tire Patch Roller", "Car Accessories", 1536, null, 4000, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Prevue Small Dog Crate", "Pet Supplies", 4875, null, 9750, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Bio-Groom Shampoo Gallon", "Pet Supplies", 4776, null, 9552, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Ikaria Conditioner Gallon", "Pet Supplies", 4060, null, 8120, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Pet Grooming Arm", "Pet Supplies", 3493, null, 6986, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Vet's Best Supplement", "Pet Supplies", 3326, null, 6652, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Groovies Joint Support XL", "Pet Supplies", 2932, null, 5864, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Dogline Carrier Sling", "Pet Supplies", 2665, null, 5330, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Simple Solution Dog Diapers", "Pet Supplies", 1985, null, 3970, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Laundry Basket Organizer", "Home & Kitchen", 2293, null, 4800, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Acorn Storage Box", "Home & Kitchen", 2242, null, 4500, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "MegaChef Tea Kettle", "Home & Kitchen", 1869, null, 4000, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Teak Side Table", "Home & Kitchen", 4999, null, 10000, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "5-Tier Corner Bookcase", "Home & Kitchen", 4900, null, 9900, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Mid Century Nightstand", "Home & Kitchen", 4500, null, 9900, "Wholesale2B batch 1", "Exact shipping locked on free tier; retail was audit estimate"),
  cand("Wholesale2B", "Lisle Remover Cone", "Car Accessories", 2908, null, 5999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Lisle Battery Puller", "Car Accessories", 2153, null, 3999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Spindle Nut Socket", "Car Accessories", 2051, null, 3999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Engine Barring Tool", "Car Accessories", 3349, null, 5999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Torx Bit Set", "Car Accessories", 1856, null, 3499, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Wee-Wee Pads", "Pet Supplies", 1599, null, 3299, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Pet Tie-Out", "Pet Supplies", 1554, null, 3299, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Male Dog Wraps", "Pet Supplies", 2193, null, 4499, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Groovies Joint Support Medium", "Pet Supplies", 2476, null, 4999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Pure Bites Treats", "Pet Supplies", 1780, null, 3699, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Gibson Dinnerware 12-pc", "Home & Kitchen", 2749, null, 5499, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Elama Dinnerware 12-pc", "Home & Kitchen", 2089, null, 4299, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Gibson Flatware 20-pc", "Home & Kitchen", 2749, null, 4999, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("Wholesale2B", "Mr. Coffee Mug Set", "Home & Kitchen", 1539, null, 3499, "Wholesale2B batch 2", "Exact shipping locked on free tier"),
  cand("TopDawg", "Portable Dog Car Seat", "Pet Supplies", 2400, null, 6499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Dog Booster Seat", "Pet Supplies", 2514, null, 6999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Dog Car Seat Cover (TopDawg)", "Pet Supplies", 2498, null, 6499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Briefcase Dog Car Seat", "Pet Supplies", 3114, null, 7999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Dog Front Seat Cover", "Pet Supplies", 1998, null, 5999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Car Cup Holder Tray", "Car Accessories", 2940, null, 7499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Ribbed Plush Pet Bed", "Pet Supplies", 3000, null, 7499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Foldable Couch Pet Bed", "Pet Supplies", 2700, null, 6999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Pet Water Fountain 2.5L", "Pet Supplies", 3662, null, 8499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Reflective No-Pull Harness", "Pet Supplies", 2590, null, 6999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Eco No-Pull Harness", "Pet Supplies", 2250, null, 5999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Cat Cave Bed", "Pet Supplies", 2470, null, 6499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Storage Bins 2-pc", "Home & Kitchen", 3124, null, 7999, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Large Foldable Storage Bag", "Home & Kitchen", 1543, null, 5499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "2-Tier Spice Rack", "Home & Kitchen", 2987, null, 7499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Magnetic Spice Racks", "Home & Kitchen", 3052, null, 7499, "TopDawg batch 1", "Margin audit assumed $9.99 shipping + processing; verify per product"),
  cand("TopDawg", "Cooling Sofa Pet Cover", "Pet Supplies", 2700, null, 6499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4499),
  cand("TopDawg", "Super Feedy Slow Feeder", "Pet Supplies", 2994, null, 6999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4995),
  cand("TopDawg", "Java eBowl", "Pet Supplies", 1320, null, 3999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 2199),
  cand("TopDawg", "3-in-1 Slow Feeder / Lick Pad", "Pet Supplies", 1620, null, 4499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 2899),
  cand("TopDawg", "EVA Cat Litter Mat", "Pet Supplies", 2826, null, 6499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 5189),
  cand("TopDawg", "Pet Hair Removal Rake", "Pet Supplies", 2294, null, 5999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4569),
  cand("TopDawg", "Cat Grooming Steam Brush", "Pet Supplies", 1718, null, 4999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 3672),
  cand("TopDawg", "Steering Wheel Cover", "Car Accessories", 1512, null, 4499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 3054),
  cand("TopDawg", "Car Seat Protector Cushions 2-pack", "Car Accessories", 2975, null, 6999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 5517),
  cand("TopDawg", "Bug Zapper Lamp", "Home & Kitchen", 1747, null, 4999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 3549),
  cand("TopDawg", "Deli Meat/Food Storage Container", "Home & Kitchen", 3186, null, 6999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 5621),
  cand("TopDawg", "Stainless Dish Drying Rack", "Home & Kitchen", 3444, null, 7499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 6198),
  cand("TopDawg", "Aromita Aroma Humidifier", "Home & Kitchen", 3000, null, 6999, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4999),
  cand("TopDawg", "TULIP Portable Humidifier", "Home & Kitchen", 2638, null, 6499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4395),
  cand("TopDawg", "LED Strip Lights", "Home & Kitchen", 2123, null, 5499, "TopDawg batch 2", "Retail above MSRP at audit; verify MAP + per-product shipping", 4382),
  cand("Doba", "Trunk Organizer 13.5-gal", "Car Accessories", null, null, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Deosk Trunk Organizer", "Car Accessories", null, 0, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Heavy-Duty Trunk Organizer", "Car Accessories", null, 0, 4499, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "13-gal Trunk Organizer", "Car Accessories", null, 0, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Trunk Organizer with Cooler", "Car Accessories", null, 0, 4499, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Seat Gap Catcher", "Car Accessories", null, 0, 3499, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Wireless Car Vacuum", "Car Accessories", null, null, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Cat Grooming Hammock", "Pet Supplies", 3158, null, 6499, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Dog Grooming Scissors", "Pet Supplies", 2843, null, 5999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Pet Hair Remover", "Pet Supplies", 1874, null, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Pet Fountain Filters", "Pet Supplies", 1422, null, 2999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Stainless Pet Fountain", "Pet Supplies", null, 0, 4999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Pet Fountain 2.4L", "Pet Supplies", null, 0, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Dog Fountain 1-gal", "Pet Supplies", null, 0, 5499, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Gutter Brush", "Home & Kitchen", 1895, null, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Heated Towel Bucket", "Home & Kitchen", null, 0, 5999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Electric Towel Warmer", "Home & Kitchen", null, 0, 4999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Electric Spin Scrubber", "Home & Kitchen", null, 0, 4999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Electric Cleaning Brush", "Home & Kitchen", null, null, 3999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Grill Burner Bars", "Home & Kitchen", 1032, null, 2999, "Doba batch 1", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Cordless Tire Inflator", "Car Accessories", null, null, 6999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Tire Inflator 6000mAh", "Car Accessories", null, 0, 4499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Portable Tire Inflator", "Car Accessories", null, 0, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Jump Starter with Compressor", "Car Accessories", null, 0, 6999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Backseat Organizer with Tray", "Car Accessories", null, null, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Car Net Pocket", "Car Accessories", null, 0, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Smart Pet Feeder 3L", "Pet Supplies", null, null, 4999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Automatic Feeder + Water", "Pet Supplies", null, 0, 5499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Heated Cat House", "Pet Supplies", null, 0, 5999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Elevated Dog Bowls", "Pet Supplies", null, 0, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Dog Puzzle Toy", "Pet Supplies", null, 0, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Calming Dog Bed Small", "Pet Supplies", null, 0, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Plush Dog Couch Bed", "Pet Supplies", null, null, 4999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "6L Humidifier", "Home & Kitchen", null, 0, 6999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Cool Mist Humidifier", "Home & Kitchen", null, null, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Aroma Diffuser", "Home & Kitchen", null, 0, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Solar Motion Lights 6-pack", "Home & Kitchen", null, 0, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Motion Sensor Ceiling Light", "Home & Kitchen", null, null, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Floating Shelves 2-pc", "Home & Kitchen", 1874, null, 3999, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  cand("Doba", "Floating Shelves 3-pc", "Home & Kitchen", 1232, null, 3499, "Doba batch 2", "Wholesale hidden on free tier unless shown; retail was audit estimate"),
  // Kole Imports draft candidates (public Best Sellers 2026-12-11;
  // wholesale shown, dropship shipping/feed price + photo permission
  // unverified until account activation — bundle low-cost items)
  ...([
    ["OB826","Rechargeable 2-In-1 Flashlight and COB Lantern",275,10116],
    ["OF984","4-In-1 Foldable Solar LED Camping Lantern",300,6768],
    ["CA208","Ultra-Bright 3-LED Motion Sensor Light",300,17292],
    ["OC136","3-Pack Microfiber Kitchen Towels 15x25",325,9504],
    ["AI079","45L Collapsible Laundry Basket",440,11064],
    ["AB992","6-Piece Diamond Knife Set",330,4704],
    ["FD500","1.5L Plastic Airtight Food Container",143,22080],
    ["OC129","10-Pack Microfiber Cleaning Cloths 12x12",280,10728],
  ] as const).map(([sku,name,wholesaleCents,stockQuantity]) => ({
    name, supplier: "Kole Imports", supplierSku: sku, category: "Home & Kitchen",
    wholesaleCents, shippingCents: null, warehouse: "Kole Imports (confirm dropship warehouse)",
    deliveryDaysMin: null, deliveryDaysMax: null, stockQuantity, retailCents: null,
    photoPermissionConfirmed: false, resalePermissionConfirmed: false,
    status: "draft" as const, batch: "Kole draft 2026-12-11",
    note: "Public wholesale/stock only; verify dropship feed price, shipping, photo permission after activation; bundle to $30-$100 retail",
  })),
];


export function candidatesBySupplier(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of RESEARCHED_CANDIDATES) out[c.supplier] = (out[c.supplier] ?? 0) + 1;
  return out;
}

export function candidatesByCategory(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of RESEARCHED_CANDIDATES) {
    const k = c.category ?? "Uncategorized";
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}
