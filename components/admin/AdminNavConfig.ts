import {
  BookOpen,
  FileText,
  FlaskConical,
  Folder,
  Layers,
  LayoutDashboard,
  Mail,
  PenLine,
  Settings,
  ShieldCheck,
  Star,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  section: string;
  keywords?: string[];
  exact?: boolean;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
        section: "Overview",
        keywords: ["home", "metrics", "kpi", "stats"],
        exact: true,
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        title: "All Content",
        href: "/admin/blogs",
        icon: FileText,
        section: "Content",
        keywords: ["articles", "posts", "blogs", "drafts"],
      },
      {
        title: "Safety Guides",
        href: "/admin/guides",
        icon: BookOpen,
        section: "Content",
        keywords: ["protocols", "how-to", "safety"],
      },
      {
        title: "Ingredients",
        href: "/admin/ingredients",
        icon: FlaskConical,
        section: "Content",
        keywords: ["monographs", "compounds", "dosage"],
      },
      {
        title: "Product Reviews",
        href: "/admin/reviews",
        icon: Star,
        section: "Content",
        keywords: ["lab", "testing", "brands"],
      },
    ],
  },
  {
    label: "Taxonomy",
    items: [
      {
        title: "Categories",
        href: "/admin/categories",
        icon: Folder,
        section: "Taxonomy",
        keywords: ["topics", "hubs"],
      },
      {
        title: "Content Sections",
        href: "/admin/sections",
        icon: Layers,
        section: "Taxonomy",
        keywords: ["hub", "landing"],
      },
      {
        title: "Tags & Topics",
        href: "/admin/tags",
        icon: Tags,
        section: "Taxonomy",
        keywords: ["keywords", "dictionary"],
      },
    ],
  },
  {
    label: "Audience & Team",
    items: [
      {
        title: "Authors",
        href: "/admin/authors",
        icon: Users,
        section: "Audience & Team",
        keywords: ["reviewers", "editorial", "bios"],
      },
      {
        title: "Subscribers",
        href: "/admin/subscribers",
        icon: Mail,
        section: "Audience & Team",
        keywords: ["newsletter", "emails", "csv"],
      },
    ],
  },
];

export const ADMIN_CREATE_ACTIONS: AdminNavItem[] = [
  {
    title: "New Article",
    href: "/admin/blog/new",
    icon: PenLine,
    section: "Create",
    keywords: ["compose", "blog", "post", "draft"],
  },
  {
    title: "New Safety Guide",
    href: "/admin/guides/new",
    icon: ShieldCheck,
    section: "Create",
    keywords: ["guide", "protocol", "safety"],
  },
  {
    title: "New Ingredient",
    href: "/admin/ingredients/new",
    icon: FlaskConical,
    section: "Create",
    keywords: ["monograph", "compound"],
  },
  {
    title: "New Product Review",
    href: "/admin/reviews/new",
    icon: Star,
    section: "Create",
    keywords: ["review", "product", "test"],
  },
];

export const ADMIN_SETTINGS_ITEM: AdminNavItem = {
  title: "Settings",
  href: "/admin/settings",
  icon: Settings,
  section: "System",
  keywords: ["appearance", "theme", "tokens", "account", "password", "security"],
};

export function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  if (item.exact) return pathname === item.href;
  if (pathname === item.href) return true;
  if (item.href === "/admin/blogs" && pathname.startsWith("/admin/blog/")) {
    return true;
  }
  return pathname.startsWith(`${item.href}/`);
}

export function getTopBarTrail(pathname: string): {
  section: string;
  page: string;
} {
  const map: Record<string, { section: string; page: string }> = {
    "/admin": { section: "Overview", page: "Dashboard" },
    "/admin/blogs": { section: "Content", page: "All Content" },
    "/admin/blog/new": { section: "Content", page: "New Article" },
    "/admin/guides": { section: "Content", page: "Safety Guides" },
    "/admin/guides/new": { section: "Content", page: "New Safety Guide" },
    "/admin/ingredients": { section: "Content", page: "Ingredients" },
    "/admin/ingredients/new": { section: "Content", page: "New Ingredient" },
    "/admin/reviews": { section: "Content", page: "Product Reviews" },
    "/admin/reviews/new": { section: "Content", page: "New Product Review" },
    "/admin/categories": { section: "Taxonomy", page: "Categories" },
    "/admin/sections": { section: "Taxonomy", page: "Content Sections" },
    "/admin/tags": { section: "Taxonomy", page: "Tags & Topics" },
    "/admin/authors": { section: "Audience & Team", page: "Authors" },
    "/admin/subscribers": { section: "Audience & Team", page: "Subscribers" },
    "/admin/settings": { section: "System", page: "Settings" },
    "/admin/dev/components": { section: "Development", page: "Component Gallery" },
  };
  if (map[pathname]) return map[pathname];
  if (pathname.startsWith("/admin/content/")) {
    return { section: "Content", page: "Record Details" };
  }
  if (pathname.startsWith("/admin/blog/")) {
    return { section: "Content", page: "Edit Article" };
  }
  if (pathname.startsWith("/admin/guides/")) {
    return { section: "Content", page: "Edit Safety Guide" };
  }
  if (pathname.startsWith("/admin/ingredients/")) {
    return { section: "Content", page: "Edit Ingredient" };
  }
  if (pathname.startsWith("/admin/reviews/")) {
    return { section: "Content", page: "Edit Review" };
  }
  return { section: "Admin", page: "Workspace" };
}
