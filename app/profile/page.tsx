"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

function Header() {
  return (
    <header className="bg-white border-b border-gray-200">
      <nav className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-xl font-semibold text-[#1a3a2e] tracking-tight">
            Harvest Hub
          </Link>
          <div className="flex items-center gap-8">
            <Link
              href="/listings"
              className="text-sm font-medium text-gray-600 hover:text-[#1a3a2e] transition-colors"
            >
              Listings
            </Link>
            <Link
              href="/"
              className="text-sm font-medium text-gray-600 hover:text-[#1a3a2e] transition-colors"
            >
              How it works
            </Link>
            <Link
              href="/profile"
              className="text-sm font-medium text-[#1a5d3f]"
            >
              Profile
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    zipcode: "",
    avatar_url: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      // Check for dev session first
      const devSession = localStorage.getItem("dev-session");
      const devUserStr = localStorage.getItem("dev-user");
      
      if (devSession === "active" && devUserStr) {
        const devUser = JSON.parse(devUserStr);
        setUser({
          id: devUser.id,
          email: devUser.email,
        });
        
        // Create mock profile from dev user
        const mockProfile: Profile = {
          id: devUser.id,
          email: devUser.email,
          first_name: devUser.user_metadata?.first_name || null,
          last_name: devUser.user_metadata?.last_name || null,
          zipcode: null,
          avatar_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        
        setProfile(mockProfile);
        setFormData({
          first_name: mockProfile.first_name || "",
          last_name: mockProfile.last_name || "",
          zipcode: mockProfile.zipcode || "",
          avatar_url: mockProfile.avatar_url || "",
        });
        setLoading(false);
        return;
      }

      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      if (!currentUser) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();

      if (error && error.code !== "PGRST116") throw error; // PGRST116 = no rows returned

      if (data) {
        setProfile(data);
        setFormData({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          zipcode: data.zipcode || "",
          avatar_url: data.avatar_url || "",
        });
      } else {
        // Profile doesn't exist yet, create it
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert({
            id: currentUser.id,
            email: currentUser.email,
          })
          .select()
          .single();

        if (createError) throw createError;
        setProfile(newProfile);
      }
    } catch (error: any) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(formData)
        .eq("id", user.id)
        .select()
        .single();

      if (error) throw error;
      setProfile(data);
      setEditing(false);
    } catch (error: any) {
      alert("Error updating profile: " + error.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600 mb-4">Please sign in to view your profile</p>
            <Link
              href="/auth"
              className="inline-block px-6 py-3 bg-[#1a5d3f] text-white rounded-lg font-semibold hover:bg-[#0f3d2a] transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = profile
    ? `${profile.first_name?.[0] || ""}${profile.last_name?.[0] || ""}`.toUpperCase() || user.email?.[0].toUpperCase() || "U"
    : user.email?.[0].toUpperCase() || "U";

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-4xl mx-auto px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-[#1a3a2e]">My Profile</h1>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="px-4 py-2 bg-[#1a5d3f] text-white text-sm font-medium rounded-lg hover:bg-[#0f3d2a] transition-colors"
              >
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={user.email || ""}
                  disabled
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-100 text-gray-500"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Email is managed by Supabase Auth
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={(e) =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={(e) =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Zipcode
                </label>
                <input
                  type="text"
                  value={formData.zipcode}
                  onChange={(e) =>
                    setFormData({ ...formData, zipcode: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  placeholder="12345"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Avatar URL
                </label>
                <input
                  type="url"
                  value={formData.avatar_url}
                  onChange={(e) =>
                    setFormData({ ...formData, avatar_url: e.target.value })
                  }
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#1a5d3f] text-white rounded-lg font-semibold hover:bg-[#0f3d2a] transition-colors"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setFormData({
                      first_name: profile?.first_name || "",
                      last_name: profile?.last_name || "",
                      zipcode: profile?.zipcode || "",
                      avatar_url: profile?.avatar_url || "",
                    });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-6 pb-6 border-b border-gray-200">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-20 w-20 bg-gradient-to-br from-[#1a5d3f] to-[#2d7a5a] rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {initials}
                  </div>
                )}
                <div>
                  <h2 className="text-2xl font-semibold text-[#1a3a2e] mb-1">
                    {profile?.first_name || profile?.last_name
                      ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
                      : "User"}
                  </h2>
                  {profile?.zipcode && (
                    <p className="text-gray-600">{profile.zipcode}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500 mb-1 block">
                  Email
                </label>
                <p className="text-[#1a3a2e]">{user.email}</p>
              </div>

              {profile && (
                <>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="text-sm font-medium text-gray-500 mb-1 block">
                        First Name
                      </label>
                      <p className="text-[#1a3a2e]">
                        {profile.first_name || "Not set"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 mb-1 block">
                        Last Name
                      </label>
                      <p className="text-[#1a3a2e]">
                        {profile.last_name || "Not set"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-500 mb-1 block">
                      Zipcode
                    </label>
                    <p className="text-[#1a3a2e]">
                      {profile.zipcode || "Not set"}
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-500 mb-1 block">
                      Member Since
                    </label>
                    <p className="text-[#1a3a2e]">
                      {new Date(profile.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
