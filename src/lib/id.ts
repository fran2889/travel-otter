/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

/** Generate a unique id, preferring crypto.randomUUID with a timestamp/random fallback. */
export function createId(prefix: string): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
