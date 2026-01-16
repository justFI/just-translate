/**
 * Main Translation Service
 * Coordinates multiple translation engines with fallback logic
 */

import { 
  TranslationEngine, 
  TranslationResult, 
  TranslationRequest, 
  TranslationError,
  PluginConfiguration 
} from '../types';
import { GoogleTranslationEngine } from './engines/googleEngine';
import { SimplyTranslateEngine } from './engines/simplyTranslateEngine';
import { OpenAITranslationEngine } from './engines/openaiEngine';
import { DeepLTranslationEngine } from './engines/deeplEngine';
import { TranslationCache } from './cache';

export class TranslationService {
  private engines: Map<TranslationEngine, any> = new Map();
  private cache: TranslationCache;
  private config: PluginConfiguration;
  private defaultEngine: TranslationEngine = 'google';

  constructor(config: PluginConfiguration) {
    this.config = config;
    this.cache = new TranslationCache(config.maxHistoryItems, config.cacheExpiration);
    
    // Initialize available engines
    this.engines.set('google', new GoogleTranslationEngine());
    this.engines.set('simplytranslate', new SimplyTranslateEngine());
    this.engines.set('openai', new OpenAITranslationEngine());
    this.engines.set('deepl', new DeepLTranslationEngine());
  }

  /**
   * Configure the service with user settings
   */
  configure(config: PluginConfiguration): void {
    this.config = config;
    this.cache = new TranslationCache(config.maxHistoryItems, config.cacheExpiration);
    this.defaultEngine = config.defaultEngine;

    // Configure OpenAI engine if API key is available
    const openaiEngine = this.engines.get('openai') as OpenAITranslationEngine;
    if (openaiEngine && config.openaiApiKey) {
      openaiEngine.setApiKey(config.openaiApiKey);
    }

    // Configure DeepL engine if API key is available
    const deeplEngine = this.engines.get('deepl') as DeepLTranslationEngine;
    if (deeplEngine && config.deeplApiKey) {
      deeplEngine.setApiKey(config.deeplApiKey);
    }
  }

  /**
   * Main translation method with fallback logic
   */
  async translate(request: TranslationRequest): Promise<TranslationResult> {
    const { text, from, to, engine } = request;
    
    // Validate input
    if (!text || !text.trim()) {
      throw new Error('Translation text cannot be empty');
    }

    if (!to) {
      throw new Error('Target language is required');
    }

    // Check cache first if enabled
    if (this.config.enableCache) {
      const cachedResult = this.cache.get(text, from || 'auto', to);
      if (cachedResult) {
        return cachedResult;
      }
    }

    // Determine which engine to use
    const engineToUse = engine || this.defaultEngine;
    const enginesToTry = this.getEnginePriorityOrder(engineToUse);

    // Try each engine in priority order
    let lastError: TranslationError | null = null;

    for (const engineName of enginesToTry) {
      try {
        const engineInstance = this.engines.get(engineName);
        if (!engineInstance) continue;

        // Skip engines that require API key if not configured
        if (engineInstance.requiresApiKey && !this.isEngineConfigured(engineName)) {
          console.log(`[TranslationService] Skipping ${engineName} - not configured`);
          continue;
        }

        console.log(`[TranslationService] Trying engine: ${engineName}`);
        const result = await engineInstance.translate({
          text,
          from: from || 'auto',
          to,
          engine: engineName
        });

        // Cache the result if caching is enabled
        if (this.config.enableCache) {
          this.cache.set(text, from || 'auto', to, result);
        }

        return result;
      } catch (error) {
        const translationError: TranslationError = {
          message: error instanceof Error ? error.message : 'Unknown error',
          engine: engineName,
          recoverable: true
        };
        lastError = translationError;
        console.log(`[TranslationService] Engine ${engineName} failed:`, translationError.message);
        
        // Continue to next engine if this one failed
        continue;
      }
    }

    // All engines failed
    throw new Error(
      lastError 
        ? `All translation engines failed. Last error: ${lastError.message}`
        : 'No translation engine available'
    );
  }

  /**
   * Get engine priority order for fallback
   */
  private getEnginePriorityOrder(preferredEngine: TranslationEngine): TranslationEngine[] {
    const order: TranslationEngine[] = [];
    
    // Add preferred engine first
    if (this.isEngineAvailable(preferredEngine)) {
      order.push(preferredEngine);
    }

    // Add other available engines in fallback order
    const fallbackOrder: TranslationEngine[] = ['google', 'simplytranslate', 'openai', 'deepl'];
    
    for (const engine of fallbackOrder) {
      if (engine !== preferredEngine && this.isEngineAvailable(engine)) {
        order.push(engine);
      }
    }

    return order;
  }

  /**
   * Check if engine is available and configured
   */
  private isEngineAvailable(engine: TranslationEngine): boolean {
    const engineInstance = this.engines.get(engine);
    if (!engineInstance) return false;

    // For engines requiring API keys, check if configured
    if (engineInstance.requiresApiKey) {
      return this.isEngineConfigured(engine);
    }

    return true;
  }

  /**
   * Check if engine is properly configured
   */
  private isEngineConfigured(engine: TranslationEngine): boolean {
    switch (engine) {
      case 'openai':
        return !!this.config.openaiApiKey;
      case 'deepl':
        return !!this.config.deeplApiKey;
      default:
        return true; // Free engines don't need configuration
    }
  }

  /**
   * Get available engines
   */
  getAvailableEngines(): TranslationEngine[] {
    const available: TranslationEngine[] = [];
    
    for (const [name, engine] of this.engines) {
      if (this.isEngineAvailable(name as TranslationEngine)) {
        available.push(name as TranslationEngine);
      }
    }

    return available;
  }

  /**
   * Get supported languages from default engine
   */
  async getSupportedLanguages(): Promise<{ code: string; name: string }[]> {
    const engine = this.engines.get(this.defaultEngine);
    if (engine && typeof engine.getSupportedLanguages === 'function') {
      return engine.getSupportedLanguages();
    }
    
    // Fallback to basic languages
    return [
      { code: 'auto', name: 'Auto Detect' },
      { code: 'en', name: 'English' },
      { code: 'zh-cn', name: 'Chinese (Simplified)' },
      { code: 'ja', name: 'Japanese' },
      { code: 'ko', name: 'Korean' },
      { code: 'fr', name: 'French' },
      { code: 'de', name: 'German' },
      { code: 'es', name: 'Spanish' }
    ];
  }

  /**
   * Clear translation cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; maxSize: number; ttlMs: number } {
    return this.cache.getStats();
  }
}
