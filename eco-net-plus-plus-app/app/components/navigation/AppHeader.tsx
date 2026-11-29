import { Bell, Settings } from "lucide-react";
import Image from "next/image";

export default function AppHeader() {
  return (
    <header className="left-0 right-0 top-0 z-[70] flex items-start justify-between p-4 sm:px-5 sm:py-4">
      <Image
        src="/econet-plus-plus-logo.png"
        alt="EcoNet++"
        width={286}
        height={88}
        priority
        className="h-11 w-auto"
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center text-[var(--text-secondary)] transition-colors hover:text-white"
          aria-label="Notifications"
        >
          <Bell size={21} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-[var(--shadow-circle)] transition-colors hover:border-[var(--border)] hover:text-[var(--text-primary)]"
          aria-label="Settings"
        >
          <Settings size={20} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
