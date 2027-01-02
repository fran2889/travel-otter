/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { describe, expect, it } from 'vitest';

import { getTabDocumentTitle, isTabId, TAB_IDS, TAB_META } from './tabs';

describe('tab metadata', () => {
    it('keeps navigation labels and ids in order', () => {
        expect(TAB_IDS).toEqual(['explore', 'map', 'trip', 'plan', 'essentials']);
        expect(TAB_META.map(tab => tab.id)).toEqual(TAB_IDS);
        expect(TAB_META.map(tab => tab.label)).toEqual(['Explore', 'Map', 'Trip', 'My plan', 'Essentials']);
    });

    it('provides document titles and validates tab ids', () => {
        expect(getTabDocumentTitle('plan')).toBe('Plan');
        expect(getTabDocumentTitle('map')).toBe('Map');
        expect(isTabId('essentials')).toBe(true);
        expect(isTabId('bogus')).toBe(false);
    });
});
