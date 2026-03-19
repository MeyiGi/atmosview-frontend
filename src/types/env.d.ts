/**
 * types/env.d.ts
 * Type declarations for environment variables.
 * Add new env vars here when introducing them.
 */

declare namespace NodeJS {
  interface ProcessEnv {
    /** Backend API base URL. Defaults to http://localhost:8000 */
    NEXT_PUBLIC_API_URL?: string;
    NODE_ENV: "development" | "production" | "test";
  }
}
