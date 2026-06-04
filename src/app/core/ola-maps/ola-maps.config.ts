// src/app/core/ola-maps/ola-maps.config.ts

export const OLA_MAPS_CONFIG = {
  apiKey: '4x7VDkY21b4pOhhG6EPkljSQ5AnpptLGIrsRvE36',
  clientId: '82afe5c3-4148-4a99-930d-52336367232e',
  clientSecret: '180711a185d44cd388c42b988abb829c',

  baseUrl: 'https://api.olamaps.io',

  endpoints: {
    // Routing
    directions:        '/routing/v1/directions',
    distanceMatrix:    '/routing/v1/distanceMatrix',
    // Places
    autocomplete:      '/places/v1/autocomplete',
    geocode:           '/places/v1/geocode',
    reverseGeocode:    '/places/v1/reverse-geocode',
    placeDetails:      '/places/v1/details',
    nearbySearch:      '/places/v1/nearbysearch',
    textSearch:        '/places/v1/textsearch',
    // Map Tiles
    tileUrl:           '/tiles/v1/styles/{styleId}/tiles/{z}/{x}/{y}',
    staticMap:         '/tiles/v1/styles/{styleId}/static/{lon},{lat},{zoom}/{width}x{height}.png',
    // Roads
    snapToRoad:        '/roads/v1/snapToRoads',
    nearestRoads:      '/roads/v1/nearestRoads',
    speedLimits:       '/roads/v1/speedLimits',
  }
} as const;