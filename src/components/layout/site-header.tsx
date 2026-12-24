'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoIcon } from '@/components/icons';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { FestiveGarland, FestiveHat, FestiveSky } from '@/components/layout/festive/festive';

const navLinks = [
  { href: '/', label: 'Accueil' },
  { href: '/projets', label: 'Projets' },
  { href: '/blog', label: 'Blog' },
  { href: '/reflexions', label: 'Réflexions' },
  { href: '/about', label: 'À propos' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [hasScrolled, setHasScrolled] = useState(false);
  // Phone menu panel (hidden on sm and up). Only state local to SiteHeader;
  // route changes and the Escape key close it, so the rest of the app never
  // needs to know it exists.
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setHasScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close on route change (covers link clicks AND back/forward nav).
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close on Escape while the panel is open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-50 w-full transition-all duration-300',
          hasScrolled
            ? 'border-b border-border/40 bg-background/80 backdrop-blur-lg'
            : 'border-b border-transparent'
        )}
      >
        <div className="container flex h-14 max-w-screen-2xl items-center px-4 sm:px-6">
          <Link href="/" className="mr-3 sm:mr-6 flex items-center space-x-2">
            <span className="logo-anim relative">
              <LogoIcon width={28} height={28} />
              <FestiveHat />
            </span>
            {/* Wordmark is visible at every breakpoint now that the phone menu
                replaces the inline nav links below sm. */}
            <span className="font-bold inline-block">The Day Info</span>
          </Link>

          {/* Desktop/tablet nav: sm and up — unchanged layout and styling. */}
          <nav className="hidden sm:flex flex-1 items-center justify-end gap-6 text-sm">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'transition-colors',
                  pathname === link.href
                    ? 'text-primary font-semibold'
                    : 'text-foreground/60 hover:text-primary'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Phone menu trigger: single 44x44 touch target on the right. */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            aria-controls="phone-menu-panel"
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-md text-foreground/80 hover:text-primary sm:hidden"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        <FestiveGarland />

        {/* Phone menu panel: slides under the header, one link per row.
            Full width, 56 px rows, ~19 px label text, primary color for the
            current page. Only rendered when open — no hidden DOM in Lighthouse. */}
        {menuOpen && (
          <div
            id="phone-menu-panel"
            className="sm:hidden border-t border-border/40 bg-background/95 backdrop-blur-lg"
          >
            <nav className="container flex flex-col divide-y divide-border/40 px-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'flex h-14 items-center text-[19px] transition-colors',
                    pathname === link.href
                      ? 'text-primary font-semibold'
                      : 'text-foreground hover:text-primary'
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>
      <FestiveSky />
    </>
  );
}
