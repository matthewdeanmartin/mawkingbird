import { HttpClient } from '@angular/common/http';
import { effect, inject, untracked } from '@angular/core';
import { Server } from '../platform/http/server';
import type { InstanceInfo } from '../platform/api/models';
import { PollEditor } from './poll-editor';

/** Read from the posting server when a poll opens, including restored drafts. */
export function bindPollLimits(editor: PollEditor, active: () => boolean): void {
  const http = inject(HttpClient);
  const server = inject(Server);
  effect((onCleanup) => {
    server.baseUrl();
    if (!active()) return;
    const apply = (config?: NonNullable<InstanceInfo['configuration']>['polls']) => {
      const positive = (value: number | undefined, fallback: number) =>
        value && Number.isSafeInteger(value) && value > 0 ? value : fallback;
      editor.maxOptions.set(positive(config?.max_options, 4));
      editor.maxCharacters.set(positive(config?.max_characters_per_option, 50));
      const min = positive(config?.min_expiration, 300);
      const max = Math.max(min, positive(config?.max_expiration, 2629746));
      editor.minSeconds.set(min);
      editor.maxSeconds.set(max);
      editor.expiresIn.update((seconds) => Math.min(max, Math.max(min, seconds)));
    };
    const request = untracked(() =>
      http.get<InstanceInfo>('/api/v2/instance').subscribe({
        next: (info) => apply(info.configuration?.polls),
        error: () => apply(),
      }),
    );
    onCleanup(() => request.unsubscribe());
  });
}
