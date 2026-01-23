import { runAction, runActionSync } from './actions.js';
import { getState } from './state.js';
import { logTrace } from './tracer.js';
import { onItemError } from './errors.js';
import type {
    ActionDef,
    ActionResult,
    HookOptions,
    WaterfallResult,
    CreateHookFn,
    HookMode,
} from './types.js';

interface InternalHookOptions {
    mode: HookMode;
    args: unknown;
    trace: string;
    context: Record<string, unknown>;
    onError: (err: Error, hookName: string, options: HookOptions) => unknown;
    onItemError: (err: Error, action: ActionDef, options: HookOptions) => unknown;
    logTrace?: (text: string) => void;
}

const defaultOptions: InternalHookOptions = {
    mode: 'sync',
    args: null,
    trace: 'boot',
    context: {}, // pass down utilities into any registered action
    onError: (err: Error) => {
        throw err;
    },
    onItemError,
};

const createHookImpl = (
    name: string,
    receivedOptions: HookOptions = {},
): ActionResult[] | Promise<ActionResult[]> | WaterfallResult => {
    const { hooks, stack } = getState();

    stack.push(name);
    const pullStack = <T>(args?: T): T | undefined => {
        stack.pop();
        return args;
    };

    const options: InternalHookOptions = {
        ...defaultOptions,
        ...receivedOptions,
    } as InternalHookOptions;

    const actions = (hooks[name] || []).filter((h) => h.enabled);

    const writeLog = (): void => {
        if (options.logTrace) {
            logTrace(options.logTrace)(options.trace)({
                title: name,
            });
        }
    };

    if (options.mode === 'parallel') {
        return new Promise((resolve, reject) => {
            void (async () => {
                try {
                    const promises = actions.map((action) => runAction(action, options as HookOptions));
                    const results = await Promise.all(promises);
                    writeLog();
                    pullStack();
                    resolve(results);
                } catch (err) {
                    try {
                        resolve(options.onError(err as Error, name, options as HookOptions) as ActionResult[]);
                    } catch (innerErr) {
                        reject(innerErr instanceof Error ? innerErr : new Error(String(innerErr)));
                    } finally {
                        pullStack();
                    }
                }
            })();
        });
    }

    if (options.mode === 'serie') {
        return new Promise((resolve, reject) => {
            void (async () => {
                try {
                    const results: ActionResult[] = [];
                    for (const action of actions) {
                        results.push(await runAction(action, options as HookOptions));
                    }
                    writeLog();
                    pullStack();
                    resolve(results);
                } catch (err) {
                    try {
                        resolve(options.onError(err as Error, name, options as HookOptions) as ActionResult[]);
                    } catch (innerErr) {
                        reject(innerErr instanceof Error ? innerErr : new Error(String(innerErr)));
                    } finally {
                        pullStack();
                    }
                }
            })();
        });
    }

    // Edit the value of the args and return it for further iteration
    if (options.mode === 'waterfall') {
        const results: ActionResult[] = [];
        let args = options.args;

        actions.forEach((action) => {
            const res = runActionSync(action, { ...options, args } as HookOptions);
            results.push(res);
            args = res[0];
        });

        pullStack();

        return {
            value: args,
            results,
        };
    }

    // synchronous execution with arguments
    try {
        const results = actions.map((action) => runActionSync(action, options as HookOptions));
        writeLog();
        pullStack();
        return results;
    } catch (err) {
        return pullStack(options.onError(err as Error, name, options as HookOptions)) as ActionResult[];
    }
};

/**
 * Helpers Shortcuts
 */

const createHook = createHookImpl as CreateHookFn;

createHook.sync = (
    name: string,
    args?: unknown,
    context?: Record<string, unknown>,
): ActionResult[] => createHookImpl(name, { args, context }) as ActionResult[];

createHook.serie = (
    name: string,
    args?: unknown,
    context?: Record<string, unknown>,
): Promise<ActionResult[]> =>
    createHookImpl(name, { args, context, mode: 'serie' }) as Promise<ActionResult[]>;

createHook.parallel = (
    name: string,
    args?: unknown,
    context?: Record<string, unknown>,
): Promise<ActionResult[]> =>
    createHookImpl(name, { args, context, mode: 'parallel' }) as Promise<ActionResult[]>;

createHook.waterfall = (
    name: string,
    args?: unknown,
    context?: Record<string, unknown>,
): WaterfallResult =>
    createHookImpl(name, { args, context, mode: 'waterfall' }) as WaterfallResult;

export { createHook };
