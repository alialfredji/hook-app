/**
 * 01-basic-lifecycle
 *
 * Demonstrates the core hook lifecycle order in hook-app.
 * Each lifecycle phase is logged to show the execution order.
 *
 * Lifecycle order:
 *   START → SETTINGS → INIT_SERVICES → INIT_SERVICE (per service)
 *   → INIT_FEATURES → INIT_FEATURE (per feature)
 *   → START_SERVICES → START_SERVICE (per service)
 *   → START_FEATURES → START_FEATURE (per feature) → FINISH
 *
 * Note: Features register their actions during the INIT phase, so they
 * can only hook into INIT_FEATURE and later hooks.
 */

import hookApp from '@alialfredji/hook-app';
import type { RegisterContext } from '@alialfredji/hook-app';

// A simple feature that logs each lifecycle phase it participates in
const lifecycleLogger = ({ registerAction }: RegisterContext) => {
  // INIT_SERVICES - Before any services initialize
  registerAction({
    hook: '$INIT_SERVICES',
    name: 'log-init-services',
    handler: () => {
      console.log('[1] INIT_SERVICES - Services initialization phase begins');
    },
  });

  // INIT_FEATURES - Before any features initialize
  registerAction({
    hook: '$INIT_FEATURES',
    name: 'log-init-features',
    handler: () => {
      console.log('[2] INIT_FEATURES - Features initialization phase begins');
    },
  });

  // INIT_FEATURE - Called for each feature during initialization
  registerAction({
    hook: '$INIT_FEATURE',
    name: 'log-init-feature',
    handler: () => {
      console.log('[3] INIT_FEATURE - Individual feature initialization');
    },
  });

  // START_SERVICES - Before services start
  registerAction({
    hook: '$START_SERVICES',
    name: 'log-start-services',
    handler: () => {
      console.log('[4] START_SERVICES - Services are starting');
    },
  });

  // START_FEATURES - Before features start
  registerAction({
    hook: '$START_FEATURES',
    name: 'log-start-features',
    handler: () => {
      console.log('[5] START_FEATURES - Features are starting');
    },
  });

  // START_FEATURE - Called for each feature during startup
  registerAction({
    hook: '$START_FEATURE',
    name: 'log-start-feature',
    handler: () => {
      console.log('[6] START_FEATURE - Individual feature is starting');
    },
  });

  // FINISH - Application has fully started
  registerAction({
    hook: '$FINISH',
    name: 'log-finish',
    handler: () => {
      console.log('[7] FINISH - Application has fully started');
    },
  });
};

// Run the application
console.log('=== Hook Lifecycle Demo ===\n');

hookApp({
  features: [lifecycleLogger],
}).then(() => {
  console.log('\n=== Lifecycle Complete ===');
});
