/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createId } from './id';

describe('createId', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('uses crypto.randomUUID when available', () => {
        vi.stubGlobal('crypto', { randomUUID: () => '00000000-0000-4000-8000-000000000000' });
        expect(createId('entry')).toBe('00000000-0000-4000-8000-000000000000');
    });

    it('falls back to a prefixed timestamp id when crypto.randomUUID is unavailable', () => {
        vi.stubGlobal('crypto', {});
        expect(createId('flight')).toMatch(/^flight-\d+-[a-z0-9]*$/);
    });
});
