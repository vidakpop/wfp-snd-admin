"use client";

/**
 * Dashboard overview client view — filter state lives here; every panel is
 * recomputed from the demo fixtures client-side (WFP-35). KPI cards drill
 * through to their owning section per the walkthrough developer notes.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Button,
  FilterBar,
  FilterSelect,
  StatCard,
} from "@/components/ui";
import { FILTER_OPTIONS, type DashboardDemoData } from "@/lib/demo/dashboard";
import { FunnelPanel } from "./FunnelPanel";
import { FreshnessCard } from "./FreshnessCard";
import { OperationalList } from "./OperationalList";
import { TrendsPanel } from "./TrendsPanel";
import {
  DEFAULT_FILTERS,
  computeFreshness,
  computeFunnel,
  computeKpis,
  computeModuleTrends,
  computeWeeklyCompletions,
  isDefault,
  selectOps,
  windowLabel,
  type DashboardFilters,
} from "./metrics";

export function DashboardView({ data }: { data: DashboardDemoData }) {
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);

  const setFilter =
    (key: keyof DashboardFilters) => (value: string) =>
      setFilters((prev) => ({ ...prev, [key]: value }));

  const kpis = useMemo(() => computeKpis(data, filters), [data, filters]);
  const funnel = useMemo(() => computeFunnel(data, filters), [data, filters]);
  const freshness = useMemo(
    () => computeFreshness(data, filters),
    [data, filters],
  );
  const ops = useMemo(() => selectOps(data, filters), [data, filters]);
  const weekly = useMemo(
    () => computeWeeklyCompletions(data, filters),
    [data, filters],
  );
  const trends = useMemo(
    () => computeModuleTrends(data, filters),
    [data, filters],
  );

  return (
    <div className="flex flex-col gap-6">
      <FilterBar>
        <FilterSelect
          label="Date range"
          options={FILTER_OPTIONS.dateRange}
          value={filters.dateRange}
          onChange={setFilter("dateRange")}
        />
        <FilterSelect
          label="Community"
          options={FILTER_OPTIONS.community}
          value={filters.community}
          onChange={setFilter("community")}
        />
        <FilterSelect
          label="Audience"
          options={FILTER_OPTIONS.audience}
          value={filters.audience}
          onChange={setFilter("audience")}
        />
        <FilterSelect
          label="Pathway"
          options={FILTER_OPTIONS.pathway}
          value={filters.pathway}
          onChange={setFilter("pathway")}
        />
        <FilterSelect
          label="Module"
          options={FILTER_OPTIONS.module}
          value={filters.module}
          onChange={setFilter("module")}
        />
        <FilterSelect
          label="Language"
          options={FILTER_OPTIONS.language}
          value={filters.language}
          onChange={setFilter("language")}
        />
        <FilterSelect
          label="Facilitator"
          options={FILTER_OPTIONS.facilitator}
          value={filters.facilitator}
          onChange={setFilter("facilitator")}
        />
        <FilterSelect
          label="Device"
          options={FILTER_OPTIONS.device}
          value={filters.device}
          onChange={setFilter("device")}
        />
        <FilterSelect
          label="Content version"
          options={FILTER_OPTIONS.contentVersion}
          value={filters.contentVersion}
          onChange={setFilter("contentVersion")}
        />
        {isDefault(filters) ? null : (
          <Button variant="ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Reset filters
          </Button>
        )}
      </FilterBar>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <Link
            key={kpi.key}
            href={kpi.href}
            className="block rounded-xl transition-transform duration-200 hover:-translate-y-0.5"
          >
            <StatCard
              label={kpi.label}
              value={kpi.value}
              denominator={kpi.denominator}
              hint={kpi.hint}
              tone={kpi.tone}
            />
          </Link>
        ))}
      </div>

      <FreshnessCard freshness={freshness} windowLabel={windowLabel(filters)} />

      <div className="grid gap-4 lg:grid-cols-3">
        <FunnelPanel funnel={funnel} />
        <OperationalList items={ops} />
      </div>

      <TrendsPanel weekly={weekly} trends={trends} />
    </div>
  );
}
