// @ts-check
import React from 'react';
import htm from 'htm';

/**
 * Bound `htm` tagged template function using `React.createElement`.
 * Enables zero-build JSX-like syntax directly in browser ES modules.
 */
export const html = htm.bind(React.createElement);
