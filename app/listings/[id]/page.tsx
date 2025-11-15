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
  const listingId = params.id as string;
  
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

      <main className="flex-1">
        <div className="bg-gradient-to-br from-[#f5f1ed] to-white py-8 sm:py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <Link
              href="/listings"
              className="inline-flex items-center text-sm font-medium text-[#4a7c2e] hover:text-[#2d5016] transition-colors mb-6"
            >
              ← Back to Listings
            </Link>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-2"
            >
              {/* Image Section */}
              <div>
                {listing.image_url ? (
                  <div className="rounded-xl overflow-hidden border border-[#e8dcc8] shadow-lg">
                    <img
                      src={listing.image_url}
                      alt={listing.title}
                      className="w-full h-full object-cover aspect-square"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#e8dcc8] bg-[#f5f1ed] aspect-square flex items-center justify-center">
                    <svg className="h-24 w-24 text-[#4a7c2e]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Details Section */}
              <div className="space-y-6">
                <div>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <h1 className="text-3xl font-bold text-[#1a2e1a] sm:text-4xl">
                      {listing.title}
                    </h1>
                    <span className={`rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap ${getStatusColor(listing.status)}`}>
                      {getStatusLabel(listing.status)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-4">
                    <span className="inline-block rounded-full bg-[#f5f1ed] px-4 py-1.5 text-sm font-medium text-[#2d5016]">
                      {listing.category}
                    </span>
                    {listing.quantity && (
                      <span className="text-sm text-[#1a2e1a]/70">
                        Quantity: {listing.quantity}
                      </span>
                    )}
                  </div>
                </div>

                {listing.description && (
                  <div>
                    <h2 className="text-lg font-semibold text-[#1a2e1a] mb-2">Description</h2>
                    <p className="text-[#1a2e1a]/80 leading-relaxed whitespace-pre-wrap">
                      {listing.description}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-[#e8dcc8] bg-white p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1a2e1a]/70 mb-2">Location</h3>
                    {listing.zipcode && (
                      <p className="text-[#1a2e1a] flex items-center gap-2">
                        <span>📍</span>
                        <span>Zipcode: {listing.zipcode}</span>
                      </p>
                    )}
                  </div>

                  {listing.instructions && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#1a2e1a]/70 mb-2">Pickup Instructions</h3>
                      <p className="text-[#1a2e1a]">{listing.instructions}</p>
                    </div>
                  )}

                  <div>
                    <h3 className="text-sm font-semibold text-[#1a2e1a]/70 mb-2">Posted By</h3>
                    <p className="text-[#1a2e1a]">
                      {postedByProfile
                        ? `${postedByProfile.first_name || ''} ${postedByProfile.last_name || ''}`.trim() || 'Community Member'
                        : 'Community Member'}
                    </p>
                    <p className="text-xs text-[#1a2e1a]/60 mt-1">
                      Posted on {new Date(listing.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  {listing.claimed_at && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#1a2e1a]/70 mb-2">Claimed</h3>
                      <p className="text-xs text-[#1a2e1a]/60">
                        {new Date(listing.claimed_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {listing.status === 'available' && user && user.id !== listing.posted_by_id && (
                  <button
                    onClick={handleClaimListing}
                    disabled={claiming}
                    className="w-full rounded-lg bg-[#4a7c2e] px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-[#2d5016] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {claiming ? 'Claiming...' : 'Claim This Listing'}
                  </button>
                )}

                {listing.status === 'available' && !user && (
                  <Link
                    href="/auth"
                    className="block w-full rounded-lg bg-[#4a7c2e] px-6 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-[#2d5016]"
                  >
                    Sign In to Claim
                  </Link>
                )}

                {user && user.id === listing.posted_by_id && (
                  <div className="rounded-lg border border-[#e8dcc8] bg-[#f5f1ed] p-4 text-center">
                    <p className="text-sm text-[#1a2e1a]/70">This is your listing</p>
                    <Link
                      href="/profile"
                      className="mt-2 inline-block text-sm font-medium text-[#2d5016] hover:text-[#4a7c2e] transition-colors"
                    >
                      View your profile →
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
