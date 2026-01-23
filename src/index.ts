import { traceHook, logTrace, logBoot } from './tracer.js';
import { createHook } from './create-hook.js';
import { registerAction } from './register-action.js';
import hookApp from './create-app.js';
import { getHook } from './create-hooks-registry.js';
import * as constants from './constants.js';
import type { CreateHookFn, ActionResult, WaterfallResult, HookOptions } from './types.js';

// Temporary hack to rename "createHook" -> "runHook"
const runHook: CreateHookFn = ((name: string, options?: HookOptions) =>
    createHook(name, options)) as CreateHookFn;

runHook.sync = (name: string, args?: unknown, context?: Record<string, unknown>): ActionResult[] =>
    createHook.sync(name, args, context);
runHook.serie = (name: string, args?: unknown, context?: Record<string, unknown>): Promise<ActionResult[]> =>
    createHook.serie(name, args, context);
runHook.parallel = (name: string, args?: unknown, context?: Record<string, unknown>): Promise<ActionResult[]> =>
    createHook.parallel(name, args, context);
runHook.waterfall = (name: string, args?: unknown, context?: Record<string, unknown>): WaterfallResult =>
    createHook.waterfall(name, args, context);

// Default export
export default hookApp;

// Named exports
export { hookApp as run };
export { traceHook };
export { logTrace };
export { logBoot };
export { registerAction };
export { runHook as createHook };
export { runHook };
export { getHook };

// Re-export constants
export const {
    CORE,
    BOOT,
    SERVICE,
    FEATURE,
    SYMBOLS,
    SEPARATOR,
    START,
    SETTINGS,
    INIT_SERVICE,
    INIT_SERVICES,
    INIT_FEATURE,
    INIT_FEATURES,
    START_SERVICE,
    START_SERVICES,
    START_FEATURE,
    START_FEATURES,
    FINISH,
} = constants;

// Re-export types
export type {
    ActionDef,
    ActionHandler,
    ActionOptions,
    ActionRegistrationPayload,
    ActionRegistrationTuple,
    ActionResult,
    AppConfig,
    AppResult,
    CompactTraceRecord,
    CreateHookFn,
    DottedFn,
    FeatureDef,
    FullTraceRecord,
    GetHookFn,
    HookAppFn,
    HookError,
    HookMode,
    HookOptions,
    HookState,
    HooksRegistry,
    IntegrationDef,
    IntegrationObject,
    IntegrationRegisterFn,
    LogBootFn,
    LogTraceFn,
    NormalTraceRecord,
    RegisterActionFn,
    RegisterContext,
    ServiceDef,
    SettingsInput,
    TraceContext,
    TraceDensity,
    TraceHookFn,
    TraceOutput,
    TraceRecord,
    WaterfallResult,
} from './types.js';
