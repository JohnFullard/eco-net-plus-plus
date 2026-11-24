import { Bell, Settings } from "lucide-react";

export default function AppHeader() {
  return (
    <header className="fixed right-0 top-0 z-[70] p-4 sm:right-5 sm:top-4">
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
