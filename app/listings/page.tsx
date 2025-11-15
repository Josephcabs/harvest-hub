"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from '@/lib/supabase/client';

type ListingStatus = "Available" | "Claimed" | "Completed";
type ListingCategory = "Produce" | "Prepared meals" | "Pantry items";

interface Listing {
  id: string;
  title: string;
  category: ListingCategory;
  zipcode: string;
  description: string;
  status: ListingStatus;
  created_at: string;
  profiles?: {
    first_name: string | null;
    last_name: string | null;
  };
}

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
              className="text-sm font-medium text-[#1a5d3f]"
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
              href="/auth"
              className="px-4 py-2 text-[#1a5d3f] hover:bg-[#1a5d3f] hover:text-white rounded-lg transition-colors border border-[#1a5d3f] text-sm font-medium"
            >
              Sign in
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

function ListingCard({ listing }: { listing: Listing }) {
  const statusColors: Record<ListingStatus, string> = {
    Available: "bg-green-100 text-green-800",
    Claimed: "bg-[#d4a574] text-[#1a3a2e]",
    Completed: "bg-gray-200 text-gray-700",
  };

  const categoryColors: Record<ListingCategory, string> = {
    Produce: "bg-[#2d7a5a] text-white",
    "Prepared meals": "bg-[#e8a87c] text-white",
    "Pantry items": "bg-[#d4a574] text-white",
  };

  const postedBy = listing.profiles
    ? `${listing.profiles.first_name || ""} ${listing.profiles.last_name || ""}`.trim() || "Community member"
    : "Community member";

  const postedDate = new Date(listing.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow"
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-xl font-semibold text-[#1a3a2e] pr-4">
          {listing.title}
        </h3>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusColors[listing.status]}`}
        >
          {listing.status}
        </span>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[listing.category]}`}
        >
          {listing.category}
        </span>
        <span className="text-sm text-gray-600">{listing.zipcode}</span>
      </div>
      <p className="text-gray-600 mb-4 leading-relaxed">{listing.description}</p>
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Posted by {postedBy}</span>
        <span>{postedDate}</span>
      </div>
    </motion.div>
  );
}

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [zipcodeFilter, setZipcodeFilter] = useState<string>("");

  const categories: (ListingCategory | "All")[] = [
    "All",
    "Produce",
    "Prepared meals",
    "Pantry items",
  ];
  const statuses: (ListingStatus | "All")[] = [
    "All",
    "Available",
    "Claimed",
    "Completed",
  ];

  useEffect(() => {
    loadListings();
  }, []);

  // Mock data for development
  const mockListing: Listing = {
    id: "mock-1",
    title: "Fresh Garden Tomatoes",
    category: "Produce",
    zipcode: "94102",
    description: "About 5 lbs of ripe tomatoes from my garden. Picked fresh this morning, more than I can use!",
    status: "Available",
    created_at: new Date().toISOString(),
    profiles: {
      first_name: "Sarah",
      last_name: "Chen",
    },
  };

  const loadListings = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("listings")
        .select("*, profiles(first_name, last_name)")
        .order("created_at", { ascending: false });

      const { data, error } = await query;

      if (error) {
        // If error (e.g., table doesn't exist), use mock data
        console.warn("Using mock data:", error.message);
        setListings([mockListing]);
      } else {
        // If no data, show mock listing
        setListings((data as Listing[])?.length > 0 ? (data as Listing[]) : [mockListing]);
      }
    } catch (error) {
      console.error("Error loading listings:", error);
      // Fallback to mock data on error
      setListings([mockListing]);
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = listings.filter((listing) => {
    const matchesCategory =
      categoryFilter === "All" || listing.category === categoryFilter;
    const matchesStatus =
      statusFilter === "All" || listing.status === statusFilter;
    const matchesZipcode =
      !zipcodeFilter || listing.zipcode.includes(zipcodeFilter);
    return matchesCategory && matchesStatus && matchesZipcode;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-4xl sm:text-5xl font-bold text-[#1a3a2e] mb-3">
            Browse nearby surplus food
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Find fresh produce, prepared meals, and pantry items shared by your
            neighbors
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-xl p-6 mb-8 border border-gray-200"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zipcode / Location
              </label>
              <input
                type="text"
                value={zipcodeFilter}
                onChange={(e) => setZipcodeFilter(e.target.value)}
                placeholder="e.g., 94102"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent bg-white"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>

        {/* Listings Grid */}
        {loading ? (
          <div className="bg-white rounded-xl p-12 border border-gray-200 text-center">
            <p className="text-gray-600">Loading listings...</p>
          </div>
        ) : filteredListings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((listing, idx) => (
              <motion.div
                key={listing.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <ListingCard listing={listing} />
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-xl p-12 border border-gray-200 text-center"
          >
            <h3 className="text-xl font-semibold text-[#1a3a2e] mb-2">
              No listings found
            </h3>
            <p className="text-gray-600 mb-6">
              Try adjusting your filters or check back later for new listings.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-[#1a5d3f] text-white rounded-lg font-semibold hover:bg-[#0f3d2a] transition-colors"
            >
              Learn how to post
            </Link>
          </motion.div>
        )}
      </main>
    </div>
  );
}
