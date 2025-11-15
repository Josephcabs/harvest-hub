'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <header className="border-b border-[#e8dcc8] bg-[#fefcfb] sticky top-0 z-50 backdrop-blur-sm bg-opacity-95">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-xl sm:text-2xl font-bold text-[#2d5016] transition-colors group-hover:text-[#4a7c2e]">
              🌾 Harvest Hub
            </span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden gap-8 sm:flex items-center">
            <Link
              href="/listings"
              className="text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
            >
              Listings
            </Link>
            <Link
              href="/#how-it-works"
              className="text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
            >
              How it works
            </Link>
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
                >
                  Profile
                </Link>
                <button
                  onClick={handleSignOut}
                  className="rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                className="rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden p-2 text-[#1a2e1a]"
            aria-label="Toggle menu"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#e8dcc8] py-4 space-y-3">
            <Link
              href="/listings"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
            >
              Listings
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
            >
              How it works
            </Link>
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-medium text-[#1a2e1a] transition-colors hover:text-[#4a7c2e]"
                >
                  Profile
                </Link>
                <button
                  onClick={() => {
                    handleSignOut();
                    setMobileMenuOpen(false);
                  }}
                  className="block w-full text-left rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-center rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
              >
                Sign In
              </Link>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
