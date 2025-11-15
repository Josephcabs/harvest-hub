'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { Listing, Claim } from '@/lib/supabase/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ClaimPhotoModal from '@/app/components/ClaimPhotoModal';
import ClaimNotificationModal from '@/app/components/ClaimNotificationModal';
import { getSocket } from '@/lib/socket';

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    quantity: '',
    category: '',
    description: '',
    zipcode: '',
    instructions: '',
  });
  const [showClaimPhotoModal, setShowClaimPhotoModal] = useState(false);
  const [currentClaim, setCurrentClaim] = useState<Claim | null>(null);
  const [currentClaimListing, setCurrentClaimListing] = useState<Listing | null>(null);
  const [showClaimNotification, setShowClaimNotification] = useState(false);
  const [notificationClaim, setNotificationClaim] = useState<Claim | null>(null);
  const [notificationListing, setNotificationListing] = useState<Listing | null>(null);
  const [myListingsClaims, setMyListingsClaims] = useState<Map<string, Claim>>(new Map());
  const [showMyClaims, setShowMyClaims] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkUser();
    loadListings();
  }, []);

  useEffect(() => {
    if (user) {
      loadMyListingsClaims();
    }
  }, [user, listings]);

  useEffect(() => {
    if (!user) return;

    // Set up Socket.IO for real-time claim notifications
    const socket = getSocket();
    
    // Join user's room for notifications
    socket.emit('join', user.id);
    
    socket.on('claim_created', async (data: { claimId: string; listingId: string }) => {
      // Check if this is for one of the user's listings
      const listing = listings.find(l => l.id === data.listingId && l.posted_by_id === user.id);
      if (listing) {
        // Fetch the claim details
        const { data: claim } = await supabase
          .from('claims')
          .select('*')
          .eq('id', data.claimId)
          .single();
        
        if (claim) {
          setNotificationClaim(claim);
          setNotificationListing(listing);
          setShowClaimNotification(true);
        }
      }
    });

    // Also listen to Supabase realtime for claims
    const channel = supabase
      .channel('claims-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'claims',
        },
        async (payload) => {
          const newClaim = payload.new as Claim;
          // Check if this claim is for one of the user's listings
          const listing = listings.find(
            l => l.id === newClaim.listing_id && l.posted_by_id === user.id
          );
          if (listing) {
            setNotificationClaim(newClaim);
            setNotificationListing(listing);
            setShowClaimNotification(true);
          }
        }
      )
      .subscribe();

    return () => {
      socket.off('claim_created');
      supabase.removeChannel(channel);
    };
  }, [user, listings]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
  };

  const loadListings = async () => {
    try {
      const response = await fetch('/api/listings');
      const { listings } = await response.json();
      setListings(listings);
    } catch (error: any) {
      console.error('Error loading listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyListingsClaims = async () => {
    if (!user) return;

    try {
      // Get all listings owned by the user
      const myListingIds = listings
        .filter(l => l.posted_by_id === user.id)
        .map(l => l.id);

      if (myListingIds.length === 0) {
        setMyListingsClaims(new Map());
        return;
      }

      // Get claims for those listings
      const { data: claimsData, error } = await supabase
        .from('claims')
        .select('*')
        .in('listing_id', myListingIds)
        .is('fulfilled_at', null); // Only get unfulfilled claims

      if (error) throw error;

      const claimsMap = new Map<string, Claim>();
      claimsData?.forEach(claim => {
        claimsMap.set(claim.listing_id, claim);
      });

      setMyListingsClaims(claimsMap);
    } catch (error: any) {
      console.error('Error loading claims:', error);
    }
  };

  const handleCompleteClaim = async (claimId: string, listingId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('claims')
        .update({ fulfilled_at: new Date().toISOString() })
        .eq('id', claimId);

      if (error) throw error;

      // Reload listings and claims
      await loadListings();
      await loadMyListingsClaims();
      
      alert('Claim marked as completed!');
    } catch (error: any) {
      console.error('Error completing claim:', error);
      alert('Error completing claim: ' + error.message);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('listings')
        .insert({
          posted_by_id: user.id,
          title: formData.title,
          quantity: formData.quantity ? parseInt(formData.quantity) : null,
          category: formData.category,
          description: formData.description || null,
          zipcode: formData.zipcode || null,
          instructions: formData.instructions || null,
          status: 'available',
        })
        .select()
        .single();

      if (error) throw error;

      setListings([data, ...listings]);
      setFormData({
        title: '',
        quantity: '',
        category: '',
        description: '',
        zipcode: '',
        instructions: '',
      });
      setShowCreateForm(false);
    } catch (error: any) {
      alert('Error creating listing: ' + error.message);
    }
  };

  const handleClaimListing = async (listingId: string) => {
    if (!user) {
      alert('Please sign in to claim a listing');
      return;
    }

    try {
      const { data: newClaim, error: claimError } = await supabase
        .from('claims')
        .insert({
          listing_id: listingId,
          claimer_id: user.id,
          claimed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (claimError) throw claimError;

      // Notify owner via Socket.IO
      const listing = listings.find(l => l.id === listingId);
      if (listing) {
        const socket = getSocket();
        socket.emit('claim_created', {
          claimId: newClaim.id,
          listingId: listingId,
          ownerId: listing.posted_by_id,
        });
      }

      const { data: updatedListing, error: listingError } = await supabase
        .from('listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (listingError) throw listingError;

      setListings(listings.map(l => l.id === listingId ? updatedListing : l));
      
      // Show photo upload modal for the claimer
      setCurrentClaim(newClaim);
      setCurrentClaimListing(updatedListing);
      setShowClaimPhotoModal(true);
    } catch (error: any) {
      alert('Error creating claim: ' + error.message);
    }
  };

  const handleClaimPhotoSuccess = (imageUrl: string, aiResult: any) => {
    // Photo uploaded successfully, modal will close
    setShowClaimPhotoModal(false);
    setCurrentClaim(null);
    setCurrentClaimListing(null);
    // Reload listings to show updated status
    loadListings();
  };

  const handleClaimNotificationClose = () => {
    setShowClaimNotification(false);
    setNotificationClaim(null);
    setNotificationListing(null);
    // Reload listings to show updated status
    loadListings();
  };

  const handleClaimNotificationChat = () => {
    if (notificationClaim && notificationListing) {
      handleStartChat(notificationClaim.claimer_id, notificationListing);
      handleClaimNotificationClose();
    }
  };

  const handleClaimNotificationComplete = async () => {
    if (notificationClaim && notificationListing) {
      await handleCompleteClaim(notificationClaim.id, notificationListing.id);
      handleClaimNotificationClose();
    }
  };

  const handleStartChat = (partnerId: string | null, listing: Listing) => {
    if (!user) {
      alert('Please sign in to chat about listings');
      return;
    }

    if (!partnerId) {
      alert('No conversation partner is available for this listing yet.');
      return;
    }

    const params = new URLSearchParams({
      partnerId,
      listingId: listing.id,
      listingTitle: listing.title,
    });

    router.push(`/messages?${params.toString()}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-200';
      case 'claimed':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200';
      case 'completed':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-200';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-zinc-600 dark:text-zinc-400">Loading listings...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Food Listings</h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Browse available food items or create your own listing
            </p>
          </div>
          <div className="flex gap-2">
            {user && (
              <>
                <button
                  onClick={() => router.push('/claims')}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  My Claims
                </button>
                <button
                  onClick={() => setShowMyClaims(!showMyClaims)}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {showMyClaims ? 'Hide' : 'Show'} My Claims ({myListingsClaims.size})
                </button>
                <button
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
                >
                  {showCreateForm ? 'Cancel' : '+ New Listing'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* My Listings Claims Section */}
        {showMyClaims && user && myListingsClaims.size > 0 && (
          <div className="mb-8 rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="mb-4 text-xl font-semibold text-black dark:text-zinc-50">
              Claims on My Listings
            </h2>
            <div className="space-y-4">
              {Array.from(myListingsClaims.entries()).map(([listingId, claim]) => {
                const listing = listings.find(l => l.id === listingId);
                if (!listing) return null;

                return (
                  <div
                    key={claim.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 p-4"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-black dark:text-zinc-50">
                          {listing.title}
                        </h3>
                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                          Claimed on {new Date(claim.claimed_at).toLocaleString()}
                        </p>
                        {claim.image_url ? (
                          <div className="mt-3">
                            <p className="mb-2 text-sm font-medium text-black dark:text-zinc-50">
                              Verification Photo:
                            </p>
                            <img
                              src={claim.image_url}
                              alt="Claim verification"
                              className="h-48 w-full rounded-lg object-cover"
                            />
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-yellow-600 dark:text-yellow-400">
                            ⏳ Waiting for claimer to upload verification photo...
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleStartChat(claim.claimer_id, listing)}
                          className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
                        >
                          💬 Chat with Claimer
                        </button>
                        {claim.image_url && (
                          <button
                            onClick={() => handleCompleteClaim(claim.id, listingId)}
                            className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
                          >
                            ✓ Mark as Completed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {showCreateForm && user && (
          <form onSubmit={handleCreateListing} className="mb-8 rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="mb-4 text-xl font-semibold text-black dark:text-zinc-50">Create New Listing</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                  placeholder="Fresh tomatoes from garden"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Quantity</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                    placeholder="10"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Category *</label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                    placeholder="produce"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                  rows={3}
                  placeholder="Fresh, organic tomatoes..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Zipcode</label>
                  <input
                    type="text"
                    value={formData.zipcode}
                    onChange={(e) => setFormData({ ...formData, zipcode: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                    placeholder="12345"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Instructions</label>
                  <input
                    type="text"
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50"
                    placeholder="Pickup only"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
              >
                Create Listing
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {listings.length === 0 ? (
            <div className="rounded-lg bg-white dark:bg-zinc-900 p-8 text-center shadow">
              <p className="text-zinc-600 dark:text-zinc-400">No listings yet. Be the first to create one!</p>
            </div>
          ) : (
            listings.map((listing) => (
              <div
                key={listing.id}
                className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-semibold text-black dark:text-zinc-50">
                        {listing.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(listing.status)}`}
                      >
                        {listing.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      {listing.category} {listing.quantity && `• ${listing.quantity}`}
                    </p>
                    {listing.description && (
                      <p className="mt-2 text-zinc-700 dark:text-zinc-300">{listing.description}</p>
                    )}
                    {listing.zipcode && (
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-500">
                        📍 {listing.zipcode}
                      </p>
                    )}
                    {listing.instructions && (
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-500">
                        ℹ️ {listing.instructions}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
                      Posted {new Date(listing.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 md:items-end">
                    {user && user.id !== listing.posted_by_id && (
                      <button
                        onClick={() => handleStartChat(listing.posted_by_id, listing)}
                        className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-black transition hover:border-zinc-300 dark:border-zinc-700 dark:bg-transparent dark:text-white"
                      >
                        Chat with poster
                      </button>
                    )}
                    {user && user.id === listing.posted_by_id && listing.claimed_by_id && (
                      <button
                        onClick={() => handleStartChat(listing.claimed_by_id, listing)}
                        className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-black transition hover:border-zinc-300 dark:border-zinc-700 dark:bg-transparent dark:text-white"
                      >
                        Chat with claimer
                      </button>
                    )}
                    {listing.status === 'available' && user && user.id !== listing.posted_by_id && (
                      <button
                        onClick={() => handleClaimListing(listing.id)}
                        className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
                      >
                        Claim
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Claim Photo Upload Modal */}
      {showClaimPhotoModal && currentClaim && currentClaimListing && (
        <ClaimPhotoModal
          claim={currentClaim}
          listing={currentClaimListing}
          onClose={() => {
            setShowClaimPhotoModal(false);
            setCurrentClaim(null);
            setCurrentClaimListing(null);
          }}
          onSuccess={handleClaimPhotoSuccess}
        />
      )}

      {/* Claim Notification Modal for Owners */}
      {showClaimNotification && notificationClaim && notificationListing && (
        <ClaimNotificationModal
          claim={notificationClaim}
          listing={notificationListing}
          onClose={handleClaimNotificationClose}
          onChat={handleClaimNotificationChat}
          onComplete={handleClaimNotificationComplete}
        />
      )}
    </div>
  );
}
