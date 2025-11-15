"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase/client";

export default function AuthPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    zipcode: "",
  });

  const handleClose = () => {
    // If there's history, go back; otherwise go to home
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Dev-only: Check for dev email bypass
    const isDevEmail = formData.email.toLowerCase().endsWith("@dev.local") || 
                       formData.email.toLowerCase() === "dev@harvesthub.local";
    
    if (isDevEmail) {
      // Dev sign in - bypass real auth
      try {
        // Set a mock session in localStorage for dev
        const mockUser = {
          id: "dev-user-123",
          email: formData.email,
          user_metadata: {
            first_name: formData.name.split(" ")[0] || "Dev",
            last_name: formData.name.split(" ").slice(1).join(" ") || "User",
          },
        };
        
        localStorage.setItem("dev-user", JSON.stringify(mockUser));
        localStorage.setItem("dev-session", "active");
        
        // Redirect to profile
        handleClose();
        router.push("/profile");
        return;
      } catch (error) {
        console.error("Dev sign in error:", error);
      }
    }
    
    // TODO: Wire up with real Supabase auth
    console.log("Form submitted:", { isSignUp, formData });
  };

  // Close on Escape key and prevent body scroll
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (window.history.length > 1) {
          router.back();
        } else {
          router.push("/");
        }
      }
    };
    window.addEventListener("keydown", handleEscape);
    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [router]);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", duration: 0.4 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl"
        >
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          <div className="p-8">
            {/* Header */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#1a3a2e] mb-2">
                {isSignUp ? "Create your account" : "Welcome back"}
              </h2>
              <p className="text-sm text-gray-600">
                {isSignUp
                  ? "Join Harvest Hub to connect with your community"
                  : "Sign in to continue"}
              </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setIsSignUp(false)}
                className={`flex-1 py-2 px-4 rounded-md font-semibold text-sm transition-colors ${
                  !isSignUp
                    ? "bg-white text-[#1a5d3f] shadow-sm"
                    : "text-gray-600 hover:text-[#1a5d3f]"
                }`}
              >
                Sign in
              </button>
              <button
                onClick={() => setIsSignUp(true)}
                className={`flex-1 py-2 px-4 rounded-md font-semibold text-sm transition-colors ${
                  isSignUp
                    ? "bg-white text-[#1a5d3f] shadow-sm"
                    : "text-gray-600 hover:text-[#1a5d3f]"
                }`}
              >
                Create account
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Full name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required={isSignUp}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                    placeholder="John Doe"
                  />
                </motion.div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                  placeholder="••••••••"
                />
              </div>

              {isSignUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <label
                    htmlFor="zipcode"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Zipcode
                  </label>
                  <input
                    type="text"
                    id="zipcode"
                    name="zipcode"
                    value={formData.zipcode}
                    onChange={handleChange}
                    required={isSignUp}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a5d3f] focus:border-transparent"
                    placeholder="94102"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    We use this to show you nearby listings
                  </p>
                </motion.div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-[#1a5d3f] text-white rounded-lg font-semibold hover:bg-[#0f3d2a] transition-colors shadow-md hover:shadow-lg mt-6"
              >
                {isSignUp ? "Create account" : "Sign in"}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
              <Link
                href="/listings"
                onClick={handleClose}
                className="block text-center text-sm text-gray-600 hover:text-[#1a5d3f] transition-colors"
              >
                Continue as guest to browse listings →
              </Link>
              {process.env.NODE_ENV === "development" && (
                <p className="text-xs text-center text-gray-400">
                  Dev: Use email ending in @dev.local or dev@harvesthub.local to bypass auth
                </p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
