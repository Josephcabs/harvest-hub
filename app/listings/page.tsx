'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { Listing } from '@/lib/supabase/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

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
  const router = useRouter();

  useEffect(() => {
    checkUser();
    loadListings();
  }, []);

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
      const { error: claimError } = await supabase
        .from('claims')
        .insert({
          listing_id: listingId,
          claimer_id: user.id,
          claimed_at: new Date().toISOString(),
        });

      if (claimError) throw claimError;

      const { data: updatedListing, error: listingError } = await supabase
        .from('listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (listingError) throw listingError;

      setListings(listings.map(l => l.id === listingId ? updatedListing : l));
    } catch (error: any) {
      alert('Error creating claim: ' + error.message);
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
          {user && (
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {showCreateForm ? 'Cancel' : '+ New Listing'}
            </button>
          )}
        </div>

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
    </div>
  );
}
