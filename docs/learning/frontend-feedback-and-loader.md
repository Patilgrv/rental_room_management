# Frontend Feedback And Loader

## Goal

Users should know when an API request is running and whether an action succeeded or failed.

This is now handled at application level:

```text
RootLayout
  -> AppFeedbackProvider
    -> GlobalApiLoader
    -> ToastViewport
```

## API Loader

The shared API client starts and finishes loader activity around every service request:

```text
api service call
  -> ApiClient.get/postJson/patchJson/postForm
  -> apiActivity.start()
  -> axios request
  -> apiActivity finish callback
```

This means feature components do not need to manage a global loader manually.

Local button loading states are still useful for preventing duplicate submits.

## Toasts

Feature components use `useToast()` for action feedback:

```ts
const toast = useToast();

toast.success("Saved");
toast.error("Unable to save", "Backend error message");
toast.warning("Room deactivated");
toast.info("Loading data");
```

Use toasts for:

```text
create success
update success
delete/deactivate warnings
API errors
important non-blocking information
```

Avoid duplicating the same message as both an inline alert and a toast.
