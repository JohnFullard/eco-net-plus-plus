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
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[var(--surface)] text-[var(--text-secondary)] shadow-[0_8px_24px_rgba(5,12,24,.22)] transition-colors hover:border-white/20 hover:text-white"
          aria-label="Settings"
        >
          <Settings size={20} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
