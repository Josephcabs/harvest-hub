'use client';

import { useState, useEffect } from 'react';
import type { Claim, Listing, Profile } from '@/lib/supabase/types';
import type { ImageCheckResult } from '@/lib/aiImageChecker';
import { supabase } from '@/lib/supabase/client';

interface ClaimNotificationModalProps {
  claim: Claim;
  listing: Listing;
  onClose: () => void;
  onChat: () => void;
  onComplete?: () => void;
}

export default function ClaimNotificationModal({
  claim,
  listing,
  onClose,
  onChat,
  onComplete,
}: ClaimNotificationModalProps) {
  const [claimerProfile, setClaimerProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiResult, setAiResult] = useState<ImageCheckResult | null>(null);

  useEffect(() => {
    const loadClaimerProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', claim.claimer_id)
          .single();

        if (error) throw error;
        setClaimerProfile(data);
      } catch (error) {
        console.error('Error loading claimer profile:', error);
      } finally {
        setLoading(false);
      }
    };

    loadClaimerProfile();

    // Load AI results from the claim if they exist
    if (claim.ai_label && claim.ai_confidence !== null && claim.ai_similarity !== null && claim.ai_flag) {
      setAiResult({
        ai_label: claim.ai_label,
        ai_confidence: claim.ai_confidence,
        similarity: claim.ai_similarity,
        flag: claim.ai_flag as 'ok' | 'low_confidence' | 'category_mismatch',
      });
    }
  }, [claim]);

  const getClaimerName = () => {
    if (!claimerProfile) return 'Unknown User';
    const names = [
      claimerProfile.first_name,
      claimerProfile.last_name,
    ].filter(Boolean);
    if (names.length) return names.join(' ');
    return claimerProfile.email || 'Unknown User';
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
            🎉 Your Listing Was Claimed!
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 p-4">
            <h3 className="mb-2 font-semibold text-black dark:text-zinc-50">
              Listing: {listing.title}
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Category: {listing.category}
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 p-4">
            <h3 className="mb-2 font-semibold text-black dark:text-zinc-50">
              Claimed By
            </h3>
            {loading ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading...</p>
            ) : (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {getClaimerName()}
              </p>
            )}
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Claimed on {new Date(claim.claimed_at).toLocaleString()}
            </p>
          </div>

          {claim.image_url ? (
            <div className="space-y-3">
              <h3 className="font-semibold text-black dark:text-zinc-50">
                Verification Photo
              </h3>
              <img
                src={claim.image_url}
                alt="Claim verification"
                className="w-full rounded-lg object-cover"
              />
              {aiResult && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 p-4">
                  <h4 className="mb-2 text-sm font-semibold text-black dark:text-zinc-50">
                    AI Verification Results
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">
                        Detected:
                      </span>{' '}
                      <span className="font-medium text-black dark:text-zinc-50">
                        {aiResult.ai_label}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">
                        Confidence:
                      </span>{' '}
                      <span
                        className={`font-medium ${getConfidenceColor(
                          aiResult.ai_confidence
                        )}`}
                      >
                        {getConfidenceLabel(aiResult.ai_confidence)} (
                        {(aiResult.ai_confidence * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-600 dark:text-zinc-400">
                        Similarity:
                      </span>{' '}
                      <span
                        className={`font-medium ${getConfidenceColor(
                          aiResult.similarity
                        )}`}
                      >
                        {getConfidenceLabel(aiResult.similarity)} (
                        {(aiResult.similarity * 100).toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20 p-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                ⏳ Waiting for claimer to upload verification photo...
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onChat}
              className="flex-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              💬 Chat with Claimer
            </button>
            {claim.image_url && onComplete && (
              <button
                onClick={onComplete}
                className="flex-1 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700"
              >
                ✓ Mark as Completed
              </button>
            )}
            <button
              onClick={onClose}
              className="flex-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-black dark:text-zinc-50 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

