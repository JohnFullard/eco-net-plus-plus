"use client";

import { CalendarDays, Droplet, Gauge, Palmtree, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-white/[0.08] bg-[var(--surface)]/95 backdrop-blur-md"
      aria-label="Primary navigation"
    >
      <div className="mx-auto grid h-[76px] max-w-xl grid-cols-5 items-center px-2 sm:h-[84px]">
        <NavItem href="/" label="Heater" active={pathname === "/"}><Droplet size={28} strokeWidth={1.8} /></NavItem>
        <NavItem href="/schedule" label="Schedule" active={pathname === "/schedule"}><CalendarDays size={28} strokeWidth={1.8} /></NavItem>
        <NavItem href="/vacation" label="Vacation" active={pathname === "/vacation"}><Palmtree size={28} strokeWidth={1.8} /></NavItem>
        <NavItem href="/energy" label="Energy" active={pathname === "/energy"}><Zap size={28} strokeWidth={1.8} /></NavItem>
        <NavItem href="/diagnostics" label="Diagnostics" active={pathname === "/diagnostics"}><Gauge size={28} strokeWidth={1.8} /></NavItem>
      </div>
    </nav>
  );
}

function NavItem({ href, label, active = false, children }: { href: string; label: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex min-w-0 items-center justify-center transition-colors ${active ? "text-[var(--accent)]" : "text-[var(--text-secondary)] hover:text-white"}`}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      title={label}
    >
      <span className={`flex h-12 w-12 items-center justify-center rounded-full ${active ? "bg-[var(--accent)]/10" : ""}`}>
        {children}
      </span>
    </Link>
  );
}
