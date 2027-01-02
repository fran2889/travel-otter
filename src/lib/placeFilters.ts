/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { Currency, ExchangeRate, ExploreFilters, Place } from '../types';
import { matchesPlaceSearch } from './placeSearch';

export const DEFAULT_EXPLORE_FILTERS: ExploreFilters = {
    category: 'all',
    freeOnly: false,
    favouritesOnly: false,
    hidePlanned: false,
    query: '',
};

export interface PlaceFilterContext {
    favouriteIds: ReadonlySet<string>;
    plannedIds?: ReadonlySet<string>;
    currency: Currency;
    exchangeRate: ExchangeRate;
}

export function filterPlaces(places: readonly Place[], filters: ExploreFilters, context: PlaceFilterContext): Place[] {
    return places.filter(place => {
        if (filters.category !== 'all' && place.category !== filters.category) return false;
        if (filters.freeOnly && place.minCost !== 0) return false;
        if (filters.favouritesOnly && !context.favouriteIds.has(place.id)) return false;
        if (filters.hidePlanned && context.plannedIds?.has(place.id)) return false;
        return matchesPlaceSearch(place, filters.query, context.currency, context.exchangeRate);
    });
}

export function countActiveFilters(filters: ExploreFilters): number {
    return (
        (filters.category !== 'all' ? 1 : 0) +
        (filters.freeOnly ? 1 : 0) +
        (filters.favouritesOnly ? 1 : 0) +
        (filters.hidePlanned ? 1 : 0) +
        (filters.query.trim() ? 1 : 0)
    );
}
