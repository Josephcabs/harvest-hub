'use client';

import { useState, useRef } from 'react';
import type { Claim, Listing } from '@/lib/supabase/types';
import type { ImageCheckResult } from '@/lib/aiImageChecker';
import { supabase } from '@/lib/supabase/client';

interface ClaimPhotoModalProps {
  claim: Claim;
  listing: Listing;
  onClose: () => void;
  onSuccess: (imageUrl: string, aiResult: ImageCheckResult) => void;
}

export default function ClaimPhotoModal({
  claim,
  listing,
  onClose,
  onSuccess,
}: ClaimPhotoModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<ImageCheckResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setFile(selectedFile);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select an image');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      // Get the session token to send as authorization header
      const { data: { session } } = await supabase.auth.getSession();
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('claimId', claim.id);
      formData.append('listingId', listing.id);

      const headers: HeadersInit = {};
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/api/claims/upload-image', {
        method: 'POST',
        body: formData,
        credentials: 'include',
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload image');
      }

      setAiResult(data.aiResult);
      onSuccess(data.imageUrl, data.aiResult);
    } catch (err: any) {
      setError(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.7) return 'text-green-600 dark:text-green-400';
    if (confidence >= 0.4) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.7) return 'High';
    if (confidence >= 0.4) return 'Medium';
    return 'Low';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-lg bg-white dark:bg-zinc-900 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-black dark:text-zinc-50">
            Upload Claim Photo
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Please upload a photo of the item you're claiming to verify it matches{' '}
              <span className="font-medium">{listing.title}</span> ({listing.category})
            </p>
          </div>

          {!preview && !aiResult && (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-700 p-8">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md bg-black dark:bg-zinc-50 px-6 py-3 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
              >
                📷 Take Photo or Choose Image
              </button>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
                Supports camera capture from mobile devices
              </p>
            </div>
          )}

          {preview && !aiResult && (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full rounded-lg object-cover"
                />
                <button
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute right-2 top-2 rounded-full bg-black/50 px-3 py-1 text-sm text-white hover:bg-black/70"
                >
                  Change
                </button>
              </div>
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="w-full rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
              >
                {uploading ? 'Uploading & Verifying...' : 'Upload & Verify'}
              </button>
            </div>
          )}

          {aiResult && (
            <div className="space-y-4">
              {preview && (
                <img
                  src={preview}
                  alt="Uploaded"
                  className="w-full rounded-lg object-cover"
                />
              )}
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 p-4">
                <h3 className="mb-3 text-lg font-semibold text-black dark:text-zinc-50">
                  AI Verification Results
                </h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      Detected Category:
                    </p>
                    <p className="font-medium text-black dark:text-zinc-50">
                      {aiResult.ai_label}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      Confidence:
                    </p>
                    <p
                      className={`font-medium ${getConfidenceColor(
                        aiResult.ai_confidence
                      )}`}
                    >
                      {getConfidenceLabel(aiResult.ai_confidence)} (
                      {(aiResult.ai_confidence * 100).toFixed(1)}%)
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      Similarity to Claimed Category:
                    </p>
                    <p
                      className={`font-medium ${getConfidenceColor(aiResult.similarity)}`}
                    >
                      {getConfidenceLabel(aiResult.similarity)} (
                      {(aiResult.similarity * 100).toFixed(1)}%)
                    </p>
                  </div>
                  <div className="mt-3 rounded-md bg-blue-50 dark:bg-blue-900/20 p-3">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      {aiResult.flag === 'ok'
                        ? '✅ Verification passed! Your photo matches the listing category.'
                        : aiResult.flag === 'low_confidence'
                          ? '⚠️ Low confidence match. Please ensure the photo clearly shows the claimed item.'
                          : '❌ Category mismatch detected. Please upload a photo that matches the listing.'}
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-full rounded-md bg-black dark:bg-zinc-50 px-4 py-2 text-sm font-medium text-white dark:text-black transition-colors hover:bg-zinc-800 dark:hover:bg-zinc-200"
              >
                Done
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3">
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

