import NavGlyph from "./NavGlyph";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { X, Search, Bookmark, Sun, Moon, ChevronDown } from "lucide-react";

/* ── project wiring — keep your own paths if these differ ────────── */
import { useLocale } from "../../contexts/LocaleContext";
import { useChat } from "../../contexts/ChatContext";
/* ───────────────────────────────────────────────────────────────── */

import {
  NAV_SECTIONS,
  isActiveItem,
  loadOpenGroups,
  saveOpenGroups,
} from "./navModel";

/**
 * The phone has room for five tabs; the app has forty destinations.
 * This is where the rest live.
 */
export default function MobileDrawer({ open, onClose, onOpenSearch }) {
  const { t } = useLocale();
  const { unreadCount } = useChat();
  const loc = useLocation();
  const closeRef = useRef(null);
  const [openGroups, setOpenGroups] = useState(loadOpenGroups);
  useEffect(() => {
    saveOpenGroups(openGroups);
  }, [openGroups]);
  useEffect(() => {
    const holder = NAV_SECTIONS.find(
      (s) =>
        s.kind === "group" && s.items.some((item) => isActiveItem(item, loc)),
    );
    if (holder) setOpenGroups((previous) => new Set(previous).add(holder.id));
  }, [loc.pathname]);

  const label = (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };

  // Close once the person actually goes somewhere (not on open).
  const openedAt = useRef(loc.pathname);
  useEffect(() => {
    if (!open) {
      openedAt.current = loc.pathname;
      return;
    }
    if (loc.pathname !== openedAt.current) onClose();
  }, [loc.pathname, open]);

  // Escape closes; the page behind stays put.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const links = NAV_SECTIONS.filter(
    (s) => s.kind === "link" && s.id !== "today",
  );
  const groups = NAV_SECTIONS.filter((s) => s.kind === "group");
  const home = NAV_SECTIONS.find((s) => s.id === "today");
  const dark = document.documentElement.classList.contains("dark");

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    onClose();
  };

  const Row = ({ item, nested }) => {
    const active = isActiveItem(item, loc);
    const Icon = active && item.ActiveIcon ? item.ActiveIcon : item.Icon;
    return (
      <Link
        to={item.to}
        aria-current={active ? "page" : undefined}
        className={[
          "relative flex items-center gap-3 rounded-xl py-2.5 transition-colors",
          nested ? "ps-3 pe-3" : "px-3",
          active
            ? "bg-pine/[0.09] font-bold text-ink"
            : "font-semibold text-slate active:bg-raised",
        ].join(" ")}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 -start-3 w-[3px] rounded-full bg-pine"
          />
        )}
        <NavGlyph
          kind={item.id}
          fallback={Icon}
          active={active}
          size={24}
          className={active ? "text-pine" : "text-mute"}
        />
        <span className="flex-1 truncate text-[14.5px]">
          {label(item.labelKey, item.label)}
        </span>
        {item.badge === "chat" && unreadCount > 0 && (
          <span className="rounded-full bg-pine px-1.5 py-0.5 text-2xs font-bold leading-none text-surface">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        type="button"
        aria-label={label("common.close", "Close menu")}
        onClick={onClose}
        className="absolute inset-0 animate-fadeIn bg-ink/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={label("nav.primary", "Main")}
        className="absolute inset-y-0 start-0 flex w-[86%] max-w-[330px] animate-sheetIn flex-col bg-surface shadow-pop"
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-pine">
            <Bookmark size={15} strokeWidth={0} className="fill-surface" />
          </span>
          <span className="flex-1 text-[15px] font-extrabold tracking-tight text-ink">
            {label("auto.daybook", "Daybook")}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={label("common.close", "Close menu")}
            className="rounded-lg p-2 text-mute active:bg-raised"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        <div className="shrink-0 px-4 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSearch?.();
            }}
            className="flex w-full items-center gap-2 rounded-xl border border-line bg-raised px-3 py-2.5 text-slate"
          >
            <Search size={16} strokeWidth={2} className="text-mute" />
            <span className="text-sm font-semibold">
              {label("appbar.search", "Search")}
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-3">
          {home && <Row item={home} />}

          {groups.map((section) => {
            const expanded = openGroups.has(section.id);
            const active = section.items.some((item) =>
              isActiveItem(item, loc),
            );
            return (
              <section
                key={section.id}
                className="mt-3 overflow-hidden rounded-[18px] border border-line bg-surface"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`drawer-${section.id}`}
                  onClick={() =>
                    setOpenGroups((previous) => {
                      const next = new Set(previous);
                      next.has(section.id)
                        ? next.delete(section.id)
                        : next.add(section.id);
                      return next;
                    })
                  }
                  className="flex w-full items-center gap-3 px-3 py-3 text-start font-bold text-ink hover:bg-raised"
                >
                  <NavGlyph
                    kind={section.id}
                    fallback={section.Icon}
                    active={expanded}
                    size={24}
                    className={expanded || active ? "text-pine" : "text-mute"}
                  />
                  <span className="flex-1">
                    {label(section.labelKey, section.label)}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-mute transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  id={`drawer-${section.id}`}
                  hidden={!expanded}
                  className="border-t border-line p-1"
                >
                  {section.items.map((item) => (
                    <Row key={item.to} item={item} nested />
                  ))}
                </div>
              </section>
            );
          })}

          <div className="mt-4 flex flex-col gap-px border-t border-line pt-3">
            {links.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </div>
        </nav>

        <div className="shrink-0 border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-slate active:bg-raised"
          >
            {dark ? (
              <Sun size={19} strokeWidth={1.9} className="text-mute" />
            ) : (
              <Moon size={19} strokeWidth={1.9} className="text-mute" />
            )}
            <span className="text-[14.5px] font-semibold">
              {dark
                ? label("settings.lightMode", "Light mode")
                : label("settings.darkMode", "Dark mode")}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
