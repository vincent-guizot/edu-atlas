import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ERROR_CODES } from '../../constants';
import { ApiEnvelope } from '../contract/response';

function mapStatusToErrorCode(status: number, rawMessage?: unknown): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return Array.isArray(rawMessage) ? ERROR_CODES.VALIDATION_ERROR : ERROR_CODES.BAD_REQUEST;
    case HttpStatus.UNAUTHORIZED:
      return ERROR_CODES.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ERROR_CODES.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ERROR_CODES.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ERROR_CODES.CONFLICT;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ERROR_CODES.TOO_MANY_REQUESTS;
    case HttpStatus.NOT_IMPLEMENTED:
      return ERROR_CODES.NOT_IMPLEMENTED;
    default:
      return ERROR_CODES.INTERNAL_SERVER_ERROR;
  }
}

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();
    const requestId = req?.requestId || randomUUID();

    if (typeof res?.setHeader === 'function') {
      res.setHeader('X-Request-Id', requestId);
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code: string = ERROR_CODES.INTERNAL_SERVER_ERROR;
    let details: unknown = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const responseBody = exception.getResponse();

      if (typeof responseBody === 'string') {
        message = responseBody;
        code = mapStatusToErrorCode(status);
      } else if (responseBody && typeof responseBody === 'object') {
        const body = responseBody as Record<string, any>;
        const rawMsg = body.message;
        if (Array.isArray(rawMsg)) {
          message = rawMsg.join('; ');
          details = rawMsg;
        } else if (typeof rawMsg === 'string') {
          message = rawMsg;
          details = body.details ?? null;
        } else {
          message = exception.message || 'Request failed';
        }
        code = typeof body.code === 'string' ? body.code : mapStatusToErrorCode(status, rawMsg);
      }
    } else if (exception instanceof Error) {
      message =
        process.env.NODE_ENV === 'production' ? 'Internal server error' : exception.message;
    }

    const envelope: ApiEnvelope<null> = {
      success: false,
      message,
      data: null,
      meta: null,
      error: {
        code,
        ...(details !== null ? { details } : {}),
      },
      requestId,
    };

    res.status(status).json(envelope);
  }
}
