type CookieOptions = { maxAge?: number; path?: string; httpOnly?: boolean; secure?: boolean; sameSite?: string };

// Minimal stand-in for the next/headers cookie store: one browser per test.
class CookieJar {
  private values = new Map<string, { value: string; options: CookieOptions }>();

  get(name: string) {
    const entry = this.values.get(name);
    return entry ? { name, value: entry.value } : undefined;
  }

  set(name: string, value: string, options: CookieOptions = {}) {
    if (options.maxAge === 0 || value === '') this.values.delete(name);
    else this.values.set(name, { value, options });
  }

  delete(name: string) {
    this.values.delete(name);
  }

  options(name: string) {
    return this.values.get(name)?.options;
  }

  clear() {
    this.values.clear();
  }
}

export const cookieJar = new CookieJar();
