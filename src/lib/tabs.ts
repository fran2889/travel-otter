/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { CalendarDays, Compass, Info, type LucideIcon, Luggage, Map as MapIcon } from 'lucide-react';

interface TabDefinition {
    label: string;
    documentTitle: string;
    icon: LucideIcon;
}

const TAB_DEFINITIONS = {
    explore: { label: 'Explore', documentTitle: 'Explore', icon: Compass },
    map: { label: 'Map', documentTitle: 'Map', icon: MapIcon },
    trip: { label: 'Trip', documentTitle: 'Trip', icon: Luggage },
    plan: { label: 'My plan', documentTitle: 'Plan', icon: CalendarDays },
    essentials: { label: 'Essentials', documentTitle: 'Essentials', icon: Info },
} as const satisfies Record<string, TabDefinition>;

export type TabId = keyof typeof TAB_DEFINITIONS;

export interface TabMeta extends TabDefinition {
    id: TabId;
}

export const TAB_IDS = Object.keys(TAB_DEFINITIONS).filter((key): key is TabId => Object.hasOwn(TAB_DEFINITIONS, key));

export const TAB_META: readonly TabMeta[] = TAB_IDS.map(id => ({ id, ...TAB_DEFINITIONS[id] }));

export function isTabId(value: string): value is TabId {
    return Object.hasOwn(TAB_DEFINITIONS, value);
}

export function getTabDocumentTitle(tab: TabId): string {
    return TAB_DEFINITIONS[tab].documentTitle;
}
