/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { CityBounds } from '../cities/types';
import type { Hotel } from '../types';

export interface GeocodeResult {
    name: string;
    address: string;
    lat: number;
    lng: number;
}

/** Human-readable coordinate pair used when no address is available. */
export function formatCoordinates(lat: number, lng: number): string {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

/** Fallback hotel at raw coordinates, used when reverse geocoding is unavailable. */
export function hotelFromCoordinates(lat: number, lng: number, name = 'Dropped pin'): Hotel {
    return { name, address: formatCoordinates(lat, lng), lat, lng };
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';

interface NominatimPlace {
    lat: string;
    lon: string;
    display_name?: string;
    name?: string;
    namedetails?: Record<string, string>;
    address?: Record<string, string>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isNominatimPlace(value: unknown): value is NominatimPlace {
    return isRecord(value) && typeof value.lat === 'string' && typeof value.lon === 'string';
}

function parseCoordinate(value: string): number | null {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function trimmedNonEmpty(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

function addressFallbackName(address: Record<string, string>): string | undefined {
    return trimmedNonEmpty(
        address.hotel ?? address.tourism ?? address.building ?? address.amenity ?? address.shop ?? address.road
    );
}

function pickName(item: NominatimPlace, lat: number, lng: number, fallback: string): string {
    const named = trimmedNonEmpty(item.namedetails?.name ?? item.name);
    if (named) return named;
    const addressName = addressFallbackName(item.address ?? {});
    if (addressName) return addressName;
    const firstPart = trimmedNonEmpty(item.display_name?.split(',')[0]);
    if (firstPart) return firstPart;
    return `${fallback} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
}

function toResult(item: NominatimPlace, fallbackName: string): GeocodeResult | null {
    const lat = parseCoordinate(item.lat);
    const lng = parseCoordinate(item.lon);
    if (lat === null || lng === null) return null;
    const name = pickName(item, lat, lng, fallbackName);
    let address = item.display_name?.trim();
    if (address === undefined || address.length === 0) {
        address = formatCoordinates(lat, lng);
    }
    return { name, address, lat, lng };
}

/**
 * Search for hotels, addresses and landmarks inside a city's bounding box.
 * Nominatim asks that requests are user-triggered (no autocomplete), so call this on submit.
 */
export async function searchCity(query: string, bounds: CityBounds, signal?: AbortSignal): Promise<GeocodeResult[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const params = new URLSearchParams({
        q: trimmed,
        format: 'jsonv2',
        limit: '5',
        addressdetails: '1',
        namedetails: '1',
        viewbox: `${bounds.west},${bounds.north},${bounds.east},${bounds.south}`,
        bounded: '1',
        'accept-language': 'en',
    });

    const response = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
        signal: signal ?? null,
        headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
        throw new Error(`Address lookup failed (${response.status})`);
    }

    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) return [];
    return data
        .filter(isNominatimPlace)
        .map(item => toResult(item, 'Hotel'))
        .filter((item): item is GeocodeResult => item !== null);
}

/** Turn map coordinates into a human-friendly hotel name/address. */
export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<GeocodeResult> {
    const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lng),
        format: 'jsonv2',
        zoom: '18',
        addressdetails: '1',
        namedetails: '1',
        'accept-language': 'en',
    });

    const response = await fetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`, {
        signal: signal ?? null,
        headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
        throw new Error(`Reverse lookup failed (${response.status})`);
    }
    const data: unknown = await response.json();
    const result = isNominatimPlace(data) ? toResult(data, 'Dropped pin') : null;
    return result ?? hotelFromCoordinates(lat, lng);
}
