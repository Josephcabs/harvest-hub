import { NextRequest, NextResponse } from 'next/server';
import { listListings, ListListingsFilters } from '@/lib/listListings';

export async function GET(req: NextRequest) {
	try {
		const { searchParams } = new URL(req.url);
        console.log('searchParams', searchParams);
        console.log('req.url', req.url);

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

