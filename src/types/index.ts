/**
 * 翻译引擎类型
 */
export type TranslationEngine = 'google' | 'simplytranslate' | 'openai' | 'deepl';

/**
 * 支持的语言类型
 */
export interface Language {
  code: string;
  name: string;
}

/**
 * 翻译结果类型
 */
export interface TranslationResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  engine: TranslationEngine;
  timestamp: number;
  confidence?: number;
}

/**
 * 翻译历史记录类型
 */
export interface TranslationHistory {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  engine: TranslationEngine;
  timestamp: number;
}

/**
 * 插件配置类型
 */
export interface PluginConfiguration {
  defaultEngine: TranslationEngine;
  defaultSourceLanguage: string;
  defaultTargetLanguage: string;
  autoDetectLanguage: boolean;
  enableCache: boolean;
  cacheExpiration: number; // days
  showConfidence: boolean;
  maxHistoryItems: number;
  openaiApiKey?: string;
  deeplApiKey?: string;
}

/**
 * 翻译错误类型
 */
export interface TranslationError {
  message: string;
  engine: TranslationEngine;
  code?: string;
  recoverable: boolean;
}

/**
 * 翻译请求类型
 */
export interface TranslationRequest {
  text: string;
  from?: string;
  to: string;
  engine?: TranslationEngine;
}

/**
 * 引擎能力类型
 */
export interface EngineCapabilities {
  supportedLanguages: Language[];
  autoDetect: boolean;
  maxTextLength: number;
  requiresApiKey: boolean;
}
