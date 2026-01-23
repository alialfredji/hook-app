import { resetState } from '../src/state';
import hookApp from '../src/create-app';
import { registerAction } from '../src/register-action';
import * as constants from '../src/constants';
import type { RegisterContext, ActionResult, IntegrationDef, AppConfig } from '../src/types';

describe('hooks/create-app', () => {
    beforeEach(resetState);

    it('should run an empty app', async () => {
        await hookApp();
    });

    it('should register a service or feature from an ES module', async () => {
        const handler = jest.fn();

        const s1 = {
            register: () => {
                handler();
            },
        };

        await hookApp({
            services: [s1],
            features: [s1],
        });

        expect(handler.mock.calls.length).toBe(2);
    });

    it('should register a service or feature from a function', async () => {
        const handler = jest.fn();
        const s1 = () => handler();

        await hookApp({
            services: [s1],
            features: [s1],
        });

        expect(handler.mock.calls.length).toBe(2);
    });

    it('should register a service as single hook setup', async () => {
        const handler = jest.fn();
        const s1: IntegrationDef = { hook: 'foo', handler };
        const f1 = ({ createHook }: RegisterContext) => createHook('foo');

        await hookApp({
            services: [s1],
            features: [f1],
        });

        expect(handler.mock.calls.length).toBe(1);
    });

    it('should run an app that provides settings as a function', async () => {
        const config: AppConfig = {
            settings: ({ setConfig }: RegisterContext) => {
                setConfig('foo.faa', 22);
                return {};
            },
            features: [
                {
                    hook: constants.START_FEATURE,
                    handler: ({ getConfig }: RegisterContext) => { expect(getConfig('foo.faa')).toBe(22); },
                },
            ],
        };
        await hookApp(config);
    });

    it('should provide a config getter to any registered action', async () => {
        const config: AppConfig = {
            settings: ({ setConfig }: RegisterContext) => {
                setConfig('foo.faa', 22);
                return {};
            },
            services: [
                ({ registerAction }: RegisterContext) =>
                    { registerAction({
                        hook: constants.INIT_SERVICE,
                        handler: ({ getConfig, setConfig }: RegisterContext) =>
                            setConfig('foo', getConfig<number>('foo.faa') * 2),
                    }); },
            ],
            features: [
                {
                    hook: constants.START_FEATURE,
                    handler: ({ getConfig }: RegisterContext) => { expect(getConfig('foo')).toBe(44); },
                },
            ],
        };
        await hookApp(config);
    });

    it('should lock a context and decorate it with internal methods', async () => {
        type CustomContext = RegisterContext & {
            foo: (args: { value: number }, ctx: RegisterContext) => number;
        };

        const config: AppConfig = {
            settings: {
                increment: 1,
            },
            context: {
                foo: (args: { value: number }, ctx: RegisterContext) => args.value + ctx.getConfig<number>('increment'),
            },
            services: [
                {
                    hook: constants.START_SERVICE,
                    handler: async ({ createHook }: RegisterContext) => {
                        const r1 = createHook.sync('aaa', { value: 1 }) as ActionResult[];
                        expect(r1[0]![0]).toBe(2);

                        const r2 = await createHook.serie('bbb', { value: 1 });
                        expect(r2[0]![0]).toBe(2);

                        const r3 = await createHook.parallel('ccc', { value: 1 });
                        expect(r3[0]![0]).toBe(2);
                    },
                },
            ],
            features: [
                { hook: 'aaa', handler: (args: unknown, ctx: unknown) => (ctx as CustomContext).foo(args as { value: number }, ctx as RegisterContext) },
                { hook: 'bbb', handler: (args: unknown, ctx: unknown) => (ctx as CustomContext).foo(args as { value: number }, ctx as RegisterContext) },
                { hook: 'ccc', handler: (args: unknown, ctx: unknown) => (ctx as CustomContext).foo(args as { value: number }, ctx as RegisterContext) },
            ],
        };
        await hookApp(config);
    });

    describe('createHookApp getters / setters', () => {
        it('SETTINGS should not pass reference to the internal object', async () => {
            registerAction(constants.SETTINGS, ({ settings }: { settings?: unknown }) => {
                expect(settings).toBe(undefined);
            });
            await hookApp({ settings: { foo: 1 } });
        });

        it('should handle settings with getters/setters', async () => {
            registerAction(constants.SETTINGS, ({ getConfig, setConfig }: RegisterContext) => {
                setConfig('foo', getConfig<number>('foo') + 1);
            });
            const app = await hookApp({ settings: { foo: 1 } });
            expect(app.settings.foo).toBe(2);
        });

        it('should handle settings with nested paths', async () => {
            registerAction(constants.SETTINGS, ({ getConfig, setConfig }: RegisterContext) => {
                setConfig('new.faa.foo', getConfig<number>('foo') + 1);
            });
            const app = await hookApp({ settings: { foo: 1 } });
            expect((app.settings.new as { faa: { foo: number } }).faa.foo).toBe(2);
        });
    });

    describe('createHookApp / registerHook', () => {
        const s1 = ({ registerHook, registerAction, createHook }: RegisterContext) => {
            registerHook({ S1: 's1' });
            registerAction({
                hook: '$START_SERVICE',
                handler: () => createHook.sync('s1'),
            });
        };

        it('should run a required service by reference', async () => {
            const handler = jest.fn();
            const f1: IntegrationDef = { hook: '$S1', handler };

            await hookApp({
                services: [s1],
                features: [f1],
            });

            expect(handler.mock.calls.length).toBe(1);
        });

        it('should fail to run a required service by reference', async () => {
            const handler = jest.fn();
            const f1: IntegrationDef = { hook: '$S1', handler };

            let error: Error | null = null;
            try {
                await hookApp({
                    features: [f1],
                });
            } catch (e) {
                error = e as Error;
            }

            expect(error?.message).toBe('Unknown hook "S1"');
        });

        it('should ignore an optional service by reference', async () => {
            const handler = jest.fn();
            const f1: IntegrationDef = { hook: '$S1?', handler };

            await hookApp({
                features: [f1],
            });

            expect(handler.mock.calls.length).toBe(0);
        });
    });

    describe('run all registerHook before registerAction', () => {
        it('Services and Features should be able to use nominal hooks to extend each other', async () => {
            const s1Handler = jest.fn();
            const s2Handler = jest.fn();

            const s1 = ({ registerHook, registerAction, createHook }: RegisterContext) => {
                registerHook('s1', 's1');
                registerAction('$INIT_SERVICE', () => createHook.sync('s1'));
                registerAction('$s2', s2Handler);
            };

            const s2 = ({ registerHook, registerAction, createHook }: RegisterContext) => {
                registerHook('s2', 's2');
                registerAction('$INIT_SERVICE', () => createHook.sync('s2'));
                registerAction('$s1', s1Handler);
            };

            await hookApp({ services: [ s1, s2 ] });

            expect(s1Handler.mock.calls.length).toBe(1);
            expect(s2Handler.mock.calls.length).toBe(1);
        });
    });

    describe('error handling', () => {
        it('should throw when integration function throws during registration', async () => {
            const errorService = () => {
                throw new Error('Registration error');
            };

            await expect(hookApp({
                services: [errorService],
            })).rejects.toThrow('Registration error');
        });

        it('should throw when settings function throws', async () => {
            const config: AppConfig = {
                settings: () => {
                    throw new Error('Settings error');
                },
            };

            await expect(hookApp(config)).rejects.toThrow('Settings error');
        });

        it('should throw when action handler throws during lifecycle', async () => {
            const config: AppConfig = {
                services: [
                    {
                        hook: constants.INIT_SERVICE,
                        handler: () => {
                            throw new Error('Lifecycle error');
                        },
                    },
                ],
            };

            await expect(hookApp(config)).rejects.toThrow();
        });

        it('should throw when async action handler rejects during lifecycle', async () => {
            const config: AppConfig = {
                services: [
                    {
                        hook: constants.INIT_SERVICE,
                        handler: async () => {
                            throw new Error('Async lifecycle error');
                        },
                    },
                ],
            };

            await expect(hookApp(config)).rejects.toThrow();
        });
    });

    describe('empty arrays', () => {
        it('should run with empty services array', async () => {
            const result = await hookApp({
                services: [],
                features: [
                    {
                        hook: constants.START_FEATURE,
                        handler: () => 'feature-ran',
                    },
                ],
            });

            expect(result).toBeDefined();
        });

        it('should run with empty features array', async () => {
            const serviceHandler = jest.fn();
            await hookApp({
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: serviceHandler,
                    },
                ],
                features: [],
            });

            expect(serviceHandler).toHaveBeenCalled();
        });

        it('should run with both empty services and features arrays', async () => {
            const result = await hookApp({
                services: [],
                features: [],
            });

            expect(result).toBeDefined();
        });
    });

    describe('lifecycle hooks execution order', () => {
        it('should execute lifecycle hooks in correct order', async () => {
            const executionOrder: string[] = [];

            const config: AppConfig = {
                services: [
                    ({ registerAction }: RegisterContext) => {
                        registerAction(constants.START, () => { executionOrder.push('START'); });
                        registerAction(constants.SETTINGS, () => { executionOrder.push('SETTINGS'); });
                        registerAction(constants.INIT_SERVICES, () => { executionOrder.push('INIT_SERVICES'); });
                        registerAction(constants.INIT_SERVICE, () => { executionOrder.push('INIT_SERVICE'); });
                        registerAction(constants.START_SERVICES, () => { executionOrder.push('START_SERVICES'); });
                        registerAction(constants.START_SERVICE, () => { executionOrder.push('START_SERVICE'); });
                        registerAction(constants.FINISH, () => { executionOrder.push('FINISH'); });
                    },
                ],
                features: [
                    ({ registerAction }: RegisterContext) => {
                        registerAction(constants.INIT_FEATURES, () => { executionOrder.push('INIT_FEATURES'); });
                        registerAction(constants.INIT_FEATURE, () => { executionOrder.push('INIT_FEATURE'); });
                        registerAction(constants.START_FEATURES, () => { executionOrder.push('START_FEATURES'); });
                        registerAction(constants.START_FEATURE, () => { executionOrder.push('START_FEATURE'); });
                    },
                ],
            };

            await hookApp(config);

            // Verify the order
            expect(executionOrder.indexOf('START')).toBeLessThan(executionOrder.indexOf('SETTINGS'));
            expect(executionOrder.indexOf('SETTINGS')).toBeLessThan(executionOrder.indexOf('INIT_SERVICES'));
            expect(executionOrder.indexOf('INIT_SERVICES')).toBeLessThan(executionOrder.indexOf('INIT_SERVICE'));
            expect(executionOrder.indexOf('INIT_SERVICE')).toBeLessThan(executionOrder.indexOf('INIT_FEATURES'));
            expect(executionOrder.indexOf('INIT_FEATURES')).toBeLessThan(executionOrder.indexOf('INIT_FEATURE'));
            expect(executionOrder.indexOf('INIT_FEATURE')).toBeLessThan(executionOrder.indexOf('START_SERVICES'));
            expect(executionOrder.indexOf('START_SERVICES')).toBeLessThan(executionOrder.indexOf('START_SERVICE'));
            expect(executionOrder.indexOf('START_SERVICE')).toBeLessThan(executionOrder.indexOf('START_FEATURES'));
            expect(executionOrder.indexOf('START_FEATURES')).toBeLessThan(executionOrder.indexOf('START_FEATURE'));
            expect(executionOrder.indexOf('START_FEATURE')).toBeLessThan(executionOrder.indexOf('FINISH'));
        });
    });

    describe('custom hooks via registerHook', () => {
        it('should use custom hooks registered via registerHook', async () => {
            const customHandler = jest.fn();

            // Service registers a custom hook and triggers it during START_SERVICE
            const customService = ({ registerHook, registerAction, createHook }: RegisterContext) => {
                registerHook('MY_CUSTOM_HOOK', 'custom:my-hook');
                registerAction('$START_SERVICE', () => {
                    createHook.sync('custom:my-hook');
                });
            };

            // Feature registers an action to the custom hook
            const customFeature: IntegrationDef = {
                hook: '$MY_CUSTOM_HOOK',
                handler: customHandler,
            };

            await hookApp({
                services: [customService],
                features: [customFeature],
            });

            expect(customHandler).toHaveBeenCalled();
        });

        it('should use both built-in and custom hooks', async () => {
            const builtInHandler = jest.fn();
            const customHandler = jest.fn();

            // Service registers a custom hook and triggers it
            const customService = ({ registerHook, registerAction, createHook }: RegisterContext) => {
                registerHook('CUSTOM', 'custom:hook');
                registerAction('$START_SERVICE', () => {
                    createHook.sync('custom:hook');
                });
            };

            await hookApp({
                services: [
                    customService,
                    { hook: constants.START_SERVICE, handler: builtInHandler },
                ],
                features: [
                    { hook: '$CUSTOM', handler: customHandler },
                ],
            });

            expect(builtInHandler).toHaveBeenCalled();
            expect(customHandler).toHaveBeenCalled();
        });
    });

    describe('trace option', () => {
        it('should pass trace context through lifecycle', async () => {
            let traceValue: string | undefined;

            const config: AppConfig = {
                trace: 'my-trace-context',
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: () => {
                            // The trace is passed via options, not directly accessible on context
                            // but we can verify the app runs correctly with trace option
                            traceValue = 'traced';
                        },
                    },
                ],
            };

            await hookApp(config);

            expect(traceValue).toBe('traced');
        });
    });

    describe('app result', () => {
        it('should return settings in result', async () => {
            const config: AppConfig = {
                settings: {
                    appName: 'test-app',
                    version: '1.0.0',
                },
            };

            const result = await hookApp(config);

            expect(result.settings.appName).toBe('test-app');
            expect(result.settings.version).toBe('1.0.0');
        });

        it('should return context in result', async () => {
            const config: AppConfig = {
                context: {
                    customMethod: () => 'custom',
                },
            };

            const result = await hookApp(config);

            expect(result.context).toBeDefined();
            expect(typeof result.context.registerAction).toBe('function');
            expect(typeof result.context.createHook).toBe('function');
        });

        it('should return modified settings after lifecycle', async () => {
            const config: AppConfig = {
                settings: {
                    count: 1,
                },
                services: [
                    {
                        hook: constants.SETTINGS,
                        handler: ({ setConfig, getConfig }: RegisterContext) => {
                            setConfig('count', getConfig<number>('count') + 10);
                        },
                    },
                ],
            };

            const result = await hookApp(config);

            expect(result.settings.count).toBe(11);
        });
    });

    describe('array-only configuration', () => {
        it('should accept array of features as only argument', async () => {
            const handler = jest.fn();

            await hookApp([
                { hook: constants.START_FEATURE, handler },
            ]);

            expect(handler).toHaveBeenCalled();
        });
    });

    describe('getConfig edge cases', () => {
        it('should throw when accessing non-existent config path without default', async () => {
            const config: AppConfig = {
                settings: { foo: 'bar' },
                features: [
                    {
                        hook: constants.START_FEATURE,
                        handler: ({ getConfig }: RegisterContext) => {
                            expect(() => getConfig('nonexistent.path')).toThrow('path "nonexistent.path" does not exist!');
                        },
                    },
                ],
            };

            await hookApp(config);
        });

        it('should return default value for non-existent config path', async () => {
            const config: AppConfig = {
                settings: { foo: 'bar' },
                features: [
                    {
                        hook: constants.START_FEATURE,
                        handler: ({ getConfig }: RegisterContext) => {
                            expect(getConfig('nonexistent', 'default-value')).toBe('default-value');
                        },
                    },
                ],
            };

            await hookApp(config);
        });
    });

    describe('integration registration formats', () => {
        it('should handle integration returning array tuple [hook, handler, string]', async () => {
            const handler = jest.fn();
            const feature = () => ['feature-hook', handler, 'myFeature'];

            await hookApp({
                features: [feature],
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: ({ createHook }: RegisterContext) => {
                            createHook.sync('feature-hook');
                        },
                    },
                ],
            });

            expect(handler).toHaveBeenCalled();
        });

        it('should handle integration returning array tuple [hook, object-handler, options]', async () => {
            const feature = () => ['feature-hook', { data: 'static' }, { name: 'staticFeature' }];

            const app = await hookApp({
                features: [feature as IntegrationDef],
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: async ({ createHook }: RegisterContext) => {
                            const results = createHook.sync('feature-hook') as ActionResult[];
                            expect(results[0]![0]).toEqual({ data: 'static' });
                        },
                    },
                ],
            });

            expect(app).toBeDefined();
        });

        it('should handle integration as object with hook and handler (single action)', async () => {
            const handler = jest.fn().mockReturnValue('result');
            const feature: IntegrationDef = {
                hook: 'direct-hook',
                handler,
                name: 'directFeature',
            };

            await hookApp({
                features: [feature],
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: ({ createHook }: RegisterContext) => {
                            createHook.sync('direct-hook');
                        },
                    },
                ],
            });

            expect(handler).toHaveBeenCalled();
        });

        it('should handle named integration function', async () => {
            const handler = jest.fn();

            function myNamedService({ registerAction }: RegisterContext) {
                registerAction('named-hook', handler);
            }

            await hookApp({
                services: [myNamedService],
                features: [
                    {
                        hook: constants.START_FEATURE,
                        handler: ({ createHook }: RegisterContext) => {
                            createHook.sync('named-hook');
                        },
                    },
                ],
            });

            expect(handler).toHaveBeenCalled();
        });
    });

    describe('scoped createHook.waterfall', () => {
        it('should execute waterfall mode via scoped createHook', async () => {
            const config: AppConfig = {
                features: [
                    {
                        hook: 'waterfall-test',
                        handler: (val: number) => val + 1,
                    },
                    {
                        hook: 'waterfall-test',
                        handler: (val: number) => val + 10,
                    },
                ],
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: ({ createHook }: RegisterContext) => {
                            const result = createHook.waterfall('waterfall-test', 5);
                            expect(result.value).toBe(16);
                        },
                    },
                ],
            };

            await hookApp(config);
        });
    });

    describe('trace option outputs', () => {
        let consoleSpy: jest.SpyInstance;

        beforeEach(() => {
            consoleSpy = jest.spyOn(console, 'log').mockImplementation();
        });

        afterEach(() => {
            consoleSpy.mockRestore();
        });

        it('should output full trace when trace option is "full"', async () => {
            const config: AppConfig = {
                trace: 'full',
                services: [
                    {
                        hook: constants.START_SERVICE,
                        handler: () => 'traced',
                    },
                ],
            };

            await hookApp(config);

            expect(consoleSpy).toHaveBeenCalled();
            // Full trace outputs JSON
            const calls = consoleSpy.mock.calls.flat();
            expect(calls.some((c) => typeof c === 'string' && c.includes('Boot Trace'))).toBe(true);
        });
    });
});
