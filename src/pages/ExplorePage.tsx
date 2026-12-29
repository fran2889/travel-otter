import {
    ArrowRight,
    BedDouble,
    BusFront,
    CalendarCheck,
    CalendarPlus,
    CalendarRange,
    Check,
    Circle,
    Coins,
    Footprints,
    Heart,
    Info,
    Luggage,
    MapPin,
    Plane,
    SearchX,
    X,
} from 'lucide-react';
import { type CSSProperties, type FormEvent, type MouseEvent, useEffect, useMemo } from 'react';

import { useCity } from '../cities/CityContext';
import { PlaceCard } from '../components/PlaceCard';
import { SearchField } from '../components/SearchField';
import { usePersistentState } from '../hooks/usePersistentState';
import { CATEGORY_LIST } from '../lib/categories';
import { pluralize } from '../lib/format';
import { summarizeDay, summarizePlan } from '../lib/itinerary';
import { prefersReducedMotion } from '../lib/motion';
import { countActiveFilters, DEFAULT_EXPLORE_FILTERS, filterPlaces } from '../lib/placeFilters';
import { cityStorageKeys } from '../lib/storage';
import type { Currency, ExchangeRate, ExploreFilters, Hotel, ScheduleEntry, TabId, TripDates } from '../types';

interface ExplorePageProps {
    favourites: string[];
    schedule: ScheduleEntry[];
    tripDates: TripDates | null;
    hotel: Hotel | null;
    flightCount: number;
    currency: Currency;
    exchangeRate: ExchangeRate;
    filters: ExploreFilters;
    onFiltersChange: (next: ExploreFilters) => void;
    focusSearchRequest: number;
    onFocusSearchHandled: () => void;
    onToggleFavourite: (placeId: string) => void;
    onQuickAdd: (placeId: string) => void;
    onSchedule: (placeId: string) => void;
    onApplyRecommendedDays: (days: number) => void;
    onOpenDetails: (placeId: string) => void;
    onOpenTripDatesDialog: () => void;
    onOpenHotelDialog: () => void;
    navigate: (tab: TabId) => void;
}

function showShortlist(focusSearch = false) {
    const target = document.querySelector('.explore-page .filter-bar');
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    if (focusSearch) {
        document.getElementById('place-search')?.focus({ preventScroll: true });
    }
}

export function ExplorePage({
    favourites,
    schedule,
    tripDates,
    hotel,
    flightCount,
    currency,
    exchangeRate,
    filters,
    onFiltersChange,
    focusSearchRequest,
    onFocusSearchHandled,
    onToggleFavourite,
    onQuickAdd,
    onSchedule,
    onApplyRecommendedDays,
    onOpenDetails,
    onOpenTripDatesDialog,
    onOpenHotelDialog,
    navigate,
}: ExplorePageProps) {
    const city = useCity();
    const keys = cityStorageKeys(city.id);
    const [setupDismissed, setSetupDismissed] = usePersistentState<boolean>(keys.setupDismissed, false, value =>
        typeof value === 'boolean' ? value : null
    );
    const { places, defaultSchedule, optionalIdeas, placesById } = city;
    const hasTripDates = tripDates !== null;
    const hasHotel = hotel !== null;
    const hasFlights = flightCount > 0;
    const hasPlan = schedule.length > 0;
    const recommendedDayCount = useMemo(() => new Set(defaultSchedule.map(entry => entry.day)).size, [defaultSchedule]);
    const allSetUp = hasTripDates && hasHotel && hasFlights && hasPlan;
    const sightsAndMuseumsCount = useMemo(
        () => places.filter(place => place.category === 'sights' || place.category === 'museums').length,
        [places]
    );
    const curated = useMemo(() => summarizePlan(defaultSchedule, placesById), [defaultSchedule, placesById]);
    const HeroArt = city.heroArt;
    const favouriteSet = useMemo(() => new Set(favourites), [favourites]);
    const scheduleByPlace = useMemo(() => new Map(schedule.map(entry => [entry.placeId, entry])), [schedule]);
    const plannedIds = useMemo(() => new Set(scheduleByPlace.keys()), [scheduleByPlace]);

    const filteredPlaces = useMemo(
        () => filterPlaces(places, filters, { favouriteIds: favouriteSet, plannedIds, currency, exchangeRate }),
        [filters, favouriteSet, plannedIds, currency, exchangeRate, places]
    );

    const activeFilterCount = countActiveFilters(filters);

    const patchFilters = (patch: Partial<ExploreFilters>) => {
        onFiltersChange({ ...filters, ...patch });
    };

    const clearFilters = () => {
        onFiltersChange({ ...DEFAULT_EXPLORE_FILTERS });
    };

    const handleHeroSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        showShortlist(true);
    };

    useEffect(() => {
        if (focusSearchRequest === 0) return undefined;
        const timer = window.setTimeout(() => {
            showShortlist(true);
            onFocusSearchHandled();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [focusSearchRequest, onFocusSearchHandled]);

    const goToPlan = (event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        navigate('plan');
    };

    return (
        <div className="page explore-page">
            <section className="hero" aria-labelledby="hero-heading">
                <div className="hero__copy">
                    <p className="eyebrow">
                        <MapPin size={14} aria-hidden="true" />
                        {city.name}, {city.country} · City field guide
                    </p>
                    <h1 id="hero-heading">
                        {city.name}, <em>up close.</em>
                    </h1>
                    <p className="hero__lede">{city.copy.heroLede}</p>
                    <form
                        className="hero-search"
                        role="search"
                        aria-label="Search the guide"
                        onSubmit={handleHeroSearch}
                    >
                        <SearchField
                            id="hero-search-input"
                            value={filters.query}
                            onChange={query => patchFilters({ query })}
                            ariaLabel="Search the guide"
                            clearLabel="Clear guide search"
                        />
                        <button type="submit" className="btn btn--primary">
                            Search
                        </button>
                    </form>
                    <div className="hero__actions">
                        {!hasTripDates ? (
                            <button type="button" className="btn btn--primary btn--lg" onClick={onOpenTripDatesDialog}>
                                <CalendarRange size={18} aria-hidden="true" />
                                Set your trip dates
                            </button>
                        ) : !hasHotel ? (
                            <button type="button" className="btn btn--primary btn--lg" onClick={onOpenHotelDialog}>
                                <BedDouble size={18} aria-hidden="true" />
                                Pin your hotel
                            </button>
                        ) : (
                            <a className="btn btn--primary btn--lg" href={`#/${city.id}/plan`} onClick={goToPlan}>
                                <CalendarRange size={18} aria-hidden="true" />
                                Open my plan
                            </a>
                        )}
                        <button type="button" className="btn btn--secondary btn--lg" onClick={() => navigate('trip')}>
                            <Luggage size={18} aria-hidden="true" />
                            Trip details
                        </button>
                    </div>
                    <dl className="hero__stats" aria-label="Guide at a glance">
                        <div className="hero__stat">
                            <dt>Handpicked places</dt>
                            <dd>{places.length}</dd>
                        </div>
                        <div className="hero__stat">
                            <dt>Sights &amp; museums</dt>
                            <dd>{sightsAndMuseumsCount}</dd>
                        </div>
                        <div className="hero__stat">
                            <dt>Extra day ideas</dt>
                            <dd>{optionalIdeas.length}</dd>
                        </div>
                    </dl>
                </div>
                <div className="hero__art">
                    <HeroArt label={city.heroArtAlt} />
                    <div className="hero__stamp" aria-hidden="true">
                        <div>
                            <strong>{city.name}</strong>
                            <span>field guide</span>
                        </div>
                    </div>
                </div>
            </section>

            {!allSetUp && !setupDismissed ? (
                <section className="setup-card" aria-labelledby="setup-heading">
                    <div className="setup-card__head">
                        <div>
                            <p className="eyebrow">First-run checklist</p>
                            <h2 id="setup-heading">Set up your trip</h2>
                            <p className="setup-card__lede">
                                Add your dates, hotel, flights and starting plan to get date-aware plans and
                                door-to-door estimates.
                            </p>
                        </div>
                        <button
                            type="button"
                            className="icon-btn icon-btn--sm setup-card__dismiss"
                            onClick={() => setSetupDismissed(true)}
                            aria-label="Dismiss trip setup checklist"
                        >
                            <X size={16} aria-hidden="true" />
                        </button>
                    </div>
                    <ul className="setup-list" aria-label="Trip setup steps">
                        <li className={`setup-item${hasTripDates ? ' is-done' : ''}`}>
                            <span className="setup-item__icon" aria-hidden="true">
                                {hasTripDates ? <Check size={16} /> : <Circle size={16} />}
                            </span>
                            <span className="setup-item__text">
                                <strong>Trip dates</strong>
                                <span className="setup-item__status">{hasTripDates ? 'Done' : 'Not done'}</span>
                            </span>
                            <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={onOpenTripDatesDialog}
                            >
                                <CalendarRange size={14} aria-hidden="true" />
                                {hasTripDates ? 'Edit dates' : 'Set dates'}
                            </button>
                        </li>
                        <li className={`setup-item${hasHotel ? ' is-done' : ''}`}>
                            <span className="setup-item__icon" aria-hidden="true">
                                {hasHotel ? <Check size={16} /> : <Circle size={16} />}
                            </span>
                            <span className="setup-item__text">
                                <strong>Hotel</strong>
                                <span className="setup-item__status">{hasHotel ? 'Done' : 'Not done'}</span>
                            </span>
                            <button type="button" className="btn btn--secondary btn--sm" onClick={onOpenHotelDialog}>
                                <BedDouble size={14} aria-hidden="true" />
                                {hasHotel ? 'Change hotel' : 'Add hotel'}
                            </button>
                        </li>
                        <li className={`setup-item${hasFlights ? ' is-done' : ''}`}>
                            <span className="setup-item__icon" aria-hidden="true">
                                {hasFlights ? <Check size={16} /> : <Circle size={16} />}
                            </span>
                            <span className="setup-item__text">
                                <strong>Flights</strong>
                                <span className="setup-item__status">{hasFlights ? 'Done' : 'Not done'}</span>
                            </span>
                            <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() => navigate('trip')}
                            >
                                <Plane size={14} aria-hidden="true" />
                                {hasFlights ? 'View flights' : 'Add flights'}
                            </button>
                        </li>
                        <li className={`setup-item${hasPlan ? ' is-done' : ''}`}>
                            <span className="setup-item__icon" aria-hidden="true">
                                {hasPlan ? <Check size={16} /> : <Circle size={16} />}
                            </span>
                            <span className="setup-item__text">
                                <strong>Starter plan</strong>
                                <span className="setup-item__status">{hasPlan ? 'Done' : 'Not done'}</span>
                            </span>
                            {hasPlan ? (
                                <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() => navigate('plan')}
                                >
                                    <CalendarRange size={14} aria-hidden="true" />
                                    View plan
                                </button>
                            ) : (
                                <div className="setup-item__actions">
                                    <button
                                        type="button"
                                        className="btn btn--secondary btn--sm"
                                        onClick={() => onApplyRecommendedDays(1)}
                                    >
                                        <CalendarPlus size={14} aria-hidden="true" />
                                        Add one day
                                    </button>
                                    {recommendedDayCount > 1 ? (
                                        <button
                                            type="button"
                                            className="btn btn--secondary btn--sm"
                                            onClick={() => onApplyRecommendedDays(recommendedDayCount)}
                                        >
                                            <CalendarPlus size={14} aria-hidden="true" />
                                            Add two days
                                        </button>
                                    ) : null}
                                </div>
                            )}
                        </li>
                    </ul>
                </section>
            ) : null}

            <section className="section" aria-labelledby="shape-heading">
                <div className="section-head">
                    <p className="eyebrow">The shape of your stay</p>
                    <h2 id="shape-heading">Two starter days, room for more</h2>
                    <p className="section-head__lede">{city.copy.shapeLede}</p>
                </div>

                <div className="day-grid">
                    {([1, 2] as const).map(day => {
                        const meta = city.getDayMeta(day);
                        const stats = curated.perDay[day] ?? summarizeDay(defaultSchedule, day, placesById);
                        return (
                            <article key={day} className={`day-card day-card--${day}`}>
                                <span className="day-card__number" aria-hidden="true" />
                                <p className="eyebrow">{meta.label} · recommended plan</p>
                                <h3>{meta.title}</h3>
                                <p className="day-card__kicker">{meta.kicker}</p>
                                <p className="day-card__summary">{meta.summary}</p>
                                <ul
                                    className="day-card__stats"
                                    aria-label={`${meta.label} recommended plan at a glance`}
                                >
                                    <li>
                                        <CalendarRange size={15} aria-hidden="true" />
                                        {pluralize(stats.stopCount, 'stop', 'stops')}
                                    </li>
                                    <li>
                                        <Footprints size={15} aria-hidden="true" />≈ {stats.walkKm.toFixed(1)} km on
                                        foot
                                    </li>
                                    {stats.transitHops > 0 ? (
                                        <li>
                                            <BusFront size={15} aria-hidden="true" />
                                            {pluralize(stats.transitHops, 'transit hop', 'transit hops')}
                                        </li>
                                    ) : null}
                                </ul>
                                <a className="day-card__link" href={`#/${city.id}/plan`} onClick={goToPlan}>
                                    Open the day-by-day plan
                                    <ArrowRight size={16} aria-hidden="true" />
                                </a>
                            </article>
                        );
                    })}
                    <article className="day-card day-card--extra">
                        <span className="day-card__number" aria-hidden="true" />
                        <p className="eyebrow">Day 3 and beyond · optional</p>
                        <h3>Extra days, more {city.name}</h3>
                        <p className="day-card__kicker">{city.copy.extraDaysKicker}</p>
                        <p className="day-card__summary">
                            Staying longer? Pick from {optionalIdeas.length} extra ideas and add them to whichever date
                            suits — or keep the two recommended days exactly as they are.
                        </p>
                        <ul className="day-card__stats" aria-label="Extra day ideas at a glance">
                            <li>
                                <CalendarRange size={15} aria-hidden="true" />
                                {pluralize(optionalIdeas.length, 'extra idea', 'extra ideas')}
                            </li>
                            <li>
                                <Luggage size={15} aria-hidden="true" />
                                Fits any trip length
                            </li>
                        </ul>
                        <a className="day-card__link" href={`#/${city.id}/plan`} onClick={goToPlan}>
                            See extra ideas in my plan
                            <ArrowRight size={16} aria-hidden="true" />
                        </a>
                    </article>
                </div>
            </section>

            <section className="section" id="shortlist" aria-labelledby="shortlist-heading">
                <div className="section-head">
                    <p className="eyebrow">The shortlist</p>
                    <h2 id="shortlist-heading">The places we’d send a friend to</h2>
                    <p className="section-head__lede">
                        {places.length} {city.copy.shortlistLede}
                    </p>
                </div>

                <div className="filter-bar" role="search" aria-label="Filter places">
                    <div className="filter-bar__row">
                        <SearchField
                            id="place-search"
                            value={filters.query}
                            onChange={query => patchFilters({ query })}
                            ariaLabel="Search places"
                            clearLabel="Clear search"
                        />

                        <div className="filter-bar__toggles">
                            <button
                                type="button"
                                className={`chip chip--toggle chip--free${filters.freeOnly ? ' is-active' : ''}`}
                                aria-pressed={filters.freeOnly}
                                onClick={() => patchFilters({ freeOnly: !filters.freeOnly })}
                            >
                                <Coins size={15} aria-hidden="true" />
                                Free or free-day
                            </button>
                            <button
                                type="button"
                                className={`chip chip--toggle chip--fav${filters.favouritesOnly ? ' is-active' : ''}`}
                                aria-pressed={filters.favouritesOnly}
                                onClick={() => patchFilters({ favouritesOnly: !filters.favouritesOnly })}
                            >
                                <Heart
                                    size={15}
                                    fill={filters.favouritesOnly ? 'currentColor' : 'none'}
                                    aria-hidden="true"
                                />
                                Favourites
                                <span className="chip__count">{favourites.length}</span>
                            </button>
                            <button
                                type="button"
                                className={`chip chip--toggle chip--planned${filters.hidePlanned ? ' is-active' : ''}`}
                                aria-pressed={filters.hidePlanned}
                                onClick={() => patchFilters({ hidePlanned: !filters.hidePlanned })}
                            >
                                <CalendarCheck size={15} aria-hidden="true" />
                                Hide planned
                                <span className="chip__count">{plannedIds.size}</span>
                            </button>
                        </div>
                    </div>

                    <div className="filter-bar__row filter-bar__row--bottom">
                        <div className="filter-chips" role="group" aria-label="Filter by category">
                            <button
                                type="button"
                                className={`chip chip--category${filters.category === 'all' ? ' is-active' : ''}`}
                                aria-pressed={filters.category === 'all'}
                                onClick={() => patchFilters({ category: 'all' })}
                            >
                                All
                                <span className="chip__count">{places.length}</span>
                            </button>
                            {CATEGORY_LIST.map(meta => {
                                const Icon = meta.icon;
                                const count = places.filter(place => place.category === meta.id).length;
                                const active = filters.category === meta.id;
                                const style = { '--chip-color': meta.color } as CSSProperties;
                                return (
                                    <button
                                        key={meta.id}
                                        type="button"
                                        className={`chip chip--category${active ? ' is-active' : ''}`}
                                        style={style}
                                        aria-pressed={active}
                                        onClick={() => patchFilters({ category: meta.id })}
                                    >
                                        <Icon size={14} aria-hidden="true" />
                                        {meta.label}
                                        <span className="chip__count">{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="filter-count" role="status" aria-live="polite">
                            Showing <strong>{filteredPlaces.length}</strong> of {places.length} places
                        </p>
                    </div>
                </div>

                <p className="filter-note">
                    <Info size={14} aria-hidden="true" />
                    <span>
                        “Free or free-day” includes places that are free only on certain weekdays or pay-what-you-wish —
                        check the badge before you go.
                    </span>
                </p>

                {filteredPlaces.length > 0 ? (
                    <div className="places-grid">
                        {filteredPlaces.map(place => (
                            <PlaceCard
                                key={place.id}
                                place={place}
                                isFavourite={favouriteSet.has(place.id)}
                                scheduleEntry={scheduleByPlace.get(place.id)}
                                tripDates={tripDates}
                                hotel={hotel}
                                currency={currency}
                                exchangeRate={exchangeRate}
                                onToggleFavourite={onToggleFavourite}
                                onQuickAdd={onQuickAdd}
                                onSchedule={onSchedule}
                                onOpenDetails={onOpenDetails}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state__icon" aria-hidden="true">
                            <SearchX size={26} />
                        </div>
                        <h3>
                            {filters.favouritesOnly && favourites.length === 0
                                ? 'No favourites saved yet'
                                : 'Nothing matches — yet'}
                        </h3>
                        <p>
                            {filters.favouritesOnly && favourites.length === 0
                                ? 'Tap the heart on any place to keep it here. Your favourites stay on this device, even offline.'
                                : 'Try a different search or loosen a filter. The whole shortlist is only a tap away.'}
                        </p>
                        <button type="button" className="btn btn--primary" onClick={clearFilters}>
                            Clear filters
                        </button>
                    </div>
                )}

                {activeFilterCount > 0 && filteredPlaces.length > 0 ? (
                    <div className="filter-footer">
                        <button type="button" className="text-link" onClick={clearFilters}>
                            <X size={15} aria-hidden="true" />
                            Clear {pluralize(activeFilterCount, 'filter', 'filters')}
                        </button>
                    </div>
                ) : null}
            </section>
        </div>
    );
}
