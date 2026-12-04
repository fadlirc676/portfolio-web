// Preview is explicit and development-only. Production always uses the Go API.
export const demoMode = import.meta.env.DEV && import.meta.env.VITE_BACKEND_MODE === 'preview';

// Static hosting (Vercel): content comes from the bundled files, no Go API.
export const staticMode = import.meta.env.VITE_BACKEND_MODE === 'static';
