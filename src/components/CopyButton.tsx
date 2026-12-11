"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/copy";

export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function onClick() {
    const ok = await copyText(text);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  return (
    <Button type="button" variant="outline" size="touch" className="bg-card" onClick={onClick} aria-label={label}>
      {state === "copied" ? (
        <Check aria-hidden strokeWidth={1.75} className="size-4" />
      ) : (
        <Copy aria-hidden strokeWidth={1.75} className="size-4" />
      )}
      <span role="status">{state === "copied" ? "Copied" : state === "failed" ? "Select the text to copy" : "Copy"}</span>
    </Button>
  );
}
