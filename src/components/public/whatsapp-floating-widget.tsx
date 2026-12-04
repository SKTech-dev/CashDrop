"use client";

import { useState } from "react";
import { Send, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatPhoneDisplay, type PublicSiteConfig } from "@/lib/config";
import { buildWhatsAppUrl } from "@/lib/pricing";

interface WhatsAppFloatingWidgetProps {
  config: PublicSiteConfig;
}

function WhatsAppIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M16.01 3.2C8.94 3.2 3.2 8.94 3.2 16.01c0 2.26.59 4.46 1.71 6.4L3.1 29l6.77-1.78a12.76 12.76 0 0 0 6.14 1.56h.01c7.06 0 12.8-5.74 12.8-12.79 0-3.42-1.33-6.64-3.75-9.06A12.71 12.71 0 0 0 16.01 3.2Zm7.45 18.21c-.31.88-1.82 1.68-2.53 1.78-.65.1-1.48.14-2.39-.15-.55-.18-1.26-.41-2.16-.8-3.8-1.64-6.28-5.47-6.47-5.72-.19-.25-1.54-2.05-1.54-3.91 0-1.86.97-2.77 1.32-3.15.35-.38.76-.47 1.01-.47.25 0 .51.01.73.02.24.01.55-.09.86.66.31.76 1.08 2.63 1.17 2.82.1.19.16.41.03.66-.13.25-.19.41-.38.63-.19.22-.4.49-.57.66-.19.19-.39.4-.17.78.22.38.98 1.62 2.11 2.62 1.45 1.29 2.67 1.69 3.05 1.88.38.19.6.16.82-.1.22-.25.95-1.1 1.2-1.48.25-.38.51-.31.86-.19.35.13 2.24 1.06 2.62 1.25.38.19.63.28.73.44.09.16.09.91-.22 1.79Z" />
    </svg>
  );
}

export function WhatsAppFloatingWidget({
  config,
}: WhatsAppFloatingWidgetProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  if (!config.adminWhatsapp) {
    return null;
  }

  const formattedPhone = formatPhoneDisplay(config.adminWhatsapp);

  const quickTopics = [
    {
      label: "Request a loan quote",
      message: `Hi ${config.brandName}! I'm a ${config.universityName} student and I'd like to request a collateral loan quote.`,
    },
    {
      label: "Ask about a Thrift Store item",
      message: `Hi ${config.brandName}! I'm interested in an item from the ${config.universityShortName} Thrift Store.`,
    },
    {
      label: "Extend an active loan",
      message: `Hi ${config.brandName}! I'd like to request an extension for my active loan.`,
    },
  ];

  function handleSendCustom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text =
      draft.trim() ||
      `Hi ${config.brandName}! I'm a ${config.universityName} student with a question.`;
    const url = buildWhatsAppUrl(config.adminWhatsapp, text);
    window.open(url, "_blank", "noopener,noreferrer");
    setDraft("");
    setOpen(false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <Card className="w-80 max-w-[calc(100vw-2.5rem)] overflow-hidden border-slate-200 bg-white shadow-2xl">
          <CardHeader className="space-y-1.5 bg-emerald-700 px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <WhatsAppIcon className="size-5 shrink-0 text-emerald-200" />
                <CardTitle className="text-sm font-bold text-white">
                  {config.brandName} Chat
                </CardTitle>
              </div>
              <Badge className="bg-emerald-500/30 text-[10px] text-emerald-50 hover:bg-emerald-500/30">
                Online
              </Badge>
            </div>
            <p className="text-[11px] text-emerald-100">
              {config.universityShortName} Direct Support · {config.supportHours}
            </p>
          </CardHeader>

          <CardContent className="space-y-3 bg-slate-50/70 p-4">
            <div className="rounded-xl rounded-tl-none border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-xs">
              <p className="font-semibold text-slate-900">
                Hi {config.universityShortName} student!
              </p>
              <p className="mt-1">
                Pick a topic below or write a message to chat directly on
                WhatsApp (
                <span className="font-mono font-medium text-slate-900">
                  {formattedPhone}
                </span>
                ).
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              {quickTopics.map((topic) => (
                <Button
                  key={topic.label}
                  variant="outline"
                  size="sm"
                  asChild
                  className="h-auto justify-start bg-white py-2 text-left text-xs font-medium text-slate-800 hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <a
                    href={buildWhatsAppUrl(config.adminWhatsapp, topic.message)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {topic.label}
                  </a>
                </Button>
              ))}
            </div>
          </CardContent>

          <CardFooter className="border-t bg-white p-3">
            <form
              onSubmit={handleSendCustom}
              className="flex w-full items-center gap-2"
            >
              <Input
                type="text"
                placeholder="Type your message..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="h-8 text-xs"
              />
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Send on WhatsApp"
                className="shrink-0 bg-[#25D366] text-white hover:bg-[#1ebe5d]"
              >
                <Send className="size-3.5" />
              </Button>
            </form>
          </CardFooter>
        </Card>
      )}

      <Button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close WhatsApp chat" : "Open WhatsApp chat"}
        aria-expanded={open}
        className="relative size-14 rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#1ebe5d]"
      >
        {open ? (
          <X className="size-6" />
        ) : (
          <WhatsAppIcon className="size-7" />
        )}
        {!open && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 size-3.5 rounded-full border-2 border-white bg-emerald-900"
          />
        )}
      </Button>
    </div>
  );
}
