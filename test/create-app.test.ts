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
});
