import dotted from './dotted.js';
import { createHook } from './create-hook.js';
import { registerAction } from './register-action.js';
import { traceHook } from './tracer.js';
import { createHooksRegistry } from './create-hooks-registry.js';
import * as constants from './constants.js';
import type {
    ActionHandler,
    ActionRegistrationPayload,
    ActionRegistrationTuple,
    AppConfig,
    AppResult,
    CreateHookFn,
    FeatureDef,
    HookOptions,
    IntegrationDef,
    IntegrationObject,
    RegisterContext,
    ActionResult,
    WaterfallResult,
} from './types.js';

interface IntegrationContext extends RegisterContext {
    registerAction: (
        arg1: string | ActionRegistrationPayload | ActionRegistrationTuple,
        arg2?: ActionHandler | unknown,
        arg3?: string | Partial<ActionRegistrationPayload>
    ) => void;
}

/**
 * All the utilization of "registerAction" by an integration's
 * manifest will be queued into an in-memory store and applied only
 * after all the integration have fired.
 *
 * This lets each integration the possibility to use the `registerHook`
 * API and declare its own nominal hooks capabilities.
 *
 * This asynchronous behaviour allows service2service and feature2feature
 * extensibility without enforcing strict registration order.
 */
const runIntegrations = async (
    integrations: IntegrationDef[],
    context: IntegrationContext,
    prefix = '',
): Promise<void> => {
    const registeredActions: (ActionRegistrationPayload | ActionRegistrationTuple)[] = [];

    // Execute the integration functions
    for (const service of integrations) {
        // Process different styles of registering services
        const serviceObj = service as IntegrationObject;
        const registerFn = serviceObj.register || serviceObj.default || service;
        const integrationName = (registerFn as { name?: string }).name || serviceObj.name || 'unknown';

        // Try to execute the register function, providing a registerAction
        // function that is able to use the function's name as feature name
        // That will reduce the need for using the property "name" during
        // the registration of the features
        const computed: unknown =
            typeof registerFn === 'function'
                ? await (registerFn as (ctx: IntegrationContext) => unknown)({
                    ...context,
                    registerAction: (
                        ag1: string | ActionRegistrationPayload | ActionRegistrationTuple,
                        ag2?: ActionHandler | unknown,
                        ag3: string | Partial<ActionRegistrationPayload> = {},
                    ) => {
                        // Handle positional arguments:
                        // registerAction('hook', () => {})
                        // registerAction('hook', () => {}, 'name')
                        // registerAction('hook', () => {}, { name: 'name' })
                        if (typeof ag1 === 'string') {
                            const options = typeof ag3 === 'string' ? { name: ag3 } : ag3;
                            registeredActions.push([
                                ag1,
                                ag2,
                                {
                                    ...options,
                                    name: `${prefix}${options.name || integrationName}`,
                                },
                            ]);
                            return;
                        }

                        // Handle definition as an object
                        const payload = ag1 as ActionRegistrationPayload;
                        registeredActions.push({
                            ...payload,
                            name: `${prefix}${payload.name || integrationName}`,
                        });
                    },
                })
                : service;

        // register a single action given as configuration array
        // [ hookName, handler, name ]
        // [ hookName, handler, { otherOptions }]
        if (
            Array.isArray(computed) &&
            computed.length >= 2 &&
            typeof computed[0] === 'string' &&
            (typeof computed[1] === 'function' || typeof computed[1] === 'object')
        ) {
            const [ hook, handler, options ] = computed as [string, ActionHandler | object, string | Partial<ActionRegistrationPayload>];
            registeredActions.push({
                ...(typeof options === 'string'
                    ? { name: `${prefix}${options}` }
                    : {
                        ...options,
                        name: `${prefix}${(options).name || integrationName}`,
                    }),
                hook,
                // An handler could be a simple object to skip any running function
                handler: typeof handler === 'function' ? handler : () => handler,
            } as ActionRegistrationPayload);
        }

        // register a single action given as a configuration object
        else if (computed && typeof computed === 'object' && 'hook' in computed && 'handler' in computed) {
            const computedObj = computed as ActionRegistrationPayload;
            registeredActions.push({
                ...computedObj,
                name: `${prefix}${computedObj.name || integrationName}`,
            });
        }
    }

    // Register all the actions declared by the integrations that have been executed
    registeredActions.forEach((actionDef) => {
        if (Array.isArray(actionDef)) {
            context.registerAction(actionDef);
        } else {
            context.registerAction(actionDef);
        }
    });
};

const objectSetter = (targetObject: Record<string, unknown>) => (path: string, value: unknown): boolean => {
    dotted.set(targetObject, path, value);
    return true;
};

const objectGetter = (targetObject: Record<string, unknown>) => <T = unknown>(path: string, defaultValue?: T): T => {
    let value: T | undefined = undefined;
    try {
        value = dotted<T>(targetObject, path);
    } catch {
        // ignore error
    }

    if (value !== undefined) {
        return value;
    }

    if (defaultValue !== undefined) {
        return defaultValue;
    }

    throw new Error(`path "${path}" does not exist!`);
};

const hookApp = async (appDefinition: AppConfig | FeatureDef[] = {}): Promise<AppResult> => {
    // accepts a single param as [] of features
    const {
        services = [],
        features = [],
        settings = {},
        context = {},
        trace = null,
    } = Array.isArray(appDefinition)
        ? { features: appDefinition, services: [], settings: {}, context: {}, trace: null }
        : appDefinition;

    // creates initial internal settings from an object
    // or automatically register the provided settings callback
    const internalSettings: Record<string, unknown> =
        typeof settings === 'function'
            ? (() => {
                const settingsObj: Record<string, unknown> = {};
                registerAction({
                    name: `${constants.BOOT} app/settings`,
                    hook: constants.SETTINGS,
                    handler: async () => {
                        const values = await settings(internalContext, internalContext);
                        if (values) {
                            Object.keys(values).forEach((key) => {
                                settingsObj[key] = values[key];
                            });
                        }
                    },
                });
                return settingsObj;
            })()
            : { ...settings };

    // Context bound list of known hooks
    const hooksRegistry = createHooksRegistry(constants as unknown as Record<string, string>);

    // create getter and setter for the configuration
    const getConfig = objectGetter(internalSettings);
    const setConfig = objectSetter(internalSettings);

    // create the context with getters / setters
    const internalContext: RegisterContext = {
        ...context,
        ...hooksRegistry,
        registerAction: registerAction as RegisterContext['registerAction'],
        setConfig,
        getConfig,
        setContext: null as unknown as RegisterContext['setContext'],
        getContext: null as unknown as RegisterContext['getContext'],
        createHook: null as unknown as CreateHookFn,
    };

    // provide an api to deal with the internal context
    internalContext.getContext = objectGetter(internalContext as unknown as Record<string, unknown>);
    internalContext.setContext = objectSetter(internalContext as unknown as Record<string, unknown>);

    // createHook scoped to the Hook App context
    const scopedCreateHook = (name: string, options?: HookOptions): ActionResult[] | Promise<ActionResult[]> | WaterfallResult =>
        createHook(name, { ...options, context: internalContext as unknown as Record<string, unknown> });

    const scopedCreateHookWithHelpers = scopedCreateHook as CreateHookFn;
    scopedCreateHookWithHelpers.sync = (name: string, args?: unknown) =>
        scopedCreateHook(name, { args }) as ActionResult[];
    scopedCreateHookWithHelpers.serie = (name: string, args?: unknown) =>
        scopedCreateHook(name, { args, mode: 'serie' }) as Promise<ActionResult[]>;
    scopedCreateHookWithHelpers.parallel = (name: string, args?: unknown) =>
        scopedCreateHook(name, { args, mode: 'parallel' }) as Promise<ActionResult[]>;
    scopedCreateHookWithHelpers.waterfall = (name: string, args?: unknown) =>
        scopedCreateHook(name, { args, mode: 'waterfall' }) as WaterfallResult;

    internalContext.createHook = scopedCreateHookWithHelpers;

    if (trace) {
        registerAction({
            name: `${constants.BOOT} app/trace`,
            hook: constants.FINISH,
            handler: () => {
                console.log('');
                console.log('=================');
                console.log('Boot Trace:');
                console.log('=================');
                console.log('');
                switch (trace) {
                    case 'full':
                        console.log(traceHook()('full')('json'));
                        break;
                    default:
                        console.log((traceHook()('compact')('cli') as string[]).join('\n'));
                        break;
                }
                console.log('');
                console.log('');
            },
        });
    }

    // run lifecycle
    await runIntegrations(services, internalContext as IntegrationContext, `${constants.SERVICE} `);
    await scopedCreateHookWithHelpers.serie(constants.START, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.SETTINGS, internalContext);
    await runIntegrations(features, internalContext as IntegrationContext, `${constants.FEATURE} `);
    await scopedCreateHookWithHelpers.parallel(constants.INIT_SERVICES, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.INIT_SERVICE, internalContext);
    await scopedCreateHookWithHelpers.parallel(constants.INIT_FEATURES, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.INIT_FEATURE, internalContext);
    await scopedCreateHookWithHelpers.parallel(constants.START_SERVICES, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.START_SERVICE, internalContext);
    await scopedCreateHookWithHelpers.parallel(constants.START_FEATURES, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.START_FEATURE, internalContext);
    await scopedCreateHookWithHelpers.serie(constants.FINISH, internalContext);

    return {
        settings: internalSettings,
        context: internalContext,
    };
};

export default hookApp;
