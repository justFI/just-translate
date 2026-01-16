/**
 * Translation Cache Layer
 * Uses LRU cache with persistence to VSCode global state
 */

import { LRUCache } from 'lru-cache';
import { TranslationResult } from '../types';

export class TranslationCache {
  private cache: LRUCache<string, TranslationResult>;
  private readonly maxItems: number = 100;
  private readonly ttlMs: number = 7 * 24 * 60 * 60 * 1000; // 7 days

  constructor(maxItems: number = 100, ttlDays: number = 7) {
    this.maxItems = maxItems;
    this.ttlMs = ttlDays * 24 * 60 * 60 * 1000;
    
    this.cache = new LRUCache<string, TranslationResult>({
      max: this.maxItems,
      ttl: this.ttlMs,
      allowStale: true,
      updateAgeOnGet: true
    });
  }

  /**
   * Generate cache key from translation parameters
   */
  private generateKey(text: string, sourceLang: string, targetLang: string): string {
    const normalizedText = text.toLowerCase().trim();
    return `${sourceLang}:${targetLang}:${normalizedText}`;
  }

  /**
   * Get cached translation result
   */
  get(text: string, sourceLang: string, targetLang: string): TranslationResult | null {
    const key = this.generateKey(text, sourceLang, targetLang);
    const result = this.cache.get(key);
    
    if (result) {
      return result;
    }
    
    return null;
  }

  /**
   * Store translation result in cache
   */
  set(text: string, sourceLang: string, targetLang: string, result: TranslationResult): void {
    const key = this.generateKey(text, sourceLang, targetLang);
    this.cache.set(key, result);
  }

  /**
   * Check if a translation is cached
   */
  has(text: string, sourceLang: string, targetLang: string): boolean {
    const key = this.generateKey(text, sourceLang, targetLang);
    return this.cache.has(key);
  }

  /**
   * Remove specific entry from cache
   */
  delete(text: string, sourceLang: string, targetLang: string): boolean {
    const key = this.generateKey(text, sourceLang, targetLang);
    return this.cache.delete(key);
  }

  /**
   * Clear all cached entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxSize: number; ttlMs: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxItems,
      ttlMs: this.ttlMs
    };
  }

  /**
   * Get all cached items for persistence
   */
  toArray(): TranslationResult[] {
    const results: TranslationResult[] = [];
    this.cache.forEach((value) => {
      results.push(value);
    });
    return results;
  }

  /**
   * Load cached items from persisted data
   */
  loadFromArray(items: TranslationResult[]): void {
    items.forEach((item) => {
      const key = this.generateKey(item.originalText, item.sourceLanguage, item.targetLanguage);
      this.cache.set(key, item);
    });
  }
}
