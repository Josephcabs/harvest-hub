import { NextRequest, NextResponse } from "next/server";
import {
  listListings,
  type ListListingsFilters,
  createListing,
} from "@/lib/listings";
import type { CreateListingInput } from "@/types/listing";

export async function GET(req: NextRequest) {
	try {
		const { searchParams } = new URL(req.url);

		const filters: ListListingsFilters = {};

		const status = searchParams.get('status');
		if (status) {
		  filters.status = status as 'available' | 'claimed' | 'completed';
		}
	
		const category = searchParams.get('category');
		if (category) {
		  filters.category = category;
		}
	
		const zipcode = searchParams.get('zipcode');
		if (zipcode) {
		  filters.zipcode = zipcode;
		}

		const listings = await listListings(filters);
		
		return NextResponse.json({ listings });
	} catch (error) {
		console.error('Error fetching listings:', error);
		return NextResponse.json(
			{ error: 'Failed to fetch listings' },
			{ status: 500 }
		);
	}
}

	export async function POST(req: NextRequest) {
		try {
			const body = (await req.json()) as CreateListingInput;
	
			const newListing = await createListing(body as any);
	
			return NextResponse.json(newListing, { status: 201 });
		} catch (error) {
			console.error("Error creating listing:", error);
			return NextResponse.json(
				{ error: "Failed to create listing" },
				{ status: 500 }
			);
		}
	}


