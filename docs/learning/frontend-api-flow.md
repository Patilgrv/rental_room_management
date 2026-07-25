# Frontend API Flow

This checkpoint sets up the code path for frontend API calls.

## Does Next.js Support DI?

Next.js does not provide a built-in dependency injection container like Angular or NestJS.

For this app, use plain TypeScript dependency injection:

```text
createApiClient() -> createAuthService(apiClient) -> LoginForm
```

`createAuthService` receives an `apiClient` argument. That is dependency injection without a
framework container. It keeps services testable because a fake client can be passed in later.

## File Responsibilities

```text
src/lib/api/endpoints.ts
```

Central list of API paths. Components should not hardcode endpoint strings.

```text
src/lib/api/client.ts
```

Shared HTTP client. It owns base URL composition, headers, token attachment, and error conversion.

```text
src/types/api/
```

Request and response interfaces. These should match backend Pydantic schemas.

```text
src/lib/api/services/
```

Feature-specific API services. The login page calls `authService.login()` instead of calling
`fetch()` directly.

```text
src/lib/auth/tokenStorage.ts
```

Prototype token storage. This currently uses `localStorage` for learning. Before real tenant
documents are used, move auth to HTTP-only secure cookies.

## Login Flow

```text
LoginForm submit
  -> authService.login({ email, password })
  -> ApiClient.postForm("/auth/login")
  -> FastAPI returns access_token
  -> tokenStorage.setAccessToken(...)
  -> router.push("/dashboard")
```

The backend expects OAuth2 form fields named `username` and `password`, so the auth service maps
frontend `email` to backend `username`.

## Current User Flow

Protected app pages are wrapped by `AuthGuard`.

```text
Dashboard route loads
  -> AuthGuard reads tokenStorage
  -> authService.getCurrentUser()
  -> Axios request interceptor reads tokenStorage
  -> ApiClient.get("/auth/me")
  -> backend validates JWT
  -> dashboard renders if valid
  -> token is cleared and user is redirected to /login if invalid
```

This is client-side route protection for user experience. Backend authorization remains the real
security boundary.
