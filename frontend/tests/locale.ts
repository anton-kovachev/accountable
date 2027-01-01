const { DateTimeFormat, NumberFormat } = Intl;

/** Stand in for the browser's locale, which code asks for by naming none. */
export function stubLocale(locale: string): void {
  Intl.DateTimeFormat = class extends DateTimeFormat {
    constructor(locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
      super(locales ?? locale, options);
    }
  } as typeof Intl.DateTimeFormat;
  Intl.NumberFormat = class extends NumberFormat {
    constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
      super(locales ?? locale, options);
    }
  } as typeof Intl.NumberFormat;
}
