/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import type { CityAirport } from '../cities/types';
import type { Flight, FlightDirection, TripDates } from '../types';
import { addDays, formatTripDateRange, isValidIsoDate, isValidTripDates } from './dates';
import { createId } from './id';
import { isValidTime } from './schedule';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

export function getAirport(airports: CityAirport[], code: string): CityAirport | undefined {
    return airports.find(airport => airport.code === code);
}
export const FLIGHT_DIRECTIONS: FlightDirection[] = ['incoming', 'outgoing'];

export const DIRECTION_LABELS: Record<FlightDirection, string> = {
    incoming: 'Incoming',
    outgoing: 'Outgoing',
};

export type FlightDraft = Omit<Flight, 'id'>;

/** Validate flight data coming from localStorage. Returns null if the value is not a list. */
export function sanitizeFlights(value: unknown, airports: CityAirport[]): Flight[] | null {
    if (!Array.isArray(value)) return null;
    const seen = new Set<string>();
    const cleaned: Flight[] = [];

    for (const item of value) {
        if (!isRecord(item)) continue;
        if (typeof item.id !== 'string' || item.id === '' || seen.has(item.id)) continue;
        if (item.direction !== 'incoming' && item.direction !== 'outgoing') continue;
        if (typeof item.flightNumber !== 'string' || item.flightNumber.trim() === '') continue;
        if (typeof item.airport !== 'string' || !getAirport(airports, item.airport)) continue;
        if (typeof item.city !== 'string' || item.city.trim() === '') continue;
        if (typeof item.date !== 'string' || !isValidIsoDate(item.date)) continue;
        if (typeof item.departureTime !== 'string' || !isValidTime(item.departureTime)) continue;

        const arrivalTime =
            typeof item.arrivalTime === 'string' && isValidTime(item.arrivalTime) ? item.arrivalTime : undefined;
        const notes =
            typeof item.notes === 'string' && item.notes.trim() !== '' ? item.notes.trim().slice(0, 240) : undefined;

        seen.add(item.id);
        cleaned.push({
            id: item.id,
            direction: item.direction,
            flightNumber: item.flightNumber.trim().slice(0, 24),
            airport: item.airport,
            city: item.city.trim().slice(0, 80),
            date: item.date,
            departureTime: item.departureTime,
            ...(arrivalTime ? { arrivalTime } : {}),
            ...(notes ? { notes } : {}),
        });
    }

    return cleaned;
}

export function nextFlightId(): string {
    return createId('flight');
}

export function sortFlights(flights: Flight[]): Flight[] {
    return [...flights].sort(
        (a, b) =>
            a.date.localeCompare(b.date) || a.departureTime.localeCompare(b.departureTime) || a.id.localeCompare(b.id)
    );
}

/**
 * Calendar date a flight belongs to on the trip plan: the arrival day for incoming
 * flights (rolling to the next day when arrivalTime is earlier than departureTime),
 * or the departure day for outgoing flights.
 */
export function getFlightPlanDate(
    flight: Pick<Flight, 'direction' | 'date' | 'departureTime' | 'arrivalTime'>
): string {
    if (flight.direction !== 'incoming' || !flight.arrivalTime || !isValidIsoDate(flight.date)) {
        return flight.date;
    }
    return flight.arrivalTime < flight.departureTime ? addDays(flight.date, 1) : flight.date;
}

/**
 * Suggest an inclusive trip range from saved flights: earliest arrival to latest departure,
 * falling back to the earliest/latest dated flight when one direction is missing.
 * Returns null when there are no dated flights or the resulting range is invalid.
 */
export function suggestTripDatesFromFlights(flights: Flight[]): TripDates | null {
    let earliestDate: string | undefined;
    let latestDate: string | undefined;
    let earliestIncoming: string | undefined;
    let latestOutgoing: string | undefined;

    for (const flight of flights) {
        if (!isValidIsoDate(flight.date)) continue;
        const planDate = getFlightPlanDate(flight);
        if (!earliestDate || planDate < earliestDate) earliestDate = planDate;
        if (!latestDate || planDate > latestDate) latestDate = planDate;
        if (flight.direction === 'incoming' && (!earliestIncoming || planDate < earliestIncoming)) {
            earliestIncoming = planDate;
        }
        if (flight.direction === 'outgoing' && (!latestOutgoing || planDate > latestOutgoing)) {
            latestOutgoing = planDate;
        }
    }

    const startDate = earliestIncoming ?? earliestDate;
    const endDate = latestOutgoing ?? latestDate;
    if (!startDate || !endDate) return null;

    const suggestion: TripDates = { startDate, endDate };
    return isValidTripDates(suggestion) ? suggestion : null;
}

export function formatFlightRoute(
    flight: Pick<Flight, 'direction' | 'airport' | 'city'>,
    airports: CityAirport[],
    airport = getAirport(airports, flight.airport)
): string {
    const airportName = airport?.name ?? flight.airport;
    return flight.direction === 'incoming' ? `${flight.city} → ${airportName}` : `${airportName} → ${flight.city}`;
}

export function formatFlightTimes(flight: Pick<Flight, 'departureTime' | 'arrivalTime'>): string {
    return flight.arrivalTime
        ? `Departs ${flight.departureTime} · Arrives ${flight.arrivalTime}`
        : `Departs ${flight.departureTime}`;
}

/** Suggested date for a new flight: arrival day for incoming, departure day for outgoing. */
export function defaultFlightDate(direction: FlightDirection, tripDates: TripDates | null): string {
    if (!tripDates || !isValidTripDates(tripDates)) return '';
    return direction === 'incoming' ? tripDates.startDate : tripDates.endDate;
}

export interface FlightDateTripNote {
    status: 'warning' | 'aligned' | 'inside';
    message: string;
}

/** Gentle, non-blocking note comparing a flight date with the trip range. */
export function flightDateTripNote(
    direction: FlightDirection,
    date: string,
    tripDates: TripDates | null
): FlightDateTripNote | null {
    if (!tripDates || !isValidTripDates(tripDates) || !isValidIsoDate(date)) return null;

    const range = formatTripDateRange(tripDates.startDate, tripDates.endDate);
    if (date < tripDates.startDate || date > tripDates.endDate) {
        return {
            status: 'warning',
            message: `This date is outside your trip dates (${range}). You can still save the flight.`,
        };
    }
    const isStart = date === tripDates.startDate;
    const isEnd = date === tripDates.endDate;
    if (direction === 'incoming' && isStart) {
        return {
            status: 'aligned',
            message: `Matches your trip start date (${range}) — arrival day.`,
        };
    }
    if (direction === 'outgoing' && isEnd) {
        return {
            status: 'aligned',
            message: `Matches your trip end date (${range}) — departure day.`,
        };
    }
    if (isStart) {
        return { status: 'aligned', message: `Matches your trip start date (${range}).` };
    }
    if (isEnd) {
        return { status: 'aligned', message: `Matches your trip end date (${range}).` };
    }
    return { status: 'inside', message: `Falls within your trip dates (${range}).` };
}
