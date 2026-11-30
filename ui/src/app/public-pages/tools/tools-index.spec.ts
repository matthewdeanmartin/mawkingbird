import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ENGLISH_TOOLS, FOCUSED_TOOL_GROUPS } from '../focused-tools';
import { FOCUSED_TOOLS } from '../focused-tools-all';
import { LocalizedToolsIndex, ToolsIndex } from './tools-index';
import * as indexes from './tools-index';

describe('ToolsIndex', () => {
  for (const component of Object.values(indexes)) {
    it(`${component.name} opens the login chooser rather than an anonymous app screen`, () => {
      TestBed.configureTestingModule({ imports: [component], providers: [provideRouter([]), { provide: ActivatedRoute, useValue: { snapshot: { data: {}, pathFromRoot: [] } } }] });
      const fixture = TestBed.createComponent(component);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('header a[mbButton]')?.getAttribute('href')).toBe('/login');
    });
  }

  it('links every registered tool once, under its heading', () => {
    TestBed.configureTestingModule({ imports: [ToolsIndex], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ToolsIndex);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    // Each tool once, by its English page; translations have their own index.
    for (const tool of ENGLISH_TOOLS) {
      const links = root.querySelectorAll(`.tool-list a[href="/${tool.path}"]`);
      expect(links, tool.path).toHaveLength(1);
      const heading = links[0].closest('section')?.querySelector('h2')?.textContent;
      expect(heading).toBe(FOCUSED_TOOL_GROUPS.find((group) => group.id === tool.group)?.title);
    }
    expect(root.querySelectorAll('.tool-list a')).toHaveLength(ENGLISH_TOOLS.length);
    for (const translation of FOCUSED_TOOLS.filter((tool) => tool.translationOf))
      expect(root.querySelector(`.tool-list a[href="/${translation.path}"]`)).toBeNull();
  });

  it('renders a shared Arabic index with right-to-left tool links', () => {
    const tools = FOCUSED_TOOLS.filter((tool) => tool.lang === 'ar');
    TestBed.configureTestingModule({
      imports: [LocalizedToolsIndex],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { lang: 'ar', tools }, pathFromRoot: [] } },
        },
      ],
    });
    const fixture = TestBed.createComponent(LocalizedToolsIndex);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('main')?.getAttribute('dir')).toBe('rtl');
    expect(root.querySelectorAll('.tool-list a')).toHaveLength(tools.length);
    for (const tool of tools) {
      expect(root.querySelector(`.tool-list a[href="/${tool.path}"] strong`)?.textContent).toBe(
        tool.title,
      );
    }
  });
});
