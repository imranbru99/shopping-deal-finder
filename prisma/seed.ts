import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PERMISSIONS, STAFF_EXCLUDED, USER_PERMISSIONS } from "../src/lib/constants";
import { bestOffer, priceHitTitle } from "../src/lib/deals";
import { draftBuyNote } from "../src/lib/draft";
import { formatMoney } from "../src/lib/format";

const prisma = new PrismaClient();

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  await prisma.dealNote.deleteMany();
  await prisma.priceAlert.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.job.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();

  const permissions = await Promise.all(
    PERMISSIONS.map((permission) => prisma.permission.create({ data: permission })),
  );
  const byKey = new Map(permissions.map((permission) => [permission.key, permission.id]));

  const adminRole = await prisma.role.create({
    data: { name: "ADMIN", description: "Full access, including roles and deleting accounts." },
  });
  const staffRole = await prisma.role.create({
    data: { name: "STAFF", description: "Household shopper. Can run the list and the console, but cannot delete users or edit roles." },
  });
  const userRole = await prisma.role.create({
    data: { name: "USER", description: "Shopper. Owns a personal wish list and the offers they enter." },
  });

  const grant = async (roleId: string, keys: string[]) => {
    await prisma.rolePermission.createMany({
      data: keys.map((key) => ({ roleId, permissionId: byKey.get(key)! })),
    });
  };
  await grant(adminRole.id, PERMISSIONS.map((permission) => permission.key));
  await grant(
    staffRole.id,
    PERMISSIONS.map((permission) => permission.key).filter((key) => !STAFF_EXCLUDED.has(key)),
  );
  await grant(userRole.id, USER_PERMISSIONS);

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: "Nora Hale",
      email: "admin@dealfinder.test",
      passwordHash: adminHash,
      roleId: adminRole.id,
      title: "Workspace admin",
      timezone: "America/New_York",
      notifyPriceDrop: true,
    },
  });
  const staff = await prisma.user.create({
    data: {
      name: "Sam Patel",
      email: "staff@dealfinder.test",
      passwordHash: staffHash,
      roleId: staffRole.id,
      title: "Household buyer",
      timezone: "America/Chicago",
      notifyPriceDrop: true,
    },
  });
  const shopper = await prisma.user.create({
    data: {
      name: "Maya Chen",
      email: "user@dealfinder.test",
      passwordHash: userHash,
      roleId: userRole.id,
      title: "Primary shopper",
      phone: "555-0148",
      timezone: "America/Los_Angeles",
      notifyPriceDrop: true,
    },
  });

  await prisma.setting.createMany({
    data: [
      { key: "dealWatchEnabled", value: "true" },
      { key: "supportEmail", value: "hello@dealfinder.test" },
      { key: "workspaceName", value: "Deal Finder" },
    ],
  });

  const catalog: {
    name: string;
    category: string;
    target: number;
    notes: string;
    watch: number;
    active: boolean;
    offers: { store: string; price: number; url: string; inStock: boolean; seenDays: number }[];
  }[] = [
    {
      name: "12-inch cast iron skillet",
      category: "Kitchen",
      target: 4500,
      notes: "Replace the warped one. Prefer a bare iron finish, not enamel.",
      watch: 4500,
      active: true,
      offers: [
        { store: "Harbor Home", price: 5200, url: "https://example.com/harbor-home/skillet", inStock: true, seenDays: 12 },
        { store: "North Market", price: 4150, url: "https://example.com/north-market/skillet", inStock: true, seenDays: 1 },
        { store: "Outlet Row", price: 3900, url: "https://example.com/outlet-row/skillet", inStock: false, seenDays: 20 },
      ],
    },
    {
      name: "Oat wool throw",
      category: "Home",
      target: 8000,
      notes: "Queen size. Must be machine washable.",
      watch: 8000,
      active: true,
      offers: [
        { store: "Loom and Co", price: 9600, url: "https://example.com/loom/oat-throw", inStock: true, seenDays: 8 },
        { store: "Hearth Supply", price: 7400, url: "https://example.com/hearth/oat-throw", inStock: true, seenDays: 2 },
      ],
    },
    {
      name: "Over-ear headphones",
      category: "Electronics",
      target: 18000,
      notes: "Wired is fine. Need a replaceable cable.",
      watch: 18000,
      active: true,
      offers: [
        { store: "Soundline", price: 21900, url: "https://example.com/soundline/headphones", inStock: true, seenDays: 6 },
        { store: "Audio Bench", price: 19900, url: "https://example.com/audio-bench/headphones", inStock: true, seenDays: 3 },
      ],
    },
    {
      name: "Road running shoes",
      category: "Apparel",
      target: 11000,
      notes: "Size 9, neutral gait. Last pair lasted 400 miles.",
      watch: 11000,
      active: true,
      offers: [
        { store: "Trail and Co", price: 12800, url: "https://example.com/trail/road-shoe", inStock: true, seenDays: 9 },
        { store: "City Mile", price: 10500, url: "https://example.com/city-mile/road-shoe", inStock: true, seenDays: 1 },
      ],
    },
    {
      name: "Compact espresso machine",
      category: "Kitchen",
      target: 32000,
      notes: "15-bar is marketing. Look for a real steam wand. Watch is paused until spring.",
      watch: 30000,
      active: false,
      offers: [
        { store: "Cafe Counter", price: 34900, url: "https://example.com/cafe-counter/espresso", inStock: true, seenDays: 4 },
        { store: "Bean House", price: 38900, url: "https://example.com/bean-house/espresso", inStock: true, seenDays: 11 },
      ],
    },
    {
      name: "Liter of olive oil",
      category: "Grocery",
      target: 1800,
      notes: "Extra virgin, harvest date on the tin. Not a plastic jug.",
      watch: 1800,
      active: true,
      offers: [
        { store: "Corner Grocer", price: 2200, url: "https://example.com/corner/olive-oil", inStock: true, seenDays: 5 },
        { store: "Market Hall", price: 1650, url: "https://example.com/market-hall/olive-oil", inStock: true, seenDays: 0 },
      ],
    },
  ];

  const products = [];
  for (const item of catalog) {
    const product = await prisma.product.create({
      data: {
        name: item.name,
        category: item.category,
        targetPriceCents: item.target,
        notes: item.notes,
        userId: shopper.id,
        offers: {
          create: item.offers.map((offer) => ({
            store: offer.store,
            priceCents: offer.price,
            url: offer.url,
            inStock: offer.inStock,
            seenAt: daysAgo(offer.seenDays),
          })),
        },
        alerts: { create: { thresholdCents: item.watch, active: item.active } },
      },
      include: { offers: true },
    });
    products.push(product);
  }

  const byName = new Map(products.map((product) => [product.name, product]));
  const skillet = byName.get("12-inch cast iron skillet");
  const shoes = byName.get("Road running shoes");
  const headphones = byName.get("Over-ear headphones");
  const throwBlanket = byName.get("Oat wool throw");
  if (!skillet || !shoes || !headphones || !throwBlanket) throw new Error("Seed products missing");

  const skilletBest = bestOffer(skillet.offers);
  if (!skilletBest || skilletBest.priceCents !== 4150 || skilletBest.store !== "North Market") {
    throw new Error("Seed best-offer check failed for the skillet");
  }
  if (skilletBest.priceCents > skillet.targetPriceCents) throw new Error("Skillet should be under target");
  if (skillet.offers.some((offer) => offer.store === "Outlet Row" && offer.inStock)) {
    throw new Error("Outlet Row must stay out of stock");
  }

  const shoeBest = bestOffer(shoes.offers);
  if (!shoeBest) throw new Error("Shoes need an in-stock offer");

  await prisma.dealNote.create({
    data: {
      productId: skillet.id,
      authorId: shopper.id,
      body: draftBuyNote({
        productName: skillet.name,
        category: skillet.category,
        store: skilletBest.store,
        priceCents: skilletBest.priceCents,
        targetCents: skillet.targetPriceCents,
        url: skilletBest.url,
        shopperName: shopper.name,
      }),
      createdAt: daysAgo(1),
    },
  });
  await prisma.dealNote.create({
    data: {
      productId: shoes.id,
      authorId: staff.id,
      body: draftBuyNote({
        productName: shoes.name,
        category: shoes.category,
        store: shoeBest.store,
        priceCents: shoeBest.priceCents,
        targetCents: shoes.targetPriceCents,
        url: shoeBest.url,
        shopperName: shopper.name,
      }),
      createdAt: daysAgo(1),
    },
  });

  const hits: { name: string; cents: number; when: Date; read: boolean; store: string; url: string; target: number }[] = [
    { name: skillet.name, cents: 4150, when: new Date("2026-10-20T15:00:00Z"), read: true, store: "North Market", url: "https://example.com/north-market/skillet", target: 4500 },
    { name: throwBlanket.name, cents: 7400, when: new Date("2026-11-03T15:00:00Z"), read: true, store: "Hearth Supply", url: "https://example.com/hearth/oat-throw", target: 8000 },
    { name: shoes.name, cents: 10500, when: new Date("2026-11-17T15:00:00Z"), read: true, store: "City Mile", url: "https://example.com/city-mile/road-shoe", target: 11000 },
    { name: "Liter of olive oil", cents: 1650, when: new Date("2026-12-02T16:00:00Z"), read: false, store: "Market Hall", url: "https://example.com/market-hall/olive-oil", target: 1800 },
    { name: skillet.name, cents: 4150, when: new Date("2026-12-03T18:00:00Z"), read: false, store: "North Market", url: "https://example.com/north-market/skillet", target: 4500 },
  ];
  for (const hit of hits) {
    await prisma.notification.create({
      data: {
        userId: shopper.id,
        title: priceHitTitle(hit.name, hit.cents, formatMoney),
        body: `${hit.store} has ${hit.name} in stock at ${formatMoney(hit.cents)}. ${formatMoney(hit.target - hit.cents)} under the ${formatMoney(hit.target)} target. Listing: ${hit.url}`,
        read: hit.read,
        createdAt: hit.when,
      },
    });
  }

  await prisma.job.create({
    data: {
      type: "PRICE_CHECK",
      payload: JSON.stringify({ productId: throwBlanket.id }),
      status: "completed",
      attempts: 1,
      startedAt: daysAgo(3),
      finishedAt: daysAgo(3),
      createdById: admin.id,
      createdAt: daysAgo(3),
    },
  });
  await prisma.job.create({
    data: {
      type: "PRICE_CHECK",
      payload: JSON.stringify({ productId: headphones.id }),
      status: "pending",
      createdById: staff.id,
    },
  });
  await prisma.job.create({
    data: {
      type: "PRICE_CHECK",
      payload: JSON.stringify({ productId: skillet.id }),
      status: "pending",
      createdById: admin.id,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "set-the-target-before-you-compare",
      title: "Set the target before you compare stores",
      excerpt: "A wish list without a target turns into a pile of tabs. Pick the cents you will actually pay, then record offers against that number.",
      published: true,
      authorId: admin.id,
      publishedAt: new Date("2026-11-12T12:00:00Z"),
      content: `A target is the most you want to pay, written down before the next sale email arrives. Deal Finder stores that number as integer cents. Forty-five dollars is 4500, not 44.999.

## Why cents

Comparing two prices as floating-point dollars invites rounding arguments. An offer of 4150 cents is under a target of 4500 cents. The same comparison, done with 41.5 and 45, is usually fine and occasionally not. The database keeps the integer.

## What to write next to the target

Add the constraint that would make a cheap offer wrong. Size, material, or a date you need it by. The buy note can repeat that constraint so a household buyer does not grab the cheaper item that does not fit.

- Name the product the way you would search for it
- Set the target before you open a second store
- Record stock at the moment you looked, not last month`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "out-of-stock-prices-do-not-win",
      title: "Out-of-stock prices do not win",
      excerpt: "A lower price that you cannot buy is history, not a recommendation. The best offer is the lowest price that was in stock when you saved it.",
      published: true,
      authorId: admin.id,
      publishedAt: new Date("2026-11-20T12:00:00Z"),
      content: `Shoppers keep screenshots of a price that was gone by the time they returned. That number is useful. It is not the offer to buy.

## How the winner is chosen

Deal Finder looks only at offers marked in stock. The smallest price wins. If two in-stock offers share a price, the one you saw earlier wins. An out-of-stock row stays on the product so the drop from the highest saved price is still visible.

## What the alert uses

A notification is written when an in-stock offer is at or under the product target, or at or under an active watch threshold. An out-of-stock row never triggers that, even if the number looks better.

The app does not visit the store to refresh stock. If you learn the item came back, edit the offer or add a new one with the date you saw it.`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "where-a-price-api-would-plug-in",
      title: "Where a price API would plug in",
      excerpt: "The job queue already has a PRICE_CHECK type. Today it re-reads offers you saved. A later API should write into the same table.",
      published: false,
      authorId: admin.id,
      content: `PRICE_CHECK is a row in the Job table with a product id. The worker loads that product, compares stored offers, and writes a notification only when the rules say so.

A future API belongs inside that worker. It should insert an Offer with a store, a price in cents, a URL, a stock flag, and a seenAt time. The comparison code should stay the one the product page already uses, so the dashboard and the alert cannot disagree.

This draft is not on the public blog yet.`,
    },
  });

  await prisma.testimonial.createMany({
    data: [
      {
        quote: "We stopped arguing about which tab had the real price. The list shows the in-stock one, and the out-of-stock bargain stays labeled as history.",
        author: "Jonah Ellis",
        title: "Household buyer",
        company: "Ellis household",
        featured: true,
      },
      {
        quote: "The target is in cents, so a $41.50 skillet is obviously under $45. I do not have to re-check the math on a phone calculator.",
        author: "Rina Okonkwo",
        title: "Primary shopper",
        company: "Okonkwo household",
        featured: true,
      },
      {
        quote: "I like that the buy note tells me to open the listing myself. The app never pretends it checked out for us.",
        author: "Chris Adelman",
        title: "Weekend shopper",
        company: "Adelman household",
        featured: true,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Pantry",
        priceMonthlyCents: 0,
        description: "A personal list for one shopper who enters prices by hand.",
        features: JSON.stringify(["One wish list", "Lowest in-stock price", "Buy notes", "No card charge in this app"]),
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Household",
        priceMonthlyCents: 800,
        description: "A shared list for the person who shops and the person who keeps the targets.",
        features: JSON.stringify(["Shared products", "Price watches", "Staff role without role editing", "CSV export of products"]),
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Family",
        priceMonthlyCents: 1800,
        description: "More logins, the audit log, and the job queue ready for a later price API.",
        features: JSON.stringify(["Admin console", "Audit log", "PRICE_CHECK queue", "Blog and contact inbox"]),
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.mediaAsset.create({
    data: {
      filename: "price-tag.svg",
      mimeType: "image/svg+xml",
      sizeBytes: 320,
      alt: "Teal price tag mark",
      url: "/price-tag.svg",
    },
  });

  await prisma.contactMessage.create({
    data: {
      name: "Priya Nunez",
      email: "priya@example.com",
      company: "Nunez household",
      plan: "Household",
      message: "We track groceries and one appliance at a time. Can two people share a list without both being admins?",
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "seed.complete",
      entity: "Workspace",
      meta: JSON.stringify({ products: products.length, shopper: shopper.email }),
    },
  });

  const under = products.filter((product) => {
    const best = bestOffer(product.offers);
    return best != null && best.priceCents <= product.targetPriceCents;
  });
  if (under.length < 3) throw new Error("Seed should include several offers under target");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
