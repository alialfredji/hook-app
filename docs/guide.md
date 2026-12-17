# Guide

## Key patterns

### Custom Hook Communication

Features communicate through custom hooks:

```typescript
import hookApp, { type RegisterContext } from 'hook-app';

// Feature 1: Registers and triggers a custom hook
const notifier = ({ registerHook, registerAction, createHook }: RegisterContext) => {
  registerHook({ NOTIFY: 'notify' });

  registerAction({
    hook: '$INIT_FEATURE',
    handler: () => {
      createHook.sync('notify', { message: 'Hello from notifier!' });
    },
  });
};

// Feature 2: Listens to the custom hook
const listener = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$NOTIFY',
    handler: (args) => {
      console.log('Received:', (args as { message: string }).message);
    },
  });
};

await hookApp({ features: [notifier, listener] });
```

### Settings & Configuration

Access and modify settings using dot-notation paths:

```typescript
import hookApp, { type RegisterContext } from 'hook-app';

const app = await hookApp({
  settings: {
    api: {
      baseUrl: 'https://api.example.com',
      timeout: 5000,
    },
  },
  features: [
    ({ registerAction }: RegisterContext) => {
      registerAction({
        hook: '$INIT_FEATURE',
        handler: ({ getConfig, setConfig }: RegisterContext) => {
          const url = getConfig<string>('api.baseUrl');
          console.log('API URL:', url);

          // Modify settings
          setConfig('api.timeout', 10000);
        },
      });
    },
  ],
});

// Access final settings
console.log(app.settings);
```

### Hook Execution Modes

Choose how actions execute when a hook is triggered:

| Mode | Method | Description |
|------|--------|-------------|
| `sync` | `createHook.sync(name, args?)` | Synchronous execution |
| `serie` | `createHook.serie(name, args?)` | Async, one at a time |
| `parallel` | `createHook.parallel(name, args?)` | Async, all at once |
| `waterfall` | `createHook.waterfall(name, initial)` | Pass result to next handler |

**Waterfall example:**

```typescript
registerAction('transform', (value: number) => value + 1);
registerAction('transform', (value: number) => value * 2);

const result = createHook.waterfall('transform', 5);
// result.value === 12  (5 + 1 = 6, then 6 * 2 = 12)
```

## Tracing

Enable boot tracing to debug your app's lifecycle:

```typescript
await hookApp({
  trace: 'compact',  // 'full' | 'normal' | 'compact' | null
  features: [/* ... */],
});
```

