'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkUser();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-black">
      {/* Navigation */}
      <nav className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xl font-bold text-black dark:text-zinc-50">
                🌾 Harvest Hub
              </Link>
              <div className="hidden gap-6 sm:flex">
                <Link
                  href="/listings"
                  className="text-sm font-medium text-zinc-600 transition-colors hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                >
                  Listings
                </Link>
                {user && (
                  <Link
                    href="/profile"
                    className="text-sm font-medium text-zinc-600 transition-colors hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    Profile
                  </Link>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {user.email}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/auth"
                  className="rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-black dark:text-zinc-50 sm:text-6xl">
            Welcome to Harvest Hub
          </h1>
          <p className="mt-6 text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Share surplus food with your community. Reduce waste, build connections.
          </p>

          <div className="mt-10 flex items-center justify-center gap-x-6">
            {user ? (
              <>
                <Link
                  href="/listings"
                  className="rounded-md bg-black dark:bg-zinc-50 px-6 py-3 text-base font-semibold text-white dark:text-black shadow-sm transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Browse Listings
                </Link>
                <Link
                  href="/profile"
                  className="text-base font-semibold leading-6 text-zinc-900 dark:text-zinc-50"
                >
                  View Profile <span aria-hidden="true">→</span>
                </Link>
              </>
            ) : (
              <Link
                href="/auth"
                className="rounded-md bg-black dark:bg-zinc-50 px-6 py-3 text-base font-semibold text-white dark:text-black shadow-sm transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Get Started
              </Link>
            )}
          </div>

          {/* Auth Status Card */}
          <div className="mt-16">
            <div className="mx-auto max-w-2xl rounded-lg bg-white dark:bg-zinc-900 p-8 shadow-lg">
              <h2 className="text-2xl font-semibold text-black dark:text-zinc-50">
                Authentication Status
              </h2>
              <div className="mt-4 space-y-2">
                {user ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full bg-green-500"></span>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Signed in as: <span className="font-medium text-black dark:text-zinc-50">{user.email}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full bg-green-500"></span>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        User ID: <span className="font-mono text-xs text-black dark:text-zinc-50">{user.id}</span>
                      </p>
                    </div>
                    <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-500">
                      ✅ Supabase Auth is working! Your profile should be automatically created.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full bg-yellow-500"></span>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">Not signed in</p>
                    </div>
                    <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-500">
                      Click "Get Started" or "Sign In" to create an account and test the authentication flow.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
              <h3 className="text-lg font-semibold text-black dark:text-zinc-50">Share Food</h3>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Post your surplus produce, meals, or ingredients for others to claim.
              </p>
            </div>
            <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
              <h3 className="text-lg font-semibold text-black dark:text-zinc-50">Reduce Waste</h3>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Connect with neighbors to ensure food doesn't go to waste.
              </p>
            </div>
            <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
              <h3 className="text-lg font-semibold text-black dark:text-zinc-50">Build Community</h3>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Strengthen local connections through sharing and caring.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
