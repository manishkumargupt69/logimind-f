// src/app/core/ola-maps/ola-maps.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OLA_MAPS_CONFIG } from './ola-maps.config';

export interface OlaLatLng {
  lat: number;
  lng: number;
}

export interface OlaDirectionsRequest {
  origin: string;           // "lat,lng" or place name
  destination: string;      // "lat,lng" or place name
  waypoints?: string[];     // ["lat,lng", ...]
  mode?: 'driving' | 'walking' | 'bicycling' | 'transit';
  alternatives?: boolean;
}

export interface OlaDistanceMatrixRequest {
  origins: string[];        // ["lat,lng", ...]
  destinations: string[];   // ["lat,lng", ...]
  mode?: 'driving' | 'walking';
}

export interface OlaAutocompleteRequest {
  input: string;
  location?: string;        // "lat,lng" bias center
  radius?: number;          // meters
  language?: string;
}

export interface OlaGeocodeRequest {
  address: string;
  language?: string;
}

export interface OlaReverseGeocodeRequest {
  latlng: string;           // "lat,lng"
  language?: string;
}

export interface OlaNearbySearchRequest {
  location: string;         // "lat,lng"
  radius: number;
  type?: string;
  keyword?: string;
  rankby?: 'distance' | 'prominence';
}

export interface OlaTextSearchRequest {
  query: string;
  location?: string;        // "lat,lng"
  radius?: number;
}

export interface OlaSnapToRoadRequest {
  points: string;           // "lat,lng|lat,lng|..."
  enhancePath?: boolean;
}

@Injectable({ providedIn: 'root' })
export class OlaMapsService {
  private http = inject(HttpClient);
  private cfg = OLA_MAPS_CONFIG;

  private url(endpoint: string): string {
    return `${this.cfg.baseUrl}${endpoint}`;
  }

  private authParams(extra: Record<string, any> = {}): HttpParams {
    let params = new HttpParams().set('api_key', this.cfg.apiKey);
    Object.entries(extra).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        if (Array.isArray(v)) {
          v.forEach(item => (params = params.append(k, item)));
        } else {
          params = params.set(k, String(v));
        }
      }
    });
    return params;
  }

  // ── Routing ──────────────────────────────────────────────────────────────

  getDirections(req: OlaDirectionsRequest): Observable<any> {
    const params = this.authParams({
      origin: req.origin,
      destination: req.destination,
      waypoints: req.waypoints?.join('|'),
      mode: req.mode ?? 'driving',
      alternatives: req.alternatives ?? false,
    });
    return this.http.get(this.url(this.cfg.endpoints.directions), { params });
  }

  getDistanceMatrix(req: OlaDistanceMatrixRequest): Observable<any> {
    const params = this.authParams({
      origins: req.origins.join('|'),
      destinations: req.destinations.join('|'),
      mode: req.mode ?? 'driving',
    });
    return this.http.get(this.url(this.cfg.endpoints.distanceMatrix), { params });
  }

  // ── Places ───────────────────────────────────────────────────────────────

  autocomplete(req: OlaAutocompleteRequest): Observable<any> {
    const params = this.authParams({
      input: req.input,
      location: req.location,
      radius: req.radius,
      language: req.language ?? 'en',
    });
    return this.http.get(this.url(this.cfg.endpoints.autocomplete), { params });
  }

  geocode(req: OlaGeocodeRequest): Observable<any> {
    const params = this.authParams({
      address: req.address,
      language: req.language ?? 'en',
    });
    return this.http.get(this.url(this.cfg.endpoints.geocode), { params });
  }

  reverseGeocode(req: OlaReverseGeocodeRequest): Observable<any> {
    const params = this.authParams({
      latlng: req.latlng,
      language: req.language ?? 'en',
    });
    return this.http.get(this.url(this.cfg.endpoints.reverseGeocode), { params });
  }

  getPlaceDetails(placeId: string): Observable<any> {
    const params = this.authParams({ place_id: placeId });
    return this.http.get(this.url(this.cfg.endpoints.placeDetails), { params });
  }

  nearbySearch(req: OlaNearbySearchRequest): Observable<any> {
    const params = this.authParams({
      location: req.location,
      radius: req.radius,
      type: req.type,
      keyword: req.keyword,
      rankby: req.rankby,
    });
    return this.http.get(this.url(this.cfg.endpoints.nearbySearch), { params });
  }

  textSearch(req: OlaTextSearchRequest): Observable<any> {
    const params = this.authParams({
      query: req.query,
      location: req.location,
      radius: req.radius,
    });
    return this.http.get(this.url(this.cfg.endpoints.textSearch), { params });
  }

  // ── Roads ─────────────────────────────────────────────────────────────────

  snapToRoad(req: OlaSnapToRoadRequest): Observable<any> {
    const params = this.authParams({
      points: req.points,
      enhancePath: req.enhancePath ?? true,
    });
    return this.http.get(this.url(this.cfg.endpoints.snapToRoad), { params });
  }

  nearestRoads(latlng: string): Observable<any> {
    const params = this.authParams({ points: latlng });
    return this.http.get(this.url(this.cfg.endpoints.nearestRoads), { params });
  }

  speedLimits(points: string): Observable<any> {
    const params = this.authParams({ points });
    return this.http.get(this.url(this.cfg.endpoints.speedLimits), { params });
  }

  // ── Map Tiles ─────────────────────────────────────────────────────────────

  getTileUrl(styleId: string = 'default'): string {
    return `${this.cfg.baseUrl}${this.cfg.endpoints.tileUrl
      .replace('{styleId}', styleId)}?api_key=${this.cfg.apiKey}`;
  }

  getStaticMapUrl(lat: number, lng: number, zoom = 14, width = 600, height = 400, styleId = 'default'): string {
    return `${this.cfg.baseUrl}${this.cfg.endpoints.staticMap
      .replace('{styleId}', styleId)
      .replace('{lon}', String(lng))
      .replace('{lat}', String(lat))
      .replace('{zoom}', String(zoom))
      .replace('{width}', String(width))
      .replace('{height}', String(height))}?api_key=${this.cfg.apiKey}`;
  }
}