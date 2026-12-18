/*
 * THASAF local data store — DUMMY backend for now.
 *
 * Products, sections, brands, orders, alerts and settings persist in
 * localStorage so the admin panel fully works in the preview. This is
 * the seam for the professional version: replace load/save with API
 * calls (Supabase tables + row-level security by role) and the admin
 * + storefront UI stay the same. See docs/ADMIN-PLAN.md.
 */

const PRODUCTS_KEY = 'thasaf-products-v1';
const ADMIN_KEY = 'thasaf-admin-v1';

export const DEFAULT_SECTIONS = [
  { id: 'original', name: 'Original Brand Watches', locked: true },
  { id: 'premium', name: 'THASAF Premium Collection', locked: true },
  { id: 'other', name: 'Other Brands', locked: false },
];

const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

/** Seed products gain admin fields (qty, threshold, demand) once. */
export function loadProducts(seed) {
  const saved = read(PRODUCTS_KEY);
  if (Array.isArray(saved) && saved.length) return saved;
  return seed.map((p) => ({
    qty: p.stock === 'out' ? 0 : p.stock === 'low' ? 2 : 8,
    lowThreshold: 3,
    demand: p.bestseller ? 86 : p.featured ? 64 : 38,
    lost: false,
    ...p,
  }));
}
export const saveProducts = (products) => write(PRODUCTS_KEY, products.map(({ image, ...rest }) => rest));

const daysAgo = (n, hour = 11) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hour, 15, 0, 0); return d.toISOString(); };

/* Clearly-labelled demo orders so reports/alerts can be judged before
   real checkout orders exist. Real checkout orders append here too. */
function seedOrders() {
  const rows = [
    [0, 'Heritage Gold 40', 'original', '', 284500, 1], [0, 'Rose Mesh 30', 'premium', '', 42900, 2],
    [0, 'Obsidian Chronograph 42', 'premium', '', 68900, 1],
    [1, 'Pearl Mesh 32', 'original', '', 198000, 1], [1, 'Noir Minimal 34', 'premium', '', 38900, 1],
    [2, 'Steel Navy 41', 'original', '', 164500, 1], [3, 'Burgundy Dress 38', 'premium', '', 54900, 2],
    [4, 'Skeleton Automatic 42', 'original', '', 412000, 1], [5, 'Champagne Classic 36', 'premium', '', 47900, 1],
    [6, 'Noir Gold 34', 'original', '', 226000, 1], [8, 'Heritage Gold 40', 'original', '', 284500, 1],
    [11, 'Rose Mesh 30', 'premium', '', 42900, 3], [15, 'Pearl Evening 28', 'original', '', 248000, 1],
    [21, 'Obsidian Chronograph 42', 'premium', '', 68900, 2],
  ];
  return rows.map(([d, name, classification, brand, price, qty], i) => ({
    id: `TH-DEMO-${1000 + i}`, date: daysAgo(d), demo: true,
    items: [{ name, classification, brand, price, qty }], total: price * qty, status: 'completed',
  }));
}

export function loadAdmin() {
  const saved = read(ADMIN_KEY);
  if (saved && saved.sections) return saved;
  return {
    sections: DEFAULT_SECTIONS,
    brands: [],
    orders: seedOrders(),
    settings: { email: '', sms: '', whatsapp: '', channels: { email: true, sms: false, whatsapp: true },
      alerts: { low: true, out: true, lost: true, demand: true, sales: true } },
    alertLog: [],
    audit: [],
  };
}
export const saveAdmin = (admin) => write(ADMIN_KEY, admin);

export function recordOrder(order) {
  const admin = loadAdmin();
  admin.orders = [order, ...admin.orders];
  saveAdmin(admin);
}
