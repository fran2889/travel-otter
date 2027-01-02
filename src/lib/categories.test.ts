/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { describe, expect, it } from 'vitest';

import { CATEGORY_META, categoryStyle } from './categories';

describe('category styling', () => {
    it('exposes the category palette as CSS custom properties', () => {
        const meta = CATEGORY_META.sights;
        expect(categoryStyle(meta)).toEqual({
            '--cat-color': meta.color,
            '--cat-soft': meta.soft,
            '--cat-ink': meta.ink,
        });
    });
});
