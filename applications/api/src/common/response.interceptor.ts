import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { randomUUID } from 'crypto';
import { DEFAULT_SNAPSHOT_META } from '../constants';
import { ApiEnvelope, buildPaginationMeta } from './contract/response';

export type ApiResponse<T> = ApiEnvelope<T>;

@Injectable()
export class ResponseTransformInterceptor<T>
  implements NestInterceptor<T, ApiEnvelope<T>>
{
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiEnvelope<T>> {
    const httpReq =
      typeof context?.switchToHttp === 'function' ? context.switchToHttp()?.getRequest?.() : undefined;
    const requestId = httpReq?.requestId || randomUUID();

    return next.handle().pipe(
      map((resData) => {
        // Already formatted as a full 6-key Contract Kit envelope
        if (
          resData &&
          typeof resData === 'object' &&
          'success' in resData &&
          'data' in resData &&
          'meta' in resData &&
          'error' in resData &&
          'requestId' in resData
        ) {
          return resData as ApiEnvelope<T>;
        }

        // Controller explicitly supplied { data, meta } (and optional message), e.g. Cards / PageCards / Auth
        if (resData && typeof resData === 'object' && 'data' in resData && 'meta' in resData) {
          return {
            success: true,
            message:
              typeof resData.message === 'string' && resData.message.trim()
                ? resData.message
                : 'Request processed successfully',
            data: (resData.data ?? null) as T | null,
            meta: resData.meta ?? null,
            error: null,
            requestId,
          };
        }

        // Paginated Sequelize-style payload { rows, count, page, limit }
        const isPaginated =
          Boolean(resData) &&
          typeof resData === 'object' &&
          Array.isArray(resData.rows) &&
          typeof resData.count === 'number';

        const data = (isPaginated ? resData.rows : resData ?? null) as T | null;
        const pagination = isPaginated
          ? buildPaginationMeta(resData.page || 1, resData.limit || 10, resData.count)
          : undefined;

        return {
          success: true,
          message: 'Request processed successfully',
          data,
          meta: {
            ...DEFAULT_SNAPSHOT_META,
            ...(pagination ? { pagination } : {}),
          },
          error: null,
          requestId,
        };
      }),
    );
  }
}
