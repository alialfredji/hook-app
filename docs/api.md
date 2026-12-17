# API reference

## Lifecycle Hooks Reference

| Hook | Execution | Description |
|------|-----------|-------------|
| `$START` | serie | App starting |
| `$SETTINGS` | serie | Configure settings |
| `$INIT_SERVICES` | parallel | Initialize all services |
| `$INIT_SERVICE` | serie | Initialize each service |
| `$INIT_FEATURES` | parallel | Initialize all features |
| `$INIT_FEATURE` | serie | Initialize each feature |
| `$START_SERVICES` | parallel | Start all services |
| `$START_SERVICE` | serie | Start each service |
| `$START_FEATURES` | parallel | Start all features |
| `$START_FEATURE` | serie | Start each feature |
| `$FINISH` | serie | App ready |

## API Quick Reference

### Main Entry

```typescript
import hookApp from 'hook-app';

const app = await hookApp({
  services?: ServiceDef[],
  features?: FeatureDef[],
  settings?: Record<string, unknown> | ((ctx: RegisterContext) => Record<string, unknown>),
  context?: Record<string, unknown>,
  trace?: string | null,
});

// Returns: { settings, context }
```

### Registration (inside services/features)

```typescript
// Register an action on a hook
registerAction({
  hook: '$INIT_FEATURE',
  handler: (args, ctx) => { /* ... */ },
  name?: string,
  priority?: number,
});

// Shorthand forms
registerAction('hook-name', handler);
registerAction('hook-name', handler, { priority: 10 });

// Register a custom hook
registerHook({ MY_HOOK: 'my-hook' });
```

### Hook Execution

```typescript
// Synchronous
const results = createHook.sync('hook-name', args?);

// Async sequential
const results = await createHook.serie('hook-name', args?);

// Async parallel
const results = await createHook.parallel('hook-name', args?);

// Waterfall (pass value through handlers)
const { value, results } = createHook.waterfall('hook-name', initialValue);
```

### Config & Context Access

```typescript
// Get/set configuration
const value = getConfig<T>('path.to.value', defaultValue?);
setConfig('path.to.value', newValue);

// Get/set custom context
const value = getContext<T>('path.to.value', defaultValue?);
setContext('path.to.value', newValue);
```

