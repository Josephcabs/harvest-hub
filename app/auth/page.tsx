'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [zipcode, setZipcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        router.push('/listings');
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setCheckingAuth(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: firstName,
              last_name: lastName,
              zipcode: zipcode,
            },
          },
        });

        if (error) throw error;

        if (data.user) {
          if (data.session) {
            setMessage('Account created! You are signed in.');
          } else {
            setMessage('Account created! Please check your email to verify your account before signing in.');
          }
          setTimeout(() => {
            setIsSignUp(false);
            setEmail('');
            setPassword('');
            setFirstName('');
            setLastName('');
            setZipcode('');
          }, 2000);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push('/');
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

  // Show loading state while checking authentication
  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f5f1ed] via-[#fefcfb] to-[#f5f1ed]">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-[#2d5016] border-r-transparent"></div>
          <p className="mt-4 text-[#1a2e1a]/70">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f5f1ed] via-[#fefcfb] to-[#f5f1ed] px-4 py-12">
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute left-1/4 top-1/4 h-64 w-64 rounded-full bg-[#d4a574] blur-3xl"></div>
        <div className="absolute right-1/4 bottom-1/4 h-64 w-64 rounded-full bg-[#4a7c2e] blur-3xl"></div>
      </div>

      <motion.div
        initial="initial"
        animate="animate"
        variants={fadeInUp}
        className="relative w-full max-w-md"
      >
        {/* Logo/Brand Section */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <motion.h1 
              className="text-3xl font-bold text-[#2d5016] hover:text-[#4a7c2e] transition-colors"
              whileHover={{ scale: 1.02 }}
            >
              Harvest Hub
            </motion.h1>
          </Link>
        </div>

        <div className="rounded-2xl border border-[#e8dcc8] bg-white/80 backdrop-blur-sm p-8 shadow-xl">
          <div className="mb-6">
            <h2 className="text-center text-3xl font-bold text-[#1a2e1a]">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h2>
            <p className="mt-2 text-center text-sm text-[#1a2e1a]/70">
              {isSignUp
                ? 'Join your community in reducing food waste'
                : 'Sign in to continue sharing and connecting'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            {isSignUp && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-[#1a2e1a] mb-1.5">
                      First Name
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full rounded-lg border border-[#e8dcc8] bg-[#fefcfb] px-4 py-2.5 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 transition-all"
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-[#1a2e1a] mb-1.5">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full rounded-lg border border-[#e8dcc8] bg-[#fefcfb] px-4 py-2.5 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 transition-all"
                      placeholder="Doe"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="zipcode" className="block text-sm font-medium text-[#1a2e1a] mb-1.5">
                    Zipcode
                  </label>
                  <input
                    id="zipcode"
                    type="text"
                    value={zipcode}
                    onChange={(e) => setZipcode(e.target.value)}
                    className="w-full rounded-lg border border-[#e8dcc8] bg-[#fefcfb] px-4 py-2.5 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 transition-all"
                    placeholder="12345"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#1a2e1a] mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#e8dcc8] bg-[#fefcfb] px-4 py-2.5 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 transition-all"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#1a2e1a] mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#e8dcc8] bg-[#fefcfb] px-4 py-2.5 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 transition-all"
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg bg-red-50 border border-red-200 p-3"
              >
                <p className="text-sm text-red-800">{error}</p>
              </motion.div>
            )}

            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg bg-green-50 border border-green-200 p-3"
              >
                <p className="text-sm text-green-800">{message}</p>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#2d5016] px-4 py-3 text-base font-semibold text-white shadow-lg transition-all hover:bg-[#4a7c2e] hover:shadow-xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? 'Loading...' : isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError(null);
                setMessage(null);
              }}
              className="text-sm text-[#1a2e1a]/70 hover:text-[#2d5016] font-medium transition-colors"
            >
              {isSignUp
                ? 'Already have an account? Sign in'
                : "Don't have an account? Sign up"}
            </button>
          </div>

          {/* Additional info for sign up */}
          {isSignUp && (
            <div className="mt-6 pt-6 border-t border-[#e8dcc8]">
              <p className="text-xs text-center text-[#1a2e1a]/60">
                By creating an account, you agree to help build a sustainable food-sharing community in your neighborhood.
              </p>
            </div>
          )}
        </div>

        {/* Back to home link */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm text-[#1a2e1a]/70 hover:text-[#2d5016] transition-colors inline-flex items-center gap-1"
          >
            ← Back to home
          </Link>
        </div>
      </motion.div>
    </div>
  );
}