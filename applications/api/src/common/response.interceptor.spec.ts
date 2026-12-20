import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of } from 'rxjs';
import { ResponseTransformInterceptor } from './response.interceptor';

describe('ResponseTransformInterceptor', () => {
  let interceptor: ResponseTransformInterceptor<any>;

  beforeEach(() => {
    interceptor = new ResponseTransformInterceptor();
  });

  const createMockContext = (requestId = 'req-test-001'): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ requestId }),
      }),
    }) as unknown as ExecutionContext;

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  it('should wrap standard response in 6-key Contract Kit envelope with snapshot meta', (done) => {
    const mockData = { status: 'ok', value: 42 };
    const mockHandler: CallHandler = {
      handle: () => of(mockData),
    };

    interceptor.intercept(createMockContext(), mockHandler).subscribe((response) => {
      expect(response.success).toBe(true);
      expect(response.message).toBe('Request processed successfully');
      expect(response.data).toEqual(mockData);
      expect(response.meta?.snapshotId).toBe('snp-2026-10-20');
      expect(response.meta?.period).toBe('2026');
      expect(response.meta?.source).toBe('EduAtlas Demo Dataset');
      expect(response.meta?.isDemoData).toBe(true);
      expect(response.error).toBeNull();
      expect(response.requestId).toBe('req-test-001');
      done();
    });
  });

  it('should format paginated data with full pagination metadata including hasNextPage and hasPrevPage', (done) => {
    const paginatedPayload = {
      count: 50,
      rows: [{ id: '1' }, { id: '2' }],
      page: 2,
      limit: 10,
    };
    const mockHandler: CallHandler = {
      handle: () => of(paginatedPayload),
    };

    interceptor.intercept(createMockContext(), mockHandler).subscribe((response) => {
      expect(response.success).toBe(true);
      expect(response.data).toEqual(paginatedPayload.rows);
      expect(response.meta?.pagination).toEqual({
        total: 50,
        page: 2,
        limit: 10,
        totalPages: 5,
        hasNextPage: true,
        hasPrevPage: true,
      });
      expect(response.error).toBeNull();
      done();
    });
  });

  it('should normalize controller { data, meta } into 6-key envelope without injecting snapshotId', (done) => {
    const controllerOutput = {
      message: 'Custom card response',
      data: { id: 'custom' },
      meta: {
        source: 'Custom Source',
        isDemoData: false,
      },
    };
    const mockHandler: CallHandler = {
      handle: () => of(controllerOutput),
    };

    interceptor.intercept(createMockContext('req-custom'), mockHandler).subscribe((response) => {
      expect(response).toEqual({
        success: true,
        message: 'Custom card response',
        data: { id: 'custom' },
        meta: {
          source: 'Custom Source',
          isDemoData: false,
        },
        error: null,
        requestId: 'req-custom',
      });
      expect(response.meta?.snapshotId).toBeUndefined();
      done();
    });
  });

  it('should pass through an already complete 6-key envelope untouched', (done) => {
    const completeEnvelope = {
      success: true,
      message: 'Already wrapped',
      data: { ok: true },
      meta: null,
      error: null,
      requestId: 'req-existing',
    };
    const mockHandler: CallHandler = {
      handle: () => of(completeEnvelope),
    };

    interceptor.intercept(createMockContext(), mockHandler).subscribe((response) => {
      expect(response).toEqual(completeEnvelope);
      done();
    });
  });
});
