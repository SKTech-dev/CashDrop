"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ListChecks,
  MessageCircle,
  ReceiptText,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AcceptedItemDTO } from "@/db/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PublicSiteConfig } from "@/lib/config";
import { buildWhatsAppUrl, formatLkr } from "@/lib/pricing";

interface AcceptedItemsCatalogProps {
  items: AcceptedItemDTO[];
  config: PublicSiteConfig;
  onSelectItem: (item: AcceptedItemDTO) => void;
}

export function AcceptedItemsCatalog({
  items,
  config,
  onSelectItem,
}: AcceptedItemsCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category)));
    return ["All", ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory =
        activeCategory === "All" || item.category === activeCategory;
      if (!matchesCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, items, searchQuery]);

  const groupedByCategory = useMemo(() => {
    const map = new Map<string, AcceptedItemDTO[]>();
    for (const item of filteredItems) {
      const existing = map.get(item.category);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.category, [item]);
      }
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const customInquiryHref = config.adminWhatsapp
    ? buildWhatsAppUrl(
        config.adminWhatsapp,
        `Hi ${config.brandName}! I'm a ${config.universityName} student. Can you check my item (${
          searchQuery.trim() || "item photo & price proof attached"
        }) for a loan quote?`
      )
    : "#calculator";

  return (
    <section id="accepted-items" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <Badge variant="outline" className="gap-1.5 font-medium">
            <ListChecks className="size-3.5 text-indigo-600" />
            Accepted Items &amp; Valuation Policy
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            What You Can Pawn at {config.brandName}
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            We accept clean, working {config.universityShortName} student gear
            whose real Sri Lankan market price can be verified — starting at{" "}
            {formatLkr(config.minAssetValueLkr)} second-hand value.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit font-mono text-xs">
          Min Asset Value: {formatLkr(config.minAssetValueLkr)}
        </Badge>
      </div>

      {/* How We Verify Real Pricing Policy Callout */}
      <Card className="border-emerald-200/80 bg-emerald-50/40">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="size-4 text-emerald-700" />
            How We Verify Real Pricing (No Fixed Price List Needed)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs sm:grid-cols-3">
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200/70 bg-white/90 p-3">
            <ReceiptText className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">
                1. Provable Real Market Price
              </p>
              <p className="leading-relaxed text-slate-600">
                We value your item using your purchase bill, Daraz order history,
                or live Sri Lankan market listings —{" "}
                <span className="font-medium text-slate-800">
                  printed box MRP stickers are not used
                </span>{" "}
                as final value.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200/70 bg-white/90 p-3">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">
                2. Working Condition · Min {formatLkr(config.minAssetValueLkr)}
              </p>
              <p className="leading-relaxed text-slate-600">
                Items must be clean and fully working at handoff (with essential
                charger/cable). Verified second-hand value must be at least{" "}
                {formatLkr(config.minAssetValueLkr)} (you can also combine two
                smaller items).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200/70 bg-white/90 p-3">
            <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">
                3. Branded, Budget &amp; Copies Welcome
              </p>
              <p className="leading-relaxed text-slate-600">
                Original brands, budget brands, and working copies are all
                accepted as long as the real current resale price can be proven
                transparently before handoff.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search & Category Filter Bar */}
      <Card className="border-slate-200/90 bg-white">
        <CardContent className="space-y-4 pt-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search item type (e.g. earbuds, multiplugs, scientific calculators, power banks...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 pr-9 pl-9 text-sm"
            />
            {searchQuery && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const count =
                  cat === "All"
                    ? items.length
                    : items.filter((item) => item.category === cat).length;
                const selected = activeCategory === cat;
                return (
                  <Button
                    key={cat}
                    type="button"
                    size="xs"
                    variant={selected ? "default" : "outline"}
                    onClick={() => setActiveCategory(cat)}
                    className={
                      selected
                        ? "bg-slate-900 text-white hover:bg-slate-800"
                        : ""
                    }
                  >
                    {cat} ({count})
                  </Button>
                );
              })}
            </div>

            <span className="text-xs text-muted-foreground">
              Showing {filteredItems.length} of {items.length} item types
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Simple Category-Grouped Directory */}
      {groupedByCategory.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-white/80">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <ShieldCheck className="size-8 text-slate-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                Not listed above? You can still ask us!
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                We accept any working student item whose real market price can
                be proven and equals at least {formatLkr(config.minAssetValueLkr)}
                .
              </p>
            </div>
            {config.adminWhatsapp && (
              <Button
                asChild
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <a
                  href={customInquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="size-3.5" />
                  Ask on WhatsApp
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groupedByCategory.map(([category, categoryItems]) => (
            <Card key={category} className="border-slate-200/90 bg-white">
              <CardHeader className="flex flex-row items-center justify-between border-b bg-slate-50/60 py-3.5">
                <CardTitle className="text-sm font-bold text-slate-900">
                  {category}
                </CardTitle>
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {categoryItems.length}
                </Badge>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-4">
                {categoryItems.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectItem(item)}
                    className="h-auto gap-1.5 rounded-full border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                  >
                    {item.name}
                    <ArrowUpRight className="size-3 text-slate-400" />
                  </Button>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Bottom Other-Items Prompt */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-xs sm:flex-row sm:items-center">
        <p className="text-slate-600">
          Have another working item whose real price can be proven (bill, Daraz
          order, or live SL listing)? Send a quick photo on WhatsApp before
          meeting.
        </p>
        {config.adminWhatsapp && (
          <Button
            asChild
            size="sm"
            variant="outline"
            className="shrink-0 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          >
            <a
              href={customInquiryHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="size-3.5" />
              Check Another Item
            </a>
          </Button>
        )}
      </div>
    </section>
  );
}
