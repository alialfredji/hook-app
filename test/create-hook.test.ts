import { registerAction } from '../src/register-action';
import { createHook } from '../src/create-hook';
import { resetState, appendAction } from '../src/state';
import type { ActionDef, ActionResult } from '../src/types';

describe('createHook()', () => {
    beforeEach(resetState);

    test('hooks should carry on a context', () => {
        registerAction('foo', (args: unknown, ctx: unknown) => {
            expect((args as { foo: number }).foo).toBe(1);
            expect((ctx as { foo: number }).foo).toBe(2);
        });
        void createHook('foo', {
            args: { foo: 1 },
            context: { foo: 2 },
        });
    });

    describe('error handling', () => {
        describe('sync mode', () => {
            it('should call onError when action throws', () => {
                const error = new Error('Sync error');
                registerAction('error-hook', () => {
                    throw error;
                });

                const onError = jest.fn().mockReturnValue([]);
                void createHook('error-hook', { onError });

                expect(onError).toHaveBeenCalled();
                expect((onError.mock.calls[0] as [Error])[0].message).toBe('Sync error');
                expect((onError.mock.calls[0] as [Error, string])[1]).toBe('error-hook');
            });

            it('should throw when onError re-throws', () => {
                registerAction('error-hook', () => {
                    throw new Error('Original');
                });

                const onError = (err: Error) => {
                    throw err;
                };

                expect(() => {
                    void createHook('error-hook', { onError });
                }).toThrow('Original');
            });

            it('should call onItemError for individual action errors', () => {
                registerAction('error-hook', () => {
                    throw new Error('Item error');
                });

                const onItemError = jest.fn().mockReturnValue(['fallback', {}, {}]);
                void createHook('error-hook', { onItemError });

                expect(onItemError).toHaveBeenCalled();
            });
        });

        describe('serie mode', () => {
            it('should call onError when action throws', async () => {
                registerAction('error-hook', async () => {
                    throw new Error('Serie error');
                });

                const onError = jest.fn().mockReturnValue([]);
                await createHook('error-hook', { mode: 'serie', onError });

                expect(onError).toHaveBeenCalled();
                expect((onError.mock.calls[0] as [Error])[0].message).toBe('Serie error');
            });

            it('should reject when onError re-throws', async () => {
                registerAction('error-hook', async () => {
                    throw new Error('Original serie');
                });

                const onError = (err: Error) => {
                    throw err;
                };

                await expect(
                    createHook('error-hook', { mode: 'serie', onError })
                ).rejects.toThrow('Original serie');
            });
        });

        describe('parallel mode', () => {
            it('should call onError when any action throws', async () => {
                registerAction('error-hook', async () => {
                    throw new Error('Parallel error');
                });

                const onError = jest.fn().mockReturnValue([]);
                await createHook('error-hook', { mode: 'parallel', onError });

                expect(onError).toHaveBeenCalled();
                expect((onError.mock.calls[0] as [Error])[0].message).toBe('Parallel error');
            });

            it('should reject when onError re-throws', async () => {
                registerAction('error-hook', async () => {
                    throw new Error('Original parallel');
                });

                const onError = (err: Error) => {
                    throw err;
                };

                await expect(
                    createHook('error-hook', { mode: 'parallel', onError })
                ).rejects.toThrow('Original parallel');
            });
        });
    });

    describe('disabled actions', () => {
        it('should not execute disabled actions in sync mode', () => {
            const enabledHandler = jest.fn().mockReturnValue('enabled');
            const disabledHandler = jest.fn().mockReturnValue('disabled');

            const enabledAction: ActionDef = {
                enabled: true,
                hook: 'test-hook',
                name: 'enabled-action',
                trace: 'test',
                meta: {},
                handler: enabledHandler,
                priority: 0,
            };

            const disabledAction: ActionDef = {
                enabled: false,
                hook: 'test-hook',
                name: 'disabled-action',
                trace: 'test',
                meta: {},
                handler: disabledHandler,
                priority: 0,
            };

            appendAction('test-hook', enabledAction);
            appendAction('test-hook', disabledAction);

            const results = createHook('test-hook') as ActionResult[];

            expect(enabledHandler).toHaveBeenCalled();
            expect(disabledHandler).not.toHaveBeenCalled();
            expect(results).toHaveLength(1);
            expect(results[0]?.[0]).toBe('enabled');
        });

        it('should not execute disabled actions in serie mode', async () => {
            const enabledHandler = jest.fn().mockResolvedValue('enabled');
            const disabledHandler = jest.fn().mockResolvedValue('disabled');

            const enabledAction: ActionDef = {
                enabled: true,
                hook: 'test-hook',
                name: 'enabled-action',
                trace: 'test',
                meta: {},
                handler: enabledHandler,
                priority: 0,
            };

            const disabledAction: ActionDef = {
                enabled: false,
                hook: 'test-hook',
                name: 'disabled-action',
                trace: 'test',
                meta: {},
                handler: disabledHandler,
                priority: 0,
            };

            appendAction('test-hook', enabledAction);
            appendAction('test-hook', disabledAction);

            const results = await createHook('test-hook', { mode: 'serie' }) as ActionResult[];

            expect(enabledHandler).toHaveBeenCalled();
            expect(disabledHandler).not.toHaveBeenCalled();
            expect(results).toHaveLength(1);
        });

        it('should not execute disabled actions in parallel mode', async () => {
            const enabledHandler = jest.fn().mockResolvedValue('enabled');
            const disabledHandler = jest.fn().mockResolvedValue('disabled');

            const enabledAction: ActionDef = {
                enabled: true,
                hook: 'test-hook',
                name: 'enabled-action',
                trace: 'test',
                meta: {},
                handler: enabledHandler,
                priority: 0,
            };

            const disabledAction: ActionDef = {
                enabled: false,
                hook: 'test-hook',
                name: 'disabled-action',
                trace: 'test',
                meta: {},
                handler: disabledHandler,
                priority: 0,
            };

            appendAction('test-hook', enabledAction);
            appendAction('test-hook', disabledAction);

            const results = await createHook('test-hook', { mode: 'parallel' }) as ActionResult[];

            expect(enabledHandler).toHaveBeenCalled();
            expect(disabledHandler).not.toHaveBeenCalled();
            expect(results).toHaveLength(1);
        });

        it('should not execute disabled actions in waterfall mode', () => {
            const enabledHandler = jest.fn((args) => args + 1);
            const disabledHandler = jest.fn((args) => args + 100);

            const enabledAction: ActionDef = {
                enabled: true,
                hook: 'test-hook',
                name: 'enabled-action',
                trace: 'test',
                meta: {},
                handler: enabledHandler,
                priority: 0,
            };

            const disabledAction: ActionDef = {
                enabled: false,
                hook: 'test-hook',
                name: 'disabled-action',
                trace: 'test',
                meta: {},
                handler: disabledHandler,
                priority: 0,
            };

            appendAction('test-hook', enabledAction);
            appendAction('test-hook', disabledAction);

            const result = createHook.waterfall('test-hook', 0);

            expect(enabledHandler).toHaveBeenCalled();
            expect(disabledHandler).not.toHaveBeenCalled();
            expect(result.value).toBe(1);
        });
    });

    describe('empty hooks', () => {
        it('should return empty array for hook with no actions (sync)', () => {
            const results = createHook('empty-hook') as ActionResult[];
            expect(results).toEqual([]);
        });

        it('should return empty array for hook with no actions (serie)', async () => {
            const results = await createHook('empty-hook', { mode: 'serie' }) as ActionResult[];
            expect(results).toEqual([]);
        });

        it('should return empty array for hook with no actions (parallel)', async () => {
            const results = await createHook('empty-hook', { mode: 'parallel' }) as ActionResult[];
            expect(results).toEqual([]);
        });

        it('should return original args for hook with no actions (waterfall)', () => {
            const result = createHook.waterfall('empty-hook', 'original');
            expect(result.value).toBe('original');
            expect(result.results).toEqual([]);
        });
    });

    describe('trace option', () => {
        it('should pass trace context to actions', () => {
            registerAction('trace-hook', () => 'traced');
            const results = createHook('trace-hook', { trace: 'my-trace' }) as ActionResult[];

            expect(results).toHaveLength(1);
            expect(results[0]?.[2]?.trace).toBe('my-trace');
        });
    });

    describe('logTrace option', () => {
        it('should call logTrace after execution when provided', () => {
            registerAction('log-hook', () => 'logged');

            const logs: string[] = [];
            const mockLog = (text: string) => logs.push(text);

            void createHook('log-hook', {
                trace: 'log-test',
                logTrace: mockLog,
            });

            // logTrace is called, check that something was logged
            expect(logs.length).toBeGreaterThan(0);
        });
    });
});
