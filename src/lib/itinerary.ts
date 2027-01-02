/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { Coordinates, DayId, Hotel, Place, ScheduleEntry } from '../types';
import { formatKm, getLeg, type LegInfo } from './geo';
import { entriesForDay } from './schedule';

export interface DaySummary {
    day: DayId;
    stopCount: number;
    minCost: number;
    maxCost: number;
    freeAlwaysCount: number;
    freeDayCount: number;
    tipCount: number;
    walkKm: number;
    walkMin: number;
    transitHops: number;
    startLeg: LegInfo | null;
    endLeg: LegInfo | null;
    betweenLegs: Array<{ fromPlaceId: string; toPlaceId: string; leg: LegInfo }>;
}

export interface PlanSummary extends Omit<DaySummary, 'day' | 'startLeg' | 'endLeg' | 'betweenLegs'> {
    perDay: Record<number, DaySummary>;
}

function emptyDay(day: DayId): DaySummary {
    return {
        day,
        stopCount: 0,
        minCost: 0,
        maxCost: 0,
        freeAlwaysCount: 0,
        freeDayCount: 0,
        tipCount: 0,
        walkKm: 0,
        walkMin: 0,
        transitHops: 0,
        startLeg: null,
        endLeg: null,
        betweenLegs: [],
    };
}

/**
 * Cost and walking estimates for one day.
 * Walking totals only include legs that are reasonable on foot (straight-line ≤ 2 km);
 * longer hops are counted as "transitHops" and left out of the walking total.
 */
function addPlaceToSummary(summary: DaySummary, place: Place): void {
    summary.stopCount += 1;
    summary.minCost += place.minCost;
    summary.maxCost += place.maxCost;
    if (place.minCost === 0 && place.maxCost === 0) summary.freeAlwaysCount += 1;
    if (place.costKind === 'free-day') summary.freeDayCount += 1;
    if (place.costKind === 'tip') summary.tipCount += 1;
}

function addWalkLeg(summary: DaySummary, leg: LegInfo): void {
    if (!leg.walkable) return;
    summary.walkKm += leg.routeKm;
    summary.walkMin += leg.minutes;
}

function addHotelLegs(summary: DaySummary, hotel: Hotel, first: Place, last: Place): void {
    const startLeg = getLeg(hotel, first);
    const endLeg = getLeg(last, hotel);
    summary.startLeg = startLeg;
    summary.endLeg = endLeg;
    addWalkLeg(summary, startLeg);
    addWalkLeg(summary, endLeg);
}

function addBetweenLegs(summary: DaySummary, points: Place[]): void {
    for (let index = 1; index < points.length; index += 1) {
        const from = points[index - 1];
        const to = points[index];
        if (!from || !to) continue;
        const leg = getLeg(from, to);
        summary.betweenLegs.push({ fromPlaceId: from.id, toPlaceId: to.id, leg });
        if (leg.walkable) {
            addWalkLeg(summary, leg);
        } else {
            summary.transitHops += 1;
        }
    }
}

export function summarizeDay(
    entries: ScheduleEntry[],
    day: DayId,
    placesById: Record<string, Place>,
    hotel: Hotel | null = null
): DaySummary {
    const summary = emptyDay(day);
    const dayEntries = entriesForDay(entries, day);
    const points: Place[] = [];

    for (const entry of dayEntries) {
        const place = placesById[entry.placeId];
        if (!place) continue;
        points.push(place);
        addPlaceToSummary(summary, place);
    }

    if (points.length === 0) return summary;

    const first = points[0];
    const last = points[points.length - 1];
    if (hotel && first && last) addHotelLegs(summary, hotel, first, last);
    addBetweenLegs(summary, points);

    return summary;
}

export function summarizePlan(
    entries: ScheduleEntry[],
    placesById: Record<string, Place>,
    hotel: Hotel | null = null,
    dayIds: DayId[] = [1, 2]
): PlanSummary {
    const ids = new Set<DayId>([...dayIds, ...entries.map(entry => entry.day)]);
    const sortedDays = [...ids].sort((a, b) => a - b);
    const perDay: Record<number, DaySummary> = {};
    const totals = {
        stopCount: 0,
        minCost: 0,
        maxCost: 0,
        freeAlwaysCount: 0,
        freeDayCount: 0,
        tipCount: 0,
        walkKm: 0,
        walkMin: 0,
        transitHops: 0,
    };
    for (const day of sortedDays) {
        const summary = summarizeDay(entries, day, placesById, hotel);
        perDay[day] = summary;
        totals.stopCount += summary.stopCount;
        totals.minCost += summary.minCost;
        totals.maxCost += summary.maxCost;
        totals.freeAlwaysCount += summary.freeAlwaysCount;
        totals.freeDayCount += summary.freeDayCount;
        totals.tipCount += summary.tipCount;
        totals.walkKm += summary.walkKm;
        totals.walkMin += summary.walkMin;
        totals.transitHops += summary.transitHops;
    }

    return { ...totals, perDay };
}

export interface HotelDistance {
    /** Walking route length in kilometres. */
    routeKm: number;
    /** Straight-line distance in kilometres. */
    straightKm: number;
    /** Walking estimate in minutes (derived from routeKm). */
    minutes: number;
    /** Whether the straight-line distance is close enough to walk. */
    walkable: boolean;
}

/** Distance from the hotel to a place, with a walking estimate when it is close enough. */
export function distanceFromHotel(hotel: Hotel | null, place: Coordinates): HotelDistance | null {
    if (!hotel) return null;
    const leg = getLeg(hotel, place);
    return {
        routeKm: leg.routeKm,
        straightKm: leg.straightKm,
        minutes: leg.minutes,
        walkable: leg.walkable,
    };
}

interface HotelDistanceFormatOptions {
    /** Optional origin phrase, e.g. "hotel" or "your hotel". */
    fromLabel?: string;
    /** Append the walking route distance in parentheses for walkable places. */
    includeWalkDistance?: boolean;
}

/** Human-readable hotel distance: walk time for walkable places, straight-line km otherwise. */
export function formatHotelDistance(
    distance: HotelDistance,
    { fromLabel, includeWalkDistance = false }: HotelDistanceFormatOptions = {}
): string {
    const suffix = fromLabel ? ` from ${fromLabel}` : '';
    if (distance.walkable) {
        const walk = `${distance.minutes} min walk${suffix}`;
        return includeWalkDistance ? `${walk} (${formatKm(distance.routeKm)})` : walk;
    }
    return `${formatKm(distance.straightKm)}${suffix}`;
}
