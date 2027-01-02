/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { Place, Weekday } from '../types';
import { formatDayDateLong, isValidIsoDate, WEEKDAY_LONG, weekdayOf } from './dates';

export type DateAdviceStatus = 'ok' | 'good' | 'warning' | 'closed';

export interface PlaceDateAdvice {
    status: DateAdviceStatus;
    messages: string[];
}

const EMPTY_ADVICE: PlaceDateAdvice = { status: 'ok', messages: [] };

/**
 * Check a place against a calendar date: weekday closures, date-range closures,
 * fixed-date events and free-entry weekdays. Warnings never block scheduling.
 */
function closedRangeAdvice(place: Place, date: string): PlaceDateAdvice | null {
    const range = place.closedRanges?.find(item => date >= item.from && date <= item.to);
    if (!range) return null;
    return {
        status: 'closed',
        messages: [range.note ?? `Closed on ${formatDayDateLong(date)}.`],
    };
}

function closedWeekdayAdvice(place: Place, weekday: Weekday): PlaceDateAdvice | null {
    if (!place.closedWeekdays?.includes(weekday)) return null;
    return {
        status: 'closed',
        messages: [place.closedNote ?? `Closed on ${WEEKDAY_LONG[weekday]}s.`],
    };
}

function fixedDateAdvice(place: Place, date: string): PlaceDateAdvice | null {
    if (!place.eventIsoDate || date === place.eventIsoDate) return null;
    return {
        status: 'warning',
        messages: [
            `Fixed date is ${place.eventDate ?? formatDayDateLong(place.eventIsoDate)} — not ${formatDayDateLong(date)}.`,
        ],
    };
}

function freeWeekdayAdvice(place: Place, weekday: Weekday): PlaceDateAdvice | null {
    if (!place.freeWeekdays?.includes(weekday)) return null;
    return {
        status: 'good',
        messages: [`Free entry on ${WEEKDAY_LONG[weekday]}s — good fit.`],
    };
}

export function getPlaceDateStatus(place: Place, date: string | null): PlaceDateAdvice {
    if (!date || !isValidIsoDate(date)) return EMPTY_ADVICE;
    const weekday = weekdayOf(date);
    return (
        closedRangeAdvice(place, date) ??
        closedWeekdayAdvice(place, weekday) ??
        fixedDateAdvice(place, date) ??
        freeWeekdayAdvice(place, weekday) ??
        EMPTY_ADVICE
    );
}
