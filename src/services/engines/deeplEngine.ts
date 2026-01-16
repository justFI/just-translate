/**
 * DeepL Translation Engine
 */

import axios from 'axios';
import { TranslationEngine, TranslationResult, TranslationRequest, EngineCapabilities, Language } from '../../types';

export class DeepLTranslationEngine {
  readonly engine: TranslationEngine = 'deepl';
  readonly requiresApiKey = true;
  private apiKey: string = '';
  private readonly baseUrl = 'https://api-free.deepl.com/v2'; // Default to free API

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  async translate(request: TranslationRequest): Promise<TranslationResult> {
    const { text, from = 'auto', to } = request;

    if (!this.apiKey) {
      throw new Error('DeepL API Key is required');
    }

    console.log(`[DeepL] Translating: ${from} -> ${to}`);

    try {
      const response = await axios.post(`${this.baseUrl}/translate`, null, {
        params: {
          auth_key: this.apiKey,
          text: text,
          target_lang: to.toUpperCase().split('-')[0], // DeepL uses EN, ZH, etc.
          source_lang: from === 'auto' ? undefined : from.toUpperCase().split('-')[0]
        },
        timeout: 10000
      });

      const result = response.data.translations[0];
      
      return {
        originalText: text,
        translatedText: result.text,
        sourceLanguage: result.detected_source_language.toLowerCase(),
        targetLanguage: to,
        engine: this.engine,
        timestamp: Date.now()
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`DeepL API error: ${error.response?.status || 'Network error'}`);
      }
      throw error;
    }
  }

  getCapabilities(): EngineCapabilities {
    return {
      supportedLanguages: [], // Should fetch from API
      autoDetect: true,
      maxTextLength: 5000,
      requiresApiKey: true
    };
  }

  async getSupportedLanguages(): Promise<Language[]> {
    return [
      { code: 'en', name: 'English' },
      { code: 'zh', name: 'Chinese' },
      { code: 'ja', name: 'Japanese' },
      { code: 'de', name: 'German' },
      { code: 'fr', name: 'French' }
    ];
  }
}
