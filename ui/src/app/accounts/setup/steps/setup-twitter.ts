import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MbRadioGroup, type RadioOption } from '../../../design-system/radio-group/radio-group';
import { UnbirdDrop } from '../../../unbird/unbird-drop';
import { UnbirdPeople } from '../../../unbird/unbird-people';

/**
 * Unbird inside setup: drop the Twitter archive, then follow the people found
 * on Mastodon. The same components as /unbird, so the archive stays in Unbird
 * afterwards for posts and profile.
 */
@Component({
  selector: 'app-setup-twitter',
  imports: [UnbirdDrop, UnbirdPeople, MbRadioGroup, RouterLink],
  template: `
    <mb-radio-group
      label="Do you have your Twitter archive?"
      [options]="options"
      [value]="ready()"
      (valueChange)="ready.set($event)"
    />
    @if (ready() === 'yes') {
      <app-unbird-drop />
      <app-unbird-people />
    } @else if (ready() === 'no') {
      <p class="setup-aside">
        Request your archive in Twitter’s settings. It may take a day or longer.
      </p>
      <p class="setup-aside">
        <a routerLink="/unbird" target="_blank">Open the archive import page</a>, bookmark it, and
        come back when your archive is ready.
      </p>
      <p class="setup-aside">You can finish setup now.</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './setup-steps.css',
})
export class SetupTwitter {
  protected readonly ready = signal('');
  protected readonly options: readonly RadioOption[] = [
    { value: 'yes', label: 'Yes, I have it' },
    { value: 'no', label: 'Not yet' },
  ];
}
