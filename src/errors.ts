import type { ActionDef, HookError } from './types.js';

// wrap a single hook error and creates a rich error type
// that contains info regarding it's logical origin
export const onItemError = (err: unknown, action: ActionDef): never => {
    const message =
        err && typeof err === 'object' && 'message' in err
            ? (err as Error).message
            : typeof err === 'string'
                ? err
                : 'unknown error';

    const error = new Error(message) as HookError;
    error.hook = action.hook;
    error.action = action.name;
    error.trace = action.trace;
    error.originalError = err;

    throw error;
};
