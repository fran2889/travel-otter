/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { Hotel } from '../types';

export interface CityStorageKeys {
    favourites: string;
    schedule: string;
    hotel: string;
    flights: string;
    tripDates: string;
    setupDismissed: string;
}

/** Per-city storage namespace so favourites, plans and trip details never collide across cities. */
export function cityStorageKeys(cityId: string): CityStorageKeys {
    const prefix = `travel-otter:v1:${cityId}`;
    return {
        favourites: `${prefix}:favourites`,
        schedule: `${prefix}:schedule`,
        hotel: `${prefix}:hotel`,
        flights: `${prefix}:flights`,
        tripDates: `${prefix}:trip-dates`,
        setupDismissed: `${prefix}:setup-dismissed`,
    };
}

/** App-wide preferences shared across cities. */
export const GLOBAL_STORAGE_KEYS = {
    currency: 'travel-otter:v1:currency',
    exchangeRate: 'travel-otter:v1:exchange-rate',
    installDismissed: 'travel-otter:v1:install-dismissed',
} as const;

function getStorage(): Storage | null {
    try {
        if (typeof window === 'undefined') return null;
        return window.localStorage;
    } catch {
        return null;
    }
}

/** Read JSON from localStorage, returning the fallback on any error or validation failure. */
export function readStore<T>(key: string, fallback: T, validate: (value: unknown) => T | null): T {
    const storage = getStorage();
    if (!storage) return fallback;
    try {
        const raw = storage.getItem(key);
        if (raw === null) return fallback;
        const parsed: unknown = JSON.parse(raw);
        const validated = validate(parsed);
        return validated === null ? fallback : validated;
    } catch {
        return fallback;
    }
}

/** Write JSON to localStorage. Silently ignores quota or private-mode failures. */
export function writeStore(key: string, value: unknown): boolean {
    const storage = getStorage();
    if (!storage) return false;
    try {
        storage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

function isValidLatitude(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
}

function isValidLongitude(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;
}

export function sanitizeHotel(value: unknown): Hotel | null {
    if (typeof value !== 'object' || value === null) return null;
    const candidate = value as Partial<Hotel>;
    if (typeof candidate.name !== 'string' || candidate.name.trim() === '') return null;
    if (typeof candidate.address !== 'string') return null;
    const lat = candidate.lat;
    if (!isValidLatitude(lat)) return null;
    const lng = candidate.lng;
    if (!isValidLongitude(lng)) return null;
    return {
        name: candidate.name.slice(0, 120),
        address: candidate.address.slice(0, 240),
        lat,
        lng,
    };
}
