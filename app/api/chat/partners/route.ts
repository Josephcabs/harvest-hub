import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

type PartnerRole = 'owner' | 'claimer' | 'ad_hoc';

interface RawPartner {
  partnerId: string;
  listingId: string;
  listingTitle: string;
  role: PartnerRole;
}

const formatName = (
  profile?:
    | {
        first_name: string | null;
        last_name: string | null;
        email: string | null;
      }
    | null
) => {
  if (!profile) return 'Community member';
  const names = [profile.first_name, profile.last_name].filter(Boolean);
  if (names.length) return names.join(' ');
  return profile.email ?? 'Community member';
};

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value;
          },
          set() {
            // Route handlers do not mutate cookies in this handler.
          },
          remove() {
            // Route handlers do not mutate cookies in this handler.
          },
        },
        global: {
          headers: {
            Authorization: request.headers.get('authorization') ?? '',
          },
        },
      }
    );
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      if (
        'message' in userError &&
        typeof userError.message === 'string' &&
        userError.message.toLowerCase().includes('auth session missing')
      ) {
        return NextResponse.json({ partners: [] }, { status: 401 });
      }
      throw userError;
    }

    if (!user) {
      return NextResponse.json({ partners: [] }, { status: 401 });
    }

    const entryMap = new Map<string, RawPartner>();
    const addEntry = (entry: RawPartner) => {
      if (!entry.partnerId || entry.partnerId === user.id) {
        return;
      }
      const key = `${entry.partnerId}:${entry.listingId}`;
      entryMap.set(key, entry);
    };

    const { data: ownedListings, error: ownedListingsError } = await supabase
      .from('listings')
      .select('id, title')
      .eq('posted_by_id', user.id);

    if (ownedListingsError) throw ownedListingsError;

    const ownedListingMap = new Map(
      (ownedListings ?? []).map((listing) => [listing.id, listing.title])
    );

    const ownedListingIds = Array.from(ownedListingMap.keys());

    if (ownedListingIds.length) {
      const { data: claimsForOwned, error: claimsError } = await supabase
        .from('claims')
        .select('listing_id, claimer_id')
        .in('listing_id', ownedListingIds);

      if (claimsError) throw claimsError;

      for (const claim of claimsForOwned ?? []) {
        if (!claim.claimer_id || !claim.listing_id) continue;
        addEntry({
          partnerId: claim.claimer_id,
          listingId: claim.listing_id,
          listingTitle:
            ownedListingMap.get(claim.listing_id) ?? 'Listing conversation',
          role: 'claimer',
        });
      }
    }

    const {
      data: claimsAsClaimer,
      error: claimsAsClaimerError,
    } = await supabase
      .from('claims')
      .select('listing_id')
      .eq('claimer_id', user.id);

    if (claimsAsClaimerError) throw claimsAsClaimerError;

    const claimedListingIds = Array.from(
      new Set(
        (claimsAsClaimer ?? [])
          .map((claim) => claim.listing_id)
          .filter(Boolean) as string[]
      )
    );

    if (claimedListingIds.length) {
      const { data: listingsForClaims, error: listingsError } = await supabase
        .from('listings')
        .select('id, title, posted_by_id')
        .in('id', claimedListingIds);

      if (listingsError) throw listingsError;

      for (const listing of listingsForClaims ?? []) {
        if (!listing.posted_by_id || !listing.id) continue;
        addEntry({
          partnerId: listing.posted_by_id,
          listingId: listing.id,
          listingTitle: listing.title ?? 'Listing conversation',
          role: 'owner',
        });
      }
    }

    const rawPartners = Array.from(entryMap.values());
    const uniquePartnerIds = Array.from(
      new Set(rawPartners.map((entry) => entry.partnerId))
    );

    const profileMap = new Map<
      string,
      {
        first_name: string | null;
        last_name: string | null;
        email: string | null;
      }
    >();

    if (uniquePartnerIds.length) {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .in('id', uniquePartnerIds);

      if (profilesError) throw profilesError;

      for (const profile of profiles ?? []) {
        if (profile.id) {
          profileMap.set(profile.id, profile);
        }
      }
    }

    const partners = rawPartners.map((entry) => ({
      partnerId: entry.partnerId,
      partnerName: formatName(profileMap.get(entry.partnerId)),
      listingId: entry.listingId,
      listingTitle: entry.listingTitle,
      role: entry.role,
    }));

    partners.sort((a, b) =>
      a.partnerName.localeCompare(b.partnerName, undefined, {
        sensitivity: 'base',
      })
    );

    return NextResponse.json({ partners });
  } catch (error) {
    console.error('Failed to fetch chat partners:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chat partners.' },
      { status: 500 }
    );
  }
}
