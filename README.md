# hook-app

[![npm version](https://img.shields.io/npm/v/hook-app.svg)](https://www.npmjs.com/package/hook-app)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)

A WordPress-style hooks system for Node.js applications. Build modular, traceable, and extensible apps with lifecycle hooks, services, and features.

Use it when you want a Node.js app split into small services and features that plug into named hooks, with a clear boot order you can trace.

## Install

```bash
npm install hook-app
```

## Quick Start

Create a simple app with a feature that runs during initialization:

```typescript
import hookApp, { type RegisterContext } from 'hook-app';

const myFeature = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$INIT_FEATURE',
    handler: () => {
      console.log('Hello, Hook App!');
    },
  });
};

await hookApp({ features: [myFeature] });
```

## Core Concepts

### Hooks

Named extension points where actions can attach. Reference built-in hooks with `$HOOK_NAME` syntax:

```typescript
registerAction({
  hook: '$INIT_FEATURE',  // Built-in lifecycle hook
  handler: () => { /* ... */ },
});
```

### Actions

Functions that execute when a hook is triggered. Actions have a name, priority, and handler:

```typescript
registerAction({
  hook: '$START',
  name: 'my-action',
  priority: 10,  // Higher = runs first
  handler: (args, ctx) => {
    // Your logic here
  },
});
```

### Services & Features

- **Services** - Core integrations that set up shared functionality (databases, logging, etc.)
- **Features** - Application-specific logic built on top of services

Both use the same `RegisterContext` interface:

```typescript
const myService = ({ registerAction, registerHook, createHook }: RegisterContext) => {
  // Register custom hooks, actions, etc.
};

await hookApp({
  services: [myService],
  features: [myFeature],
});
```

### Lifecycle

Boot phases execute in this order:

```
START → SETTINGS → INIT_SERVICES → INIT_SERVICE → INIT_FEATURES → INIT_FEATURE
      → START_SERVICES → START_SERVICE → START_FEATURES → START_FEATURE → FINISH
```

## Examples

Runnable examples live in [examples/](examples/):

- [01-basic-lifecycle](examples/01-basic-lifecycle/src/index.ts): logs each boot phase in order.
- [02-modular-app](examples/02-modular-app/src/index.ts): an app split into services and features.
- [03-custom-hooks](examples/03-custom-hooks/src/index.ts): features talking through custom hooks.

The examples use the local build, so build the library first:

```bash
npm install
npm run build
cd examples/01-basic-lifecycle
npm install
npm start
```

## Docs

- [Guide](docs/guide.md): custom hooks, settings, execution modes, tracing.
- [API reference](docs/api.md): lifecycle hooks and every function.

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

## Links

- [GitHub Repository](https://github.com/alialfredji/hook-app)
- [Report Issues](https://github.com/alialfredji/hook-app/issues)
