# Moodi notifications and family sharing

## Shared notification center

Use the shared `NotificationBell` for an existing bell or a new screen entry point. The Procrastination screen keeps its original gold bell trigger and passes it through `renderTrigger`; do not add a competing bell.

```tsx
<NotificationBell
  renderTrigger={({ onPress, unreadCount }) => (
    <YourExistingBell onPress={onPress} unreadCount={unreadCount} />
  )}
/>
```

`NotificationBell` loads the signed-in user's inbox, displays the unread count, subscribes to Supabase Realtime, and supports marking notifications read or archiving them. Notification selection routes to the associated task, focus, pet, or calendar activity.

## Publishing activity

Publish persisted activity through `publishMoodiEvent` in `src/lib/notifications.ts`:

```ts
await publishMoodiEvent({
  kind: 'task',
  title: 'Task completed',
  body: task.title,
  eventKey: `task-completed:${task.id}:${completedAt}`,
  taskId: task.id,
  shareWithParents: true,
});
```

Use a stable, unique `eventKey` so retries do not duplicate inbox entries. Publish after the related task/photo change is persisted. Keep notification bodies concise and never include credentials, signed URLs, or private photo data. The backend derives recipients from the authenticated user and authorized family/task relationships; clients must not supply recipient IDs.

Supported `kind` values are `account`, `task`, `photo`, `milestone`, `reminder`, `focus`, `pet`, `acknowledgment`, and `encouragement`. Events from a linked child can be shared with authorized parents using `shareWithParents`; photo records are only shared when the child has enabled photo sharing. Parent-created task events are routed to the linked child assigned to that task.

## Family links and progress photos

Parents create a one-time invitation in Settings. The other signed-in account accepts it there. New links start with photo sharing disabled; the child account controls that setting. Do not expose photos based only on a display name or a local role selection.

Progress-photo metadata stores the durable `photo-bucket` path, task ID, session ID, and milestone. Use `getMoodiPhotoUrl` to resolve a fresh signed URL for display. The parent gallery queries only RLS-authorized photo records and offers an “I See You” acknowledgment; acknowledgments are delivered to the photo owner as notifications.

## Task reminders and delivery limits

The current task-reminder setting schedules one-time local device reminders for upcoming task deadlines on iOS and Android. The schedule and preference are stored, and this device's scheduled reminders are canceled when the signed-in account changes. Web displays that device reminders are unavailable. Remote push delivery, recurring reminders, and push credentials are not configured.

## Backend setup status

The unexecuted migration draft is `supabase/migrations/20260601000000_moodi_notifications_and_sharing.sql`. It creates notification/family/photo tables, RPCs, and RLS policies and makes `photo-bucket` private while allowing only owners and consenting linked parents to read task photos. Review and apply it through the team's approved Supabase workflow before relying on server persistence or cross-device notifications. No SQL has been run as part of this integration.
