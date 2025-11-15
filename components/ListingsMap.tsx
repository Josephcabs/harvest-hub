'use client';

import { useEffect, useState } from 'react';
import { Map as MapboxMap, Marker, Popup } from 'react-map-gl';
import type { ViewStateChangeEvent } from 'react-map-gl';
import type { Listing } from '@/lib/supabase/types';
import { MAPBOX_TOKEN } from '@/lib/mapbox/config';
import { geocodeZipcodes } from '@/lib/mapbox/geocoding';
import Link from 'next/link';

interface ListingsMapProps {
  listings: Listing[];
}

interface ListingWithCoords extends Listing {
  coordinates?: [number, number];
  placeName?: string;
  originalCoordinates?: [number, number]; // For clustered markers
  clusterCount?: number; // Number of listings at this location
}

export default function ListingsMap({ listings }: ListingsMapProps) {
  const [listingsWithCoords, setListingsWithCoords] = useState<ListingWithCoords[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState<ListingWithCoords | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [viewState, setViewState] = useState({
    latitude: 37.7749,
    longitude: -122.4194,
    zoom: 10,
  });

  useEffect(() => {
    async function loadCoordinates() {
      setLoading(true);
      
      // Get unique zipcodes from listings and normalize them
      const zipcodes = Array.from(
        new Set(
          listings
            .map(listing => listing.zipcode)
            .filter((zipcode): zipcode is string => Boolean(zipcode))
            .map(zip => {
              // Normalize zipcode format
              const cleaned = zip.toString().trim().replace(/\s+/g, '').replace(/-/g, '');
              // Use first 5 digits if extended format
              return cleaned.length === 9 && /^\d{9}$/.test(cleaned) 
                ? cleaned.substring(0, 5) 
                : cleaned;
            })
        )
      );

      if (zipcodes.length === 0) {
        setLoading(false);
        return;
      }

      // Geocode all zipcodes
      const geocodeResults = await geocodeZipcodes(zipcodes);

      console.log('Geocoding results:', {
        zipcodesRequested: zipcodes,
        zipcodesFound: Array.from(geocodeResults.keys()),
        results: Array.from(geocodeResults.entries()).map(([zip, result]) => ({
          zipcode: zip,
          coordinates: result.coordinates,
          placeName: result.placeName,
        })),
      });

      // Helper function to normalize zipcode for matching
      const normalizeZipcode = (zip: string): string => {
        const cleaned = zip.toString().trim().replace(/\s+/g, '').replace(/-/g, '');
        return cleaned.length === 9 && /^\d{9}$/.test(cleaned) 
          ? cleaned.substring(0, 5) 
          : cleaned;
      };

      // Map listings with their coordinates
      const listingsWithCoordinates = listings.map(listing => {
        if (listing.zipcode) {
          const normalizedZip = normalizeZipcode(listing.zipcode);
          
          // Try exact match first, then normalized match
          let result = geocodeResults.get(listing.zipcode) || geocodeResults.get(normalizedZip);
          
          if (result) {
            const listingWithCoords = {
              ...listing,
              coordinates: result.coordinates,
              placeName: result.placeName,
            };
            console.log(`Listing "${listing.title}" (${listing.zipcode} -> ${normalizedZip}):`, {
              coordinates: listingWithCoords.coordinates,
              placeName: listingWithCoords.placeName,
            });
            return listingWithCoords;
          } else {
            console.warn(`No coordinates found for listing "${listing.title}" with zipcode: ${listing.zipcode} (normalized: ${normalizedZip})`);
          }
        }
        return listing;
      }).filter(listing => listing.coordinates !== undefined) as ListingWithCoords[];

      console.log(`Successfully geocoded ${listingsWithCoordinates.length} out of ${listings.length} listings`);
      
      // Group listings by coordinates and add offsets for overlapping markers
      const coordinateGroups = new Map<string, ListingWithCoords[]>();
      listingsWithCoordinates.forEach(listing => {
        const coordKey = `${listing.coordinates![0]},${listing.coordinates![1]}`;
        if (!coordinateGroups.has(coordKey)) {
          coordinateGroups.set(coordKey, []);
        }
        coordinateGroups.get(coordKey)!.push(listing);
      });

      // Add offsets to overlapping markers with better spacing
      const listingsWithOffsets: ListingWithCoords[] = [];
      coordinateGroups.forEach((groupListings, coordKey) => {
        if (groupListings.length === 1) {
          // Single listing, no offset needed
          listingsWithOffsets.push(groupListings[0]);
        } else {
          // Multiple listings at same location - add grid/spiral offset
          const [baseLng, baseLat] = groupListings[0].coordinates!;
          const count = groupListings.length;
          
          // Calculate grid size for better distribution
          const gridSize = Math.ceil(Math.sqrt(count));
          // Scale offset based on cluster size - larger clusters need more spread
          const baseOffset = Math.min(0.015, 0.003 + (count * 0.0002)); // Up to ~1.5km spread
          
          groupListings.forEach((listing, index) => {
            let offsetLng: number;
            let offsetLat: number;
            
            if (count <= 9) {
              // For small clusters, use a 3x3 grid pattern
              const row = Math.floor(index / 3);
              const col = index % 3;
              offsetLng = baseLng + ((col - 1) * baseOffset);
              offsetLat = baseLat + ((row - 1) * baseOffset);
            } else if (count <= 25) {
              // For medium clusters, use a 5x5 grid
              const row = Math.floor(index / 5);
              const col = index % 5;
              offsetLng = baseLng + ((col - 2) * baseOffset * 0.6);
              offsetLat = baseLat + ((row - 2) * baseOffset * 0.6);
            } else {
              // For large clusters (like 67), use a wider spiral pattern
              const angle = (index * 137.5) * (Math.PI / 180); // Golden angle
              // Much larger radius for big clusters
              const radius = baseOffset * (0.3 + Math.sqrt(index) * 0.4);
              offsetLng = baseLng + (radius * Math.cos(angle));
              offsetLat = baseLat + (radius * Math.sin(angle));
            }
            
            listingsWithOffsets.push({
              ...listing,
              coordinates: [offsetLng, offsetLat],
              // Store original coordinates and count for popup
              originalCoordinates: [baseLng, baseLat],
              clusterCount: groupListings.length,
            });
          });
        }
      });

      setListingsWithCoords(listingsWithOffsets);

      // Set initial viewState to center on listings (use original coordinates before offsets)
      if (listingsWithCoordinates.length > 0) {
        const coordinates = listingsWithCoordinates.map(l => l.coordinates!);
        
        // Calculate bounds
        const lats = coordinates.map(c => c[1]);
        const lngs = coordinates.map(c => c[0]);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);
        
        // Center on all listings
        const centerLat = (minLat + maxLat) / 2;
        const centerLng = (minLng + maxLng) / 2;
        
        // Calculate zoom based on bounds
        const latDiff = maxLat - minLat;
        const lngDiff = maxLng - minLng;
        const maxDiff = Math.max(latDiff, lngDiff);
        
        let zoom = 10;
        if (maxDiff > 0.1) zoom = 9;
        if (maxDiff > 0.5) zoom = 8;
        if (maxDiff > 1) zoom = 7;
        if (maxDiff < 0.01) zoom = 12;
        
        setViewState({
          latitude: centerLat,
          longitude: centerLng,
          zoom,
        });
      }

      setLoading(false);
    }

    loadCoordinates();
  }, [listings]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return '#4a7c2e';
      case 'claimed':
        return '#d4a574';
      case 'completed':
        return '#f5f1ed';
      default:
        return '#1a2e1a';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'claimed':
        return 'Claimed';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  const requestUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }

    setLocationLoading(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([longitude, latitude]);
        setLocationLoading(false);
        
        // Optionally center map on user location
        setViewState({
          latitude,
          longitude,
          zoom: 12,
        });
      },
      (error) => {
        setLocationLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location access denied. Please enable location permissions in your browser settings.');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information unavailable.');
            break;
          case error.TIMEOUT:
            setLocationError('Location request timed out.');
            break;
          default:
            setLocationError('An error occurred while retrieving your location.');
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const clearUserLocation = () => {
    setUserLocation(null);
    setLocationError(null);
  };

  if (loading) {
    return (
      <div className="w-full h-[600px] rounded-xl border border-[#e8dcc8] bg-white flex items-center justify-center">
        <p className="text-[#1a2e1a]/60">Loading map...</p>
      </div>
    );
  }

  if (listingsWithCoords.length === 0) {
    return (
      <div className="w-full h-[600px] rounded-xl border border-[#e8dcc8] bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#1a2e1a]/60 mb-2">No listings with location data found</p>
          <p className="text-sm text-[#1a2e1a]/50">Listings need a valid zipcode to appear on the map</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-[600px] rounded-xl border border-[#e8dcc8] bg-white overflow-hidden shadow-sm relative">
      {/* Location Control Button */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        {!userLocation ? (
          <button
            onClick={requestUserLocation}
            disabled={locationLoading}
            className="bg-white rounded-lg shadow-lg px-4 py-2 text-sm font-medium text-[#1a2e1a] hover:bg-[#f5f1ed] transition-colors border border-[#e8dcc8] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Show my location"
          >
            {locationLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Locating...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                My Location
              </>
            )}
          </button>
        ) : (
          <button
            onClick={clearUserLocation}
            className="bg-[#2d5016] rounded-lg shadow-lg px-4 py-2 text-sm font-medium text-white hover:bg-[#4a7c2e] transition-colors flex items-center gap-2"
            title="Hide my location"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Hide Location
          </button>
        )}
      </div>

      {/* Location Error Message */}
      {locationError && (
        <div className="absolute top-4 left-4 z-10 bg-white rounded-lg shadow-lg px-4 py-2 text-sm text-[#1a2e1a] border border-[#e8dcc8] max-w-xs">
          <div className="flex items-start gap-2">
            <svg className="w-4 h-4 text-[#d97757] flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-medium text-[#d97757] mb-1">Location Unavailable</p>
              <p className="text-xs text-[#1a2e1a]/70">{locationError}</p>
            </div>
            <button
              onClick={() => setLocationError(null)}
              className="ml-2 text-[#1a2e1a]/50 hover:text-[#1a2e1a]"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <MapboxMap
        mapboxAccessToken={MAPBOX_TOKEN}
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
      >
        {listingsWithCoords.map((listing) => {
          const [lng, lat] = listing.coordinates!;
          
          // Validate coordinates before rendering
          if (typeof lng !== 'number' || typeof lat !== 'number' || 
              isNaN(lng) || isNaN(lat) ||
              lng < -180 || lng > 180 || lat < -90 || lat > 90) {
            console.error(`Invalid coordinates for listing ${listing.id}:`, [lng, lat]);
            return null;
          }

          return (
            <Marker
              key={listing.id}
              longitude={lng}
              latitude={lat}
              anchor="bottom"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setSelectedListing(listing);
              }}
            >
            <div className="relative">
              <div
                className="cursor-pointer relative"
                style={{
                  width: 32,
                  height: 32,
                  backgroundColor: getStatusColor(listing.status),
                  borderRadius: '50%',
                  border: '2px solid white',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              {/* Show count badge if multiple listings at this location */}
              {listing.clusterCount && listing.clusterCount > 1 && (
                <div
                  className="absolute -top-1 -right-1 bg-[#2d5016] text-white text-xs font-bold rounded-full flex items-center justify-center"
                  style={{
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 4px',
                    fontSize: '10px',
                    border: '2px solid white',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  }}
                  title={`${listing.clusterCount} listings at this location`}
                >
                  {listing.clusterCount}
                </div>
              )}
            </div>
          </Marker>
          );
        })}

        {/* User Location Marker */}
        {userLocation && (
          <Marker
            longitude={userLocation[0]}
            latitude={userLocation[1]}
            anchor="center"
          >
            <div className="relative">
              {/* Pulsing animation circle */}
              <div
                className="absolute inset-0 rounded-full animate-ping"
                style={{
                  backgroundColor: '#2d5016',
                  opacity: 0.3,
                  width: 40,
                  height: 40,
                  marginLeft: -20,
                  marginTop: -20,
                }}
              />
              {/* Main marker */}
              <div
                className="relative cursor-pointer"
                style={{
                  width: 24,
                  height: 24,
                  backgroundColor: '#2d5016',
                  borderRadius: '50%',
                  border: '3px solid white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    backgroundColor: 'white',
                    borderRadius: '50%',
                  }}
                />
              </div>
            </div>
          </Marker>
        )}

        {selectedListing && (
          <Popup
            longitude={selectedListing.coordinates![0]}
            latitude={selectedListing.coordinates![1]}
            anchor="bottom"
            onClose={() => setSelectedListing(null)}
            closeButton={true}
            closeOnClick={false}
            className="mapbox-popup"
          >
            <div className="p-3 max-w-xs">
              <Link
                href={`/listings/${selectedListing.id}`}
                className="block hover:underline"
              >
                <h3 className="font-semibold text-[#1a2e1a] mb-1">
                  {selectedListing.title}
                </h3>
              </Link>
              
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="px-2 py-1 text-xs font-medium rounded-full text-white"
                  style={{ backgroundColor: getStatusColor(selectedListing.status) }}
                >
                  {getStatusLabel(selectedListing.status)}
                </span>
                <span className="px-2 py-1 text-xs font-medium text-[#2d5016] bg-[#f5f1ed] rounded-full">
                  {selectedListing.category}
                </span>
              </div>

              {selectedListing.description && (
                <p className="text-sm text-[#1a2e1a]/70 mb-2 line-clamp-2">
                  {selectedListing.description}
                </p>
              )}

              {selectedListing.zipcode && (
                <p className="text-xs text-[#1a2e1a]/60 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {selectedListing.zipcode}
                </p>
              )}

              <Link
                href={`/listings/${selectedListing.id}`}
                className="mt-2 inline-block text-sm text-[#2d5016] hover:underline font-medium"
              >
                View Details →
              </Link>
            </div>
          </Popup>
        )}
      </MapboxMap>
    </div>
  );
}

