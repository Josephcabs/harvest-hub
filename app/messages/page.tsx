'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useSearchParams } from 'next/navigation';
import type {
  ChatPartner,
  DirectMessagePayload,
} from '@/types/chat';
import type { RealtimePostgresInsertPayload } from '@supabase/supabase-js';
import { getSocket } from '@/lib/socket';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

type ProfileSummary = {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
};

const formatProfileName = (profile?: ProfileSummary | null) => {
  if (!profile) return 'Community member';
  const names = [profile.first_name, profile.last_name].filter(Boolean);
  if (names.length) return names.join(' ');
  return profile.email ?? 'Community member';
};

const buildPlaceholderName = (id: string) =>
  `Member ${id.slice(0, 4).toUpperCase()}`;

const normalizeListingId = (value?: string | null) =>
  value && value !== 'direct' ? value : null;

const conversationKey = (partnerId: string, listingId?: string | null) =>
  `${partnerId}:${normalizeListingId(listingId) ?? 'direct'}`;

type MessageRow = {
  id: string;
  listing_id: string | null;
  from_user_id: string;
  to_user_id: string;
  message: string;
  created_at: string;
};

function MessagesPageContent() {
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<ProfileSummary | null>(null);
  const [userChecked, setUserChecked] = useState(false);
  const [message, setMessage] = useState('');
  const [messageCache, setMessageCache] = useState<
    Record<string, DirectMessagePayload[]>
  >({});
  const [messagesLoadingKey, setMessagesLoadingKey] = useState<string | null>(
    null
  );
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [partners, setPartners] = useState<ChatPartner[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(false);
  const [partnersLoaded, setPartnersLoaded] = useState(false);
  const [partnersError, setPartnersError] = useState<string | null>(null);
  const [selectedPartner, setSelectedPartner] = useState<ChatPartner | null>(
    null
  );
  const [pendingSelection, setPendingSelection] = useState<{
    partnerId: string;
    listingId?: string | null;
    listingTitle?: string | null;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<
    'connecting' | 'connected' | 'error'
  >('connecting');
  const [userNameMap, setUserNameMap] = useState<Map<string, string>>(new Map());

  const searchParams = useSearchParams();
  const conversationRef = useRef<HTMLDivElement | null>(null);
  const partnersRef = useRef<ChatPartner[]>([]);
  const userNameMapRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    partnersRef.current = partners;
  }, [partners]);

  useEffect(() => {
    userNameMapRef.current = userNameMap;
  }, [userNameMap]);

  useEffect(() => {
    const initUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        // Fetch user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name, email')
          .eq('id', user.id)
          .single();
        if (profile) {
          setUserProfile(profile);
          const userName = formatProfileName(profile);
          setUserNameMap(prev => new Map(prev).set(user.id, userName));
        }
      } else {
        setUserId(null);
        setUserProfile(null);
      }
      setUserChecked(true);
    };

    initUser();
  }, []);

  useEffect(() => {
    const partnerId = searchParams?.get('partnerId');
    if (!partnerId || !searchParams) {
      setPendingSelection(null);
      return;
    }

    setPendingSelection({
      partnerId,
      listingId: searchParams.get('listingId'),
      listingTitle: searchParams.get('listingTitle'),
    });
  }, [searchParams]);

  useEffect(() => {
    if (!userId) return;

    const fetchPartners = async () => {
      try {
        setPartnersLoading(true);
        setPartnersError(null);
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const headers: Record<string, string> = {};
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`;
        }

        const response = await fetch('/api/chat/partners', {
          credentials: 'include',
          headers,
        });
        if (!response.ok) {
          throw new Error('Failed to load partners');
        }
        const data = await response.json();
        setPartners(data.partners ?? []);
        
        // Build name map from partners
        const nameMap = new Map<string, string>();
        data.partners?.forEach((partner: ChatPartner) => {
          nameMap.set(partner.partnerId, partner.partnerName);
        });
        setUserNameMap(prev => {
          const combined = new Map(prev);
          nameMap.forEach((name, id) => combined.set(id, name));
          return combined;
        });
      } catch (error) {
        console.error('Failed to fetch chat partners:', error);
        setPartnersError('Unable to load your conversations.');
      } finally {
        setPartnersLoading(false);
        setPartnersLoaded(true);
      }
    };

    fetchPartners();
  }, [userId]);

  const hydrateAdHocPartner = useCallback(
    async (partnerId: string, listingTitle?: string | null) => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name, email')
          .eq('id', partnerId)
          .single();

        if (error && error.code !== 'PGRST116') {
          throw error;
        }

        const partnerName = data
          ? formatProfileName(data)
          : buildPlaceholderName(partnerId);

        // Add to name map
        setUserNameMap(prev => new Map(prev).set(partnerId, partnerName));

        const adHocPartner: ChatPartner = {
          partnerId,
          listingId: null,
          listingTitle: listingTitle ?? 'Direct conversation',
          partnerName,
          role: 'ad_hoc',
        };

        setPartners((prev) => {
          const exists = prev.some(
            (partner) =>
              partner.partnerId === adHocPartner.partnerId &&
              normalizeListingId(partner.listingId) ===
                normalizeListingId(adHocPartner.listingId)
          );
          if (exists) return prev;
          return [...prev, adHocPartner];
        });

        setSelectedPartner(adHocPartner);
      } catch (error) {
        console.error('Failed to hydrate ad-hoc partner:', error);
      } finally {
        setPendingSelection(null);
      }
    },
    []
  );

  useEffect(() => {
    if (!pendingSelection || !partnersLoaded || !userId) return;

    const normalizedListing = normalizeListingId(pendingSelection.listingId);

    const matchingPartner = partners.find(
      (partner) =>
        partner.partnerId === pendingSelection.partnerId &&
        normalizeListingId(partner.listingId) === normalizedListing
    );

    if (matchingPartner) {
      setSelectedPartner(matchingPartner);
      setPendingSelection(null);
      return;
    }

    hydrateAdHocPartner(
      pendingSelection.partnerId,
      pendingSelection.listingTitle
    );
  }, [
    pendingSelection,
    partners,
    partnersLoaded,
    userId,
    hydrateAdHocPartner,
  ]);

  useEffect(() => {
    if (!partnersLoaded || pendingSelection) return;
    if (!selectedPartner && partners.length) {
      setSelectedPartner(partners[0]);
    }
  }, [partnersLoaded, partners, pendingSelection, selectedPartner]);

  useEffect(() => {
    if (!userId) return;

    // Socket.IO connection
    const socket = getSocket();
    
    socket.emit('join', userId);
    
    socket.on('connect', () => {
      console.log('Socket.IO connected');
      setRealtimeStatus('connected');
    });
    
    socket.on('disconnect', () => {
      console.log('Socket.IO disconnected');
      setRealtimeStatus('connecting');
    });
    
    socket.on('connect_error', () => {
      console.error('Socket.IO connection error');
      setRealtimeStatus('error');
    });

    // Listen for messages via Socket.IO
    socket.on('message', (message: DirectMessagePayload & { receiver_id?: string }) => {
      const partnerId = message.fromUserId === userId ? message.toUserId : message.fromUserId;
      const key = conversationKey(partnerId, message.listingId);
      
      setMessageCache((prev) => {
        const existing = prev[key] ?? [];
        if (existing.some((msg) => msg.id === message.id)) {
          return prev;
        }

        const listingTitle =
          partnersRef.current.find(
            (partner) =>
              partner.partnerId === partnerId &&
              normalizeListingId(partner.listingId) ===
                normalizeListingId(message.listingId)
          )?.listingTitle ?? 'Direct conversation';

        const entry: DirectMessagePayload = {
          ...message,
          listingTitle,
        };

        return {
          ...prev,
          [key]: [...existing, entry],
        };
      });
    });

    // Also keep Supabase realtime as backup
    const channel = supabase
      .channel(`messages-stream-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload: RealtimePostgresInsertPayload<MessageRow>) => {
          const row = payload.new;
          if (!row) return;

          if (
            row.from_user_id !== userId &&
            row.to_user_id !== userId
          ) {
            return;
          }

          const partnerId =
            row.from_user_id === userId ? row.to_user_id : row.from_user_id;

          setMessageCache((prev) => {
            const key = conversationKey(partnerId, row.listing_id);
            const existing = prev[key] ?? [];
            if (existing.some((msg) => msg.id === row.id)) {
              return prev;
            }

            const listingTitle =
              partnersRef.current.find(
                (partner) =>
                  partner.partnerId === partnerId &&
                  normalizeListingId(partner.listingId) ===
                    normalizeListingId(row.listing_id)
              )?.listingTitle ?? 'Direct conversation';

            const entry: DirectMessagePayload = {
              id: row.id,
              fromUserId: row.from_user_id,
              toUserId: row.to_user_id,
              message: row.message,
              listingId: row.listing_id,
              listingTitle,
              timestamp: row.created_at,
            };

            return {
              ...prev,
              [key]: [...existing, entry],
            };
          });
        }
      )
      .subscribe((status) => {
        // Only update status if Socket.IO isn't connected
        if (socket.connected && status === 'SUBSCRIBED') {
          // Socket.IO takes precedence
        } else if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR') {
          setRealtimeStatus('error');
        }
      });

    return () => {
      socket.off('message');
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const loadConversation = useCallback(
    async (partner: ChatPartner) => {
      if (!userId) return;
      const key = conversationKey(partner.partnerId, partner.listingId);
      setMessagesLoadingKey(key);
      setMessagesError(null);

      try {
        let query = supabase
          .from('messages')
          .select('*')
          .order('created_at', { ascending: true });

        const listingIdValue = normalizeListingId(partner.listingId);
        if (listingIdValue) {
          query = query.eq('listing_id', listingIdValue);
        } else {
          query = query.is('listing_id', null);
        }

        query = query.or(
          `and(from_user_id.eq.${userId},to_user_id.eq.${partner.partnerId}),and(from_user_id.eq.${partner.partnerId},to_user_id.eq.${userId})`
        );

        const { data, error } = await query;

        if (error) throw error;

        const history: DirectMessagePayload[] =
          (data ?? []).map((row) => ({
            id: row.id,
            fromUserId: row.from_user_id,
            toUserId: row.to_user_id,
            message: row.message,
            listingId: row.listing_id,
            listingTitle: partner.listingTitle,
            timestamp: row.created_at,
          })) ?? [];

        // Fetch names for any users in messages that we don't have yet
        const userIdsToFetch = new Set<string>();
        const currentNameMap = userNameMapRef.current;
        history.forEach((msg) => {
          if (!currentNameMap.has(msg.fromUserId) && msg.fromUserId !== userId) {
            userIdsToFetch.add(msg.fromUserId);
          }
          if (!currentNameMap.has(msg.toUserId) && msg.toUserId !== userId) {
            userIdsToFetch.add(msg.toUserId);
          }
        });

        if (userIdsToFetch.size > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, email')
            .in('id', Array.from(userIdsToFetch));

          if (profiles) {
            setUserNameMap((prev) => {
              const updated = new Map(prev);
              profiles.forEach((profile) => {
                if (profile.id) {
                  updated.set(profile.id, formatProfileName(profile));
                }
              });
              return updated;
            });
          }
        }

        setMessageCache((prev) => ({
          ...prev,
          [key]: history,
        }));
      } catch (error) {
        console.error('Failed to load messages:', error);
        setMessagesError('Unable to load messages for this conversation.');
      } finally {
        setMessagesLoadingKey(null);
      }
    },
    [userId]
  );

  useEffect(() => {
    if (!selectedPartner || !userId) return;
    const key = conversationKey(
      selectedPartner.partnerId,
      selectedPartner.listingId
    );
    if (messageCache[key]) return;
    loadConversation(selectedPartner);
  }, [selectedPartner, userId, messageCache, loadConversation]);

  const currentConversationKey = selectedPartner
    ? conversationKey(selectedPartner.partnerId, selectedPartner.listingId)
    : null;

  const filteredMessages = useMemo(() => {
    if (!currentConversationKey) return [];
    return messageCache[currentConversationKey] ?? [];
  }, [currentConversationKey, messageCache]);

  useEffect(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
    }
  }, [filteredMessages]);

  const handleSend = async () => {
    if (!userId || !selectedPartner) return;
    if (!message.trim()) return;

    setSending(true);

    try {
      const trimmed = message.trim();
      const listingIdValue = normalizeListingId(selectedPartner.listingId);

      // Save to database first
      const { data, error } = await supabase
        .from('messages')
        .insert({
          listing_id: listingIdValue,
          from_user_id: userId,
          to_user_id: selectedPartner.partnerId,
          message: trimmed,
        })
        .select()
        .single();

      if (error || !data) {
        throw error ?? new Error('Message insert failed');
      }

      const payload: DirectMessagePayload = {
        id: data.id,
        fromUserId: data.from_user_id,
        toUserId: data.to_user_id,
        message: data.message,
        listingId: data.listing_id,
        listingTitle: selectedPartner.listingTitle,
        timestamp: data.created_at,
      };

      // Add to cache immediately
      setMessageCache((prev) => {
        const key = conversationKey(
          selectedPartner.partnerId,
          selectedPartner.listingId
        );
        const existing = prev[key] ?? [];
        return {
          ...prev,
          [key]: [...existing, payload],
        };
      });

      // Send via Socket.IO for real-time delivery
      const socket = getSocket();
      socket.emit('message', {
        ...payload,
        receiver_id: selectedPartner.partnerId,
      });

      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleClearConversation = () => {
    if (!currentConversationKey) return;
    setMessageCache((prev) => ({
      ...prev,
      [currentConversationKey]: [],
    }));
  };

  if (!userChecked) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <p className="text-[#1a2e1a]/60">
            Loading your account...
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex min-h-screen flex-col bg-[#fefcfb]">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="rounded-xl border border-[#e8dcc8] bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-semibold text-[#1a2e1a]">
              Sign in required
            </h1>
            <p className="mt-2 text-sm text-[#1a2e1a]/70">
              Please sign in to start a conversation with other community members.
            </p>
            <a
              href="/auth"
              className="mt-4 inline-flex rounded-lg bg-[#2d5016] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a7c2e]"
            >
              Sign In
            </a>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const conversationLoading =
    messagesLoadingKey && messagesLoadingKey === currentConversationKey;

  return (
    <div className="flex min-h-screen flex-col bg-[#fefcfb]">
      <Header />
      <main className="flex-1 py-8 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <aside className="rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#1a2e1a]/60">
                    You are signed in as
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1a2e1a]">
                    {userProfile ? formatProfileName(userProfile) : userId ? userId.slice(0, 8) + '...' : 'Loading...'}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-[#e8dcc8] bg-[#f5f1ed] px-3 py-1 text-xs font-medium">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      realtimeStatus === 'connected'
                        ? 'bg-[#4a7c2e]'
                        : realtimeStatus === 'error'
                          ? 'bg-red-500'
                          : 'bg-[#d4a574]'
                    }`}
                  />
                  <span className="text-[#1a2e1a]/70">
                    {realtimeStatus === 'connected' ? 'Connected' : realtimeStatus === 'error' ? 'Error' : 'Connecting'}
                  </span>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#1a2e1a]">
                    Conversations
                  </h2>
                  <a
                    href="/listings"
                    className="text-xs font-semibold text-[#4a7c2e] hover:text-[#2d5016] hover:underline transition-colors"
                  >
                    Browse listings
                  </a>
                </div>
                <div className="mt-3 space-y-2">
                  {partnersLoading && (
                    <p className="text-xs text-[#1a2e1a]/60">Loading partners...</p>
                  )}
                  {partnersError && (
                    <p className="text-xs text-red-600">{partnersError}</p>
                  )}
                  {!partnersLoading && partners.length === 0 && (
                    <p className="text-xs text-[#1a2e1a]/60">
                      No active conversations yet. Claim or create a listing to
                      connect with others.
                    </p>
                  )}
                  {partners.map((partner) => {
                    const isActive =
                      selectedPartner &&
                      partner.partnerId === selectedPartner.partnerId &&
                      normalizeListingId(partner.listingId) ===
                        normalizeListingId(selectedPartner.listingId);
                    return (
                      <button
                        key={`${partner.partnerId}-${partner.listingId ?? 'direct'}`}
                        onClick={() => setSelectedPartner(partner)}
                        className={`w-full rounded-lg border px-3 py-3 text-left transition ${
                          isActive
                            ? 'border-[#2d5016] bg-[#2d5016] text-white'
                            : 'border-[#e8dcc8] bg-white text-[#1a2e1a] hover:border-[#d4a574] hover:bg-[#f5f1ed]'
                        }`}
                      >
                        <p className="text-sm font-semibold">
                          {partner.partnerName}
                        </p>
                        <p className={`text-xs ${isActive ? 'text-white/80' : 'text-[#1a2e1a]/60'}`}>
                          {partner.listingTitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            <div className="space-y-6">
              <section className="rounded-xl border border-[#e8dcc8] bg-white p-6 shadow-sm">
                <div className="mb-4">
                  {selectedPartner ? (
                    <div>
                      <p className="text-sm text-[#1a2e1a]/70">
                        Messaging{' '}
                        <span className="font-semibold text-[#1a2e1a]">
                          {selectedPartner.partnerName}
                        </span>
                      </p>
                      <p className="text-xs text-[#1a2e1a]/60 mt-1">
                        About:{' '}
                        <span className="font-medium text-[#1a2e1a]">
                          {selectedPartner.listingTitle}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-[#1a2e1a]/70">
                      Select a conversation from the left to start chatting.
                    </p>
                  )}
                </div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={4}
                  disabled={!selectedPartner || sending}
                  placeholder={
                    selectedPartner
                      ? 'Say hello or coordinate a pickup…'
                      : 'Select a conversation to enable messaging.'
                  }
                  className="w-full rounded-lg border border-[#e8dcc8] bg-[#f5f1ed] px-3 py-2 text-sm text-[#1a2e1a] focus:border-[#2d5016] focus:outline-none focus:ring-2 focus:ring-[#2d5016]/20 disabled:cursor-not-allowed disabled:opacity-70"
                />
                <div className="mt-3 flex items-center justify-between text-xs text-[#1a2e1a]/60">
                  <span>Press Enter to send, Shift+Enter for a new line.</span>
                  <button
                    onClick={handleSend}
                    disabled={!selectedPartner || !message.trim() || sending}
                    className="rounded-lg bg-[#2d5016] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4a7c2e] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? 'Sending…' : 'Send message'}
                  </button>
                </div>
              </section>

              <section className="rounded-xl border border-[#e8dcc8] bg-white shadow-sm">
                <div className="border-b border-[#e8dcc8] px-6 py-4">
                  <h2 className="text-lg font-semibold text-[#1a2e1a]">
                    Conversation
                  </h2>
                  {selectedPartner ? (
                    <p className="text-sm text-[#1a2e1a]/60 mt-1">
                      Messages are visible only to you and {selectedPartner.partnerName}.
                    </p>
                  ) : (
                    <p className="text-sm text-[#1a2e1a]/60 mt-1">
                      Choose a conversation to review your history.
                    </p>
                  )}
                </div>
                <div
                  ref={conversationRef}
                  className="flex h-[440px] flex-col gap-4 overflow-y-auto px-6 py-6 bg-[#f5f1ed]/30"
                >
                  {!selectedPartner ? (
                    <div className="text-center text-sm text-[#1a2e1a]/60">
                      Select a conversation to see messages here.
                    </div>
                  ) : conversationLoading ? (
                    <div className="text-center text-sm text-[#1a2e1a]/60">
                      Loading messages…
                    </div>
                  ) : messagesError ? (
                    <div className="text-center text-sm text-red-600">
                      {messagesError}
                    </div>
                  ) : filteredMessages.length === 0 ? (
                    <div className="text-center text-sm text-[#1a2e1a]/60">
                      Say hello to kick off the conversation.
                    </div>
                  ) : (
                    filteredMessages.map((msg) => {
                      const isSelf = msg.fromUserId === userId;
                      const fromName = isSelf 
                        ? 'You' 
                        : userNameMap.get(msg.fromUserId) || buildPlaceholderName(msg.fromUserId);
                      const toName = msg.toUserId === userId
                        ? 'You'
                        : userNameMap.get(msg.toUserId) || buildPlaceholderName(msg.toUserId);
                      return (
                        <div
                          key={msg.id ?? `${msg.timestamp}-${msg.fromUserId}`}
                          className={`flex ${
                            isSelf ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg px-4 py-3 shadow-sm ${
                              isSelf
                                ? 'bg-[#4a7c2e] text-white'
                                : 'bg-white text-[#1a2e1a] border border-[#e8dcc8]'
                            }`}
                          >
                            <p className="text-[11px] opacity-70">
                              {fromName} → {toName}
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm">
                              {msg.message}
                            </p>
                            <p className="mt-2 text-[10px] opacity-70">
                              {new Date(msg.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="border-t border-[#e8dcc8] px-6 py-4 text-xs text-[#1a2e1a]/60">
                  <div className="flex items-center justify-between">
                    <span>
                      These chats are stored but only visible to participants.
                    </span>
                    <button
                      onClick={handleClearConversation}
                      disabled={!selectedPartner || filteredMessages.length === 0}
                      className="text-[#4a7c2e] underline-offset-2 hover:underline hover:text-[#2d5016] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Clear conversation
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col bg-[#fefcfb]">
          <Header />
          <div className="flex flex-1 items-center justify-center">
            <p className="text-[#1a2e1a]/60">Loading...</p>
          </div>
          <Footer />
        </div>
      }
    >
      <MessagesPageContent />
    </Suspense>
  );
}
