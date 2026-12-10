// Offline Maharashtra district coordinates lookup map (latitude, longitude)
export interface DistrictCoord {
  district: string
  lat: number
  lng: number
}

export const MAHARASHTRA_DISTRICT_COORDS: DistrictCoord[] = [
  { district: 'AMRAVATI', lat: 20.9374, lng: 77.7796 },
  { district: 'AKOLA', lat: 20.7002, lng: 77.0082 },
  { district: 'AURANGABAD', lat: 19.8762, lng: 75.3433 },
  { district: 'BEED', lat: 18.9891, lng: 75.7601 },
  { district: 'BHANDARA', lat: 21.1714, lng: 79.6548 },
  { district: 'BULDHANA', lat: 20.5294, lng: 76.1837 },
  { district: 'CHANDRAPUR', lat: 19.9615, lng: 79.2961 },
  { district: 'DHULE', lat: 20.9042, lng: 74.7749 },
  { district: 'GADCHIROLI', lat: 20.1825, lng: 80.0000 },
  { district: 'GONDIA', lat: 21.4624, lng: 80.1961 },
  { district: 'HINGOLI', lat: 19.7173, lng: 77.1472 },
  { district: 'JALGAON', lat: 21.0077, lng: 75.5626 },
  { district: 'JALNA', lat: 19.8410, lng: 75.8864 },
  { district: 'KOLHAPUR', lat: 16.7050, lng: 74.2433 },
  { district: 'LATUR', lat: 18.4088, lng: 76.5604 },
  { district: 'MUMBAI CITY', lat: 18.9388, lng: 72.8353 },
  { district: 'MUMBAI SUBURBAN', lat: 19.1176, lng: 72.8481 },
  { district: 'NAGPUR', lat: 21.1458, lng: 79.0882 },
  { district: 'NANDED', lat: 19.1383, lng: 77.3210 },
  { district: 'NANDURBAR', lat: 21.3712, lng: 74.2404 },
  { district: 'NASHIK', lat: 19.9975, lng: 73.7898 },
  { district: 'OSMANABAD', lat: 18.1861, lng: 76.0419 },
  { district: 'PALGHAR', lat: 19.6936, lng: 72.7655 },
  { district: 'PARBHANI', lat: 19.2608, lng: 76.7748 },
  { district: 'PUNE', lat: 18.5204, lng: 73.8567 },
  { district: 'RAIGAD', lat: 18.5158, lng: 73.1822 },
  { district: 'RATNAGIRI', lat: 16.9902, lng: 73.3120 },
  { district: 'SANGLI', lat: 16.8524, lng: 74.5815 },
  { district: 'SATARA', lat: 17.6805, lng: 74.0183 },
  { district: 'SINDHUDURG', lat: 16.1219, lng: 73.7088 },
  { district: 'SOLAPUR', lat: 17.6599, lng: 75.9064 },
  { district: 'THANE', lat: 19.2183, lng: 72.9781 },
  { district: 'WARDHA', lat: 20.7453, lng: 78.6022 },
  { district: 'WASHIM', lat: 20.1084, lng: 77.1350 },
  { district: 'YAVATMAL', lat: 20.3888, lng: 78.1204 }
]

/** Computes Haversine distance in km between two lat/lng points */
export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Radius of earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export function findNearestDistrict(lat: number, lng: number): { district: string; distanceKm: number } {
  let minDistance = Infinity
  let nearest = MAHARASHTRA_DISTRICT_COORDS[0].district

  for (const item of MAHARASHTRA_DISTRICT_COORDS) {
    const dist = getDistanceKm(lat, lng, item.lat, item.lng)
    if (dist < minDistance) {
      minDistance = dist
      nearest = item.district
    }
  }

  return { district: nearest, distanceKm: Math.round(minDistance) }
}
