import { useMemo } from 'react';

import { countActiveFilters, DEFAULT_EXPLORE_FILTERS, filterPlaces } from '../lib/placeFilters';
import type { Currency, ExchangeRate, ExploreFilters, Place, ScheduleEntry } from '../types';

interface UsePlaceFiltersOptions {
    places: readonly Place[];
    favourites: string[];
    schedule: ScheduleEntry[];
    filters: ExploreFilters;
    currency: Currency;
    exchangeRate: ExchangeRate;
    onFiltersChange: (next: ExploreFilters) => void;
}

export function usePlaceFilters({
    places,
    favourites,
    schedule,
    filters,
    currency,
    exchangeRate,
    onFiltersChange,
}: UsePlaceFiltersOptions) {
    const favouriteSet = useMemo(() => new Set(favourites), [favourites]);
    const scheduleByPlace = useMemo(() => new Map(schedule.map(entry => [entry.placeId, entry])), [schedule]);
    const filteredPlaces = useMemo(
        () => filterPlaces(places, filters, { favouriteIds: favouriteSet, currency, exchangeRate }),
        [places, filters, favouriteSet, currency, exchangeRate]
    );
    const activeFilterCount = countActiveFilters(filters);

    const patchFilters = (patch: Partial<ExploreFilters>) => {
        onFiltersChange({ ...filters, ...patch });
    };

    const clearFilters = () => {
        onFiltersChange({ ...DEFAULT_EXPLORE_FILTERS });
    };

    return { favouriteSet, scheduleByPlace, filteredPlaces, activeFilterCount, patchFilters, clearFilters };
}
