import { importProvidersFrom } from "@angular/core";
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from "@storybook/angular";
import { provideRouter } from "@angular/router";
import { MbLanguagePicker } from "../../ui/src/app/design-system/language-picker/language-picker";
import { LOCALE_ENDONYMS } from "../../ui/src/app/i18n/locale";
import { translocoTesting } from "../../ui/src/app/i18n/i18n.testing";

const options = Object.entries(LOCALE_ENDONYMS).map(([value, label]) => ({
  value,
  label,
}));
const meta: Meta = {
  title: "Forms/Language picker",
  decorators: [
    moduleMetadata({ imports: [MbLanguagePicker] }),
    applicationConfig({
      providers: [provideRouter([]), importProvidersFrom(translocoTesting())],
    }),
  ],
  render: () => ({
    props: { options, value: "en" },
    template: `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px">
      <mb-language-picker label="Language" [options]="options" [value]="value" (valueChange)="value = $event" />
      <mb-language-picker label="Interface language" [compact]="true" [hideLabel]="true" [options]="options" [value]="value" (valueChange)="value = $event" />
    </div>`,
  }),
};
export default meta;
type Story = StoryObj;
export const AllLanguages: Story = {};
export const Footer: Story = {
  render: () => ({
    props: { options, value: "en" },
    template: `<div style="height:calc(100dvh - 48px);display:flex;align-items:end;justify-content:end"><footer style="display:flex;align-items:center;gap:8px;color:var(--muted);font:400 12px/1.4 var(--app-font-family)"><a href="#help" style="color:inherit">Help</a><a href="#privacy" style="color:inherit">Privacy</a><mb-language-picker label="Interface language" [compact]="true" [hideLabel]="true" [options]="options" [value]="value" (valueChange)="value = $event" /></footer></div>`,
  }),
};
