// Preview is explicit and development-only. Production always uses the Go API.
export const demoMode = import.meta.env.DEV && import.meta.env.VITE_BACKEND_MODE === 'preview';
