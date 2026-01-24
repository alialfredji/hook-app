/**
 * Core type definitions for hook-app
 */

// Hook execution modes
export type HookMode = 'sync' | 'serie' | 'parallel' | 'waterfall';

// Trace density levels
export type TraceDensity = 'full' | 'normal' | 'compact';

// Trace output formats
export type TraceOutput = 'json' | 'cli';

// Trace context identifiers
export type TraceContext = string;

// Generic handler function signature
export type ActionHandler<TArgs = unknown, TContext = unknown, TResult = unknown> = (
    args: TArgs,
    context: TContext
) => TResult | Promise<TResult>;

// Action options for registration
export interface ActionOptions {
    name?: string;
    priority?: number;
    trace?: string;
    optional?: boolean;
}

// Action definition stored in state
export interface ActionDef<TArgs = unknown, TContext = unknown, TResult = unknown> {
    enabled: boolean;
    hook: string;
    name: string;
    trace: string;
    meta: Record<string, unknown>;
    handler: ActionHandler<TArgs, TContext, TResult>;
    priority: number;
}

// Action registration payload (object form)
export interface ActionRegistrationPayload {
    hook: string;
    handler: ActionHandler | unknown;
    name?: string;
    trace?: string;
    priority?: number;
    optional?: boolean;
    [key: string]: unknown;
}

// Action registration tuple form [hook, handler, options?]
export type ActionRegistrationTuple = [
    string,
    ActionHandler | unknown,
    (string | Partial<ActionRegistrationPayload>)?
];

// Options for createHook (non-generic to avoid contravariance issues)
export interface HookOptions {
    mode?: HookMode;
    args?: unknown;
    trace?: TraceContext;
    context?: Record<string, unknown>;
    logTrace?: (text: string) => void;
    onError?: (err: Error, hookName: string, options: HookOptions) => unknown;
    onItemError?: (err: Error, action: ActionDef, options: HookOptions) => unknown;
}

// Result from action execution [result, action, options]
export type ActionResult<TResult = unknown> = [
    TResult,
    ActionDef,
    HookOptions
];

// Result from waterfall execution
export interface WaterfallResult<TValue = unknown> {
    value: TValue;
    results: ActionResult<TValue>[];
}

// Trace record stored in state
export interface TraceRecord {
    hook: string;
    name: string;
    trace: string;
    meta: Record<string, unknown>;
    priority: number;
    stack: string[];
}

// Compact trace record
export interface CompactTraceRecord {
    hook: string;
    stack: string[];
}

// Full or normal trace record (same structure)
export type FullTraceRecord = TraceRecord;
export type NormalTraceRecord = TraceRecord;

// Enriched hook error
export interface HookError extends Error {
    hook: string;
    action: string;
    trace: string;
    originalError: unknown;
}

// Global state structure
export interface HookState {
    hooks: Record<string, ActionDef[]>;
    trace: Record<string, TraceRecord[]>;
    stack: string[];
}

// Hooks registry interface
export interface HooksRegistry {
    getHook: (name: string) => string | null;
    registerHook: (name: string | Record<string, string>, value?: string) => void;
    knownHooks: Record<string, string> & Record<string, string | undefined>;
}

// Service/Feature register function context
export interface RegisterContext {
    registerAction: (
        arg1: string | ActionRegistrationPayload | ActionRegistrationTuple,
        arg2?: ActionHandler | unknown,
        arg3?: string | Partial<ActionRegistrationPayload>
    ) => void;
    setConfig: (path: string, value: unknown) => boolean;
    getConfig: <T = unknown>(path: string, defaultValue?: T) => T;
    setContext: (path: string, value: unknown) => boolean;
    getContext: <T = unknown>(path: string, defaultValue?: T) => T;
    getHook: (name: string) => string | null;
    registerHook: (name: string | Record<string, string>, value?: string) => void;
    createHook: CreateHookFn;
    knownHooks: Record<string, string> & Record<string, string | undefined>;
}

// Service/Feature definition - can be a function, object with register, or tuple
export type IntegrationRegisterFn = (context: RegisterContext) => unknown | Promise<unknown>;

export interface IntegrationObject {
    register?: IntegrationRegisterFn;
    default?: IntegrationRegisterFn;
    name?: string;
    hook?: string;
    handler?: ActionHandler | unknown;
    [key: string]: unknown;
}

export type IntegrationDef = IntegrationRegisterFn | IntegrationObject;

// Aliases for services and features (same type, different semantic meaning)
export type ServiceDef = IntegrationDef;
export type FeatureDef = IntegrationDef;

// Settings can be an object or a function that returns settings
export type SettingsInput = Record<string, unknown> | ((context: RegisterContext, ctx: RegisterContext) => Record<string, unknown> | Promise<Record<string, unknown>>);

// App configuration
export interface AppConfig {
    services?: ServiceDef[];
    features?: FeatureDef[];
    settings?: SettingsInput;
    context?: Record<string, unknown>;
    trace?: string | null;
}

// App result
export interface AppResult {
    settings: Record<string, unknown>;
    context: RegisterContext;
}

// createHook function interface with helper methods
export interface CreateHookFn {
    (name: string, options?: HookOptions): ActionResult[] | Promise<ActionResult[]> | WaterfallResult;
    sync: (name: string, args?: unknown, context?: Record<string, unknown>) => ActionResult[];
    serie: (name: string, args?: unknown, context?: Record<string, unknown>) => Promise<ActionResult[]>;
    parallel: (name: string, args?: unknown, context?: Record<string, unknown>) => Promise<ActionResult[]>;
    waterfall: (name: string, args?: unknown, context?: Record<string, unknown>) => WaterfallResult;
}

// traceHook curried function type
export interface TraceHookFn {
    (ctx?: TraceContext): (density?: TraceDensity) => (output?: TraceOutput) => TraceRecord[] | CompactTraceRecord[] | string[];
    getHooks: (hookName: string) => ActionDef[] | undefined;
}

// logTrace curried function type
export type LogTraceFn = (log: (text: string) => void) => (ctx: TraceContext) => (options?: { title?: string; showBoot?: boolean }) => void;

// logBoot function type
export type LogBootFn = (log?: (text: string) => void) => void;

// hookApp function type
export type HookAppFn = (appDefinition?: AppConfig | FeatureDef[]) => Promise<AppResult>;

// registerAction function type
export type RegisterActionFn = (
    payload?: string | ActionRegistrationPayload | ActionRegistrationTuple,
    receivedHandler?: ActionHandler | unknown,
    receivedOptions?: string | Partial<ActionRegistrationPayload>
) => void;

// getHook function type (from create-hooks-registry)
export type GetHookFn = (hookName: string, registryName?: string) => string | null;

// Dotted path accessor
export interface DottedFn {
    <T = unknown>(source: unknown, path?: string): T;
    set: <T = unknown>(source: T, path: string, value: unknown) => T;
}
