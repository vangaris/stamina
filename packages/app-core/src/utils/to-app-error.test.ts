import { ApiError, HttpStatus } from '@stamina/contracts';
import { describe, expect, it } from 'vitest';
import { AppErrorCode } from '../enums/app-error-code.ts';
import { AppError } from '../errors/app-error.ts';
import { toAppError } from './to-app-error.ts';

describe('toAppError', () => {
  it('maps a 401 to Unauthorized and a 403 to ConsentRequired', () => {
    expect(toAppError(new ApiError(HttpStatus.Unauthorized)).code).toBe(AppErrorCode.Unauthorized);
    expect(toAppError(new ApiError(HttpStatus.Forbidden)).code).toBe(AppErrorCode.ConsentRequired);
  });

  it('keeps an AppError and turns anything else into Unknown', () => {
    const own = new AppError(AppErrorCode.Offline);
    expect(toAppError(own)).toBe(own);
    expect(toAppError(new ApiError(HttpStatus.NotFound)).code).toBe(AppErrorCode.Unknown);
    expect(toAppError(new Error('boom')).code).toBe(AppErrorCode.Unknown);
  });
});
