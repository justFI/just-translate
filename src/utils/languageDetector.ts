/**
 * Language Detection Utility
 * Simple heuristic-based language detection for when APIs fail
 */

import { Language } from '../types';
import { LanguageCodeMapper } from './languageCodeMapper';

// Common patterns for language detection
const languagePatterns: Record<string, RegExp[]> = {
  'zh-cn': [
    /[\u4e00-\u9fa5]/, // Chinese characters
    /[\u3400-\u4DBF]/  // Extended Chinese characters
  ],
  'zh-tw': [
    /[\u4e00-\u9fa5]/,
    /[\u3400-\u4DBF]/,
    /[\uF900-\uFAFF]/  // Compatibility ideographs
  ],
  'ja': [
    /[\u3040-\u309F]/, // Hiragana
    /[\u30A0-\u30FF]/, // Katakana
    /[\u4E00-\u9FAF]/  // Kanji
  ],
  'ko': [
    /[\uAC00-\uD7AF]/, // Hangul syllables
    /[\u1100-\u11FF]/, // Hangul Jamo
    /[\u3130-\u318F]/  // Hangul Compatibility Jamo
  ],
  'ar': [
    /[\u0600-\u06FF]/, // Arabic
    /[\u0750-\u077F]/,
    /[\u08A0-\u08FF]/
  ],
  'hi': [
    /[\u0900-\u097F]/, // Devanagari
    /[\uA8E0-\uA8FF]/
  ],
  'th': [
    /[\u0E00-\u0E7F]/  // Thai
  ],
  'he': [
    /[\u0590-\u05FF]/  // Hebrew
  ]
};

// Common English words for detection
const englishWords = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'function', 'return', 'const', 'let', 'var', 'if', 'else', 'for', 'while',
  'class', 'import', 'export', 'default', 'async', 'await', 'try', 'catch'
]);

export class LanguageDetector {
  /**
   * Detect language from text
   */
  detect(text: string): { language: string; confidence: number } {
    if (!text || text.trim().length === 0) {
      return { language: 'en', confidence: 0.5 };
    }

    // Check for specific character sets
    const scores: Record<string, number> = {};

    for (const [lang, patterns] of Object.entries(languagePatterns)) {
      let score = 0;
      let checkedChars = 0;

      for (const pattern of patterns) {
        const matches = text.match(pattern);
        if (matches) {
          score += matches.length;
        }
        checkedChars += text.length;
      }

      if (checkedChars > 0) {
        scores[lang] = score / checkedChars;
      }
    }

    // Find the language with highest score
    let bestLang = 'en';
    let bestScore = 0;

    for (const [lang, score] of Object.entries(scores)) {
      if (score > bestScore && score > 0.1) { // Minimum threshold
        bestLang = lang;
        bestScore = score;
      }
    }

    // If no specific script detected, check for English
    if (bestScore === 0) {
      const words = text.toLowerCase().split(/\s+/);
      let englishMatches = 0;
      
      for (const word of words) {
        if (englishWords.has(word)) {
          englishMatches++;
        }
      }

      const englishRatio = englishMatches / words.length;
      if (englishRatio > 0.1) {
        bestLang = 'en';
        bestScore = englishRatio;
      }
    }

    // Calculate confidence based on score
    const confidence = Math.min(bestScore * 2, 0.95);

    return {
      language: bestLang,
      confidence: confidence
    };
  }

  /**
   * Check if text appears to be in English
   */
  isEnglish(text: string): boolean {
    const result = this.detect(text);
    return result.language === 'en' && result.confidence > 0.5;
  }

  /**
   * Check if text appears to be in Chinese
   */
  isChinese(text: string): boolean {
    const result = this.detect(text);
    return result.language === 'zh-cn' || result.language === 'zh-tw';
  }

  /**
   * Get language name from code
   */
  getLanguageName(code: string): string {
    return LanguageCodeMapper.getLanguageName(code);
  }

  /**
   * Get all supported language codes
   */
  getSupportedCodes(): string[] {
    return Object.keys(languagePatterns).concat(['en']);
  }
}
