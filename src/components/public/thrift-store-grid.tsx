"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
  Tag,
} from "lucide-react";
import type { PublicStoreItem } from "@/db/queries";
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
import type { PublicSiteConfig } from "@/lib/config";
import { buildWhatsAppUrl, formatLkr } from "@/lib/pricing";

interface ThriftStoreGridProps {
  items: PublicStoreItem[];
  config: PublicSiteConfig;
  dbConfigured: boolean;
}

export function ThriftStoreGrid({
  items,
  config,
  dbConfigured,
}: ThriftStoreGridProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState<
    Record<number, number>
  >({});

  function stepPhoto(itemId: number, total: number, delta: number) {
    setActivePhotoIndex((prev) => {
      const current = prev[itemId] ?? 0;
      const next = (current + delta + total) % total;
      return { ...prev, [itemId]: next };
    });
  }

  return (
    <section id="store" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <Badge variant="outline" className="gap-1.5 font-medium">
            <ShoppingBag className="size-3.5 text-indigo-600" />
            Verified {config.universityShortName} Thrift Drop
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {config.universityShortName} Thrift Store
          </h2>
          <p className="text-sm text-slate-600">
            Unredeemed {config.universityName} student gear inspected and priced
            below market value. Reserve directly via WhatsApp.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit font-mono text-xs">
          {items.length} {items.length === 1 ? "Item" : "Items"} Available
        </Badge>
      </div>

      {!dbConfigured ? (
        <Card className="border-dashed border-slate-300 bg-white/80">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ShoppingBag className="mb-3 size-9 text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">
              Thrift Store Inventory Connecting
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Configure <code className="font-mono">DATABASE_URL</code> and run
              Drizzle migrations to display live defaulted thrift items here.
            </p>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-slate-300 bg-white/80">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Tag className="mb-3 size-9 text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">
              All Items Currently Redeemed
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              No defaulted collateral is currently listed for resale. Check back
              soon for discounted calculators, electronics, and study gear.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const gallery =
              item.images && item.images.length > 0
                ? item.images
                : [item.imageData];
            const currentIdx = Math.min(
              activePhotoIndex[item.id] ?? 0,
              gallery.length - 1
            );
            const activeSrc = gallery[currentIdx] ?? item.imageData;

            const buyHref = buildWhatsAppUrl(
              config.adminWhatsapp,
              `Hi ${config.brandName}! I'd like to buy item ${item.loanCode} (${item.itemName}) listed on the ${config.universityShortName} Thrift Store for ${formatLkr(item.resalePrice)}. Is it still available?`
            );

            return (
              <Card
                key={item.id}
                className="flex flex-col overflow-hidden border-slate-200/90 bg-white transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeSrc}
                    alt={`${item.itemName} photo ${currentIdx + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge className="bg-slate-900/85 font-mono text-xs text-white">
                      {item.loanCode}
                    </Badge>
                    <Badge className="bg-emerald-600 text-xs text-white">
                      For Sale
                    </Badge>
                  </div>

                  {gallery.length > 1 && (
                    <>
                      <Badge
                        variant="secondary"
                        className="absolute top-3 right-3 bg-slate-900/75 font-mono text-[11px] text-white"
                      >
                        {currentIdx + 1}/{gallery.length}
                      </Badge>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="secondary"
                        aria-label="Previous photo"
                        onClick={() => stepPhoto(item.id, gallery.length, -1)}
                        className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/90 shadow-sm hover:bg-white"
                      >
                        <ChevronLeft className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="secondary"
                        aria-label="Next photo"
                        onClick={() => stepPhoto(item.id, gallery.length, 1)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/90 shadow-sm hover:bg-white"
                      >
                        <ChevronRight className="size-3.5" />
                      </Button>
                    </>
                  )}
                </div>

                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-1 text-base font-bold text-slate-900">
                    {item.itemName}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-600">
                    {item.conditionNotes}
                  </CardDescription>
                </CardHeader>

                <CardContent className="mt-auto pb-3">
                  <div className="flex items-baseline justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Thrift Price
                    </span>
                    <span className="font-mono text-lg font-bold text-emerald-700">
                      {formatLkr(item.resalePrice)}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="border-t bg-slate-50/60 py-3">
                  {config.adminWhatsapp ? (
                    <Button
                      asChild
                      className="w-full bg-slate-900 text-white hover:bg-slate-800"
                    >
                      <a
                        href={buyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-4" />
                        Buy on WhatsApp
                      </a>
                    </Button>
                  ) : (
                    <Button className="w-full" disabled>
                      <MessageCircle className="size-4" />
                      WhatsApp Not Configured
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
