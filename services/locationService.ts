import { Coordinates } from '../types';

export interface LocationResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

/**
 * Search for a location using OpenStreetMap Nominatim API.
 */
export const searchLocations = async (query: string): Promise<LocationResult[]> => {
  if (!query || query.length < 3) return [];

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
      {
        headers: {
          'User-Agent': 'NanoTraveler_Demo/1.0'
        }
      }
    );

    if (!response.ok) throw new Error('Search failed');
    return await response.json();
  } catch (error) {
    console.error('Location search error:', error);
    return [];
  }
};