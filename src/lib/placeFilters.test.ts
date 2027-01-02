/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { describe, expect, it } from 'vitest';

import { warsaw } from '../cities/warsaw';
import type { ExploreFilters } from '../types';
import { DEFAULT_EXCHANGE_RATE } from './currency';
import { countActiveFilters, DEFAULT_EXPLORE_FILTERS, filterPlaces, type PlaceFilterContext } from './placeFilters';

const context: PlaceFilterContext = {
    favouriteIds: new Set(['royal-castle']),
    currency: 'PLN',
    exchangeRate: DEFAULT_EXCHANGE_RATE,
};

function filters(patch: Partial<ExploreFilters> = {}): ExploreFilters {
    return { ...DEFAULT_EXPLORE_FILTERS, ...patch };
}

describe('shared place filters', () => {
    it('matches queries without requiring Polish diacritics', () => {
        const lazienki = filterPlaces(warsaw.places, filters({ query: 'lazienki' }), context);
        expect(lazienki.some(place => place.id === 'lazienki')).toBe(true);
        expect(filterPlaces(warsaw.places, filters({ query: 'ŁAZIENKI' }), context).map(place => place.id)).toEqual(
            lazienki.map(place => place.id)
        );
        expect(filterPlaces(warsaw.places, filters({ query: '   ' }), context)).toHaveLength(warsaw.places.length);
    });

    it('combines category, free, favourites and search filters', () => {
        const paczki = filterPlaces(warsaw.places, filters({ query: 'paczki' }), context);
        expect(paczki.map(place => place.id)).toEqual(['blikle']);

        const freeOutdoors = filterPlaces(warsaw.places, filters({ category: 'outdoors', freeOnly: true }), context);
        expect(freeOutdoors).toHaveLength(6);
        expect(freeOutdoors.every(place => place.category === 'outdoors' && place.minCost === 0)).toBe(true);

        const favourites = filterPlaces(warsaw.places, filters({ favouritesOnly: true }), context);
        expect(favourites.map(place => place.id)).toEqual(['royal-castle']);

        expect(filterPlaces(warsaw.places, filters(), context)).toHaveLength(warsaw.places.length);
    });

    it('hides places already added to the plan when asked', () => {
        const planned = new Set(['royal-castle', 'walks', 'gurudev-masterclass']);
        const hidden = filterPlaces(warsaw.places, filters({ hidePlanned: true }), { ...context, plannedIds: planned });
        expect(hidden).toHaveLength(warsaw.places.length - planned.size);
        expect(hidden.some(place => planned.has(place.id))).toBe(false);
        // Without the filter, planned places stay in the list.
        expect(filterPlaces(warsaw.places, filters(), { ...context, plannedIds: planned })).toHaveLength(
            warsaw.places.length
        );
    });

    it('counts active filters consistently', () => {
        expect(countActiveFilters(filters())).toBe(0);
        expect(countActiveFilters(filters({ query: '  ' }))).toBe(0);
        expect(countActiveFilters(filters({ category: 'food', freeOnly: true, query: 'vegan' }))).toBe(3);
        expect(countActiveFilters(filters({ favouritesOnly: true }))).toBe(1);
        expect(countActiveFilters(filters({ hidePlanned: true }))).toBe(1);
    });
});
