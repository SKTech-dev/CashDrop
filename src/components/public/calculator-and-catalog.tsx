"use client";

import { useState } from "react";
import type { AcceptedItemDTO } from "@/db/queries";
import type { PublicSiteConfig } from "@/lib/config";
import { AcceptedItemsCatalog } from "./accepted-items-catalog";
import {
  LoanCalculator,
  type CalculatorPresetSelection,
} from "./loan-calculator";

interface CalculatorAndCatalogProps {
  config: PublicSiteConfig;
  acceptedItems: AcceptedItemDTO[];
}

export function CalculatorAndCatalog({
  config,
  acceptedItems,
}: CalculatorAndCatalogProps) {
  const [selectedPreset, setSelectedPreset] =
    useState<CalculatorPresetSelection | null>(null);

  function handleSelectItem(item: AcceptedItemDTO) {
    setSelectedPreset({
      name: item.name,
      value: item.estimatedValue,
      nonce: Date.now(),
    });
    const el = document.getElementById("calculator");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <>
      <LoanCalculator
        config={config}
        selectedPreset={selectedPreset}
        onClearPreset={() => setSelectedPreset(null)}
      />

      <AcceptedItemsCatalog
        items={acceptedItems}
        config={config}
        onSelectItem={handleSelectItem}
      />
    </>
  );
}
