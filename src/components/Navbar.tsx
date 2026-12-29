"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, Search, UserCheck, Volume2, VolumeX, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { CommandPalette } from "./CommandPalette";
import { useAccessGate } from "@/context/AccessGateContext";
import { useAuth } from "@/context/AuthContext";
import { useMicroAudio } from "@/lib/microAudio";

const NAV_LINKS = [
  { href: "/skills", label: "Skill Tracks", hasCaret: true },
  { href: "/tools", label: "15 Free Tools", hasCaret: true },
  { href: "/tools/voice-interview", label: "Voice Mock", hasCaret: false },
  { href: "/tools/profile-grader", label: "Profile Grader", hasCaret: false },
  { href: "/tools/compare", label: "Compare", hasCaret: false },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { unlocked, pass, openGateModal } = useAccessGate();
  const { user, openAuthModal, logoutUser } = useAuth();
  const { enabled: audioEnabled, toggle: toggleAudio } = useMicroAudio();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY >= 80);
    };
    const raf = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onDarkHeroTop = !scrolled;
  const displayName = (user?.fullName || pass?.fullName || "").split(" ")[0];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const handleRightTabClick = () => {
    if (unlocked) {
      router.push("/book-audit");
      return;
    }
    openGateModal({
      sourceTool: "sticky-1on1-audit",
      heading: "Book Your Free 1:1 Skill Audit",
      subheading: "Schedule a free 15-minute callback and unlock all 15 tools + A4 PDF Blueprint permanently.",
      ctaLabel: "Unlock Free Access & Book 1:1 Review",
      showCallbackWindow: true,
    });
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 transition-all duration-200 no-print ${
          onDarkHeroTop
            ? "bg-gradient-to-b from-[#090D1A]/75 via-[#090D1A]/35 to-transparent border-none shadow-none"
            : "bg-white border-b border-gray-200 shadow-sm"
        }`}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 lg:gap-8">
            <Link href="/" aria-label="Find My Skills Home" className="group shrink-0">
              <BrandLogo variant={onDarkHeroTop ? "dark" : "light"} size="md" animated />
            </Link>

            <nav className="hidden md:flex items-center gap-5 lg:gap-6" aria-label="Primary">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors duration-150 ${
                    onDarkHeroTop
                      ? isActive(item.href)
                        ? "text-[#F97316]"
                        : "text-white/95 hover:text-white"
                      : isActive(item.href)
                        ? "text-[#0A36B6]"
                        : "text-[#0F172A]/85 hover:text-[#0A36B6]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hasCaret && <ChevronDown className="h-3.5 w-3.5 opacity-70" />}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={audioEnabled ? "Mute tactile interface sounds" : "Enable tactile interface sounds"}
              title={audioEnabled ? "Micro-SFX ON (click to mute)" : "Micro-SFX muted (click to enable)"}
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
                onDarkHeroTop
                  ? "border-white/25 bg-white/10 text-white/90 hover:bg-white/20"
                  : "border-slate-200 bg-[#F4F5F7] text-[#0F172A] hover:border-[#0A36B6]"
              }`}
            >
              {audioEnabled ? <Volume2 className="h-4 w-4 text-[#F97316]" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className={`hidden xl:flex h-9 w-56 items-center justify-between rounded-full border px-3.5 text-xs transition-colors duration-150 ${
                onDarkHeroTop
                  ? "border-white/25 bg-white/10 text-white/90 hover:bg-white/20"
                  : "border-slate-200 bg-[#F4F5F7] text-slate-600 hover:border-slate-400 hover:text-[#0F172A]"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5" />
                Try &ldquo;python data&rdquo;
              </span>
              <kbd
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                  onDarkHeroTop
                    ? "border-white/25 bg-black/25 text-white"
                    : "border-slate-300 bg-white text-slate-600"
                }`}
              >
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className={`xl:hidden flex h-11 w-11 items-center justify-center rounded-lg border ${
                onDarkHeroTop
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-slate-200 bg-[#F4F5F7] text-[#0F172A]"
              }`}
              aria-label="Search skills and tools"
            >
              <Search className="h-4 w-4" />
            </button>

            {(unlocked || user) && displayName ? (
              <div
                className={`hidden sm:flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  onDarkHeroTop
                    ? "border-emerald-300/45 bg-emerald-500/25 text-white"
                    : "border-emerald-200 bg-[#ECFDF5] text-[#059669]"
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>{displayName} · Free Pass</span>
                <button
                  type="button"
                  onClick={() => void logoutUser()}
                  title="Log out"
                  className="ml-0.5 opacity-80 hover:opacity-100"
                  aria-label="Log out or Reset Pass"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("signup")}
                className={`hidden sm:inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-bold transition-colors duration-150 ${
                  onDarkHeroTop
                    ? "bg-white text-[#0A36B6] hover:bg-slate-100 shadow-sm"
                    : "btn-cobalt-sheen bg-[#0A36B6] text-white hover:bg-[#1446C8] shadow-xs"
                }`}
              >
                Sign up
              </button>
            )}

            <Link
              href="/test"
              className={`hidden sm:inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-semibold border transition-colors duration-150 ${
                onDarkHeroTop
                  ? "border-white/30 bg-white/15 text-white hover:bg-white/25"
                  : "border-slate-300 bg-white text-[#0F172A] hover:border-[#0A36B6] hover:text-[#0A36B6]"
              }`}
            >
              Start Scan
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className={`md:hidden flex h-11 w-11 items-center justify-center rounded-lg border ${
                onDarkHeroTop
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-slate-200 bg-[#F4F5F7] text-[#0F172A]"
              }`}
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 py-3 space-y-1.5 shadow-lg">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="tap-target flex items-center rounded-lg px-3 text-sm font-semibold text-[#0F172A] hover:bg-[#FAF8F4]"
              >
                {item.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-1">
              {!unlocked && !user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal("signup");
                  }}
                  className="tap-target rounded-lg border border-[#0A36B6] bg-white px-3 text-sm font-bold text-[#0A36B6]"
                >
                  Sign up
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logoutUser();
                  }}
                  className="tap-target rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 text-xs font-bold text-[#059669]"
                >
                  {displayName || "Active"} · Reset
                </button>
              )}
              <Link
                href="/test"
                onClick={() => setMobileOpen(false)}
                className="tap-target flex items-center justify-center rounded-lg bg-[#0A36B6] px-3 text-sm font-semibold text-white"
              >
                Start Scan
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Persistent Desktop Right-Edge Conversion Tab (hidden on CRM route) */}
      {!pathname.startsWith("/admin-leads") && (
        <button
          type="button"
          onClick={handleRightTabClick}
          className="fixed right-0 top-[42%] -translate-y-1/2 z-40 hidden xl:flex items-center justify-center rounded-l-xl bg-[#0A36B6] hover:bg-[#1446C8] px-2.5 py-4 text-xs font-semibold text-white shadow-xl transition-colors duration-150 no-print"
          style={{ writingMode: "vertical-rl", transform: "translateY(-50%) rotate(180deg)" }}
        >
          Book a 1:1 Skill Audit
        </button>
      )}

      {/* Mobile Sticky Bottom Quick Bar */}
      <nav
        aria-label="Mobile Quick Actions"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white px-2 py-1.5 md:hidden no-print"
      >
        <div className="grid grid-cols-4 gap-1.5">
          <Link
            href="/test"
            className="tap-target flex items-center justify-center rounded-lg bg-[#0A36B6] text-xs font-semibold text-white"
          >
            Skill Scan
          </Link>
          <Link
            href="/tools"
            className="tap-target flex items-center justify-center rounded-lg border border-gray-200 bg-[#FAF8F5] text-xs font-semibold text-[#1A1D21]"
          >
            15 Tools
          </Link>
          <Link
            href="/tools/compare"
            className="tap-target flex items-center justify-center rounded-lg border border-gray-200 bg-[#FAF8F5] text-xs font-semibold text-[#1A1D21]"
          >
            Compare
          </Link>
          <button
            type="button"
            onClick={handleRightTabClick}
            className="tap-target flex items-center justify-center rounded-lg border border-[#0A36B6] bg-[#EFF6FF] text-xs font-semibold text-[#0A36B6]"
          >
            Free Audit
          </button>
        </div>
      </nav>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}
