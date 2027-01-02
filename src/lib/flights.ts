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

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim() !== '';
}

function isFlightDirection(value: unknown): value is FlightDirection {
    return value === 'incoming' || value === 'outgoing';
}

function isIsoDateString(value: unknown): value is string {
    return typeof value === 'string' && isValidIsoDate(value);
}

function isValidTimeString(value: unknown): value is string {
    return typeof value === 'string' && isValidTime(value);
}

function isKnownAirport(value: unknown, airports: CityAirport[]): value is string {
    return typeof value === 'string' && Boolean(getAirport(airports, value));
}

function optionalArrivalTime(value: unknown): string | undefined {
    return typeof value === 'string' && isValidTime(value) ? value : undefined;
}

function optionalNotes(value: unknown): string | undefined {
    return isNonEmptyString(value) ? value.trim().slice(0, 240) : undefined;
}

type RequiredFlightFields = Omit<Flight, 'arrivalTime' | 'notes'>;

function parseRequiredFlightFields(
    item: Record<string, unknown>,
    airports: CityAirport[]
): RequiredFlightFields | null {
    const id = item.id;
    if (typeof id !== 'string' || id === '') return null;
    const direction = item.direction;
    if (!isFlightDirection(direction)) return null;
    const flightNumber = item.flightNumber;
    if (!isNonEmptyString(flightNumber)) return null;
    const airport = item.airport;
    if (!isKnownAirport(airport, airports)) return null;
    const city = item.city;
    if (!isNonEmptyString(city)) return null;
    const date = item.date;
    if (!isIsoDateString(date)) return null;
    const departureTime = item.departureTime;
    if (!isValidTimeString(departureTime)) return null;

    return {
        id,
        direction,
        flightNumber: flightNumber.trim().slice(0, 24),
        airport,
        city: city.trim().slice(0, 80),
        date,
        departureTime,
    };
}

function parseFlightItem(item: unknown, airports: CityAirport[]): Flight | null {
    if (!isRecord(item)) return null;
    const base = parseRequiredFlightFields(item, airports);
    if (!base) return null;
    const arrivalTime = optionalArrivalTime(item.arrivalTime);
    const notes = optionalNotes(item.notes);
    return {
        ...base,
        ...(arrivalTime ? { arrivalTime } : {}),
        ...(notes ? { notes } : {}),
    };
}

/** Validate flight data coming from localStorage. Returns null if the value is not a list. */
export function sanitizeFlights(value: unknown, airports: CityAirport[]): Flight[] | null {
    if (!Array.isArray(value)) return null;
    const seen = new Set<string>();
    const cleaned: Flight[] = [];

    for (const item of value) {
        const flight = parseFlightItem(item, airports);
        if (!flight || seen.has(flight.id)) continue;
        seen.add(flight.id);
        cleaned.push(flight);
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
interface FlightDateExtremes {
    earliestDate: string | undefined;
    latestDate: string | undefined;
    earliestIncoming: string | undefined;
    latestOutgoing: string | undefined;
}

function earliestDate(current: string | undefined, candidate: string): string {
    return current === undefined || candidate < current ? candidate : current;
}

function latestDate(current: string | undefined, candidate: string): string {
    return current === undefined || candidate > current ? candidate : current;
}

function collectFlightDateExtremes(flights: Flight[]): FlightDateExtremes {
    let earliestDateValue: string | undefined;
    let latestDateValue: string | undefined;
    let earliestIncoming: string | undefined;
    let latestOutgoing: string | undefined;

    for (const flight of flights) {
        if (!isValidIsoDate(flight.date)) continue;
        const planDate = getFlightPlanDate(flight);
        earliestDateValue = earliestDate(earliestDateValue, planDate);
        latestDateValue = latestDate(latestDateValue, planDate);
        if (flight.direction === 'incoming') earliestIncoming = earliestDate(earliestIncoming, planDate);
        if (flight.direction === 'outgoing') latestOutgoing = latestDate(latestOutgoing, planDate);
    }

    return {
        earliestDate: earliestDateValue,
        latestDate: latestDateValue,
        earliestIncoming,
        latestOutgoing,
    };
}

export function suggestTripDatesFromFlights(flights: Flight[]): TripDates | null {
    const {
        earliestDate: earliestDateValue,
        latestDate: latestDateValue,
        earliestIncoming,
        latestOutgoing,
    } = collectFlightDateExtremes(flights);
    const startDate = earliestIncoming ?? earliestDateValue;
    const endDate = latestOutgoing ?? latestDateValue;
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

function alignedDateNote(
    direction: FlightDirection,
    isStart: boolean,
    isEnd: boolean,
    range: string
): FlightDateTripNote | null {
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
    return null;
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
    const aligned = alignedDateNote(direction, date === tripDates.startDate, date === tripDates.endDate, range);
    if (aligned) return aligned;
    return { status: 'inside', message: `Falls within your trip dates (${range}).` };
}
