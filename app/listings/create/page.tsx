'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function CreateListingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    quantity: '',
    category: '',
    description: '',
    zipcode: '',
    instructions: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    setSelectedFile(file);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `listings/${fileName}`;

    const { data, error } = await supabase.storage
      .from('listings.posts.pictures')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(`Failed to upload image: ${error.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('listings.posts.pictures')
      .getPublicUrl(data.path);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Please sign in to create a listing');
      }

      // Ensure profile exists - check if profile exists, create if not
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        const { error: createProfileError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: user.email,
          });

        if (createProfileError) {
          throw new Error(`Failed to create profile: ${createProfileError.message}`);
        }
      } else if (profileError) {
        throw new Error(`Failed to check profile: ${profileError.message}`);
      }

      // Validate required fields
      if (!formData.title.trim()) {
        throw new Error('Title is required');
      }
      if (!formData.category.trim()) {
        throw new Error('Category is required');
      }
      if (!selectedFile) {
        throw new Error('Please upload a photo');
      }

      // Upload image
      const imageUrl = await uploadImage(selectedFile);

      // Create listing
      const listingData = {
        posted_by_id: user.id,
        title: formData.title.trim(),
        quantity: formData.quantity ? parseInt(formData.quantity) : null,
        category: formData.category.trim(),
        description: formData.description.trim() || null,
        zipcode: formData.zipcode.trim() || null,
        instructions: formData.instructions.trim() || null,
        image_url: imageUrl,
        status: 'available' as const,
      };

      const { data: listing, error: createError } = await supabase
        .from('listings')
        .insert(listingData)
        .select()
        .single();

      if (createError) {
        throw new Error(`Failed to create listing: ${createError.message}`);
      }

      // Redirect to listings page
      router.push('/listings');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />

      <main className="flex-1">
        <div className="bg-gradient-to-br from-[#f5f1ed] to-white py-12 sm:py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-8">
                <Link
                  href="/listings"
                  className="inline-flex items-center text-sm font-medium text-[#4a7c2e] hover:text-[#2d5016] transition-colors mb-4"
                >
                  ← Back to Listings
                </Link>
                <h1 className="text-3xl font-bold text-[#1a2e1a] sm:text-4xl">
                  Create New Listing
                </h1>
                <p className="mt-2 text-[#1a2e1a]/70">
                  Share your surplus food with your community
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-lg sm:p-8">
                {/* Photo Upload - Required */}
                <div>
                  <label className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                    Photo <span className="text-[#d97757]">*</span>
                  </label>
                  <p className="text-xs text-[#1a2e1a]/60 mb-3">
                    A photo helps others see what you're sharing
                  </p>
                  
                  {!imagePreview ? (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#e8dcc8] bg-[#f5f1ed] p-8 text-center transition-colors hover:border-[#d4a574] hover:bg-[#fefcfb]"
                    >
                      <svg
                        className="mb-4 h-12 w-12 text-[#4a7c2e]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      <p className="mb-1 text-sm font-medium text-[#1a2e1a]">
                        Click to upload a photo
                      </p>
                      <p className="text-xs text-[#1a2e1a]/60">
                        PNG, JPG, GIF up to 5MB
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        required
                      />
                    </div>
                  ) : (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-64 w-full rounded-lg object-cover border border-[#e8dcc8]"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute top-2 right-2 rounded-full bg-[#1a2e1a]/80 p-2 text-white transition-colors hover:bg-[#1a2e1a]"
                        aria-label="Remove image"
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {/* Title - Required */}
                <div>
                  <label htmlFor="title" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                    Title <span className="text-[#d97757]">*</span>
                  </label>
                  <input
                    id="title"
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                    placeholder="e.g., Fresh tomatoes from garden"
                  />
                </div>

                {/* Category and Quantity */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="category" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                      Category <span className="text-[#d97757]">*</span>
                    </label>
                    <select
                      id="category"
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                    >
                      <option value="">Select category</option>
                      <option value="Produce">Produce</option>
                      <option value="Prepared meals">Prepared meals</option>
                      <option value="Pantry items">Pantry items</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="quantity" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                      Quantity
                    </label>
                    <input
                      id="quantity"
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      placeholder="e.g., 10"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                    placeholder="Tell others about the food you're sharing..."
                  />
                </div>

                {/* Zipcode and Instructions */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="zipcode" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                      Zipcode
                    </label>
                    <input
                      id="zipcode"
                      type="text"
                      value={formData.zipcode}
                      onChange={(e) => setFormData({ ...formData, zipcode: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      placeholder="12345"
                    />
                  </div>
                  <div>
                    <label htmlFor="instructions" className="block text-sm font-semibold text-[#1a2e1a] mb-2">
                      Pickup Instructions
                    </label>
                    <input
                      id="instructions"
                      type="text"
                      value={formData.instructions}
                      onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                      className="block w-full rounded-lg border border-[#e8dcc8] bg-white px-4 py-3 text-[#1a2e1a] placeholder-[#1a2e1a]/40 focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20"
                      placeholder="e.g., Front porch, Pickup only"
                    />
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-4">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                {/* Submit Buttons */}
                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={loading || !selectedFile}
                    className="flex-1 rounded-lg bg-[#2d5016] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#4a7c2e] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating...' : 'Create Listing'}
                  </button>
                  <Link
                    href="/listings"
                    className="flex-1 rounded-lg border border-[#e8dcc8] bg-white px-6 py-3 text-center text-base font-semibold text-[#1a2e1a] transition-colors hover:bg-[#f5f1ed]"
                  >
                    Cancel
                  </Link>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
