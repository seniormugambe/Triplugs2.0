// Geolocation utility functions

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(
  coord1: Coordinates,
  coord2: Coordinates
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(coord2.latitude - coord1.latitude);
  const dLon = toRad(coord2.longitude - coord1.longitude);

  const lat1 = toRad(coord1.latitude);
  const lat2 = toRad(coord2.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m away`;
  } else if (km < 10) {
    return `${km.toFixed(1)}km away`;
  } else {
    return `${Math.round(km)}km away`;
  }
}

/**
 * Get user's current location using browser geolocation API
 */
export function getCurrentLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );
  });
}

/**
 * Sort items by distance from a given location
 */
export function sortByDistance<T extends { latitude?: number; longitude?: number }>(
  items: T[],
  userLocation: Coordinates
): T[] {
  return items
    .filter((item) => item.latitude != null && item.longitude != null)
    .sort((a, b) => {
      const distA = calculateDistance(userLocation, {
        latitude: a.latitude!,
        longitude: a.longitude!,
      });
      const distB = calculateDistance(userLocation, {
        latitude: b.latitude!,
        longitude: b.longitude!,
      });
      return distA - distB;
    });
}

/**
 * Filter items within a certain radius (in km)
 */
export function filterByRadius<T extends { latitude?: number; longitude?: number }>(
  items: T[],
  userLocation: Coordinates,
  radiusKm: number
): T[] {
  return items.filter((item) => {
    if (item.latitude == null || item.longitude == null) return false;
    const distance = calculateDistance(userLocation, {
      latitude: item.latitude,
      longitude: item.longitude,
    });
    return distance <= radiusKm;
  });
}

/**
 * Generate Google Maps URL for directions
 */
export function getDirectionsUrl(destination: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;
}

/**
 * Generate Google Maps URL for a specific location
 */
export function getLocationUrl(location: Coordinates, label?: string): string {
  const labelParam = label ? `&query=${encodeURIComponent(label)}` : '';
  return `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}${labelParam}`;
}
