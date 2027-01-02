/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

/**
 * Runtime alias for the build-time `virtual:pwa-register` module in Vitest.
 * Unit tests replace it with `vi.mock`; this stub only lets Vite resolve imports.
 */
export async function registerSW(): Promise<(reloadPage?: boolean) => Promise<void>> {
    return async () => undefined;
}
