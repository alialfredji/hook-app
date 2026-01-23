import { traceAction } from './tracer.js';
import { logAction } from './logger.js';
import type { ActionDef, HookOptions, ActionResult } from './types.js';

const scalars = [ 'number', 'string', 'boolean' ] as const;

const spreadArgs = (args: unknown): unknown => {
    if (scalars.includes(typeof args as typeof scalars[number])) {
        return args;
    }
    return { ...args as object };
};

export const runAction = async (
    action: ActionDef,
    options: HookOptions,
): Promise<ActionResult> => {
    logAction('run', action);
    try {
        traceAction(action, options);
        const args = spreadArgs(options.args);
        const result = await action.handler(args, options.context);
        return [ result, action, options ];
    } catch (err) {
        if (options.onItemError) {
            return options.onItemError(err as Error, action, options) as ActionResult;
        }
        throw err;
    }
};

export const runActionSync = (
    action: ActionDef,
    options: HookOptions,
): ActionResult => {
    logAction('run (sync)', action);
    try {
        traceAction(action, options);
        const args = spreadArgs(options.args);
        const result = action.handler(args, options.context);
        return [ result, action, options ];
    } catch (err) {
        if (options.onItemError) {
            return options.onItemError(err as Error, action, options) as ActionResult;
        }
        throw err;
    }
};
