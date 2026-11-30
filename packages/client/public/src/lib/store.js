// @ts-check
import { useSyncExternalStore } from 'react';

/**
 * @template T
 * @typedef {Object} SubscribableStore
 * @property {(listener: () => void) => () => void} subscribe
 * @property {() => T} getSnapshot
 */

/**
 * Subscribes a React component to any pub/sub store or controller using
 * React's built-in `useSyncExternalStore`.
 *
 * @template T
 * @param {SubscribableStore<T>} store
 * @returns {T}
 */
export function useStore(store) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
