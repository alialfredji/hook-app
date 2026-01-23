/**
 * 03-custom-hooks
 *
 * Demonstrates inter-feature communication via custom hooks:
 * - Registering custom hooks with registerHook()
 * - Publishing events with createHook.sync()
 * - Subscribing to hooks from other features
 * - Optional hook references ($HOOK_NAME?)
 */

import hookApp from '@alialfredji/hook-app';
import type { RegisterContext } from '@alialfredji/hook-app';

// Type definitions for our custom hook payloads
interface UserCreatedPayload {
  userId: string;
  email: string;
  createdAt: Date;
}

interface NotificationPayload {
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

// =============================================================================
// FEATURE: Event Bus
// Registers custom hooks that other features can use for communication
// =============================================================================

const eventBusFeature = ({ registerHook, registerAction }: RegisterContext) => {
  // Register custom hooks that other features can subscribe to
  registerHook({
    USER_CREATED: 'event:user-created',
    USER_DELETED: 'event:user-deleted',
    NOTIFICATION: 'event:notification',
  });

  registerAction({
    hook: '$INIT_FEATURE',
    name: 'init-event-bus',
    handler: () => {
      console.log('Event bus initialized with custom hooks:');
      console.log('  - USER_CREATED (event:user-created)');
      console.log('  - USER_DELETED (event:user-deleted)');
      console.log('  - NOTIFICATION (event:notification)');
    },
  });
};

// =============================================================================
// FEATURE: User Service
// Publishes events when user operations occur
// =============================================================================

const userServiceFeature = ({ registerAction, createHook }: RegisterContext) => {
  registerAction({
    hook: '$START_FEATURE',
    name: 'user-service-demo',
    handler: () => {
      console.log('\n--- User Service: Creating a new user ---');

      // Simulate creating a user
      const newUser: UserCreatedPayload = {
        userId: 'usr_123',
        email: 'john@example.com',
        createdAt: new Date(),
      };

      // Publish the USER_CREATED event
      // All features subscribed to this hook will be notified
      console.log(`Publishing USER_CREATED event for: ${newUser.email}`);
      createHook.sync('event:user-created', newUser);

      // Also send a notification
      const notification: NotificationPayload = {
        type: 'success',
        message: `User ${newUser.email} was created successfully`,
      };
      createHook.sync('event:notification', notification);
    },
  });
};

// =============================================================================
// FEATURE: Analytics
// Subscribes to user events to track analytics
// =============================================================================

const analyticsFeature = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$INIT_FEATURE',
    name: 'init-analytics',
    handler: () => {
      console.log('Analytics feature initialized');
    },
  });

  // Subscribe to the USER_CREATED hook using $ reference
  registerAction({
    hook: '$USER_CREATED',
    name: 'analytics-track-user-created',
    handler: (payload: unknown) => {
      const user = payload as UserCreatedPayload;
      console.log(`[Analytics] Tracked new user signup: ${user.email}`);
    },
  });

  // Subscribe to the USER_DELETED hook (optional - may not fire in this demo)
  registerAction({
    hook: '$USER_DELETED?', // Optional hook reference - won't throw if hook doesn't exist
    name: 'analytics-track-user-deleted',
    handler: (payload: unknown) => {
      const data = payload as { userId: string };
      console.log(`[Analytics] Tracked user deletion: ${data.userId}`);
    },
  });
};

// =============================================================================
// FEATURE: Email Service
// Subscribes to user events to send emails
// =============================================================================

const emailServiceFeature = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$INIT_FEATURE',
    name: 'init-email-service',
    handler: () => {
      console.log('Email service initialized');
    },
  });

  // Subscribe to USER_CREATED to send welcome email
  registerAction({
    hook: '$USER_CREATED',
    name: 'email-send-welcome',
    handler: (payload: unknown) => {
      const user = payload as UserCreatedPayload;
      console.log(`[Email] Sending welcome email to: ${user.email}`);
    },
  });
};

// =============================================================================
// FEATURE: Notification Center
// Subscribes to notification events
// =============================================================================

const notificationCenterFeature = ({ registerAction }: RegisterContext) => {
  registerAction({
    hook: '$NOTIFICATION',
    name: 'notification-center-display',
    handler: (payload: unknown) => {
      const notification = payload as NotificationPayload;
      const icon =
        notification.type === 'success'
          ? '✓'
          : notification.type === 'error'
            ? '✗'
            : notification.type === 'warning'
              ? '!'
              : 'i';
      console.log(`[Notification] [${icon}] ${notification.message}`);
    },
  });
};

// =============================================================================
// RUN THE APPLICATION
// =============================================================================

console.log('=== Custom Hooks Demo ===\n');

hookApp({
  features: [
    eventBusFeature, // Must be first to register the custom hooks
    analyticsFeature,
    emailServiceFeature,
    notificationCenterFeature,
    userServiceFeature, // Triggers the events during START_FEATURE
  ],
}).then(() => {
  console.log('\n=== Demo Complete ===');
  console.log('\nThis example demonstrated:');
  console.log('1. Registering custom hooks with registerHook()');
  console.log('2. Publishing events with createHook.sync()');
  console.log('3. Multiple features subscribing to the same hook');
  console.log('4. Optional hook references with $HOOK_NAME?');
});
