'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import type { Listing, Claim } from '@/lib/supabase/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ClaimPhotoModal from '@/app/components/ClaimPhotoModal';
import ClaimNotificationModal from '@/app/components/ClaimNotificationModal';
import { getSocket } from '@/lib/socket';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [filteredListings, setFilteredListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [filters, setFilters] = useState({
    category: '',
    zipcode: '',
    status: 'available'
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

  useEffect(() => {
    applyFilters();
  }, [listings, filters]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
  };

  const loadListings = async () => {
    try {
      const response = await fetch('/api/listings');
      const { listings: listingsData } = await response.json();
      setListings(listingsData || []);
      // Reload claims after listings are loaded
      if (user) {
        await loadMyListingsClaims(listingsData || []);
      }
    } catch (error: any) {
      console.error('Error loading listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyListingsClaims = async (listingsToUse?: Listing[]) => {
    if (!user) return;

    const listingsData = listingsToUse || listings;

    try {
      // Get all listings owned by the user
      const myListingIds = listingsData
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

      // Reload listings (which will also reload claims)
      await loadListings();
      
      alert('Claim marked as completed!');
    } catch (error: any) {
      console.error('Error completing claim:', error);
      alert('Error completing claim: ' + error.message);
    }
  };

  const applyFilters = () => {
    let filtered = [...listings];

    if (filters.category) {
      filtered = filtered.filter(l => l.category.toLowerCase().includes(filters.category.toLowerCase()));
    }

    if (filters.zipcode) {
      filtered = filtered.filter(l => l.zipcode?.includes(filters.zipcode));
    }

    if (filters.status) {
      filtered = filtered.filter(l => l.status === filters.status);
    }

    setFilteredListings(filtered);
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
      
      // Reload listings to show updated status
      await loadListings();
      
      // Show success message
      alert('Claim created successfully! You can upload a verification photo from your Claims page.');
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
          <p className="text-[#1a2e1a]/60">Loading listings...</p>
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
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-[#1a2e1a] sm:text-4xl">
                  Browse Nearby Surplus Food
                </h1>
                <p className="mt-2 text-[#1a2e1a]/70">
                  Connect with neighbors sharing surplus produce, meals, and pantry items
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 self-start sm:self-auto">
                {user && (
                  <>
                    <button
                      onClick={() => router.push('/claims')}
                      className="rounded-lg border border-[#2d5016] px-4 py-2 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white text-center"
                    >
                      My Claims
                    </button>
                    {myListingsClaims.size > 0 && (
                      <button
                        onClick={() => setShowMyClaims(!showMyClaims)}
                        className="rounded-lg border border-[#2d5016] px-4 py-2 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white text-center"
                      >
                        {showMyClaims ? 'Hide' : 'Show'} My Claims ({myListingsClaims.size})
                      </button>
                    )}
                  </>
                )}
                {user ? (
                  <Link
                    href="/listings/create"
                    className="rounded-lg bg-[#2d5016] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e] text-center"
                  >
                    + Create Listing
                  </Link>
                ) : (
                  <Link
                    href="/auth"
                    className="rounded-lg border border-[#2d5016] px-6 py-3 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white text-center"
                  >
                    Sign In to Create Listing
                  </Link>
                )}
              </div>
            </div>

            {/* Filters */}
            <div className="mb-8 rounded-xl border border-[#e8dcc8] bg-white p-4 shadow-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#1a2e1a]/70 mb-1">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                    className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-3 py-2 text-sm text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                  >
                    <option value="">All Categories</option>
                    <option value="Produce">Produce</option>
                    <option value="Prepared meals">Prepared meals</option>
                    <option value="Pantry items">Pantry items</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1a2e1a]/70 mb-1">Zipcode</label>
                  <input
                    type="text"
                    value={filters.zipcode}
                    onChange={(e) => setFilters({ ...filters, zipcode: e.target.value })}
                    className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-3 py-2 text-sm text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                    placeholder="Filter by zipcode"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1a2e1a]/70 mb-1">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-3 py-2 text-sm text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                  >
                    <option value="">All Status</option>
                    <option value="available">Available</option>
                    <option value="claimed">Claimed</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* My Listings Claims Section */}
            {showMyClaims && user && myListingsClaims.size > 0 && (
              <div className="mb-8 rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-xl font-semibold text-[#1a2e1a]">
                  Claims on My Listings
                </h2>
                <div className="space-y-4">
                  {Array.from(myListingsClaims.entries()).map(([listingId, claim]) => {
                    const listing = listings.find(l => l.id === listingId);
                    if (!listing) return null;

                    return (
                      <div
                        key={claim.id}
                        className="rounded-lg border border-[#e8dcc8] bg-[#f5f1ed]/50 p-4"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-[#1a2e1a]">
                              {listing.title}
                            </h3>
                            <p className="mt-1 text-sm text-[#1a2e1a]/70">
                              Claimed on {new Date(claim.claimed_at).toLocaleString()}
                            </p>
                            {claim.image_url ? (
                              <div className="mt-3">
                                <p className="mb-2 text-sm font-medium text-[#1a2e1a]">
                                  Verification Photo:
                                </p>
                                <img
                                  src={claim.image_url}
                                  alt="Claim verification"
                                  className="h-48 w-full rounded-lg object-cover border border-[#e8dcc8]"
                                />
                              </div>
                            ) : (
                              <p className="mt-2 text-sm text-[#d4a574]">
                                ⏳ Waiting for claimer to upload verification photo...
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => handleStartChat(claim.claimer_id, listing)}
                              className="rounded-lg border border-[#2d5016] bg-white px-4 py-2 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white"
                            >
                              💬 Chat with Claimer
                            </button>
                            {claim.image_url && (
                              <button
                                onClick={() => handleCompleteClaim(claim.id, listingId)}
                                className="rounded-lg bg-[#4a7c2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2d5016]"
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

            {/* Listings Grid */}
            {filteredListings.length === 0 ? (
              <div className="rounded-xl border border-[#e8dcc8] bg-white p-12 text-center shadow-sm">
                <p className="text-lg text-[#1a2e1a]/60 mb-2">No listings found</p>
                <p className="text-sm text-[#1a2e1a]/50">
                  {listings.length === 0
                    ? "Be the first to create a listing!"
                    : "Try adjusting your filters to see more results."}
                </p>
                {!user && (
                  <Link
                    href="/auth"
                    className="mt-4 inline-block rounded-lg bg-[#2d5016] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                  >
                    Sign In to Create Listing
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredListings.map((listing, index) => (
                  <motion.div
                    key={listing.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                    whileHover={{ y: -5 }}
                    className="group rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:border-[#d4a574] flex flex-col"
                  >
                    <Link href={`/listings/${listing.id}`} className="flex-1 flex flex-col cursor-pointer">
                      {listing.image_url && (
                        <div className="mb-4 rounded-lg overflow-hidden aspect-video">
                          <img
                            src={listing.image_url}
                            alt={listing.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-lg font-semibold text-[#1a2e1a] flex-1 group-hover:text-[#2d5016] transition-colors">
                          {listing.title}
                        </h3>
                        <span className={`rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap ${getStatusColor(listing.status)}`}>
                          {getStatusLabel(listing.status)}
                        </span>
                      </div>
                      
                      <div className="mb-3">
                        <span className="inline-block rounded-full bg-[#f5f1ed] px-3 py-1 text-xs font-medium text-[#2d5016]">
                          {listing.category}
                        </span>
                      </div>

                      {listing.description && (
                        <p className="mb-3 text-sm text-[#1a2e1a]/70 line-clamp-2">
                          {listing.description}
                        </p>
                      )}

                      <div className="space-y-1 mb-4 text-xs text-[#1a2e1a]/60">
                        {listing.zipcode && (
                          <p className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            {listing.zipcode}
                          </p>
                        )}
                        {listing.quantity && (
                          <p>Quantity: {listing.quantity}</p>
                        )}
                        {listing.instructions && (
                          <p className="text-xs text-[#1a2e1a]/60 flex items-start gap-1">
                            <svg className="w-3 h-3 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {listing.instructions}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#e8dcc8] mt-auto">
                        <p className="text-xs text-[#1a2e1a]/50">
                          Posted by community member
                        </p>
                        <p className="text-xs text-[#1a2e1a]/50 mt-1">
                          Posted {new Date(listing.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </Link>

                    {listing.status === 'available' && user && user.id !== listing.posted_by_id && (
                      <div className="pt-4 mt-4 border-t border-[#e8dcc8]">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleClaimListing(listing.id);
                          }}
                          className="w-full rounded-lg bg-[#4a7c2e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2d5016]"
                        >
                          Claim
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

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

      <Footer />
    </div>
  );
}