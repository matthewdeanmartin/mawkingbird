export function catalogueFetch(url: string, timeout: number): Promise<Response> {
  return fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(timeout),
  });
}

export function supportsRadioEmbed(_provider: string): boolean {
  return true;
}
export async function openRadioSource(url: string): Promise<void> {
  window.open(url, '_blank', 'noopener,noreferrer');
}
