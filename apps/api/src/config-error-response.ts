import type { ZodError } from 'zod';
import { ApiErrorCode } from './enums/api-error-code.ts';

/** Logs one line naming the settings that failed `loadConfig` (never their values) for the operator. */
export function logConfigError(error: ZodError): void {
  const settings = [...new Set(error.issues.map((issue) => issue.path.join('.')))];
  console.error(JSON.stringify({ error_type: 'ConfigError', settings }));
}

/**
 * The reply for a deploy whose bindings fail `loadConfig`: a generic 500 for the caller, and one
 * log line naming the offending settings (never their values) for the operator.
 */
export function configErrorResponse(error: ZodError): Response {
  logConfigError(error);
  return Response.json({ error: ApiErrorCode.InternalError }, { status: 500 });
}
