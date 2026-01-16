/**
 * SimplyTranslate AI Engine - Free AI translation
 * Uses SimplyTranslate API which provides anonymous access
 */

import axios from 'axios';
import { TranslationEngine, TranslationResult, TranslationRequest, EngineCapabilities, Language } from '../../types';
import { LanguageCodeMapper } from '../../utils/languageCodeMapper';

export class SimplyTranslateEngine {
  readonly engine: TranslationEngine = 'simplytranslate';
  readonly requiresApiKey = false;
  private readonly baseUrl = 'https://api.simplytranslate.ai/api';

  private supportedLanguages: Language[] = [
    { code: 'auto', name: 'Auto Detect' },
    { code: 'en', name: 'English' },
    { code: 'zh-cn', name: 'Chinese (Simplified)' },
    { code: 'zh-tw', name: 'Chinese (Traditional)' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'es', name: 'Spanish' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ar', name: 'Arabic' },
    { code: 'hi', name: 'Hindi' },
    { code: 'th', name: 'Thai' },
    { code: 'vi', name: 'Vietnamese' },
    { code: 'nl', name: 'Dutch' },
    { code: 'pl', name: 'Polish' },
    { code: 'tr', name: 'Turkish' },
    { code: 'id', name: 'Indonesian' }
  ];

  async translate(request: TranslationRequest): Promise<TranslationResult> {
    const { text, from = 'auto', to } = request;

    // Normalize language codes
    const fromCode = LanguageCodeMapper.forSimplyTranslate(from);
    const toCode = LanguageCodeMapper.forSimplyTranslate(to);

    console.log(`[SimplyTranslate] Translating: ${fromCode || 'auto'} -> ${toCode}`);

    try {
      const requestBody: any = {
        text: text,
        to: toCode
      };

      if (fromCode) {
        requestBody.from = fromCode;
      }

      const response = await axios.post(`${this.baseUrl}/translate`, requestBody, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 30000
      });

      console.log(`[SimplyTranslate] Success: "${response.data?.result?.substring(0, 50)}..."`);

      const result = response.data;
      
      return {
        originalText: text,
        translatedText: result.result || result.translatedText || text,
        sourceLanguage: from,
        targetLanguage: to,
        engine: this.engine,
        timestamp: Date.now(),
        confidence: 0.85
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error(`[SimplyTranslate] API Error:`, error.response?.status, error.response?.data);
        throw new Error(`SimplyTranslate API error: ${error.response?.status || 'Network error'} - ${error.message}`);
      }
      throw new Error(`SimplyTranslate translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getCapabilities(): EngineCapabilities {
    return {
      supportedLanguages: this.supportedLanguages,
      autoDetect: true,
      maxTextLength: 3000,
      requiresApiKey: false
    };
  }

  async getSupportedLanguages(): Promise<Language[]> {
    return this.supportedLanguages;
  }
}
