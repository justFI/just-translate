/**
 * Translation History Manager
 * Stores and manages translation history using VSCode global state
 */

import { ExtensionContext } from 'vscode';
import { TranslationHistory, PluginConfiguration } from '../types';

export class HistoryManager {
  private readonly historyKey = 'translationHistory';
  private context: ExtensionContext;
  private config: PluginConfiguration;
  private maxItems: number = 100;

  constructor(context: ExtensionContext, config: PluginConfiguration) {
    this.context = context;
    this.config = config;
    this.maxItems = config.maxHistoryItems;
  }

  /**
   * Add a translation to history
   */
  async add(translation: Omit<TranslationHistory, 'id' | 'timestamp'>): Promise<TranslationHistory> {
    const history = await this.getHistory();
    
    const newEntry: TranslationHistory = {
      ...translation,
      id: this.generateId(),
      timestamp: Date.now()
    };

    // Add to beginning of array
    history.unshift(newEntry);

    // Trim to max items
    while (history.length > this.maxItems) {
      history.pop();
    }

    // Save to global state
    await this.context.globalState.update(this.historyKey, history);

    return newEntry;
  }

  /**
   * Get translation history
   */
  async getHistory(): Promise<TranslationHistory[]> {
    return this.context.globalState.get<TranslationHistory[]>(this.historyKey) || [];
  }

  /**
   * Get recent history items
   */
  async getRecent(limit: number = 10): Promise<TranslationHistory[]> {
    const history = await this.getHistory();
    return history.slice(0, limit);
  }

  /**
   * Clear all history
   */
  async clear(): Promise<void> {
    await this.context.globalState.update(this.historyKey, []);
  }

  /**
   * Delete specific history entry
   */
  async delete(id: string): Promise<boolean> {
    const history = await this.getHistory();
    const index = history.findIndex(item => item.id === id);
    
    if (index === -1) {
      return false;
    }

    history.splice(index, 1);
    await this.context.globalState.update(this.historyKey, history);
    return true;
  }

  /**
   * Search history by text
   */
  async search(query: string): Promise<TranslationHistory[]> {
    const history = await this.getHistory();
    const lowerQuery = query.toLowerCase();

    return history.filter(item => 
      item.originalText.toLowerCase().includes(lowerQuery) ||
      item.translatedText.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Export history as JSON
   */
  async export(): Promise<string> {
    const history = await this.getHistory();
    return JSON.stringify(history, null, 2);
  }

  /**
   * Import history from JSON
   */
  async import(jsonData: string): Promise<number> {
    try {
      const imported: TranslationHistory[] = JSON.parse(jsonData);
      
      if (!Array.isArray(imported)) {
        throw new Error('Invalid history format');
      }

      const currentHistory = await this.getHistory();
      const mergedHistory = [...imported, ...currentHistory];

      // Remove duplicates based on original text and translation
      const seen = new Set<string>();
      const uniqueHistory: TranslationHistory[] = [];

      for (const item of mergedHistory) {
        const key = `${item.originalText}:${item.translatedText}:${item.sourceLanguage}:${item.targetLanguage}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueHistory.push(item);
        }
      }

      // Trim to max items
      while (uniqueHistory.length > this.maxItems) {
        uniqueHistory.pop();
      }

      await this.context.globalState.update(this.historyKey, uniqueHistory);
      return uniqueHistory.length;
    } catch (error) {
      throw new Error(`Failed to import history: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get history statistics
   */
  async getStats(): Promise<{
    total: number;
    byLanguage: Record<string, number>;
    byEngine: Record<string, number>;
  }> {
    const history = await this.getHistory();
    
    const byLanguage: Record<string, number> = {};
    const byEngine: Record<string, number> = {};

    for (const item of history) {
      const langKey = `${item.sourceLanguage} -> ${item.targetLanguage}`;
      byLanguage[langKey] = (byLanguage[langKey] || 0) + 1;
      byEngine[item.engine] = (byEngine[item.engine] || 0) + 1;
    }

    return {
      total: history.length,
      byLanguage,
      byEngine
    };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Update configuration
   */
  updateConfig(config: PluginConfiguration): void {
    this.config = config;
    this.maxItems = config.maxHistoryItems;
  }
}
