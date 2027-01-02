/**
 * SPDX-FileCopyrightText: 2027 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

import { type Dispatch, type KeyboardEvent, type SetStateAction, useCallback } from 'react';

interface UseListboxNavigationOptions<T> {
    items: readonly T[];
    isOpen: boolean;
    activeIndex: number;
    setOpen: Dispatch<SetStateAction<boolean>>;
    setActiveIndex: Dispatch<SetStateAction<number>>;
    onSelect: (item: T) => void;
    /** Resolve options on arrow keys when the list cannot open from the current items. */
    resolveArrowItems?: () => readonly T[] | null;
}

/** Shared combobox/listbox keyboard behaviour: arrows, Home/End, Enter, Escape and Tab. */
export function useListboxNavigation<T>({
    items,
    isOpen,
    activeIndex,
    setOpen,
    setActiveIndex,
    onSelect,
    resolveArrowItems,
}: UseListboxNavigationOptions<T>) {
    return useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Escape') {
                if (isOpen) {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                }
                return;
            }

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                const key = event.key;
                const fallbackItems = items.length > 0 ? items : null;
                const available = resolveArrowItems ? resolveArrowItems() : fallbackItems;
                if (!available || available.length === 0) return;
                event.preventDefault();
                if (!isOpen || items.length === 0) {
                    setOpen(true);
                    setActiveIndex(key === 'ArrowDown' ? 0 : available.length - 1);
                    return;
                }
                setActiveIndex(previous => {
                    const current = previous < 0 ? 0 : previous;
                    return key === 'ArrowDown'
                        ? (current + 1) % items.length
                        : (current - 1 + items.length) % items.length;
                });
            } else if (event.key === 'Home' || event.key === 'End') {
                if (items.length === 0) return;
                event.preventDefault();
                setOpen(true);
                setActiveIndex(event.key === 'Home' ? 0 : items.length - 1);
            } else if (event.key === 'Enter') {
                const activeItem = isOpen ? items[activeIndex] : undefined;
                if (activeItem !== undefined) {
                    event.preventDefault();
                    onSelect(activeItem);
                }
            } else if (event.key === 'Tab') {
                setOpen(false);
            }
        },
        [activeIndex, isOpen, items, onSelect, resolveArrowItems, setActiveIndex, setOpen]
    );
}
