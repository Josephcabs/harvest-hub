export interface DirectMessageRequest {
  toUserId: string;
  message: string;
  listingId?: string | null;
  listingTitle?: string | null;
  id?: string;
  timestamp?: string;
}

export interface DirectMessagePayload extends DirectMessageRequest {
  fromUserId: string;
  timestamp: string;
}

export type ChatPartnerRole = 'owner' | 'claimer' | 'ad_hoc';

export interface ChatPartner {
  partnerId: string;
  partnerName: string;
  listingId: string | null;
  listingTitle: string;
  role: ChatPartnerRole;
}
