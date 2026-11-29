import { invokeSocial } from './native-invoke';

/** The host bounds the response size, request duration and concurrent reads. */
export async function catalogueFetch(url: string, _timeout: number): Promise<Response> {
  const { body, status, headers } = await invokeSocial<{
    body: string;
    status: number;
    headers: Record<string, string>;
  }>('public_mastodon_get', { url });
  return new Response(status === 204 ? null : body, { status, headers });
}

export function supportsRadioEmbed(provider: string): boolean {
  return provider === 'youtube-music';
}
export function openRadioSource(url: string): Promise<void> {
  return invokeSocial<void>('open_external', { url });
}
