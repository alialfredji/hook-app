import type { HooksRegistry } from './types.js';

const SKIP_REGISTER_HOOKS = [
    '__esModule',
    'SERVICE_NAME',
    'FEATURE_NAME',
    'CORE',
    'BOOT',
    'SERVICE',
    'FEATURE',
    'SYMBOLS',
    'SEPARATOR',
];

const registries: Record<string, HooksRegistry> = {};

interface CreateHooksRegistryOptions {
    registryName?: string;
}

export const createHooksRegistry = (
    initialHooks: Record<string, string> = {},
    { registryName }: CreateHooksRegistryOptions = {},
): HooksRegistry => {
    const knownHooks: Record<string, string> = {};

    // '$FOO'  - required reference (trigger error if not exists)
    // '$FOO?' - optional reference (returns `null` if not exists)
    const getHook = (name: string): string | null => {
        const isOptional = name.endsWith('?');
        const hookName = isOptional ? name.substring(0, name.length - 1) : name;

        if (knownHooks[hookName]) {
            return knownHooks[hookName];
        }

        if (isOptional) {
            return null;
        }

        throw new Error(`Unknown hook "${name}"`);
    };

    const registerHook = (name: string | Record<string, string>, value?: string): void => {
        // handle a dictionary input
        if (typeof name === 'object') {
            Object.keys(name)
                .filter((key) => !SKIP_REGISTER_HOOKS.includes(key))
                .forEach((key) => { registerHook(key, name[key]); });
            return;
        }

        // handle key/value input
        if (knownHooks[name]) {
            throw new Error(`Duplicate hook "${name}"`);
        }
        if (value === undefined) {
            throw new Error(`Hook value cannot be undefined for "${name}"`);
        }
        knownHooks[name] = value;
    };

    registerHook(initialHooks);

    // Save a global list of registries
    const registry: HooksRegistry = { getHook, registerHook, knownHooks };
    registries[registryName || `default${Object.keys(registries).length || ''}`] = registry;

    return registry;
};

export const getHook = (hookName: string, registryName = 'default'): string | null => {
    const registry = registries[registryName];
    if (!registry) {
        throw new Error(`Registry not found "${registryName}"`);
    }
    return registry.getHook(hookName);
};

// Test support
export const resetState = (): void => {
    Object.keys(registries).forEach((key) => delete registries[key]);
};
