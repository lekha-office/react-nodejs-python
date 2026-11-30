// @ts-check
import { stripHtml } from '@boilerplate/shared-lib';

/**
 * @typedef {{ summary: string; details?: string; status?: number }} FormattedError
 */

/** @type {Record<number, string>} */
const STATUS_MESSAGES = {
  400: 'Invalid request',
  401: 'Authentication required',
  403: 'Access forbidden',
  404: 'Resource not found',
  429: 'Too many requests. Please wait a moment.',
  500: 'Internal server error',
  502: 'Bad gateway — upstream service error',
  503: 'Service temporarily unavailable',
  504: 'Gateway timeout — request took too long',
};

/**
 * @param {string} raw
 * @returns {string}
 */
export function stripHtmlNoise(raw) {
  return stripHtml(raw).slice(0, 500);
}

/**
 * @param {number} status
 * @param {string} [rawMessage]
 * @returns {FormattedError}
 */
export function formatHttpError(status, rawMessage) {
  const summary = STATUS_MESSAGES[status] || `Request failed (HTTP ${status})`;
  const cleaned = rawMessage ? stripHtmlNoise(rawMessage) : '';
  return {
    summary,
    details: cleaned && cleaned !== summary ? cleaned : undefined,
    status,
  };
}
