import type { CityAirport } from '../cities/types';
import type { Flight, FlightDirection, TripDates } from '../types';
import { addDays, formatFlightDate, formatTripDateRange, isValidFlightDate, isValidTripDates } from './dates';
import { isValidTime } from './schedule';

export { formatFlightDate, isValidFlightDate };

export function airportCodes(airports: CityAirport[]): string[] {
    return airports.map(airport => airport.code);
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
        if (typeof item !== 'object' || item === null) continue;
        const candidate = item as Partial<Flight>;
        if (typeof candidate.id !== 'string' || candidate.id === '' || seen.has(candidate.id)) continue;
        if (candidate.direction !== 'incoming' && candidate.direction !== 'outgoing') continue;
        if (typeof candidate.flightNumber !== 'string' || candidate.flightNumber.trim() === '') continue;
        if (typeof candidate.airport !== 'string' || !airports.some(airport => airport.code === candidate.airport))
            continue;
        if (typeof candidate.city !== 'string' || candidate.city.trim() === '') continue;
        if (typeof candidate.date !== 'string' || !isValidFlightDate(candidate.date)) continue;
        if (typeof candidate.departureTime !== 'string' || !isValidTime(candidate.departureTime)) continue;

        const arrivalTime =
            typeof candidate.arrivalTime === 'string' && isValidTime(candidate.arrivalTime)
                ? candidate.arrivalTime
                : undefined;
        const notes =
            typeof candidate.notes === 'string' && candidate.notes.trim() !== ''
                ? candidate.notes.trim().slice(0, 240)
                : undefined;

        seen.add(candidate.id);
        cleaned.push({
            id: candidate.id,
            direction: candidate.direction,
            flightNumber: candidate.flightNumber.trim().slice(0, 24),
            airport: candidate.airport,
            city: candidate.city.trim().slice(0, 80),
            date: candidate.date,
            departureTime: candidate.departureTime,
            ...(arrivalTime ? { arrivalTime } : {}),
            ...(notes ? { notes } : {}),
        });
    }

    return cleaned;
}

export function nextFlightId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `flight-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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
    if (flight.direction !== 'incoming' || !flight.arrivalTime || !isValidFlightDate(flight.date)) {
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
    const datedFlights = flights.filter(flight => isValidFlightDate(flight.date));
    if (datedFlights.length === 0) return null;

    const dates = datedFlights.map(getFlightPlanDate).sort();
    const incomingDates = datedFlights
        .filter(flight => flight.direction === 'incoming')
        .map(getFlightPlanDate)
        .sort();
    const outgoingDates = datedFlights
        .filter(flight => flight.direction === 'outgoing')
        .map(getFlightPlanDate)
        .sort();
    const startDate = incomingDates[0] ?? dates[0];
    const endDate = outgoingDates[outgoingDates.length - 1] ?? dates[dates.length - 1];
    if (!startDate || !endDate) return null;

    const suggestion: TripDates = { startDate, endDate };
    return isValidTripDates(suggestion) ? suggestion : null;
}

export function formatFlightRoute(
    flight: Pick<Flight, 'direction' | 'airport' | 'city'>,
    airports: CityAirport[]
): string {
    const airport = getAirport(airports, flight.airport);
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
    if (!tripDates || !isValidTripDates(tripDates) || !isValidFlightDate(date)) return null;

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
