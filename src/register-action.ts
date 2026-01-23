/**
 * // Array form
 * registerAction([ hook, handler, { name: 'xxx', ...} ])
 *
 * // Object form
 * registerAction({
 *   hook: SETTINGS,
 *   handler: () => {},
 *   name: ...
 * })
 */

import { appendAction } from './state.js';
import { logAction } from './logger.js';
import { getHook } from './create-hooks-registry.js';
import type {
    ActionDef,
    ActionHandler,
    ActionRegistrationPayload,
    ActionRegistrationTuple,
    RegisterActionFn,
} from './types.js';

export const registerAction: RegisterActionFn = (
    payload: string | ActionRegistrationPayload | ActionRegistrationTuple = {} as ActionRegistrationPayload,
    receivedHandler: ActionHandler | unknown = null,
    receivedOptions: string | Partial<ActionRegistrationPayload> = {},
): void => {
    // (name, handler, options)
    if (typeof payload === 'string') {
        registerAction({
            ...(typeof receivedOptions === 'string' ? { name: receivedOptions } : receivedOptions),
            hook: payload,
            handler: receivedHandler,
        } as ActionRegistrationPayload);
        return;
    }

    // ([ name, handler, options ])
    if (Array.isArray(payload)) {
        registerAction({
            ...(payload[2] as Partial<ActionRegistrationPayload> || {}),
            hook: payload[0],
            handler: payload[1],
        } as ActionRegistrationPayload);
        return;
    }

    // ({ hook: 'xxx', handler: () => {}, ...options })
    // "handler" can also be a scalar value and is going to be replaced into a function.
    const {
        hook: receivedHook,
        name,
        trace,
        handler: receivedPayloadHandler,
        priority,
        optional,
        ...meta
    } = payload;

    if (!receivedHook) {
        throw new Error('[hooks] actions must have a "hook" property!');
    }

    if (!receivedPayloadHandler) {
        throw new Error(
            '[hooks] actions must have a "handler" property as function!',
        );
    }

    const handler: ActionHandler =
        typeof receivedPayloadHandler === 'function'
            ? receivedPayloadHandler as ActionHandler
            : () => receivedPayloadHandler;

    // Hooks name can be expressed as variables:
    // '$FOO'  - required reference
    // '$FOO?' - optional reference
    try {
        const hook =
            receivedHook.startsWith('$')
                ? getHook(receivedHook.substring(1))
                : receivedHook;

        // the hook could be null in case of an optional reference was required
        // '$FOO?'
        if (hook === null) {
            return;
        }

        const actionName =
            name || (handler.name !== 'handler' && handler.name !== '' ? handler.name : 'unknown');

        const actionPayload: ActionDef = {
            enabled: true,
            hook,
            name: actionName,
            trace: trace || 'unknown',
            meta,
            handler,
            priority: priority || 0,
        };

        logAction('register', actionPayload);
        appendAction(hook, actionPayload);

    // An optional hook fails silently
    } catch (err) {
        if (!optional) {
            throw err;
        }
    }
};
