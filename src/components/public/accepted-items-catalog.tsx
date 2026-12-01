"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Cpu,
  MessageCircle,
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
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PublicSiteConfig } from "@/lib/config";
import { DEFAULT_ACCEPTED_ITEM_IMAGE } from "@/lib/default-accepted-items";
import { buildWhatsAppUrl, calculatePlanA, formatLkr } from "@/lib/pricing";

interface AcceptedItemsCatalogProps {
  items: AcceptedItemDTO[];
  config: PublicSiteConfig;
  onSelectItem: (item: AcceptedItemDTO) => void;
}

const INITIAL_VISIBLE_COUNT = 6;

export function AcceptedItemsCatalog({
  items,
  config,
  onSelectItem,
}: AcceptedItemsCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [showAll, setShowAll] = useState(false);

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
        item.category.toLowerCase().includes(query) ||
        item.conditionNotes.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, items, searchQuery]);

  const isFiltering =
    searchQuery.trim().length > 0 || activeCategory !== "All";
  const visibleItems =
    isFiltering || showAll
      ? filteredItems
      : filteredItems.slice(0, INITIAL_VISIBLE_COUNT);

  const customInquiryHref = config.adminWhatsapp
    ? buildWhatsAppUrl(
        config.adminWhatsapp,
        `Hi ${config.brandName}! I'm a ${config.universityName} student. My item (${
          searchQuery.trim() || "not in price guide"
        }) isn't listed — can you give me a standard valuation?`
      )
    : "#calculator";

  return (
    <section id="accepted-items" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <Badge variant="outline" className="gap-1.5 font-medium">
            <Cpu className="size-3.5 text-indigo-600" />
            Searchable Standard Price Guide
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Accepted {config.universityShortName} Gear &amp; Valuations
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Search your item below to see its exact standard valuation. Listed
            amounts apply to clean, original, fully working units verified with
            your {config.universityName} Student ID.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit font-mono text-xs">
          Min Asset Value: {formatLkr(config.minAssetValueLkr)}
        </Badge>
      </div>

      {/* Search & Category Filter Bar */}
      <Card className="border-slate-200/90 bg-white">
        <CardContent className="space-y-4 pt-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search item (e.g. Casio, AirPods, JBL, power bank, keyboard, guitar...)"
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
              Showing {visibleItems.length} of {filteredItems.length} items
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Catalog Grid */}
      {visibleItems.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-white/80">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <ShieldCheck className="size-9 text-slate-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                No matching item found in the Price Guide
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Have another working electronic or study item worth at least{" "}
                {formatLkr(config.minAssetValueLkr)}? Send a photo on WhatsApp
                for a manual valuation.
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
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => {
              const planAPreview = calculatePlanA(
                Math.max(config.minAssetValueLkr, item.estimatedValue),
                Math.min(config.maxLoanDays, Math.max(config.minLoanDays, 7))
              );

              return (
                <Card
                  key={item.id}
                  className="flex flex-col overflow-hidden border-slate-200/90 bg-white transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl || DEFAULT_ACCEPTED_ITEM_IMAGE}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <Badge
                      variant="secondary"
                      className="absolute top-2.5 left-2.5 bg-white/95 text-[11px] font-medium text-slate-800 shadow-xs"
                    >
                      {item.category}
                    </Badge>
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="line-clamp-1 text-base font-bold text-slate-900">
                      {item.name}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-slate-600">
                      {item.conditionNotes}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="mt-auto space-y-2 pb-3">
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                      <div>
                        <span className="text-[11px] text-muted-foreground">
                          Standard Value
                        </span>
                        <p className="font-mono text-sm font-bold text-slate-900">
                          {formatLkr(item.estimatedValue)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-muted-foreground">
                          Plan A Cash
                        </span>
                        <p className="font-mono text-sm font-bold text-emerald-700">
                          {formatLkr(planAPreview.principal)}
                        </p>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="border-t bg-slate-50/60 py-2.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onSelectItem(item)}
                      className="w-full bg-slate-900 text-white hover:bg-slate-800"
                    >
                      Use in Calculator
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          {!isFiltering && filteredItems.length > INITIAL_VISIBLE_COUNT && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? "Show Fewer Items"
                  : `Show All ${filteredItems.length} Accepted Items`}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
