export const CATEGORIES = ["Kitchen", "Home", "Electronics", "Apparel", "Grocery", "Outdoors", "Personal care"] as const;

export const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dhaka",
  "Asia/Singapore",
  "Australia/Sydney",
] as const;

export const SYSTEM_ROLES = ["ADMIN", "STAFF", "USER"] as const;

export const PERMISSIONS: { key: string; description: string }[] = [
  { key: "products.read", description: "View wish list products" },
  { key: "products.write", description: "Create and update products" },
  { key: "products.delete", description: "Delete products" },
  { key: "offers.write", description: "Add and update offers" },
  { key: "offers.delete", description: "Delete offers" },
  { key: "alerts.write", description: "Create and update price alerts" },
  { key: "notes.write", description: "Draft and edit buy notes" },
  { key: "admin.access", description: "Open the admin console" },
  { key: "users.read", description: "View users" },
  { key: "users.write", description: "Create and update users" },
  { key: "users.delete", description: "Delete users" },
  { key: "roles.read", description: "View roles" },
  { key: "roles.write", description: "Edit roles and permissions" },
  { key: "settings.write", description: "Change workspace settings" },
  { key: "jobs.manage", description: "Enqueue and run price-check jobs" },
  { key: "blog.write", description: "Publish blog posts" },
  { key: "media.write", description: "Manage media metadata" },
  { key: "audit.read", description: "Read the audit log" },
  { key: "notifications.write", description: "Create notifications" },
  { key: "export.products", description: "Export products to CSV" },
  { key: "testimonials.write", description: "Edit testimonials" },
  { key: "pricing.write", description: "Edit pricing plans" },
  { key: "messages.read", description: "Read contact messages" },
];

export const USER_PERMISSIONS = [
  "products.read",
  "products.write",
  "products.delete",
  "offers.write",
  "offers.delete",
  "alerts.write",
  "notes.write",
  "export.products",
];

export const STAFF_EXCLUDED = new Set(["users.delete", "roles.write"]);

export const APP_PREFIXES = ["/dashboard", "/products", "/alerts", "/notes", "/notifications", "/profile", "/settings", "/admin"];

export const DESK_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/products", label: "Wish list" },
  { href: "/alerts", label: "Watches" },
  { href: "/notes", label: "Buy notes" },
  { href: "/notifications", label: "Notifications" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/offers", label: "Offers" },
  { href: "/admin/alerts", label: "Watches" },
  { href: "/admin/notes", label: "Buy notes" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/messages", label: "Inbox" },
];

export const PUBLIC_NAV = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export const FLASH: Record<string, string> = {
  saved: "Saved.",
  deleted: "Record deleted.",
  sent: "Message received. It is stored in the contact inbox on this server.",
  queued: "Price-check job queued. It compares offers already saved. It does not call a store.",
  cleared: "Notifications marked read.",
  drafted: "Buy note drafted from the lowest in-stock offer.",
  ran: "Pending jobs processed.",
  missing: "That record is no longer on the list.",
};
