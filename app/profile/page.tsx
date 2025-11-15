'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import type { Profile, Listing } from '@/lib/supabase/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userListings, setUserListings] = useState<Listing[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    zipcode: '',
    avatar_url: '',
  });
  const router = useRouter();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      if (!currentUser) {
        setLoading(false);
        router.push('/auth');
        return;
      }

      // Load profile
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setProfile(data);
        setFormData({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          zipcode: data.zipcode || '',
          avatar_url: data.avatar_url || '',
        });
      } else {
        // Profile doesn't exist yet, create it
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert({
            id: currentUser.id,
            email: currentUser.email,
          })
          .select()
          .single();

        if (createError) throw createError;
        setProfile(newProfile);
      }

      // Load user's listings
      const { data: listings, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .eq('posted_by_id', currentUser.id)
        .order('created_at', { ascending: false });

      if (listingsError) throw listingsError;
      setUserListings(listings || []);
    } catch (error: any) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(formData)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setEditing(false);
    } catch (error: any) {
      alert('Error updating profile: ' + error.message);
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
          <p className="text-[#1a2e1a]/60">Loading profile...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />

      <main className="flex-1">
        <div className="bg-gradient-to-br from-[#f5f1ed] to-white py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Profile Section */}
            <div className="mb-12 rounded-xl border border-[#e8dcc8] bg-white p-8 shadow-sm">
              <div className="mb-6 flex items-center justify-between">
                <h1 className="text-3xl font-bold text-[#1a2e1a]">My Profile</h1>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-[#1a2e1a] mb-1">Email</label>
                    <input
                      type="email"
                      value={user.email || ''}
                      disabled
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-[#f5f1ed] px-4 py-2 text-[#1a2e1a]/60 cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-[#1a2e1a]/50">Email is managed by Supabase Auth</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#1a2e1a] mb-1">First Name</label>
                      <input
                        type="text"
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-2 text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#1a2e1a] mb-1">Last Name</label>
                      <input
                        type="text"
                        value={formData.last_name}
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-2 text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#1a2e1a] mb-1">Zipcode</label>
                    <input
                      type="text"
                      value={formData.zipcode}
                      onChange={(e) => setFormData({ ...formData, zipcode: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-2 text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      placeholder="12345"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#1a2e1a] mb-1">Avatar URL</label>
                    <input
                      type="url"
                      value={formData.avatar_url}
                      onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-2 text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      placeholder="https://example.com/avatar.jpg"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-[#2d5016] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setFormData({
                          first_name: profile?.first_name || '',
                          last_name: profile?.last_name || '',
                          zipcode: profile?.zipcode || '',
                          avatar_url: profile?.avatar_url || '',
                        });
                      }}
                      className="flex-1 rounded-lg border border-[#e8dcc8] bg-white px-6 py-3 text-sm font-medium text-[#1a2e1a] transition-colors hover:bg-[#f5f1ed]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium text-[#1a2e1a]/70">Email</label>
                    <p className="mt-1 text-lg text-[#1a2e1a]">{user.email}</p>
                  </div>

                  {profile && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-[#1a2e1a]/70">First Name</label>
                        <p className="mt-1 text-lg text-[#1a2e1a]">
                          {profile.first_name || 'Not set'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-[#1a2e1a]/70">Last Name</label>
                        <p className="mt-1 text-lg text-[#1a2e1a]">
                          {profile.last_name || 'Not set'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-[#1a2e1a]/70">Zipcode</label>
                        <p className="mt-1 text-lg text-[#1a2e1a]">
                          {profile.zipcode || 'Not set'}
                        </p>
                      </div>
                      {profile.avatar_url && (
                        <div className="col-span-2">
                          <label className="text-sm font-medium text-[#1a2e1a]/70">Avatar</label>
                          <img
                            src={profile.avatar_url}
                            alt="Avatar"
                            className="mt-2 h-24 w-24 rounded-full object-cover border-2 border-[#e8dcc8]"
                          />
                        </div>
                      )}
                      <div>
                        <label className="text-sm font-medium text-[#1a2e1a]/70">Member Since</label>
                        <p className="mt-1 text-lg text-[#1a2e1a]">
                          {new Date(profile.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* User Listings Section */}
            <div>
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-[#1a2e1a]">My Listings</h2>
                  <p className="mt-1 text-sm text-[#1a2e1a]/70">
                    Manage your food listings
                  </p>
                </div>
                <Link
                  href="/listings/create"
                  className="rounded-lg bg-[#2d5016] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                >
                  + New Listing
                </Link>
              </div>

              {userListings.length === 0 ? (
                <div className="rounded-xl border border-[#e8dcc8] bg-white p-12 text-center shadow-sm">
                  <p className="text-lg text-[#1a2e1a]/60 mb-4">You haven't created any listings yet</p>
                  <Link
                    href="/listings/create"
                    className="inline-block rounded-lg bg-[#2d5016] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#4a7c2e]"
                  >
                    Create Your First Listing
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {userListings.map((listing, index) => (
                    <Link
                      key={listing.id}
                      href={`/listings/${listing.id}`}
                      className="block"
                    >
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.05 }}
                        whileHover={{ y: -5 }}
                        className="group rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:border-[#d4a574] cursor-pointer"
                      >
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
                            <p className="flex items-start gap-1">
                              <svg className="w-3 h-3 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              {listing.instructions}
                            </p>
                          )}
                        </div>

                        <div className="pt-4 border-t border-[#e8dcc8] text-xs text-[#1a2e1a]/50">
                          Posted {new Date(listing.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                          {listing.claimed_at && (
                            <p className="mt-1">
                              Claimed {new Date(listing.claimed_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}