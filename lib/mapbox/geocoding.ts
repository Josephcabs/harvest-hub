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

  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(zipcode)}.json?access_token=${MAPBOX_TOKEN}&types=postcode&limit=1`
    );

    if (!response.ok) {
      console.error('Geocoding API error:', response.statusText);
      return null;
    }

    const data = await response.json();

    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const [longitude, latitude] = feature.center;
      return {
        coordinates: [longitude, latitude],
        placeName: feature.place_name || zipcode,
      };
    }

    return null;
  } catch (error) {
    console.error('Error geocoding zipcode:', error);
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

