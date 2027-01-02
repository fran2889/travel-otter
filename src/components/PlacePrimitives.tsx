/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { CalendarCheck, CalendarDays, CalendarPlus, Clock, Heart, Pencil } from 'lucide-react';

import type { CategoryMeta } from '../lib/categories';
import { convertMoneyText } from '../lib/currency';
import { formatDayReference } from '../lib/dates';
import { formatDuration } from '../lib/format';
import type { Currency, ExchangeRate, Place, ScheduleEntry, TripDates } from '../types';

interface CategoryBadgeProps {
    meta: CategoryMeta;
}

export function CategoryBadge({ meta }: CategoryBadgeProps) {
    const Icon = meta.icon;
    return (
        <span className="badge badge--category">
            <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
            {meta.label}
        </span>
    );
}

interface FavouriteButtonProps {
    place: Pick<Place, 'id' | 'name'>;
    isFavourite: boolean;
    onToggle: (placeId: string) => void;
    size?: number;
}

export function FavouriteButton({ place, isFavourite, onToggle, size = 19 }: FavouriteButtonProps) {
    return (
        <button
            type="button"
            className={`icon-btn heart-btn${isFavourite ? ' is-active' : ''}`}
            aria-pressed={isFavourite}
            aria-label={isFavourite ? `Remove ${place.name} from favourites` : `Save ${place.name} to favourites`}
            onClick={() => onToggle(place.id)}
        >
            <Heart size={size} fill={isFavourite ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
    );
}

interface CostBadgeProps {
    place: Pick<Place, 'costKind' | 'costLabel'>;
    currency: Currency;
    exchangeRate: ExchangeRate;
    small?: boolean;
}

export function CostBadge({ place, currency, exchangeRate, small = false }: CostBadgeProps) {
    return (
        <span className={`cost-badge cost-badge--${place.costKind}${small ? ' cost-badge--small' : ''}`}>
            {convertMoneyText(place.costLabel, currency, exchangeRate)}
        </span>
    );
}

interface PlaceTimingMetaProps {
    place: Pick<Place, 'eventDate' | 'durationMin'>;
    className?: string;
    eventClassName?: string;
}

export function PlaceTimingMeta({ place, className, eventClassName }: PlaceTimingMetaProps) {
    if (place.eventDate) {
        const classes = [className, eventClassName].filter(Boolean).join(' ');
        return (
            <span className={classes || undefined}>
                <CalendarDays size={14} aria-hidden="true" />
                {place.eventDate}
            </span>
        );
    }
    return (
        <span className={className}>
            <Clock size={14} aria-hidden="true" />
            {formatDuration(place.durationMin)}
        </span>
    );
}

interface PlanActionsProps {
    variant: 'card' | 'detail' | 'map';
    place: Pick<Place, 'id' | 'name'>;
    scheduleEntry?: ScheduleEntry | null | undefined;
    tripDates: TripDates | null;
    onQuickAdd: (placeId: string) => void;
    onSchedule: (placeId: string) => void;
}

export function PlanActions({ variant, place, scheduleEntry, tripDates, onQuickAdd, onSchedule }: PlanActionsProps) {
    const dayReference = scheduleEntry ? formatDayReference(scheduleEntry.day, tripDates) : '';

    if (variant === 'card') {
        if (scheduleEntry) {
            return (
                <button
                    type="button"
                    className="btn btn--plan btn--sm is-scheduled"
                    onClick={() => onSchedule(place.id)}
                    aria-label={`Edit schedule for ${place.name} — ${dayReference} at ${scheduleEntry.time}`}
                >
                    <CalendarCheck size={16} aria-hidden="true" />
                    <span>
                        {dayReference} · {scheduleEntry.time}
                    </span>
                    <Pencil size={12} aria-hidden="true" />
                </button>
            );
        }
        return (
            <>
                <button
                    type="button"
                    className="btn btn--plan btn--sm"
                    onClick={() => onQuickAdd(place.id)}
                    aria-label={`Add ${place.name} to your plan`}
                >
                    <CalendarPlus size={16} aria-hidden="true" />
                    <span>Add to plan</span>
                </button>
                <button
                    type="button"
                    className="text-link"
                    onClick={() => onSchedule(place.id)}
                    aria-label={`Choose day and time for ${place.name}`}
                >
                    <CalendarDays size={15} aria-hidden="true" />
                    Choose day &amp; time
                </button>
            </>
        );
    }

    const isMap = variant === 'map';
    const primaryClass = isMap ? 'btn btn--primary btn--sm' : 'btn btn--primary';
    const secondaryClass = isMap ? 'btn btn--secondary btn--sm' : 'btn btn--secondary';
    const primaryIconSize = isMap ? 15 : 17;
    const secondaryIconSize = isMap ? 15 : 16;
    let primaryLabel = 'Add to plan';
    if (scheduleEntry) {
        primaryLabel = variant === 'detail' ? `Edit schedule · ${dayReference}, ${scheduleEntry.time}` : 'Edit plan';
    }

    return (
        <>
            <button
                type="button"
                className={primaryClass}
                onClick={() => (scheduleEntry ? onSchedule(place.id) : onQuickAdd(place.id))}
                aria-label={scheduleEntry ? undefined : `Add ${place.name} to your plan`}
            >
                {scheduleEntry ? (
                    <CalendarCheck size={primaryIconSize} aria-hidden="true" />
                ) : (
                    <CalendarPlus size={primaryIconSize} aria-hidden="true" />
                )}
                {primaryLabel}
            </button>
            {scheduleEntry ? null : (
                <button
                    type="button"
                    className={secondaryClass}
                    onClick={() => onSchedule(place.id)}
                    aria-label={`Choose day and time for ${place.name}`}
                >
                    <CalendarDays size={secondaryIconSize} aria-hidden="true" />
                    Choose day &amp; time
                </button>
            )}
        </>
    );
}
