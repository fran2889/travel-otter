/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { describe, expect, it } from 'vitest';

import { toastDurationMs } from './Toast';

const undo = { label: 'Undo', onClick: () => undefined };
const edit = { label: 'Edit', onClick: () => undefined };

describe('toastDurationMs', () => {
    it('uses the default duration for plain text toasts', () => {
        expect(toastDurationMs({})).toBe(4200);
    });

    it('gives single-action toasts more time', () => {
        expect(toastDurationMs({ actions: [undo] })).toBe(7000);
    });

    it('keeps multi-action toasts visible longer', () => {
        expect(toastDurationMs({ actions: [undo, edit] })).toBe(10_000);
    });

    it('honours an explicit duration override', () => {
        expect(toastDurationMs({ durationMs: 2500 })).toBe(2500);
        expect(toastDurationMs({ durationMs: 2500, actions: [undo] })).toBe(2500);
        expect(toastDurationMs({ durationMs: 2500, actions: [undo, edit] })).toBe(2500);
    });
});
