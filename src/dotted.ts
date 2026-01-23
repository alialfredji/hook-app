/**
 * Minimalistic Interface to Dot-Access an Object
 */

import type { DottedFn } from './types.js';

const scalars = [ 'number', 'string', 'boolean' ] as const;

const dottedSet = <T>(source: T, path: string, value: unknown): T => {
    if (scalars.includes(typeof source as typeof scalars[number])) {
        return value as T;
    }

    if (!source) {
        return dottedSet({} as T, path, value);
    }

    const tokens = path.split('.');
    const setKey = tokens.pop();

    if (!setKey) {
        return source;
    }

    // get a reference to the deeper layer represented by the path
    const target = tokens.reduce<Record<string, unknown>>((curr, key) => {
        const obj = curr as Record<string, Record<string, unknown>>;
        obj[key] = obj[key] || {};
        return obj[key];
    }, source);

    // set the value at the requested key level
    target[setKey] = value;

    return source;
};

const dotted: DottedFn = <T = unknown>(source: unknown, path?: string): T => {
    if (!path) {
        return source as T;
    }

    return path.split('.').reduce<unknown>((curr, key) => {
        if (!key.startsWith('$')) {
            return (curr as Record<string, unknown>)[key];
        }

        if (key === '$JSON') {
            return JSON.stringify(curr);
        }

        if (key === '$LENGTH') {
            return (curr as unknown[]).length;
        }

        if (key === '$FIRST') {
            return (curr as unknown[])[0];
        }

        if (key === '$LAST') {
            const arr = curr as unknown[];
            return arr[arr.length - 1];
        }

        if (Array.isArray(curr)) {
            const idx = parseInt(key.substring(1), 10);
            return curr[idx];
        }

        return undefined;
    }, source) as T;
};

dotted.set = dottedSet;

export default dotted;
