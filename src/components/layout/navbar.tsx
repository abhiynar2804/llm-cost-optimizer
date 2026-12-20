"use client";

import { useState } from "react";
import Link from "next/link";
import { Gauge, Menu, X } from "lucide-react";
import { APP_CONFIG, NAV_LINKS } from "@/config/app";
import { Button } from "@/components/ui/button";
import { PageContainer } from "./page-container";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card/90 backdrop-blur-sm">
      <PageContainer>
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
            aria-label={`${APP_CONFIG.name} home`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-xs">
              <Gauge className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="flex items-baseline gap-1.5">
              <span className="text-base font-semibold tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
                by {APP_CONFIG.parentBrand}
              </span>
            </span>
          </Link>

          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Button asChild size="sm">
              <Link href="/analyzer">Audit my spend</Link>
            </Button>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen ? (
          <nav
            id="mobile-nav"
            className="border-t border-border py-4 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
              <Button asChild size="sm" className="mt-1 w-full">
                <Link href="/analyzer" onClick={() => setMobileOpen(false)}>
                  Audit my spend
                </Link>
              </Button>
            </div>
          </nav>
        ) : null}
      </PageContainer>
    </header>
  );
}
