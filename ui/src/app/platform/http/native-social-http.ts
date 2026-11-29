import {
  HttpErrorResponse,
  HttpHeaders,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { catchError, defer, map, throwError } from 'rxjs';

import { invokeSocial } from './native-invoke';
export { invokeSocial } from './native-invoke';

interface Result {
  status: number;
  body: string;
  headers: Record<string, string>;
}

export const nativeSocialInterceptor: HttpInterceptorFn = (request, next) => {
  const url = new URL(request.urlWithParams, location.href);
  if (url.origin === location.origin) return next(request);
  const nodeinfo =
    request.method === 'GET' &&
    (url.pathname === '/.well-known/nodeinfo' || url.pathname.startsWith('/nodeinfo/'));
  const bluesky = url.pathname.startsWith('/xrpc/');
  const misskey =
    request.method === 'POST' &&
    url.pathname.startsWith('/api/') &&
    !/^\/api\/v[0-9]+\//.test(url.pathname);
  if (!nodeinfo && !bluesky && !misskey) return next(request);
  return defer(async () => {
    if (
      request.headers.has('Authorization') ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.hash
    ) {
      throw new Error('Native social transport rejects raw credentials and unsafe URLs.');
    }
    if (nodeinfo) return invokeSocial<Result>('misskey_nodeinfo', { url: url.href });
    if (bluesky)
      return invokeSocial<Result>('bluesky_request', {
        url: url.href,
        method: request.method,
        body: request.body,
        handle: null,
        labelers: [],
      });
    if (
      url.search ||
      !request.body ||
      typeof request.body !== 'object' ||
      Array.isArray(request.body)
    )
      throw new Error('Invalid native Misskey request.');
    if (request.body instanceof FormData) {
      const form = request.body;
      const handle = form.get('i');
      const file = form.get('file');
      const comment = form.get('comment') ?? '';
      const flag = form.get('isSensitive');
      if (
        url.pathname !== '/api/drive/files/create' ||
        typeof handle !== 'string' ||
        !handle.startsWith('native-misskey:') ||
        [...form.keys()].some(
          (key) =>
            !['i', 'file', 'comment', 'isSensitive'].includes(key) || form.getAll(key).length !== 1,
        ) ||
        typeof comment !== 'string' ||
        (flag !== null && flag !== 'true' && flag !== 'false')
      ) {
        throw new Error('Invalid native Misskey request.');
      }
      if (
        !(file instanceof File) ||
        !file.size ||
        file.size > 16 * 1024 * 1024 ||
        !/^(image|video|audio)\/[\w.+-]+$/i.test(file.type)
      ) {
        throw new Error('Choose an image, video or audio file up to 16 MiB.');
      }
      const { fileBase64 } = await import('./native-picture-upload');
      return invokeSocial<Result>('misskey_request', {
        server: url.origin,
        endpoint: 'drive/files/create',
        handle,
        body: {
          data: await fileBase64(file),
          mime: file.type,
          name: file.name,
          comment,
          sensitive: flag === 'true',
        },
      });
    }
    const { i, ...body } = request.body as Record<string, unknown>;
    if (i != null && (typeof i !== 'string' || !i.startsWith('native-misskey:')))
      throw new Error('Sign in again in the native app.');
    return invokeSocial<Result>('misskey_request', {
      server: url.origin,
      endpoint: url.pathname.slice('/api/'.length),
      body,
      handle: i ?? null,
    });
  }).pipe(
    map((result) => {
      const body: unknown =
        result.status === 204
          ? null
          : request.responseType === 'text'
            ? result.body
            : JSON.parse(result.body);
      if (result.status < 200 || result.status >= 300)
        throw new HttpErrorResponse({
          status: result.status,
          error: body,
          url: request.url,
          headers: new HttpHeaders(result.headers),
        });
      return new HttpResponse({
        status: result.status,
        body,
        headers: new HttpHeaders(result.headers),
        url: request.url,
      });
    }),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) return throwError(() => error);
      const failure = error as { kind?: string; message?: string };
      return throwError(
        () =>
          new HttpErrorResponse({
            status: failure.kind === 'network' ? 0 : failure.kind === 'busy' ? 429 : 403,
            error: {
              error: {
                message: failure.message ?? 'Native social request failed. See Help > Open logs.',
              },
            },
            url: request.url,
          }),
      );
    }),
  );
};
