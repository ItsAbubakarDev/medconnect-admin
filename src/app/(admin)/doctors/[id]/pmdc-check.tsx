"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui";

/**
 * The manual check before approving: the PMDC number (copy it) and a link to the PMDC online
 * register, where the admin searches the number and compares the name.
 */
export function PmdcCheck({ number, name, registerUrl }: { number: string | null; name: string | null; registerUrl: string }) {
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);
  const field = useRef<HTMLInputElement>(null);

  async function copy() {
    if (!number) return;
    try {
      await navigator.clipboard.writeText(number);
      setCopied("ok");
    } catch {
      // No clipboard access (e.g. plain HTTP): select it so Ctrl/Cmd+C works.
      field.current?.select();
      setCopied("failed");
    }
  }

  return (
    <div className="rounded-xl border-2 border-brand-200 bg-brand-50 p-4" data-testid="pmdc-check">
      <h3 className="font-semibold text-brand-900">Check PMDC register</h3>
      {number ? (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="pmdc-number" className="text-sm text-slate-700">
              PMDC number
            </label>
            <input
              ref={field}
              id="pmdc-number"
              readOnly
              value={number}
              onFocus={(e) => e.currentTarget.select()}
              size={Math.max(8, number.length + 1)}
              className="min-w-0 max-w-full rounded-lg border border-brand-200 bg-white px-3 py-1.5 font-mono text-base font-semibold text-ink"
            />
            <Button size="sm" variant="secondary" onClick={copy}>
              {copied === "ok" ? "Copied ✓" : "Copy"}
            </Button>
            <a
              href={registerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            >
              Open PMDC register <span aria-hidden>↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
          {copied === "failed" && <p className="mt-2 text-xs text-slate-600">Couldn&apos;t copy automatically: the number is selected, press Ctrl+C (⌘C on a Mac).</p>}
          <p className="mt-3 text-sm text-slate-800">
            Search the number on the PMDC register and check that the name matches
            {name ? (
              <>
                : <strong className="text-ink">{name}</strong>
              </>
            ) : null}
            .
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-slate-700">No PMDC number given yet, so there is nothing to check.</p>
      )}
    </div>
  );
}
