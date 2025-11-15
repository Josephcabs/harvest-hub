'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import type { Listing } from '@/lib/supabase/types';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingsMap from '@/components/ListingsMap';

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
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  useEffect(() => {
    checkUser();
    loadListings();
  }, []);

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
      const { listings } = await response.json();
      setListings(listings || []);
    } catch (error: any) {
      console.error('Error loading listings:', error);
    } finally {
      setLoading(false);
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
      const { data, error } = await supabase
        .from('listings')
        .update({
          claimed_by_id: user.id,
          status: 'claimed',
          claimed_at: new Date().toISOString(),
        })
        .eq('id', listingId)
        .eq('status', 'available')
        .select()
        .single();

      if (error) throw error;

      setListings(listings.map(l => l.id === listingId ? data : l));
    } catch (error: any) {
      alert('Error claiming listing: ' + error.message);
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
              <div className="flex items-center gap-3">
                {/* View Toggle Buttons */}
                <div className="flex items-center gap-2 rounded-lg border border-[#e8dcc8] bg-white p-1">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#2d5016] text-white'
                        : 'text-[#1a2e1a]/70 hover:text-[#1a2e1a]'
                    }`}
                    aria-label="List view"
                  >
                    List
                  </button>
                  <button
                    onClick={() => setViewMode('map')}
                    className={`px-3 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-1 ${
                      viewMode === 'map'
                        ? 'bg-[#2d5016] text-white'
                        : 'text-[#1a2e1a]/70 hover:text-[#1a2e1a]'
                    }`}
                    aria-label="Map view"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="lucide lucide-map-icon lucide-map"
                    >
                      <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
                      <path d="M15 5.764v15" />
                      <path d="M9 3.236v15" />
                    </svg>
                    Map
                  </button>
                </div>
                {user ? (
                  <Link
                    href="/listings/create"
                    className="rounded-lg bg-[#2d5016] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e] self-start sm:self-auto text-center"
                  >
                    + Create Listing
                  </Link>
                ) : (
                  <Link
                    href="/auth"
                    className="rounded-lg border border-[#2d5016] px-6 py-3 text-sm font-medium text-[#2d5016] transition-colors hover:bg-[#2d5016] hover:text-white self-start sm:self-auto text-center"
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

            {/* Listings Grid or Map */}
            {viewMode === 'map' ? (
              <div className="mb-8">
                <ListingsMap listings={filteredListings} />
              </div>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}