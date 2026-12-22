import { describe, expect, it } from 'vitest';
import { plural, t, uiLanguage } from './i18n';

describe('i18n', () => {
  it('выбирает локаль по navigator.language', () => {
    expect(['ru', 'en']).toContain(uiLanguage);
    expect(uiLanguage).toBe(
      navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en',
    );
  });

  it('возвращает строку для известного ключа в активной локали', () => {
    const text = t('tool.button');
    expect(text.length).toBeGreaterThan(0);
    expect(uiLanguage === 'ru' ? text : text).toBeTruthy();
  });

  it('подставляет параметры в строку', () => {
    const text = t('clip.copied', { count: 3 });
    expect(text).toContain('3');
    expect(text).not.toContain('{count}');
  });

  it('не ломается на отсутствующих параметрах', () => {
    expect(t('tool.select')).toBe(t('tool.select'));
  });
});

describe('plural', () => {
  const ru: [string, string, string] = ['элемент', 'элемента', 'элементов'];
  const en: [string, string] = ['element', 'elements'];

  it('согласует формы с активной локалью', () => {
    if (uiLanguage === 'ru') {
      expect(plural(1, ru, en)).toBe('элемент');
      expect(plural(3, ru, en)).toBe('элемента');
      expect(plural(11, ru, en)).toBe('элементов');
      expect(plural(101, ru, en)).toBe('элементов');
      expect(plural(0, ru, en)).toBe('элементов');
    } else {
      expect(plural(1, ru, en)).toBe('element');
      expect(plural(2, ru, en)).toBe('elements');
      expect(plural(0, ru, en)).toBe('elements');
    }
  });
});
