import { describe, it, expect } from 'vitest';
import {
  apiClient,
  API_BASE_URL,
  ApiError,
  unwrapItem,
  unwrapList,
  unwrapPage,
} from '../src/services/api';
import { ApiEnvelope } from '../src/types/api';

describe('API client & 6-key response envelope helpers', () => {
  it('should have correct default base URL, headers, and timeout', () => {
    expect(API_BASE_URL).toBe('http://localhost:4000/api/v1');
    expect(apiClient.defaults.baseURL).toBe('http://localhost:4000/api/v1');
    expect(apiClient.defaults.timeout).toBe(15000);
    expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('should unwrap 6-key envelope data via response interceptor', () => {
    const mockEnvelope: ApiEnvelope<{ id: string }> = {
      success: true,
      message: 'Request processed successfully',
      data: { id: 'test' },
      meta: { period: '2026' },
      error: null,
      requestId: 'req-001',
    };
    const mockResponse = {
      data: mockEnvelope,
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as any,
    };

    const responseHandler = (apiClient.interceptors.response as any).handlers[0].fulfilled;
    const unwrapped = responseHandler(mockResponse);
    expect(unwrapped).toEqual(mockEnvelope);
  });

  it('should unwrap item, list, and paginated envelopes cleanly', () => {
    const itemEnvelope: ApiEnvelope<{ status: string }> = {
      success: true,
      message: 'ok',
      data: { status: 'ok' },
      meta: null,
      error: null,
      requestId: 'req-1',
    };
    expect(unwrapItem(itemEnvelope)).toEqual({ status: 'ok' });

    const pageEnvelope: ApiEnvelope<Array<{ id: string }>> = {
      success: true,
      message: 'ok',
      data: [{ id: 'a' }, { id: 'b' }],
      meta: {
        pagination: {
          page: 1,
          limit: 2,
          total: 10,
          totalPages: 5,
          hasNextPage: true,
          hasPrevPage: false,
        },
      },
      error: null,
      requestId: 'req-2',
    };
    expect(unwrapList(pageEnvelope)).toEqual([{ id: 'a' }, { id: 'b' }]);
    const page = unwrapPage(pageEnvelope);
    expect(page.items).toHaveLength(2);
    expect(page.pagination?.hasNextPage).toBe(true);
    expect(page.pagination?.hasPrevPage).toBe(false);
  });

  it('should construct structured ApiError with status, code, and requestId', () => {
    const err = new ApiError({
      message: 'Forbidden resource',
      status: 403,
      code: 'FORBIDDEN',
      requestId: 'req-err-1',
    });
    expect(err).toBeInstanceOf(Error);
    expect(err.status).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
    expect(err.requestId).toBe('req-err-1');
  });
});
