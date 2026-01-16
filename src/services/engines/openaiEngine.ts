/**
 * OpenAI GPT Translation Engine - High quality AI translation
 * Requires API key configuration
 */

import axios from 'axios';
import { TranslationEngine, TranslationResult, TranslationRequest, EngineCapabilities, Language } from '../../types';
import { LanguageCodeMapper } from '../../utils/languageCodeMapper';

export class OpenAITranslationEngine {
  readonly engine: TranslationEngine = 'openai';
  readonly requiresApiKey = true;

  private readonly baseUrl = 'https://api.openai.com/v1';
  private apiKey: string = '';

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

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async translate(request: TranslationRequest): Promise<TranslationResult> {
    const { text, from = 'auto', to } = request;

    if (!this.apiKey) {
      throw new Error('OpenAI API key not configured. Please set it in extension settings.');
    }

    // Get language names for the prompt
    const sourceLang = from === 'auto' ? 'the detected source language' : LanguageCodeMapper.forOpenAI(from);
    const targetLang = LanguageCodeMapper.forOpenAI(to);

    console.log(`[OpenAI] Translating: ${sourceLang} -> ${targetLang}`);

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are a professional translator. Translate the following text from ${sourceLang} to ${targetLang}. Output only the translation, nothing else. Preserve the original formatting and meaning exactly.`
            },
            {
              role: 'user',
              content: text
            }
          ],
          temperature: 0.3,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );

      const translatedText = response.data.choices[0]?.message?.content?.trim() || text;

      console.log(`[OpenAI] Success: "${translatedText.substring(0, 50)}..."`);

      return {
        originalText: text,
        translatedText: translatedText,
        sourceLanguage: from === 'auto' ? 'auto-detected' : from,
        targetLanguage: to,
        engine: this.engine,
        timestamp: Date.now(),
        confidence: 0.95
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error('OpenAI API key is invalid. Please check your settings.');
        } else if (error.response?.status === 429) {
          throw new Error('OpenAI rate limit exceeded. Please try again later.');
        }
        console.error(`[OpenAI] API Error:`, error.response?.status, error.response?.data);
        throw new Error(`OpenAI API error: ${error.response?.status || 'Network error'}`);
      }
      throw new Error(`OpenAI translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getCapabilities(): EngineCapabilities {
    return {
      supportedLanguages: this.supportedLanguages,
      autoDetect: true,
      maxTextLength: 4000,
      requiresApiKey: true
    };
  }

  async getSupportedLanguages(): Promise<Language[]> {
    return this.supportedLanguages;
  }
}
