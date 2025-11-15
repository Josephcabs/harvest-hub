'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { Claim, Listing } from '@/lib/supabase/types';
import ClaimPhotoModal from '@/app/components/ClaimPhotoModal';
import { useRouter } from 'next/navigation';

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
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-black dark:text-white">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Please sign in to view your claims.
          </p>
          <button
            onClick={() => router.push('/auth')}
            className="mt-4 inline-flex rounded-full bg-black px-5 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black dark:text-zinc-50">My Claims</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Manage your claimed food items and upload verification photos
          </p>
        </div>

        {claims.length === 0 ? (
          <div className="rounded-lg bg-white dark:bg-zinc-900 p-8 text-center shadow">
            <p className="text-zinc-600 dark:text-zinc-400">
              You haven't claimed any listings yet.
            </p>
            <button
              onClick={() => router.push('/listings')}
              className="mt-4 rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              Browse Listings
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-black dark:text-zinc-50">
                      {claim.listing.title}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {claim.listing.category} {claim.listing.quantity && `• ${claim.listing.quantity}`}
                    </p>
                    {claim.listing.description && (
                      <p className="mt-2 text-zinc-700 dark:text-zinc-300">
                        {claim.listing.description}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
                      Claimed on {new Date(claim.claimed_at).toLocaleString()}
                    </p>
                    {claim.fulfilled_at && (
                      <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                        ✓ Completed on {new Date(claim.fulfilled_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {claim.image_url ? (
                      <div className="space-y-2">
                        <img
                          src={claim.image_url}
                          alt="Claim verification"
                          className="h-32 w-32 rounded-lg object-cover"
                        />
                        <button
                          onClick={() => handleUploadPhoto(claim)}
                          className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        >
                          Re-upload Photo
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleUploadPhoto(claim)}
                        className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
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
    </div>
  );
}

