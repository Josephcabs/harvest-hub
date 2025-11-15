import { MAPBOX_TOKEN } from './config';

export interface GeocodeResult {
  coordinates: [number, number]; // [longitude, latitude]
  placeName: string;
}

/**
 * Geocode a zipcode using Mapbox Geocoding API
 * Returns the coordinates (longitude, latitude) and place name
 */
export async function geocodeZipcode(zipcode: string): Promise<GeocodeResult | null> {
  if (!zipcode) return null;

  // Clean zipcode - remove any whitespace, dashes, and ensure it's a string
  // For US zipcodes, we'll use just the first 5 digits if it's in extended format
  let cleanZipcode = zipcode.toString().trim().replace(/\s+/g, '').replace(/-/g, '');
  
  // If it's a US extended zipcode (9 digits), use just the first 5
  if (cleanZipcode.length === 9 && /^\d{9}$/.test(cleanZipcode)) {
    cleanZipcode = cleanZipcode.substring(0, 5);
  }
  
  // Ensure it's a valid zipcode format (5 digits for US)
  if (!/^\d{5}$/.test(cleanZipcode)) {
    console.warn('Invalid zipcode format:', zipcode, '-> cleaned:', cleanZipcode);
    // Still try to geocode it, but log a warning
  }
  
  if (!cleanZipcode) return null;

  try {
    // First try: Search specifically for postcode
    let response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(cleanZipcode)}.json?access_token=${MAPBOX_TOKEN}&types=postcode&limit=1`
    );

    if (!response.ok) {
      console.error('Geocoding API error:', response.statusText);
      return null;
    }

    let data = await response.json();

    // If no postcode results, try a more general search (without type restriction)
    if (!data.features || data.features.length === 0) {
      // Try searching with "USA" context for US zipcodes
      response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(cleanZipcode)}.json?access_token=${MAPBOX_TOKEN}&country=us&limit=1`
      );

      if (response.ok) {
        data = await response.json();
      }
    }

    // If still no results, try without any restrictions
    if (!data.features || data.features.length === 0) {
      response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(cleanZipcode)}.json?access_token=${MAPBOX_TOKEN}&limit=1`
      );

      if (response.ok) {
        data = await response.json();
      }
    }

    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const [longitude, latitude] = feature.center;
      
      // Validate coordinates
      if (typeof longitude !== 'number' || typeof latitude !== 'number' || 
          isNaN(longitude) || isNaN(latitude)) {
        console.error('Invalid coordinates returned for zipcode:', cleanZipcode);
        return null;
      }

      return {
        coordinates: [longitude, latitude],
        placeName: feature.place_name || cleanZipcode,
      };
    }

    console.warn('No geocoding results found for zipcode:', cleanZipcode);
    return null;
  } catch (error) {
    console.error('Error geocoding zipcode:', cleanZipcode, error);
    return null;
  }
}

/**
 * Geocode multiple zipcodes in parallel
 */
export async function geocodeZipcodes(zipcodes: string[]): Promise<Map<string, GeocodeResult>> {
  const results = new Map<string, GeocodeResult>();
  
  const uniqueZipcodes = Array.from(new Set(zipcodes.filter(Boolean)));
  const geocodePromises = uniqueZipcodes.map(async (zipcode) => {
    const result = await geocodeZipcode(zipcode);
    if (result) {
      results.set(zipcode, result);
    }
  });

  await Promise.all(geocodePromises);
  return results;
}

