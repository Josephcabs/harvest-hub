'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import type { Listing, Profile } from '@/lib/supabase/types';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = params?.id as string;
  
  const [listing, setListing] = useState<Listing | null>(null);
  const [postedByProfile, setPostedByProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    checkUser();
    loadListing();
  }, [listingId]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
  };

  const loadListing = async () => {
    try {
      // Load listing
      const { data: listingData, error: listingError } = await supabase
        .from('listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (listingError) throw listingError;
      if (!listingData) {
        throw new Error('Listing not found');
      }

      setListing(listingData);

      // Load profile of person who posted
      if (listingData.posted_by_id) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', listingData.posted_by_id)
          .single();

        if (!profileError && profileData) {
          setPostedByProfile(profileData);
        }
      }
    } catch (error: any) {
      console.error('Error loading listing:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimListing = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }

    if (!listing || listing.status !== 'available') {
      return;
    }

    setClaiming(true);
    try {
      const { data, error } = await supabase
        .from('listings')
        .update({
          claimed_by_id: user.id,
          status: 'claimed',
          claimed_at: new Date().toISOString(),
        })
        .eq('id', listing.id)
        .eq('status', 'available')
        .select()
        .single();

      if (error) throw error;

      setListing(data);
    } catch (error: any) {
      alert('Error claiming listing: ' + error.message);
    } finally {
      setClaiming(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-[#4a7c2e] text-white';
      case 'claimed':
        return 'bg-[#d4a574] text-[#1a2e1a]';
      case 'completed':
        return 'bg-[#f5f1ed] text-[#1a2e1a] border border-[#e8dcc8]';
      default:
        return 'bg-[#f5f1ed] text-[#1a2e1a]';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'claimed':
        return 'Claimed';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-[#1a2e1a]/60">Loading listing...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <main className="flex-1">
          <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-[#1a2e1a] mb-4">Listing Not Found</h1>
              <p className="text-[#1a2e1a]/70 mb-6">The listing you're looking for doesn't exist or has been removed.</p>
              <Link
                href="/listings"
                className="inline-block rounded-lg bg-[#2d5016] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
              >
                Back to Listings
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />

      <main className="flex-1 bg-gradient-to-b from-[#f5f1ed] via-[#fefcfb] to-white min-h-screen">
        <div className="py-6 sm:py-8">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#4a7c2e] hover:text-[#2d5016] transition-colors mb-8 group"
            >
              <svg className="w-4 h-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Listings
            </Link>
          </div>
        </div>

        {/* Refined Post Layout */}
        <div className="pb-12 sm:pb-16">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="border border-[#e8dcc8] rounded-2xl overflow-hidden bg-white shadow-xl"
            >
              {/* Header - Posted By */}
              <div className="px-5 py-4 border-b border-[#e8dcc8] bg-gradient-to-r from-[#fefcfb] to-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[#4a7c2e] to-[#2d5016] flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                    {postedByProfile?.first_name?.[0] || 'C'}
                  </div>
                  <div>
                    <p className="font-semibold text-[#1a2e1a] text-sm">
                      {postedByProfile
                        ? `${postedByProfile.first_name || ''} ${postedByProfile.last_name || ''}`.trim() || 'Community Member'
                        : 'Community Member'}
                    </p>
                    <p className="text-xs text-[#1a2e1a]/50">
                      {new Date(listing.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap shadow-sm ${getStatusColor(listing.status)}`}>
                  {getStatusLabel(listing.status)}
                </span>
              </div>

              {/* Main Image - Reduced Size */}
              {listing.image_url ? (
                <div className="bg-gradient-to-b from-gray-50 to-white py-8 px-8 flex items-center justify-center">
                  <div className="max-w-md w-full aspect-square bg-white rounded-xl shadow-lg overflow-hidden border border-[#e8dcc8]">
                    <img
                      src={listing.image_url}
                      alt={listing.title}
                      className="w-full h-full object-contain p-2"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-b from-gray-50 to-white py-8 px-8 flex items-center justify-center">
                  <div className="max-w-md w-full aspect-square bg-[#f5f1ed] rounded-xl border border-[#e8dcc8] flex items-center justify-center shadow-inner">
                    <svg className="h-20 w-20 text-[#4a7c2e]/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
              )}

              {/* Content Section */}
              <div className="px-5 py-5 space-y-5 bg-white">
                {/* Title and Category */}
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#1a2e1a] mb-3 leading-tight">
                    {listing.title}
                  </h1>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-block rounded-full bg-[#f5f1ed] px-4 py-1.5 text-xs font-semibold text-[#2d5016] shadow-sm">
                      {listing.category}
                    </span>
                    {listing.quantity && (
                      <span className="text-sm text-[#1a2e1a]/70 font-medium">
                        • {listing.quantity} available
                      </span>
                    )}
                    {listing.zipcode && (
                      <span className="text-sm text-[#1a2e1a]/70 flex items-center gap-1.5 font-medium">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{listing.zipcode}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                {listing.description && (
                  <div className="pt-2">
                    <p className="text-[#1a2e1a] leading-relaxed whitespace-pre-wrap text-base">
                      {listing.description}
                    </p>
                  </div>
                )}

                {/* Pickup Instructions */}
                {listing.instructions && (
                  <div className="pt-4 border-t border-[#e8dcc8]/50">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-4 h-4 text-[#4a7c2e]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-sm font-semibold text-[#1a2e1a]/80">Pickup Instructions</p>
                    </div>
                    <p className="text-[#1a2e1a] ml-6">{listing.instructions}</p>
                  </div>
                )}

                {/* Action Button */}
                <div className="pt-4 border-t border-[#e8dcc8]/50">
                  {listing.status === 'available' && user && user.id !== listing.posted_by_id && (
                    <button
                      onClick={handleClaimListing}
                      disabled={claiming}
                      className="w-full rounded-xl bg-gradient-to-r from-[#4a7c2e] to-[#2d5016] px-6 py-3.5 text-base font-semibold text-white transition-all hover:shadow-lg hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none"
                    >
                      {claiming ? 'Claiming...' : 'Claim This Listing'}
                    </button>
                  )}

                  {listing.status === 'available' && !user && (
                    <Link
                      href="/auth"
                      className="block w-full rounded-xl bg-gradient-to-r from-[#4a7c2e] to-[#2d5016] px-6 py-3.5 text-center text-base font-semibold text-white transition-all hover:shadow-lg hover:scale-[1.02]"
                    >
                      Sign In to Claim
                    </Link>
                  )}

                  {user && user.id === listing.posted_by_id && (
                    <div className="rounded-xl border border-[#e8dcc8] bg-gradient-to-br from-[#f5f1ed] to-[#fefcfb] p-5 text-center shadow-sm">
                      <p className="text-sm text-[#1a2e1a]/70 mb-2">This is your listing</p>
                      <Link
                        href="/profile"
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#2d5016] hover:text-[#4a7c2e] transition-colors"
                      >
                        View your profile
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  )}

                  {listing.claimed_at && listing.status !== 'available' && (
                    <div className="text-center py-3">
                      <p className="text-sm text-[#1a2e1a]/60">
                        Claimed on {new Date(listing.claimed_at).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
