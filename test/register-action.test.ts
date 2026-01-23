import { registerAction } from '../src/register-action';
import { createHooksRegistry, resetState as resetRegistryState } from '../src/create-hooks-registry';
import { resetState, getHook } from '../src/state';

describe('registerAction', () => {
    beforeEach(() => {
        resetState();
        resetRegistryState();
    });

    describe('string + handler format', () => {
        it('should register action with string hook and handler', () => {
            const handler = jest.fn();
            registerAction('my-hook', handler);

            const actions = getHook('my-hook');
            expect(actions).toHaveLength(1);
            expect(actions[0]?.hook).toBe('my-hook');
            expect(actions[0]?.handler).toBe(handler);
        });

        it('should use function name as action name', () => {
            function myHandler() { return 'test'; }
            registerAction('my-hook', myHandler);

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('myHandler');
        });

        it('should use "unknown" as action name for anonymous functions', () => {
            registerAction('my-hook', () => 'test');

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('unknown');
        });

        it('should accept name option as third argument string', () => {
            registerAction('my-hook', () => 'test', 'customName');

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('customName');
        });

        it('should accept options as third argument object', () => {
            registerAction('my-hook', () => 'test', {
                name: 'fromOptions',
                priority: 10,
            });

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('fromOptions');
            expect(actions[0]?.priority).toBe(10);
        });
    });

    describe('tuple format', () => {
        it('should register action from tuple [hook, handler]', () => {
            const handler = jest.fn();
            registerAction(['tuple-hook', handler]);

            const actions = getHook('tuple-hook');
            expect(actions).toHaveLength(1);
            expect(actions[0]?.hook).toBe('tuple-hook');
        });

        it('should register action from tuple [hook, handler, options]', () => {
            const handler = jest.fn();
            registerAction(['tuple-hook', handler, { name: 'tupleAction', priority: 5 }]);

            const actions = getHook('tuple-hook');
            expect(actions[0]?.name).toBe('tupleAction');
            expect(actions[0]?.priority).toBe(5);
        });
    });

    describe('object format', () => {
        it('should register action from object with hook and handler', () => {
            const handler = jest.fn();
            registerAction({
                hook: 'object-hook',
                handler,
            });

            const actions = getHook('object-hook');
            expect(actions).toHaveLength(1);
            expect(actions[0]?.hook).toBe('object-hook');
        });

        it('should register action with all options', () => {
            const handler = jest.fn();
            registerAction({
                hook: 'object-hook',
                handler,
                name: 'fullAction',
                priority: 20,
                trace: 'my-service',
            });

            const actions = getHook('object-hook');
            expect(actions[0]?.name).toBe('fullAction');
            expect(actions[0]?.priority).toBe(20);
            expect(actions[0]?.trace).toBe('my-service');
        });

        it('should include extra properties in meta', () => {
            registerAction({
                hook: 'object-hook',
                handler: () => {},
                customField: 'customValue',
                anotherField: 123,
            });

            const actions = getHook('object-hook');
            expect(actions[0]?.meta).toEqual({
                customField: 'customValue',
                anotherField: 123,
            });
        });

        it('should convert scalar handler to function', () => {
            registerAction({
                hook: 'scalar-hook',
                handler: 'scalar-value',
            });

            const actions = getHook('scalar-hook');
            const result = actions[0]?.handler?.(undefined, undefined);
            expect(result).toBe('scalar-value');
        });
    });

    describe('hook references', () => {
        beforeEach(() => {
            createHooksRegistry({
                MY_HOOK: 'hooks:my-hook',
                OPTIONAL_HOOK: 'hooks:optional',
            }, { registryName: 'default' });
        });

        it('should resolve $HOOK_NAME reference', () => {
            registerAction({
                hook: '$MY_HOOK',
                handler: () => {},
            });

            const actions = getHook('hooks:my-hook');
            expect(actions).toHaveLength(1);
        });

        it('should return null and skip for optional missing hook ($HOOK?)', () => {
            // Register to a missing optional hook - should not throw
            registerAction({
                hook: '$MISSING_HOOK?',
                handler: () => {},
            });

            // No action should be registered anywhere
            expect(getHook('$MISSING_HOOK?')).toEqual([]);
        });

        it('should throw for required missing hook ($HOOK)', () => {
            expect(() => {
                registerAction({
                    hook: '$MISSING_HOOK',
                    handler: () => {},
                });
            }).toThrow('Unknown hook "MISSING_HOOK"');
        });

        it('should silently skip when optional flag is true and hook lookup fails', () => {
            // Using optional: true flag instead of ? syntax
            expect(() => {
                registerAction({
                    hook: '$MISSING_HOOK',
                    handler: () => {},
                    optional: true,
                });
            }).not.toThrow();
        });
    });

    describe('validation', () => {
        it('should throw when hook is missing', () => {
            expect(() => {
                registerAction({
                    handler: () => {},
                } as Parameters<typeof registerAction>[0]);
            }).toThrow('[hooks] actions must have a "hook" property!');
        });

        it('should throw when handler is missing', () => {
            expect(() => {
                registerAction({
                    hook: 'my-hook',
                } as Parameters<typeof registerAction>[0]);
            }).toThrow('[hooks] actions must have a "handler" property as function!');
        });
    });

    describe('priority ordering', () => {
        it('should sort actions by priority (higher first)', () => {
            registerAction({ hook: 'priority-hook', handler: () => 'low', priority: 1 });
            registerAction({ hook: 'priority-hook', handler: () => 'high', priority: 10 });
            registerAction({ hook: 'priority-hook', handler: () => 'medium', priority: 5 });

            const actions = getHook('priority-hook');
            expect(actions[0]?.priority).toBe(10);
            expect(actions[1]?.priority).toBe(5);
            expect(actions[2]?.priority).toBe(1);
        });

        it('should default priority to 0', () => {
            registerAction({ hook: 'priority-hook', handler: () => {} });

            const actions = getHook('priority-hook');
            expect(actions[0]?.priority).toBe(0);
        });
    });

    describe('action properties', () => {
        it('should set enabled to true by default', () => {
            registerAction({ hook: 'my-hook', handler: () => {} });

            const actions = getHook('my-hook');
            expect(actions[0]?.enabled).toBe(true);
        });

        it('should set trace to "unknown" by default', () => {
            registerAction({ hook: 'my-hook', handler: () => {} });

            const actions = getHook('my-hook');
            expect(actions[0]?.trace).toBe('unknown');
        });

        it('should allow custom trace', () => {
            registerAction({
                hook: 'my-hook',
                handler: () => {},
                trace: 'service:auth',
            });

            const actions = getHook('my-hook');
            expect(actions[0]?.trace).toBe('service:auth');
        });
    });

    describe('action name extraction', () => {
        it('should extract name from named function', () => {
            function namedFunction() { return 'test'; }
            registerAction('my-hook', namedFunction);

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('namedFunction');
        });

        it('should not use "handler" as action name', () => {
            // When function is named "handler", it should fall back to "unknown"
            const handler = function handler() { return 'test'; };
            registerAction('my-hook', handler);

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('unknown');
        });

        it('should prefer explicit name over function name', () => {
            function myFunction() { return 'test'; }
            registerAction({
                hook: 'my-hook',
                handler: myFunction,
                name: 'explicitName',
            });

            const actions = getHook('my-hook');
            expect(actions[0]?.name).toBe('explicitName');
        });
    });
});
