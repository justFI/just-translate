/**
 * Google Translate Engine - Free implementation
 * Uses google-translate-api-x package which accesses Google's free endpoints
 */

import { TranslationEngine, TranslationResult, TranslationRequest, EngineCapabilities } from '../../types';
import translate from 'google-translate-api-x';
import { Language } from '../../types';
import { LanguageCodeMapper } from '../../utils/languageCodeMapper';

export class GoogleTranslationEngine {
  readonly engine: TranslationEngine = 'google';
  readonly requiresApiKey = false;
  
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
    const fromCode = LanguageCodeMapper.forGoogle(from);
    const toCode = LanguageCodeMapper.forGoogle(to);
    
    console.log(`[GoogleEngine] Translating: ${fromCode} -> ${toCode}`);
    
    try {
      const result = await translate(text, {
        from: fromCode,
        to: toCode,
        forceTo: true  // Force the language code to be used as-is
      });

      console.log(`[GoogleEngine] Success: "${result.text.substring(0, 50)}..."`);

      return {
        originalText: text,
        translatedText: result.text,
        sourceLanguage: from,
        targetLanguage: to,
        engine: this.engine,
        timestamp: Date.now(),
        confidence: 0.9
      };
    } catch (error) {
      console.error(`[GoogleEngine] Error:`, error);
      throw new Error(`Google Translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getCapabilities(): EngineCapabilities {
    return {
      supportedLanguages: this.supportedLanguages,
      autoDetect: true,
      maxTextLength: 5000,
      requiresApiKey: false
    };
  }

  async getSupportedLanguages(): Promise<Language[]> {
    return this.supportedLanguages;
  }
}
