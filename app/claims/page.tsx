'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { Claim, Listing } from '@/lib/supabase/types';
import ClaimPhotoModal from '@/app/components/ClaimPhotoModal';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

interface ClaimWithListing extends Claim {
  listing: Listing;
}

export default function ClaimsPage() {
  const [claims, setClaims] = useState<ClaimWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showClaimPhotoModal, setShowClaimPhotoModal] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<ClaimWithListing | null>(null);
  const router = useRouter();

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadClaims();
    }
  }, [user]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (!user) {
      setLoading(false);
    }
  };

  const loadClaims = async () => {
    if (!user) return;

    try {
      const { data: claimsData, error: claimsError } = await supabase
        .from('claims')
        .select('*')
        .eq('claimer_id', user.id)
        .order('claimed_at', { ascending: false });

      if (claimsError) throw claimsError;

      if (!claimsData || claimsData.length === 0) {
        setClaims([]);
        setLoading(false);
        return;
      }

      // Fetch listings for each claim
      const listingIds = claimsData.map(c => c.listing_id);
      const { data: listingsData, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .in('id', listingIds);

      if (listingsError) throw listingsError;

      const listingMap = new Map(listingsData?.map(l => [l.id, l]) || []);
      const claimsWithListings: ClaimWithListing[] = claimsData
        .map(claim => ({
          ...claim,
          listing: listingMap.get(claim.listing_id)!,
        }))
        .filter(c => c.listing) as ClaimWithListing[];

      setClaims(claimsWithListings);
    } catch (error: any) {
      console.error('Error loading claims:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = (claim: ClaimWithListing) => {
    setSelectedClaim(claim);
    setShowClaimPhotoModal(true);
  };

  const handlePhotoSuccess = () => {
    setShowClaimPhotoModal(false);
    setSelectedClaim(null);
    loadClaims();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-[#1a2e1a]/60">Loading...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="rounded-xl border border-[#e8dcc8] bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-semibold text-[#1a2e1a]">
              Sign in required
            </h1>
            <p className="mt-2 text-sm text-[#1a2e1a]/70">
              Please sign in to view your claims.
            </p>
            <button
              onClick={() => router.push('/auth')}
              className="mt-4 inline-flex rounded-lg bg-[#2d5016] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a7c2e]"
            >
              Sign In
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />

      <main className="flex-1">
        <div className="bg-gradient-to-br from-[#f5f1ed] to-white py-12 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[#1a2e1a] sm:text-4xl">My Claims</h1>
              <p className="mt-2 text-[#1a2e1a]/70">
                Manage your claimed food items and upload verification photos
              </p>
            </div>

            {claims.length === 0 ? (
              <div className="rounded-xl border border-[#e8dcc8] bg-white p-12 text-center shadow-sm">
                <p className="text-lg text-[#1a2e1a]/60 mb-2">
                  You haven't claimed any listings yet.
                </p>
                <p className="text-sm text-[#1a2e1a]/50 mb-4">
                  Browse available listings and claim items to get started.
                </p>
                <button
                  onClick={() => router.push('/listings')}
                  className="inline-block rounded-lg bg-[#2d5016] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                >
                  Browse Listings
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {claims.map((claim) => (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <h3 className="text-xl font-semibold text-[#1a2e1a]">
                            {claim.listing.title}
                          </h3>
                          {claim.fulfilled_at && (
                            <span className="rounded-full bg-[#4a7c2e] px-3 py-1 text-xs font-medium text-white whitespace-nowrap">
                              Completed
                            </span>
                          )}
                        </div>
                        <div className="mb-3">
                          <span className="inline-block rounded-full bg-[#f5f1ed] px-3 py-1 text-xs font-medium text-[#2d5016]">
                            {claim.listing.category}
                          </span>
                          {claim.listing.quantity && (
                            <span className="ml-2 text-sm text-[#1a2e1a]/70">
                              • Quantity: {claim.listing.quantity}
                            </span>
                          )}
                        </div>
                        {claim.listing.description && (
                          <p className="mt-2 text-sm text-[#1a2e1a]/70">
                            {claim.listing.description}
                          </p>
                        )}
                        <div className="mt-4 space-y-1 text-xs text-[#1a2e1a]/60">
                          <p>
                            Claimed on {new Date(claim.claimed_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                          {claim.fulfilled_at && (
                            <p className="text-[#4a7c2e] font-medium">
                              ✓ Completed on {new Date(claim.fulfilled_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-3 md:min-w-[200px]">
                        {claim.image_url ? (
                          <div className="space-y-3">
                            <div className="rounded-lg overflow-hidden border border-[#e8dcc8]">
                              <img
                                src={claim.image_url}
                                alt="Claim verification"
                                className="w-full h-48 object-cover"
                              />
                            </div>
                            <button
                              onClick={() => handleUploadPhoto(claim)}
                              className="w-full rounded-lg border border-[#2d5016] bg-white px-4 py-2 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white"
                            >
                              Re-upload Photo
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleUploadPhoto(claim)}
                            className="rounded-lg bg-[#4a7c2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2d5016]"
                          >
                            📷 Upload Verification Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Claim Photo Upload Modal */}
      {showClaimPhotoModal && selectedClaim && (
        <ClaimPhotoModal
          claim={selectedClaim}
          listing={selectedClaim.listing}
          onClose={() => {
            setShowClaimPhotoModal(false);
            setSelectedClaim(null);
          }}
          onSuccess={handlePhotoSuccess}
        />
      )}

      <Footer />
    </div>
  );
}

