// @ts-check
import { authFetch } from './authFetch.js';

/**
 * @template T
 * @typedef {{ ok: boolean; status: number; data: T | null; error: string | null }} SafeApiResult
 */

/**
 * Safely parses JSON from a Response without throwing SyntaxError on HTML or empty bodies.
 *
 * @template [T=unknown]
 * @param {Response} res
 * @param {T | null} [fallback]
 * @returns {Promise<T | null>}
 */
export async function safeJson(res, fallback = null) {
  try {
    const text = await res.text();
    if (!text || !text.trim()) {
      return fallback;
    }
    return /** @type {T} */ (JSON.parse(text));
  } catch {
    return fallback;
  }
}

/**
 * Extracts a user-friendly error message from an unknown error value.
 *
 * @param {unknown} err
 * @param {string} [fallback]
 * @returns {string}
 */
export function extractErrorMessage(err, fallback = 'Unexpected error occurred') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    const errObj = /** @type {{ name?: string; message?: string }} */ (err);
    if (errObj.name === 'AbortError' || errObj.name === 'TimeoutError') {
      return 'Request timed out or was cancelled.';
    }
    if (typeof errObj.message === 'string') {
      if (
        errObj.message.includes('Failed to fetch') ||
        errObj.message.includes('NetworkError') ||
        errObj.message.includes('502') ||
        errObj.message.includes('503') ||
        errObj.message.includes('504')
      ) {
        return 'Network unavailable. Please check your connection and try again.';
      }
      return errObj.message;
    }
  }
  return fallback;
}

/**
 * Non-throwing wrapper around `authFetch()` that normalizes HTTP, JSON-parse,
 * and network errors into a predictable `SafeApiResult<T>`.
 *
 * @template [T=unknown]
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<SafeApiResult<T>>}
 */
export async function safeAuthFetch(url, options = {}) {
  try {
    const response = await authFetch(url, options);
    /** @type {import('@boilerplate/shared-lib').ApiResponse<T> | null} */
    const parsed = await safeJson(response);

    if (response.ok) {
      const data =
        parsed && typeof parsed === 'object' && 'data' in parsed
          ? (parsed.data ?? null)
          : (/** @type {T | null} */ (/** @type {unknown} */ (parsed)) ?? null);
      return {
        ok: true,
        status: response.status,
        data,
        error: null,
      };
    }

    const message = parsed?.error?.message || `HTTP ${response.status}: Request failed`;
    return {
      ok: false,
      status: response.status,
      data: null,
      error: message,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: extractErrorMessage(err, 'Network connection failure'),
    };
  }
}
