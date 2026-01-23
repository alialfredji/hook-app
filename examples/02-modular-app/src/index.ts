/**
 * 02-modular-app
 *
 * Demonstrates building a modular application with:
 * - Services (shared infrastructure)
 * - Features (business logic modules)
 * - Settings management with getConfig/setConfig
 * - Priority-based action ordering
 */

import hookApp from '@alialfredji/hook-app';
import type { RegisterContext } from '@alialfredji/hook-app';

// =============================================================================
// SERVICE: Logger
// Services provide shared infrastructure used by features
// =============================================================================

const loggerService = ({ registerAction, setConfig }: RegisterContext) => {
  // Create a simple logger and store it in config
  const logger = {
    info: (msg: string) => console.log(`[INFO] ${msg}`),
    warn: (msg: string) => console.log(`[WARN] ${msg}`),
    error: (msg: string) => console.log(`[ERROR] ${msg}`),
  };

  registerAction({
    hook: '$INIT_SERVICE',
    name: 'init-logger',
    handler: () => {
      setConfig('services.logger', logger);
      console.log('Logger service initialized');
    },
  });
};

// =============================================================================
// FEATURE: User Module (Function Form)
// Demonstrates the function form of feature registration
// =============================================================================

const userFeature = ({ registerAction, getConfig }: RegisterContext) => {
  registerAction({
    hook: '$INIT_FEATURE',
    name: 'init-user-feature',
    priority: 10, // Higher priority = runs first
    handler: () => {
      const appName = getConfig<string>('app.name');
      console.log(`User feature initialized for app: ${appName}`);
    },
  });

  registerAction({
    hook: '$START_FEATURE',
    name: 'start-user-feature',
    handler: () => {
      const logger = getConfig<{ info: (msg: string) => void }>('services.logger');
      logger.info('User feature started - ready to handle user operations');
    },
  });
};

// =============================================================================
// FEATURE: Auth Module (Object Form with register)
// Demonstrates the object form with a register method
// =============================================================================

const authFeature = {
  register: ({ registerAction, getConfig, setConfig }: RegisterContext) => {
    registerAction({
      hook: '$INIT_FEATURE',
      name: 'init-auth-feature',
      priority: 5, // Lower priority = runs after user feature
      handler: () => {
        const timeout = getConfig<number>('auth.timeout');
        console.log(`Auth feature initialized with timeout: ${timeout}ms`);

        // Modify settings dynamically
        setConfig('auth.initialized', true);
      },
    });

    registerAction({
      hook: '$START_FEATURE',
      name: 'start-auth-feature',
      handler: () => {
        const logger = getConfig<{ info: (msg: string) => void }>('services.logger');
        const isInitialized = getConfig<boolean>('auth.initialized');
        logger.info(`Auth feature started (initialized: ${isInitialized})`);
      },
    });
  },
};

// =============================================================================
// FEATURE: Priority Demo
// Demonstrates priority-based ordering within the same hook
// =============================================================================

const priorityDemoFeature = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$FINISH',
    name: 'finish-low-priority',
    priority: 1,
    handler: () => {
      console.log('  [Priority 1] Low priority action runs last');
    },
  });

  registerAction({
    hook: '$FINISH',
    name: 'finish-high-priority',
    priority: 100,
    handler: () => {
      console.log('  [Priority 100] High priority action runs first');
    },
  });

  registerAction({
    hook: '$FINISH',
    name: 'finish-medium-priority',
    priority: 50,
    handler: () => {
      console.log('  [Priority 50] Medium priority action runs second');
    },
  });
};

// =============================================================================
// RUN THE APPLICATION
// =============================================================================

console.log('=== Modular App Demo ===\n');

hookApp({
  // Initial settings accessible via getConfig
  settings: {
    app: {
      name: 'My Modular App',
      version: '1.0.0',
    },
    auth: {
      timeout: 30000,
    },
  },

  // Services are initialized before features
  services: [loggerService],

  // Features contain the business logic
  features: [userFeature, authFeature, priorityDemoFeature],
}).then((result) => {
  console.log('\n=== Application Started ===');
  console.log('\nFinal settings:', JSON.stringify(result.settings, null, 2));
});
