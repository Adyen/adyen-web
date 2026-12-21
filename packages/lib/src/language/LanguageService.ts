import { httpGet } from '../core/Services/http';
import enUS from '../../../server/translations/en-US.json';
import { matchLocale } from './utils';
import { CDN_SUPPORTED_LOCALES, DEFAULT_LOCALE } from './constants';
import type { Translations } from './types';
export interface ILanguageService {
    fetchTranslationsFromCdn(locale: string): Promise<Readonly<Translations>>;
}

class LanguageService implements ILanguageService {
    private readonly cdnUrl: string;
    private readonly sdkVersion: string;
    private readonly requests = new Map<string, Promise<Readonly<Translations>>>();

    constructor({ cdnUrl, sdkVersion }: { cdnUrl: string; sdkVersion: string }) {
        this.cdnUrl = cdnUrl;
        this.sdkVersion = sdkVersion;
    }

    /**
     * Fetches translations for the given locale.
     * If locale is 'en-US', it returns the bundled 'en-US' translations. If the translation request fails, it returns 'en-US' as fallback
     *
     * @param locale - The locale to fetch translations for
     * @returns The translations for the given locale
     */
    public async fetchTranslationsFromCdn(locale: string): Promise<Readonly<Translations>> {
        const cdnLocale = this.matchLocaleWithCdnSupportedLocales(locale);

        if (cdnLocale === 'en-US') {
            return enUS;
        }

        let request = this.requests.get(cdnLocale);
        if (request === undefined) {
            request = this.requestTranslations(cdnLocale);
            this.requests.set(cdnLocale, request);
        }
        return request;
    }

    private async requestTranslations(cdnLocale: string): Promise<Readonly<Translations>> {
        try {
            return await httpGet<Translations>({
                loadingContext: this.cdnUrl,
                errorLevel: 'fatal',
                errorMessage: `Translations: Failed to fetch translations for locale "${cdnLocale}"`,
                path: `sdk/${this.sdkVersion}/translations/${cdnLocale}.json`
            });
        } catch (error) {
            this.requests.delete(cdnLocale);
            console.warn(`LanguageService - fetchTranslationsFromCdn(): Failed to fetch locale "${cdnLocale}."`, error);
            return enUS;
        }
    }

    /**
     * Matches the given locale with the supported locales in the CDN. For example, if the merchant passes 'fr-CH', it will match 'fr-FR'.
     *
     * @param locale - The locale to match
     * @returns The matched locale or the default locale
     */
    private matchLocaleWithCdnSupportedLocales(locale: string): string {
        return matchLocale(locale, CDN_SUPPORTED_LOCALES) || DEFAULT_LOCALE;
    }
}

export { LanguageService };
