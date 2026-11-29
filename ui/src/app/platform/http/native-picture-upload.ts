import { invokeSocial } from './native-invoke';

async function uploadPicture(handle: string, url: string, form: FormData) {
  const file = form.get('file');
  if (
    !(file instanceof File) ||
    !/^(image\/(png|jpeg|gif|webp)|video\/(mp4|webm|ogg)|audio\/(mp4|mpeg|webm|ogg|wav|x-wav))$/.test(
      file.type,
    ) ||
    !file.size ||
    file.size > 16 * 1024 * 1024
  )
    throw {
      kind: 'policy',
      message: 'Choose a supported image, audio or video file up to 16 MiB.',
    };
  if (
    [...form.keys()].some((name) => name !== 'file' && name !== 'description') ||
    form.getAll('file').length !== 1 ||
    form.getAll('description').length > 1 ||
    (form.has('description') && typeof form.get('description') !== 'string')
  )
    throw { kind: 'policy', message: 'Unsupported media upload fields.' };
  const description = String(form.get('description') ?? '');
  const data = await fileBase64(file);
  return invokeSocial<{ status: number; body: string; headers: Record<string, string> }>(
    'mastodon_picture_upload',
    {
      handle,
      input: { url, mime: file.type, data, description },
    },
  );
}

export function fileBase64(file: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadForm(
  handle: string,
  url: string,
  method: string,
  data: FormData,
  idempotencyKey?: string,
) {
  const path = new URL(url).pathname;
  if (method === 'POST' && path === '/api/v2/media') return uploadPicture(handle, url, data);
  if (method !== 'PATCH' || path !== '/api/v1/accounts/update_credentials')
    throw {
      kind: 'policy',
      message: 'Uploading files is not supported by Mawkingbird Native yet.',
    };

  const form: [string, string][] = [];
  const files: [string, File][] = [];
  let size = 0;
  for (const [field, value] of data) {
    if (typeof value === 'string') {
      form.push([field, value]);
      continue;
    }
    size += value.size;
    if (
      !['avatar', 'header'].includes(field) ||
      data.getAll(field).length !== 1 ||
      !value.size ||
      !/^image\/(png|jpeg|gif|webp)$/.test(value.type) ||
      size > 16 * 1024 * 1024
    )
      throw {
        kind: 'policy',
        message: 'Choose PNG, JPEG, GIF or WebP profile images up to 16 MiB in total.',
      };
    files.push([field, value]);
  }
  const images = await Promise.all(
    files.map(async ([field, file]) => ({ field, mime: file.type, data: await fileBase64(file) })),
  );
  return invokeSocial<{ status: number; body: string; headers: Record<string, string> }>(
    'mastodon_account_write',
    {
      handle,
      input: { url, method, form, images, ...(idempotencyKey ? { idempotencyKey } : {}) },
    },
  );
}
