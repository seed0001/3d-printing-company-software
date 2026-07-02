"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/(app)/actions";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Printer,
  ListTodo,
  Boxes,
  Receipt,
  Settings,
  Sparkles,
  BrainCircuit,
  Layers,
  Palette,
  FolderCode,
  BarChart3,
  Smartphone,
} from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/analytics", label: "Analytics", icon: BarChart3, adminOnly: true },
  { href: "/assistant", label: "Assistant", icon: Sparkles, adminOnly: false },
  { href: "/mobile", label: "Mobile", icon: Smartphone, adminOnly: false },
  { href: "/memory", label: "Memory", icon: BrainCircuit, adminOnly: false },
  { href: "/projects", label: "Projects", icon: FolderCode, adminOnly: false },
  { href: "/customers", label: "Customers", icon: Users, adminOnly: false },
  { href: "/orders", label: "Orders", icon: ClipboardList, adminOnly: false },
  { href: "/queue", label: "Print Queue", icon: ListTodo, adminOnly: false },
  { href: "/printers", label: "Printers", icon: Printer, adminOnly: false },
  { href: "/slicer-profiles", label: "Slicer Profiles", icon: Layers, adminOnly: false },
  { href: "/inventory", label: "Inventory", icon: Boxes, adminOnly: false },
  { href: "/invoices", label: "Invoices", icon: Receipt, adminOnly: false },
  { href: "/appearance", label: "Appearance", icon: Palette, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function Nav({
  role,
  name,
}: {
  role: "ADMIN" | "STAFF";
  name: string;
}) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r bg-muted/20">
      <div className="border-b p-4">
        <p className="font-semibold leading-tight">3D Print Everything</p>
        <p className="text-xs text-muted-foreground">Shop management</p>
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {links
          .filter((l) => !l.adminOnly || role === "ADMIN")
          .map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
                {link.label}
              </Link>
            );
          })}
      </nav>
      <div className="border-t p-3 space-y-2">
        <p className="truncate text-xs text-muted-foreground">{name}</p>
        <form action={logoutAction}>
          <Button variant="outline" size="sm" className="w-full" type="submit">
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
