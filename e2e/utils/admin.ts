import path from "node:path";

/** Where the admin sign-in session is saved. Gitignored: it works like a password. */
export const ADMIN_STATE = path.join(__dirname, "..", ".auth", "admin.json");

/** Admin test credentials from the environment, or null when not configured. */
export function adminCredentials(): { email: string; password: string } | null {
  const email = process.env.E2E_ADMIN_EMAIL?.trim();
  const password = process.env.E2E_ADMIN_PASSWORD;
  return email && password ? { email, password } : null;
}

/** Every admin page with its English and Arabic h1. */
export const ADMIN_PAGES = [
  { path: "admin", en: "Admin Dashboard", ar: "لوحة التحكم" },
  { path: "admin/products", en: "Product Management", ar: "إدارة المنتجات" },
  { path: "admin/categories", en: "Categories Management" },
  { path: "admin/orders", en: "Orders", ar: "الطلبات" },
  { path: "admin/customers", en: "Customers" },
  { path: "admin/shipping", en: "Shipping Management" },
  { path: "admin/contact", en: "Contact messages" },
] as const;
