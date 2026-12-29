"use client";

/**
 * Profile tab switcher — the only interactive piece of the profile page.
 * Tab content is rendered on the server and passed in as ReactNode.
 */
import { useState, type ReactNode } from "react";

export interface ProfileTab {
  id: string;
  label: string;
  badge?: { text: string; tone: "mint" | "amber" | "gray" };
  content: ReactNode;
}

const BADGE_TONE: Record<"mint" | "amber" | "gray", string> = {
  mint: "bg-mint text-teal",
  amber: "bg-amber-soft text-amber",
  gray: "bg-offwhite text-muted border border-border",
};

export function ProfileTabs({ tabs }: { tabs: ProfileTab[] }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? "");
  const current = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Participant profile sections"
        className="flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1.5"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === current?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-mint text-teal"
                  : "text-muted hover:bg-mint-soft hover:text-teal-dark"
              }`}
            >
              {tab.label}
              {tab.badge ? (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${BADGE_TONE[tab.badge.tone]}`}
                >
                  {tab.badge.text}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="mt-4">
        {current?.content}
      </div>
    </div>
  );
}
