// NED SPEND — NEXT 100 supplier outreach queue (2026-12-11). SERVER/ADMIN ONLY.
// User direction: send 100 out, professional, NO logo. All 100 below are NEW:
// none appear in lib/outreach-120.ts (prior 120 sent/skipped/queued) and none
// is CJdropshipping/Printful/Wholesale2B/TopDawg/Doba/Alibaba/Spocket.
// Every contact is a verified public business email from the supplier's
// official site / official catalog / trade listing (research 2026-12-11);
// no email was invented. 18 additional form-only targets + 1 dropped
// low-fit email target are reserves in docs/OUTREACH_NEXT_100.md.
// Photo/resale permission, feed/API, free-account terms: unknown until
// reply unless the evidence line says otherwise — never assumed.
// Business details only in outreach; no personal info; no logo attachment.
import { OUTREACH_120 } from "./outreach-120";

export interface Next100Target {
  seq: number; // send order 1-100, score-ranked
  batch: number; // 1-5, batches of 20
  name: string;
  category: "Home & Kitchen" | "Pet Supplies" | "Car Accessories";
  contactEmail: string; // verified public business email
  site: string;
  score: number;
  evidence: string; // wholesale/dropship evidence found publicly
  permission: "unknown_until_reply" | "stated_confirm_terms";
  status: "ready_to_send";
}

export const OUTREACH_NEXT_100: Next100Target[] = [
  { seq: 1, batch: 1, name: "Royal Ramps", category: "Pet Supplies", contactEmail: "accounts@royalramps.com", site: "https://royalramps.com/", score: 90, evidence: "Blind dropshipping, no extra dropship fee; product feeds + image files for approved retailers", permission: "stated_confirm_terms", status: "ready_to_send" },
  { seq: 2, batch: 1, name: "Julibee's", category: "Pet Supplies", contactEmail: "info@julibees.com", site: "https://julibees.com/", score: 88, evidence: "Explicit wholesale + dropshipping for online stores, no stock needed", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 3, batch: 1, name: "Talus Corp / High Road Organizers", category: "Car Accessories", contactEmail: "info@talusproducts.com", site: "https://www.talusproducts.com/wholesale", score: 88, evidence: "Official wholesale page: car/trunk organizers, wholesale pricing", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 4, batch: 1, name: "Jax & Bones", category: "Pet Supplies", contactEmail: "orders@jaxandbones.com", site: "https://jaxandbones.com/", score: 86, evidence: "Wholesale beds/toys; dropshipping to approved partners", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 5, batch: 1, name: "Wisconsin Chemical Wholesale", category: "Car Accessories", contactEmail: "wisconsinchemicalwholesale@gmail.com", site: "https://www.wisconsinchemical.com/pages/wholesale", score: 86, evidence: "Wholesale tiers, $0 to join, free to apply; order minimums by tier", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 6, batch: 1, name: "SNS Auto Supply", category: "Car Accessories", contactEmail: "customer.service@snsautosupply.com", site: "https://snsautosupply.com", score: 85, evidence: "Business Program: wholesale pricing, free, no fees, no minimums", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 7, batch: 1, name: "Syncee", category: "Home & Kitchen", contactEmail: "support@syncee.com", site: "https://syncee.com", score: 85, evidence: "Dropship/wholesale marketplace; free retailer plan stated; product import/sync + datafeed", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 8, batch: 1, name: "DropCommerce", category: "Home & Kitchen", contactEmail: "spencer@dropcommerce.com", site: "https://www.dropcommerce.com", score: 84, evidence: "Dropshipping from USA & Canadian suppliers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 9, batch: 1, name: "Natural House", category: "Home & Kitchen", contactEmail: "orders@naturalhouse.com", site: "https://naturalhouse.com", score: 84, evidence: "Wholesale partners with retailers/distributors", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 10, batch: 1, name: "Koala Eco USA", category: "Home & Kitchen", contactEmail: "supportusa@koala.eco", site: "https://www.koalaeco.com", score: 83, evidence: "Wholesale enquiries email; US wholesale terms published", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 11, batch: 1, name: "Lavant Collective", category: "Home & Kitchen", contactEmail: "wholesale@lavantco.com", site: "https://lavantcollective.com", score: 83, evidence: "Official wholesale retailer program", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 12, batch: 1, name: "Liquid Earth Natural Cleaners", category: "Home & Kitchen", contactEmail: "dliddle@naturfect.com", site: "https://theliquidearth.com", score: 82, evidence: "Wholesale case pricing, retail-ready packaging", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 13, batch: 1, name: "Norpro", category: "Home & Kitchen", contactEmail: "sales@norpro.com", site: "https://norpro.com", score: 82, evidence: "Strictly wholesale kitchen gadgets", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 14, batch: 1, name: "E-Cloth USA", category: "Home & Kitchen", contactEmail: "hello@e-cloth.com", site: "https://us.e-cloth.com", score: 81, evidence: "Wholesale for retail stores via wholesale contact route", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 15, batch: 1, name: "RSVP International", category: "Home & Kitchen", contactEmail: "Customerservice@rsvp-intl.com", site: "https://rsvp-intl.com", score: 80, evidence: "Wholesale price qualification terms published", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 16, batch: 1, name: "Effime Home", category: "Home & Kitchen", contactEmail: "info@effimehome.com", site: "https://effimehome.com", score: 79, evidence: "Retail partner/stockist program", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 17, batch: 1, name: "Frontier Co-op", category: "Home & Kitchen", contactEmail: "customercare@frontiercoop.com", site: "https://wholesale.frontiercoop.com", score: 79, evidence: "Wholesale account, no minimum order in catalog; Excel/CSV referenced - confirm", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 18, batch: 1, name: "The Rag Company", category: "Car Accessories", contactEmail: "dealer@theragcompany.com", site: "https://theragcompany.com/pages/wholesale", score: 79, evidence: "Dealer program for resellers with resale permit, $500 minimum", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 19, batch: 1, name: "WACKYwalk'r", category: "Pet Supplies", contactEmail: "orders@wackywalkr.com", site: "https://www.gowacky.us/", score: 79, evidence: "Wholesale partnership, ships from PA", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 20, batch: 1, name: "WORK STUFF", category: "Car Accessories", contactEmail: "workstuff@work-stuff.com", site: "https://work-stuff.com", score: 79, evidence: "Distributor/wholesale for online resellers; US hub in Georgia", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 21, batch: 2, name: "Chef Rubber", category: "Home & Kitchen", contactEmail: "sales@chefrubber.com", site: "https://chefrubber.com", score: 78, evidence: "Prospective resellers directed to sales email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 22, batch: 2, name: "Joseph Joseph", category: "Home & Kitchen", contactEmail: "sales@josephjoseph.com", site: "https://us.josephjoseph.com", score: 78, evidence: "Prospective distributors directed to sales email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 23, batch: 2, name: "Outward Hound", category: "Pet Supplies", contactEmail: "wholesale@outwardhound.com", site: "https://outwardhound.com/", score: 78, evidence: "Official wholesale FAQ/account, reseller certificate required", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 24, batch: 2, name: "Autofiber", category: "Car Accessories", contactEmail: "sales@autofiber.com", site: "https://www.autofiber.com/", score: 77, evidence: "Wholesale/distributor via Autofiber PRO agreement", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 25, batch: 2, name: "Dropps", category: "Home & Kitchen", contactEmail: "info@dropps.com", site: "https://www.dropps.com", score: 77, evidence: "Retailers directed to Wholesale Application", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 26, batch: 2, name: "Farm to Pet", category: "Pet Supplies", contactEmail: "wholesale@farmtopettreats.com", site: "https://farmtopettreats.com/", score: 77, evidence: "Direct wholesale, $100 minimum, resale license, no third-party marketplaces", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 27, batch: 2, name: "PlanetBox", category: "Home & Kitchen", contactEmail: "info@planetbox.com", site: "https://www.planetbox.com", score: 77, evidence: "Wholesale program for retailers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 28, batch: 2, name: "Fox Run Brands", category: "Home & Kitchen", contactEmail: "sales@foxrunbrands.com", site: "https://www.foxrunbrands.com", score: 76, evidence: "Wholesale/B2B kitchenware supplier", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 29, batch: 2, name: "Glacier's Goodies", category: "Pet Supplies", contactEmail: "wholesale@glaciersgoodies.com", site: "https://www.glaciersgoodies.com/", score: 76, evidence: "Direct wholesale, MOQ 6/SKU, independent retailers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 30, batch: 2, name: "Karachi Traders", category: "Car Accessories", contactEmail: "info@karachi-traders.com", site: "https://www.karachi-traders.com", score: 76, evidence: "Supplies US online sellers; distributor page", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 31, batch: 2, name: "Modalyst", category: "Home & Kitchen", contactEmail: "team@modalyst.co", site: "https://www.modalyst.co", score: 76, evidence: "Dropshipping platform with US suppliers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 32, batch: 2, name: "Mud Pie", category: "Home & Kitchen", contactEmail: "customerservice@mudpie.com", site: "https://mudpie.com", score: 76, evidence: "Wholesale application/team for retailers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 33, batch: 2, name: "ValuePetSupplies", category: "Pet Supplies", contactEmail: "wholesale@valuepetsupplies.com", site: "https://www.valuepetsupplies.com/", score: 76, evidence: "Wholesale application incl. online sellers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 34, batch: 2, name: "Aunt Fannie's", category: "Home & Kitchen", contactEmail: "info@auntfannie.com", site: "https://auntfannies.com", score: 75, evidence: "Wholesale via wholesale platforms", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 35, batch: 2, name: "DJANGO", category: "Pet Supplies", contactEmail: "hello@djangobrand.com", site: "https://djangobrand.com/", score: 75, evidence: "Wholesale/bulk, low MOQs, fast USA fulfillment", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 36, batch: 2, name: "Click and Carry", category: "Home & Kitchen", contactEmail: "Kim@ClickandCarry.com", site: "https://clickandcarry.com", score: 74, evidence: "Wholesale orders over 48 units by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 37, batch: 2, name: "Fluff Trough", category: "Pet Supplies", contactEmail: "sales@flufftrough.com", site: "https://www.flufftrough.com/", score: 74, evidence: "Wholesale application, online stores eligible", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 38, batch: 2, name: "Formosa Covers", category: "Car Accessories", contactEmail: "sales@formosacovers.com", site: "https://formosacovers.com", score: 74, evidence: "B2B wholesale for retailers/resellers, Irvine CA fulfillment", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 39, batch: 2, name: "Public Goods", category: "Home & Kitchen", contactEmail: "service@publicgoods.com", site: "https://publicgoods.com", score: 74, evidence: "B2B wholesale portal", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 40, batch: 2, name: "Shopye Deals Distribution", category: "Car Accessories", contactEmail: "orders@shopyedeals.com", site: "https://shopyedeals.com", score: 74, evidence: "Wholesale for resellers/online shops, CA warehouse, quote by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 41, batch: 3, name: "Wild One", category: "Pet Supplies", contactEmail: "salesteam@verygreat.nyc", site: "https://wildone.com/", score: 74, evidence: "Wholesale orders via sales team", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 42, batch: 3, name: "Brightly Green", category: "Home & Kitchen", contactEmail: "info@brightlygreen.biz", site: "https://brightlygreen.biz", score: 73, evidence: "Wholesale cleaners line card, bulk sizing", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 43, batch: 3, name: "Clean 85", category: "Home & Kitchen", contactEmail: "Info@clean85.com", site: "https://clean85.com", score: 73, evidence: "Wholesale/case/private-label; resell packaged products", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 44, batch: 3, name: "Rabbit Wine / Lifetime Brands", category: "Home & Kitchen", contactEmail: "salesinquiries@lifetimebrands.com", site: "https://www.rabbitwine.com", score: 73, evidence: "Sales inquiries email in official catalog", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 45, batch: 3, name: "Woof", category: "Pet Supplies", contactEmail: "orders@mywoof.com", site: "https://mywoof.com/", score: 73, evidence: "Wholesale orders via orders email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 46, batch: 3, name: "rōmng", category: "Pet Supplies", contactEmail: "info@romng.com", site: "https://romng.com/", score: 73, evidence: "Retailers order wholesale by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 47, batch: 3, name: "Houndstone", category: "Pet Supplies", contactEmail: "info@houndstone.com", site: "https://houndstone.com/", score: 72, evidence: "Wholesale inquiry, direct accounts", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 48, batch: 3, name: "Nordic Ware", category: "Home & Kitchen", contactEmail: "info@nordicware.com", site: "https://nordicware.com", score: 72, evidence: "Drop ship fulfillment listed among specialties - confirm", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 49, batch: 3, name: "SaleYee", category: "Home & Kitchen", contactEmail: "support@saleyee.com", site: "https://www.saleyee.com", score: 72, evidence: "Dropship/wholesale platform, US warehouse; data downloads + order sync stated", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 50, batch: 3, name: "Sky's the Limit Car Care (CarPro-US)", category: "Car Accessories", contactEmail: "service@carpro-us.com", site: "https://www.carpro-us.com/", score: 72, evidence: "Business accounts discounted pricing", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 51, batch: 3, name: "The Foggy Dog", category: "Pet Supplies", contactEmail: "woof@thefoggydog.com", site: "https://www.thefoggydog.com/", score: 72, evidence: "Wholesale application, 800+ boutiques", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 52, batch: 3, name: "smith&burton", category: "Pet Supplies", contactEmail: "orders@smithandburton.com", site: "https://smithandburton-usa.com/", score: 72, evidence: "USA wholesale portal/trade account or orders email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 53, batch: 3, name: "KaTom Restaurant Supply", category: "Home & Kitchen", contactEmail: "cs@katom.com", site: "https://www.katom.com", score: 71, evidence: "Wholesale distributor, manufacturer drop-ship fulfillment reported - confirm", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 54, batch: 3, name: "Mighty Wireless", category: "Car Accessories", contactEmail: "sales@mightywireless.com", site: "https://mightywireless.com", score: 71, evidence: "Wholesale account registration; non-electrical holders only", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 55, batch: 3, name: "Pro Bakery Bites", category: "Pet Supplies", contactEmail: "info@ag-alchemy.com", site: "https://www.probakerybites.com/", score: 71, evidence: "Wholesale for resellers, MOQ one case", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 56, batch: 3, name: "madesmart", category: "Home & Kitchen", contactEmail: "info@madesmart.com", site: "https://madesmart.com", score: 71, evidence: "Wholesale to retailers; inquiries via info email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 57, batch: 3, name: "Artisan Furniture USA", category: "Home & Kitchen", contactEmail: "mail@artisanfurniture.us", site: "https://www.artisanfurniture.us", score: 70, evidence: "USA dropship stated no MOQ/MOV", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 58, batch: 3, name: "G Force Auto Detailing Products", category: "Car Accessories", contactEmail: "gforceautodetailingp@gmail.com", site: "https://gforceautodetailing.com/", score: 70, evidence: "Wholesale/trade accounts direct from manufacturer", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 59, batch: 3, name: "Huxley & Kent", category: "Pet Supplies", contactEmail: "orders@huxleyandkent.com", site: "https://huxleyandkent.com/", score: 70, evidence: "Wholesale orders by email, specialty retailers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 60, batch: 3, name: "Mable Wholesale", category: "Home & Kitchen", contactEmail: "support@meetmable.com", site: "https://meetmable.com", score: 70, evidence: "Online wholesale platform for retailers", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 61, batch: 4, name: "Pelsbarn", category: "Pet Supplies", contactEmail: "team@pelsbarn.org", site: "https://pelsbarn.org/", score: 70, evidence: "Wholesale via Faire; direct email contact", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 62, batch: 4, name: "Zero Odor", category: "Pet Supplies", contactEmail: "support@zeroodor.com", site: "https://www.zeroodor.com/", score: 70, evidence: "Wholesale inquiries to support email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 63, batch: 4, name: "Bonez Treats", category: "Pet Supplies", contactEmail: "Wholesale@boneztreats.com", site: "https://boneztreats.com/", score: 69, evidence: "Business & wholesale inquiries email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 64, batch: 4, name: "Chicago Metallic Bakeware (Bundy)", category: "Home & Kitchen", contactEmail: "sales@cmbakeware.com", site: "https://www.cmbakeware.com", score: 69, evidence: "Commercial bakeware direct + distributors", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 65, batch: 4, name: "Prefer Pets", category: "Pet Supplies", contactEmail: "info@preferpets.com", site: "https://www.preferpets.com/", score: 69, evidence: "Wholesale inquiries by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 66, batch: 4, name: "50/50 Pet Supply", category: "Pet Supplies", contactEmail: "service@5050petsupply.com", site: "https://5050petsupply.com/", score: 68, evidence: "Wholesale email/trade support labeled on contact page", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 67, batch: 4, name: "Canine Athletes", category: "Pet Supplies", contactEmail: "info@WeAreCanineAthletes.com", site: "https://www.wearecanineathletes.com/", score: 68, evidence: "Wholesale inquiries by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 68, batch: 4, name: "Dropshipzone", category: "Home & Kitchen", contactEmail: "info@dropshipzone.com.au", site: "https://dropshipzone.com.au", score: 68, evidence: "Dropship marketplace, free signup stated, international partners; AU-based - confirm US shipping", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 69, batch: 4, name: "Force of Nature", category: "Home & Kitchen", contactEmail: "support@forceofnatureclean.com", site: "https://www.forceofnatureclean.com", score: 68, evidence: "Pro supplies via Pro site/distributor - confirm reseller terms", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 70, batch: 4, name: "Hubert Company", category: "Home & Kitchen", contactEmail: "sales@hubert.com", site: "https://www.hubert.com", score: 68, evidence: "B2B distributor, smallwares/shelving", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 71, batch: 4, name: "Lumi-noble", category: "Pet Supplies", contactEmail: "info@lumi-noble.com", site: "https://lumi-noble.com/", score: 68, evidence: "Wholesale/bulk professional pricing by email", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 72, batch: 4, name: "Biche", category: "Pet Supplies", contactEmail: "info@biche.co", site: "https://biche.world/", score: 67, evidence: "Retail-store wholesale inquiries, US availability", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 73, batch: 4, name: "PetSport USA", category: "Pet Supplies", contactEmail: "mail@petsport.com", site: "https://www.petsport.com/", score: 67, evidence: "Wholesale pet-toy supplier, MAP/reseller policy", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 74, batch: 4, name: "The Wasserstrom Company", category: "Home & Kitchen", contactEmail: "getstarted@wasserstrom.com", site: "https://www.wasserstrom.com", score: 67, evidence: "Foodservice/kitchen distributor", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 75, batch: 4, name: "United Seat Factory", category: "Car Accessories", contactEmail: "sales@seatfactory.com", site: "https://seatfactory.com", score: 67, evidence: "Wholesale tiers, $1,000 minimum annual spend", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 76, batch: 4, name: "WebstaurantStore", category: "Home & Kitchen", contactEmail: "help@webstaurantstore.com", site: "https://www.webstaurantstore.com", score: 67, evidence: "Wholesale website, bulk pricing", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 77, batch: 4, name: "CG Chemicals LLC", category: "Home & Kitchen", contactEmail: "info@cgchemicals.com", site: "https://cgchemicalsllc.com", score: 66, evidence: "Bulk/wholesale case pricing, distributor tier", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 78, batch: 4, name: "Lodge Cast Iron", category: "Home & Kitchen", contactEmail: "info@lodgecastiron.com", site: "https://www.lodgecastiron.com", score: 66, evidence: "Retail/wholesale channels reported - confirm direct terms", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 79, batch: 4, name: "Pet Parents", category: "Pet Supplies", contactEmail: "help@petparentsbrand.com", site: "https://petparentsbrand.com/", score: 66, evidence: "Wholesale program via wholesale site - verify on reply", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 80, batch: 4, name: "Wilderdog", category: "Pet Supplies", contactEmail: "info@wilderdog.com", site: "https://www.wilderdog.com/", score: 66, evidence: "Retailer application; online eligibility confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 81, batch: 5, name: "The Libman Company", category: "Home & Kitchen", contactEmail: "info@libman.com", site: "https://libman.com", score: 65, evidence: "Retail + B2B/commercial channels", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 82, batch: 5, name: "Assured Automotive Company", category: "Car Accessories", contactEmail: "ac-company@msn.com", site: "https://www.assuredautomotivecompany.com", score: 64, evidence: "Wholesale accessories; confirm still operating", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 83, batch: 5, name: "Nexstep Commercial Products / O-Cedar Commercial", category: "Home & Kitchen", contactEmail: "CustomerService@Nexstep-USA.com", site: "https://nexstep-usa.com", score: 64, evidence: "Commercial cleaning distribution licensee", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 84, batch: 5, name: "Ware Pet Products", category: "Pet Supplies", contactEmail: "hello@warepet.com", site: "https://www.warepet.com/", score: 64, evidence: "Manufacturer, national distributor base; direct terms confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 85, batch: 5, name: "Wilton", category: "Home & Kitchen", contactEmail: "WholesaleNewAccount@wilton.com", site: "https://wilton.com", score: 64, evidence: "US wholesale account, opening minimums apply", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 86, batch: 5, name: "Casabella", category: "Home & Kitchen", contactEmail: "info@casabella.com", site: "https://casabella.com", score: 63, evidence: "Cleaning-tools brand via retailers; stockist terms confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 87, batch: 5, name: "Petmate", category: "Pet Supplies", contactEmail: "cs@petmate.com", site: "https://www.petmate.com/", score: 63, evidence: "Authorized-retailer terms; online/dropship confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 88, batch: 5, name: "ImportWorx", category: "Car Accessories", contactEmail: "sales@importworx.com", site: "https://importworx.com", score: 62, evidence: "White-label bottles from $8, MOQ 16; private-label route", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 89, batch: 5, name: "MidWest Homes for Pets", category: "Pet Supplies", contactEmail: "info@midwesthomes4pets.com", site: "https://www.midwesthomes4pets.com/", score: 62, evidence: "Dealer/wholesale terms confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 90, batch: 5, name: "Smile Paws", category: "Pet Supplies", contactEmail: "service@smilepawslove.com", site: "https://smilepawslove.com/", score: 62, evidence: "Trade listing, official contact; wholesale terms confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 91, batch: 5, name: "TDW Closeouts", category: "Home & Kitchen", contactEmail: "sales@tdwcloseouts.com", site: "https://www.tdwcloseouts.com", score: 62, evidence: "Wholesale liquidation housewares/kitchen", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 92, batch: 5, name: "YouCopia", category: "Home & Kitchen", contactEmail: "support@youcopia.com", site: "https://youcopia.com", score: 62, evidence: "Kitchen organization; B2B route confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 93, batch: 5, name: "Honey-Can-Do", category: "Home & Kitchen", contactEmail: "sales@honeycando.com", site: "https://honeycando.com", score: 61, evidence: "Storage brand; wholesale route confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 94, batch: 5, name: "IRIS USA", category: "Home & Kitchen", contactEmail: "general@irisusainc.com", site: "https://www.irisusainc.com", score: 60, evidence: "Storage manufacturer; wholesale route confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 95, batch: 5, name: "PrintKK", category: "Car Accessories", contactEmail: "support@printkk.com", site: "https://www.printkk.com", score: 60, evidence: "Bulk wholesale, no logo/invoice in package; non-US POD - confirm US delivery", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 96, batch: 5, name: "Olivecat Supply", category: "Car Accessories", contactEmail: "info@olivecatllc.com", site: "https://sites.google.com/olivecatllc.com/olivecat/olivecat-supply", score: 58, evidence: "US warehouse fulfillment + dropshipping stated; confirm non-electrical range", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 97, batch: 5, name: "Wonder Wafers International", category: "Car Accessories", contactEmail: "customerservice@wonderwafers.com", site: "https://www.wonderwafers.com/", score: 57, evidence: "Wholesale catalog, factory-direct volume pricing", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 98, batch: 5, name: "Sponge Outlet", category: "Car Accessories", contactEmail: "sales@spongeoutlet.com", site: "https://www.spongeoutlet.com", score: 55, evidence: "Bulk detailing supplies; bundle to retail band", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 99, batch: 5, name: "True Breeze Scents", category: "Car Accessories", contactEmail: "info@truebreezescents.com", site: "https://truebreezescents.com", score: 54, evidence: "Wholesale minimum 50 bottles, seller pricing floor", permission: "unknown_until_reply", status: "ready_to_send" },
  { seq: 100, batch: 5, name: "Lee Soap", category: "Car Accessories", contactEmail: "sales@leesoap.com", site: "https://leesoap.com", score: 52, evidence: "Distributor program; e-commerce eligibility confirm this", permission: "unknown_until_reply", status: "ready_to_send" },
];

export function validateOutreachNext100(list: Next100Target[] = OUTREACH_NEXT_100): string[] {
  const errors: string[] = [];
  if (list.length !== 100) errors.push(`expected 100 targets, got ${list.length}`);
  const prior = new Set(OUTREACH_120.map((e) => e.name.trim().toLowerCase()));
  const names = new Set<string>(); const emails = new Set<string>();
  const perBatch = new Map<number, number>();
  list.forEach((e, i) => {
    if (e.seq !== i + 1) errors.push(`seq ${e.seq} out of order at index ${i}`);
    const key = e.name.trim().toLowerCase();
    if (names.has(key)) errors.push(`duplicate supplier: ${e.name}`);
    if (prior.has(key)) errors.push(`already in prior 120 queue: ${e.name}`);
    names.add(key);
    const em = e.contactEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) errors.push(`#${e.seq} contact is not an email: ${e.contactEmail}`);
    if (emails.has(em)) errors.push(`duplicate contact email: ${e.contactEmail}`);
    emails.add(em);
    perBatch.set(e.batch, (perBatch.get(e.batch) ?? 0) + 1);
  });
  for (let b = 1; b <= 5; b++) if (perBatch.get(b) !== 20) errors.push(`batch ${b} has ${perBatch.get(b) ?? 0}, expected 20`);
  return errors;
}

export const OUTREACH_NEXT_100_COUNTS = {
  total: OUTREACH_NEXT_100.length,
  homeKitchen: OUTREACH_NEXT_100.filter((e) => e.category === "Home & Kitchen").length,
  petSupplies: OUTREACH_NEXT_100.filter((e) => e.category === "Pet Supplies").length,
  carAccessories: OUTREACH_NEXT_100.filter((e) => e.category === "Car Accessories").length,
};

/** Professional outreach template — NO logo, business details only.
 *  Personalize supplier + category per send; send one by one, never bulk. */
export function buildNext100Message(supplier: string, category: string): { subject: string; body: string } {
  return {
    subject: `Wholesale / Dropship Supplier Inquiry — NED SPEND (${category})`,
    body: [
      `Hello ${supplier} team,`,
      "",
      `We are NED SPEND (https://ned-spend-web.vercel.app), an online marketplace launching a curated store, starting with ${category} across Home & Kitchen, Pet Supplies, and Car Accessories. We sell on our own website and are looking for suppliers who can ship directly to our customers.`,
      "",
      "Target range: wholesale $10–$35, retail $30–$100, US warehouse/shipping preferred, about 40 pilot products, then scale with suppliers who perform. Account email: Nedspend689@gmail.com.",
      "",
      "Could you please confirm:",
      "1. Dropshipping / direct-to-customer fulfillment for an independent custom website, with blind/plain packaging?",
      "2. Product catalog access with wholesale prices, descriptions, and variations?",
      "3. Real product photos with written commercial image permission, and permission for NED SPEND to resell your products?",
      "4. Inventory API or CSV/XML feed for stock, prices, and order submission?",
      "5. Shipping rates, warehouse locations, and delivery estimates to US customers?",
      "6. Tracking updates per order, and your return/refund policy (damaged or wrong items; who pays return shipping)?",
      "7. Minimum order, dropship fees, MAP pricing, and any account or plan requirements — is there a free account option?",
      "",
      "Please send details and next steps. Thank you,",
      "",
      "NED SPEND — Shop More. Spend Less.",
      "https://ned-spend-web.vercel.app · Nedspend689@gmail.com",
    ].join("\n"),
  };
}

