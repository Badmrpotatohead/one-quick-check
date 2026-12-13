"use client";

import React from "react";
import {
  Bot,
  Clock,
  Feather,
  Gauge,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { GlobalBureauStats } from "@/lib/types";

export type GlobalStatsBarProps = {
  stats: GlobalBureauStats | null;
};

export function GlobalStatsBar({ stats }: GlobalStatsBarProps) {
  const items = [
    {
      label: "Humans under investigation",
      value: stats ? stats.activeInvestigations.toLocaleString() : "—",
      icon: Search,
      accent: "text-[#38BDF8]",
    },
    {
      label: "Confirmed humans",
      value: stats ? stats.confirmedHumans.toLocaleString() : "—",
      icon: ShieldCheck,
      accent: "text-[#34D399]",
    },
    {
      label: "Self-confessed robots",
      value: stats ? stats.selfConfessedRobots.toLocaleString() : "—",
      icon: Bot,
      accent: "text-[#EF4444]",
    },
    {
      label: "Rubber chickens sacrificed",
      value: stats ? stats.chickensSacrificed.toLocaleString() : "—",
      icon: Feather,
      accent: "text-[#D4A54A]",
    },
    {
      label: "In queue",
      value: stats ? stats.applicationsQueued.toLocaleString() : "—",
      icon: Clock,
      accent: "text-[#F59E0B]",
    },
    {
      label: "Bureau efficiency",
      value: stats ? stats.bureauEfficiency : "0.003%",
      icon: Gauge,
      accent: "text-[#B6C3D6]",
    },
  ];

  return (
    <section
      aria-label="Global Bureau Statistics"
      className="rounded-xl border border-[#263348] bg-[#111827] px-4 py-3.5"
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-start gap-2.5">
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${item.accent}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="font-mono text-base font-semibold tabular-nums text-[#F1F5F9]">
                  {item.value}
                </div>
                <div className="text-xs leading-snug text-[#B6C3D6]">
                  {item.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
