'use client';

import { useEffect, useState } from 'react';
import Map, { Marker, Popup, ViewStateChangeEvent } from 'react-map-gl';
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
      
      // Get unique zipcodes from listings
      const zipcodes = listings
        .map(listing => listing.zipcode)
        .filter((zipcode): zipcode is string => Boolean(zipcode));

      if (zipcodes.length === 0) {
        setLoading(false);
        return;
      }

      // Geocode all zipcodes
      const geocodeResults = await geocodeZipcodes(zipcodes);

      // Map listings with their coordinates
      const listingsWithCoordinates = listings.map(listing => {
        if (listing.zipcode && geocodeResults.has(listing.zipcode)) {
          const result = geocodeResults.get(listing.zipcode)!;
          return {
            ...listing,
            coordinates: result.coordinates,
            placeName: result.placeName,
          };
        }
        return listing;
      }).filter(listing => listing.coordinates !== undefined) as ListingWithCoords[];

      setListingsWithCoords(listingsWithCoordinates);

      // Set initial viewState to center on listings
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

      <Map
        mapboxAccessToken={MAPBOX_TOKEN}
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/light-v11"
      >
        {listingsWithCoords.map((listing) => (
          <Marker
            key={listing.id}
            longitude={listing.coordinates![0]}
            latitude={listing.coordinates![1]}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setSelectedListing(listing);
            }}
          >
            <div
              className="cursor-pointer"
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
          </Marker>
        ))}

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
      </Map>
    </div>
  );
}

