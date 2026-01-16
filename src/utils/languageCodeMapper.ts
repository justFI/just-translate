/**
 * Language Code Mapper
 * Standardizes language codes across different translation engines
 */

// Standard language codes mapping
const languageCodeMap: Record<string, {
  google: string;
  simplytranslate: string | undefined;
  openai: string;
}> = {
  'zh-cn': { google: 'zh-CN', simplytranslate: 'zh-CN', openai: 'Chinese (Simplified)' },
  'zh-tw': { google: 'zh-TW', simplytranslate: 'zh-TW', openai: 'Chinese (Traditional)' },
  'en': { google: 'en', simplytranslate: 'en', openai: 'English' },
  'ja': { google: 'ja', simplytranslate: 'ja', openai: 'Japanese' },
  'ko': { google: 'ko', simplytranslate: 'ko', openai: 'Korean' },
  'fr': { google: 'fr', simplytranslate: 'fr', openai: 'French' },
  'de': { google: 'de', simplytranslate: 'de', openai: 'German' },
  'es': { google: 'es', simplytranslate: 'es', openai: 'Spanish' },
  'it': { google: 'it', simplytranslate: 'it', openai: 'Italian' },
  'pt': { google: 'pt', simplytranslate: 'pt', openai: 'Portuguese' },
  'ru': { google: 'ru', simplytranslate: 'ru', openai: 'Russian' },
  'ar': { google: 'ar', simplytranslate: 'ar', openai: 'Arabic' },
  'hi': { google: 'hi', simplytranslate: 'hi', openai: 'Hindi' },
  'th': { google: 'th', simplytranslate: 'th', openai: 'Thai' },
  'vi': { google: 'vi', simplytranslate: 'vi', openai: 'Vietnamese' },
  'nl': { google: 'nl', simplytranslate: 'nl', openai: 'Dutch' },
  'pl': { google: 'pl', simplytranslate: 'pl', openai: 'Polish' },
  'tr': { google: 'tr', simplytranslate: 'tr', openai: 'Turkish' },
  'id': { google: 'id', simplytranslate: 'id', openai: 'Indonesian' },
  'ms': { google: 'ms', simplytranslate: 'ms', openai: 'Malay' }
};

// Alias mapping for common code variations
const codeAliases: Record<string, string> = {
  'zh': 'zh-cn',
  'chinese': 'zh-cn',
  'chinese_simplified': 'zh-cn',
  'chinese_traditional': 'zh-tw',
  'japanese': 'ja',
  'korean': 'ko',
  'french': 'fr',
  'german': 'de',
  'spanish': 'es',
  'italian': 'it',
  'portuguese': 'pt',
  'russian': 'ru',
  'arabic': 'ar',
  'hindi': 'hi',
  'thai': 'th',
  'vietnamese': 'vi',
  'dutch': 'nl',
  'polish': 'pl',
  'turkish': 'tr',
  'indonesian': 'id',
  'malay': 'ms',
  'auto': 'auto'
};

export class LanguageCodeMapper {
  /**
   * Normalize language code to standard format
   */
  static normalize(code: string): string {
    const lowerCode = code.toLowerCase();
    return codeAliases[lowerCode] || lowerCode;
  }

  /**
   * Get Google Translate compatible code
   */
  static forGoogle(code: string): string {
    const normalized = this.normalize(code);
    if (normalized === 'auto') return 'auto';
    
    const mapping = languageCodeMap[normalized];
    if (mapping) {
      return mapping.google;
    }
    
    // Return as-is if not in map
    return normalized.toLowerCase();
  }

  /**
   * Get SimplyTranslate compatible code
   */
  static forSimplyTranslate(code: string): string | undefined {
    const normalized = this.normalize(code);
    if (normalized === 'auto') return undefined; // SimplyTranslate may not support auto
    
    const mapping = languageCodeMap[normalized];
    if (mapping) {
      return mapping.simplytranslate;
    }
    
    return normalized.toLowerCase();
  }

  /**
   * Get OpenAI compatible language name
   */
  static forOpenAI(code: string): string {
    const normalized = this.normalize(code);
    if (normalized === 'auto') return 'the detected language';
    
    const mapping = languageCodeMap[normalized];
    if (mapping) {
      return mapping.openai;
    }
    
    return this.getLanguageName(code);
  }

  /**
   * Get language name from code
   */
  static getLanguageName(code: string): string {
    const names: Record<string, string> = {
      'auto': 'Auto',
      'en': 'English',
      'zh-cn': 'Chinese (Simplified)',
      'zh-tw': 'Chinese (Traditional)',
      'ja': 'Japanese',
      'ko': 'Korean',
      'fr': 'French',
      'de': 'German',
      'es': 'Spanish',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ru': 'Russian',
      'ar': 'Arabic',
      'hi': 'Hindi',
      'th': 'Thai',
      'vi': 'Vietnamese',
      'nl': 'Dutch',
      'pl': 'Polish',
      'tr': 'Turkish',
      'id': 'Indonesian',
      'ms': 'Malay'
    };

    return names[this.normalize(code)] || code;
  }

  /**
   * Check if code is valid
   */
  static isValid(code: string): boolean {
    const normalized = this.normalize(code);
    if (normalized === 'auto') return true;
    return normalized in languageCodeMap;
  }

  /**
   * Get all supported language codes
   */
  static getSupportedCodes(): string[] {
    return Object.keys(codeAliases).filter(code => code !== 'auto');
  }
}
