'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { supabase } from '@/lib/supabase/client';

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [liveListingsCount, setLiveListingsCount] = useState(0);

  useEffect(() => {
    checkUser();
    loadLiveListings();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    } catch (error) {
      console.error('Error checking user:', error);
    }
  };

  const loadLiveListings = async () => {
    try {
      const { count, error } = await supabase
        .from('listings')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'available');
      
      if (!error && count !== null) {
        setLiveListingsCount(count);
      }
    } catch (error) {
      console.error('Error loading listings count:', error);
    }
  };

  const fadeInUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };

  const staggerChildren = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#f5f1ed] via-[#fefcfb] to-[#f5f1ed] pt-16 pb-24 sm:pt-24 sm:pb-32">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute left-1/4 top-1/4 h-64 w-64 rounded-full bg-[#d4a574] blur-3xl"></div>
            <div className="absolute right-1/4 bottom-1/4 h-64 w-64 rounded-full bg-[#4a7c2e] blur-3xl"></div>
          </div>
          
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="initial"
              animate="animate"
              variants={staggerChildren}
              className="text-center"
            >
              <motion.h1
                variants={fadeInUp}
                className="text-5xl font-bold tracking-tight text-[#1a2e1a] sm:text-6xl lg:text-7xl"
              >
                Connect Surplus Food with
                <span className="block text-[#2d5016] mt-2">Your Neighbors</span>
              </motion.h1>
              
              <motion.p
                variants={fadeInUp}
                className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-[#1a2e1a]/80 sm:text-xl"
              >
                Harvest Hub is a community-based web application that connects residents with surplus food (produce or prepared meals) to neighbors, volunteers, and local pantries in real time, drastically reducing food waste and addressing local food insecurity.
              </motion.p>

              <motion.div
                variants={fadeInUp}
                className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
              >
                <Link
                  href="/auth"
                  className="rounded-lg bg-[#2d5016] px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:bg-[#4a7c2e] hover:shadow-xl hover:scale-105"
                >
                  Get Started
                </Link>
                <Link
                  href="/listings"
                  className="rounded-lg border-2 border-[#2d5016] px-8 py-4 text-base font-semibold text-[#2d5016] transition-all hover:bg-[#2d5016] hover:text-white hover:scale-105"
                >
                  Browse Local Listings
                </Link>
              </motion.div>

              {/* Live Listings Preview Card */}
              <motion.div
                variants={fadeInUp}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="mt-12 inline-block"
              >
                <div className="rounded-xl border border-[#e8dcc8] bg-white/80 backdrop-blur-sm p-6 shadow-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex h-3 w-3">
                      <span className="absolute h-3 w-3 animate-ping rounded-full bg-[#4a7c2e] opacity-75"></span>
                      <span className="relative h-3 w-3 rounded-full bg-[#4a7c2e]"></span>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-[#1a2e1a]/70">Live listings</p>
                      <p className="text-2xl font-bold text-[#2d5016]">{liveListingsCount}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Problem / Solution Section */}
        <section className="bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16 items-center">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
              >
                <h2 className="text-3xl font-bold tracking-tight text-[#1a2e1a] sm:text-4xl">
                  The Problem
                </h2>
                <p className="mt-6 text-lg leading-8 text-[#1a2e1a]/80">
                  Globally, one third of all food produced is wasted, while millions remain food insecure. We're solving a coordination and accessibility problem, not a supply problem.
                </p>
                <p className="mt-4 text-lg leading-8 text-[#1a2e1a]/80">
                  The challenge isn't a lack of food—it's connecting those who have surplus with those who need it, quickly and efficiently, right in our neighborhoods.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="grid grid-cols-1 gap-6"
              >
                <div className="rounded-xl border border-[#e8dcc8] bg-[#f5f1ed] p-6 transition-all hover:shadow-lg hover:border-[#d4a574]">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2d5016] text-white">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#1a2e1a]">Residents</h3>
                      <p className="mt-2 text-sm text-[#1a2e1a]/70">
                        Share your surplus produce, prepared meals, or pantry items with neighbors in need
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="rounded-xl border border-[#e8dcc8] bg-[#f5f1ed] p-6 transition-all hover:shadow-lg hover:border-[#d4a574]">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#d4a574] text-white">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#1a2e1a]">Volunteers</h3>
                      <p className="mt-2 text-sm text-[#1a2e1a]/70">
                        Help coordinate food sharing, delivery, and connect neighbors in your community
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="rounded-xl border border-[#e8dcc8] bg-[#f5f1ed] p-6 transition-all hover:shadow-lg hover:border-[#d4a574]">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4a7c2e] text-white">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#1a2e1a]">Local Pantries</h3>
                      <p className="mt-2 text-sm text-[#1a2e1a]/70">
                        Receive regular donations and streamline your food distribution operations
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="bg-gradient-to-b from-[#f5f1ed] to-white py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h2 className="text-3xl font-bold tracking-tight text-[#1a2e1a] sm:text-4xl">
                How It Works
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-[#1a2e1a]/80">
                Three simple steps to transform food waste into community connection
              </p>
            </motion.div>

            <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3">
              {[
              {
                number: '1',
                title: 'Post Surplus Food',
                description: 'Share your extra produce, prepared meals, or pantry items. Add details like location, quantity, and pickup instructions.',
                icon: null
              },
              {
                number: '2',
                title: 'Claim Safely Nearby',
                description: 'Browse real-time listings in your area. Connect with neighbors, volunteers, or local pantries to coordinate pickup.',
                icon: null
              },
              {
                number: '3',
                title: 'Support Local Pantries',
                description: 'Direct donations flow to community pantries, ensuring food reaches those who need it most.',
                icon: null
              }
              ].map((step, index) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="relative rounded-xl border border-[#e8dcc8] bg-white p-8 shadow-sm transition-all hover:shadow-lg"
                >
                  <div className="absolute -top-4 -left-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#2d5016] text-2xl font-bold text-white shadow-lg">
                    {step.number}
                  </div>
                  <h3 className="text-xl font-semibold text-[#1a2e1a] mb-3">
                    {step.title}
                  </h3>
                  <p className="text-[#1a2e1a]/70">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Impact / Vision Section */}
        <section className="bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h2 className="text-3xl font-bold tracking-tight text-[#1a2e1a] sm:text-4xl">
                Our Vision
              </h2>
              <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-[#1a2e1a]/80">
                To create hyper-local, self-sustaining circular food economies that ensure every resident has access to quality food, leveraging technology for transparency and dignity.
              </p>
            </motion.div>

            {/* Stats Row */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3"
            >
              {[
                { label: 'Food Saved', value: '12.5K', unit: 'lbs' },
                { label: 'Meals Shared', value: '8.2K', unit: 'meals' },
                { label: 'Neighborhoods Connected', value: '42', unit: 'communities' }
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="text-center"
                >
                  <div className="text-4xl font-bold text-[#2d5016] sm:text-5xl">
                    {stat.value}
                  </div>
                  <div className="mt-2 text-sm text-[#1a2e1a]/60">{stat.unit}</div>
                  <div className="mt-1 text-base font-medium text-[#1a2e1a]">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Call to Action Footer Section */}
        <section className="bg-gradient-to-br from-[#2d5016] to-[#1a2e1a] py-20 sm:py-28">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Start Your Local Food Hub Today
              </h2>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-white/90">
                Join neighbors who are building self-sustaining circular food economies. Every share matters. Every connection strengthens our community.
              </p>
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-white/80">
                Built with dignity, transparency, and community at the heart.
              </p>
              <div className="mt-10">
                <Link
                  href="/auth"
                  className="inline-block rounded-lg bg-[#d4a574] px-8 py-4 text-base font-semibold text-[#1a2e1a] shadow-lg transition-all hover:bg-[#e8c99f] hover:shadow-xl hover:scale-105"
                >
                  Get Started
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}