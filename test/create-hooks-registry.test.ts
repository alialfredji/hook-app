import {
    createHooksRegistry,
    getHook,
    resetState,
} from '../src/create-hooks-registry';

describe('createHooksRegistry', () => {
    beforeEach(resetState);

    describe('registry creation', () => {
        it('should create a registry with initial hooks', () => {
            const registry = createHooksRegistry({
                FOO: 'hook:foo',
                BAR: 'hook:bar',
            });

            expect(registry.getHook('FOO')).toBe('hook:foo');
            expect(registry.getHook('BAR')).toBe('hook:bar');
        });

        it('should create an empty registry', () => {
            const registry = createHooksRegistry();
            expect(registry.knownHooks).toEqual({});
        });

        it('should expose knownHooks record', () => {
            const registry = createHooksRegistry({
                FOO: 'hook:foo',
            });

            expect(registry.knownHooks.FOO).toBe('hook:foo');
        });
    });

    describe('registerHook', () => {
        it('should register a hook via key/value', () => {
            const registry = createHooksRegistry();
            registry.registerHook('FOO', 'hook:foo');

            expect(registry.getHook('FOO')).toBe('hook:foo');
        });

        it('should register multiple hooks via object', () => {
            const registry = createHooksRegistry();
            registry.registerHook({
                FOO: 'hook:foo',
                BAR: 'hook:bar',
            });

            expect(registry.getHook('FOO')).toBe('hook:foo');
            expect(registry.getHook('BAR')).toBe('hook:bar');
        });

        it('should throw on duplicate hook registration', () => {
            const registry = createHooksRegistry();
            registry.registerHook('FOO', 'hook:foo');

            expect(() => {
                registry.registerHook('FOO', 'hook:foo-again');
            }).toThrow('Duplicate hook "FOO"');
        });

        it('should throw when value is undefined', () => {
            const registry = createHooksRegistry();

            expect(() => {
                registry.registerHook('FOO', undefined);
            }).toThrow('Hook value cannot be undefined for "FOO"');
        });

        it('should filter out internal constants from object registration', () => {
            const registry = createHooksRegistry();
            registry.registerHook({
                __esModule: 'true',
                SERVICE_NAME: 'my-service',
                FEATURE_NAME: 'my-feature',
                CORE: 'core',
                BOOT: 'boot',
                SERVICE: 'service',
                FEATURE: 'feature',
                SYMBOLS: 'symbols',
                SEPARATOR: 'separator',
                VALID_HOOK: 'hook:valid',
            });

            expect(registry.knownHooks.VALID_HOOK).toBe('hook:valid');
            expect(registry.knownHooks.__esModule).toBeUndefined();
            expect(registry.knownHooks.SERVICE_NAME).toBeUndefined();
            expect(registry.knownHooks.FEATURE_NAME).toBeUndefined();
            expect(registry.knownHooks.CORE).toBeUndefined();
            expect(registry.knownHooks.BOOT).toBeUndefined();
            expect(registry.knownHooks.SERVICE).toBeUndefined();
            expect(registry.knownHooks.FEATURE).toBeUndefined();
            expect(registry.knownHooks.SYMBOLS).toBeUndefined();
            expect(registry.knownHooks.SEPARATOR).toBeUndefined();
        });
    });

    describe('getHook (on registry)', () => {
        it('should return hook value for known hook', () => {
            const registry = createHooksRegistry({ FOO: 'hook:foo' });
            expect(registry.getHook('FOO')).toBe('hook:foo');
        });

        it('should throw for unknown required hook', () => {
            const registry = createHooksRegistry();
            expect(() => registry.getHook('UNKNOWN')).toThrow('Unknown hook "UNKNOWN"');
        });

        it('should return null for unknown optional hook', () => {
            const registry = createHooksRegistry();
            expect(registry.getHook('UNKNOWN?')).toBeNull();
        });

        it('should return value for known hook with optional syntax', () => {
            const registry = createHooksRegistry({ FOO: 'hook:foo' });
            expect(registry.getHook('FOO?')).toBe('hook:foo');
        });
    });

    describe('getHook (global)', () => {
        it('should get hook from default registry', () => {
            createHooksRegistry({ FOO: 'hook:foo' }, { registryName: 'default' });
            expect(getHook('FOO')).toBe('hook:foo');
        });

        it('should get hook from named registry', () => {
            createHooksRegistry({ FOO: 'hook:foo' }, { registryName: 'custom' });
            expect(getHook('FOO', 'custom')).toBe('hook:foo');
        });

        it('should throw for non-existent registry', () => {
            expect(() => getHook('FOO', 'nonexistent')).toThrow('Registry not found "nonexistent"');
        });

        it('should handle optional hook syntax in global getHook', () => {
            createHooksRegistry({ FOO: 'hook:foo' }, { registryName: 'default' });
            expect(getHook('BAR?')).toBeNull();
        });
    });

    describe('multiple registries', () => {
        it('should support multiple named registries', () => {
            createHooksRegistry({ FOO: 'hook:foo-1' }, { registryName: 'registry1' });
            createHooksRegistry({ FOO: 'hook:foo-2' }, { registryName: 'registry2' });

            expect(getHook('FOO', 'registry1')).toBe('hook:foo-1');
            expect(getHook('FOO', 'registry2')).toBe('hook:foo-2');
        });

        it('should auto-generate registry names when not provided', () => {
            const registry1 = createHooksRegistry({ FOO: 'hook:1' });
            const registry2 = createHooksRegistry({ BAR: 'hook:2' });

            expect(registry1.getHook('FOO')).toBe('hook:1');
            expect(registry2.getHook('BAR')).toBe('hook:2');
        });
    });

    describe('resetState', () => {
        it('should clear all registries', () => {
            createHooksRegistry({ FOO: 'hook:foo' }, { registryName: 'default' });
            expect(getHook('FOO')).toBe('hook:foo');

            resetState();

            expect(() => getHook('FOO')).toThrow('Registry not found "default"');
        });
    });
});
