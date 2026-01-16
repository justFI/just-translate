/**
 * Configuration Manager
 * Handles VSCode workspace and global settings
 */

import { workspace, ConfigurationTarget, Uri } from 'vscode';
import { PluginConfiguration, TranslationEngine } from '../types';
import { LanguageCodeMapper } from './languageCodeMapper';

export class ConfigManager {
  private readonly configPrefix = 'ide-translate';

  /**
   * Get current plugin configuration
   */
  getConfiguration(): PluginConfiguration {
    const config = workspace.getConfiguration(this.configPrefix);
    
    return {
      defaultEngine: this.getEnumValue(config, 'defaultEngine', 'google'),
      defaultSourceLanguage: config.get<string>('defaultSourceLanguage') || 'auto',
      defaultTargetLanguage: config.get<string>('defaultTargetLanguage') || 'zh-CN', // Changed to zh-CN
      autoDetectLanguage: config.get<boolean>('autoDetectLanguage') ?? true,
      enableCache: config.get<boolean>('enableCache') ?? true,
      cacheExpiration: config.get<number>('cacheExpiration') || 7,
      showConfidence: config.get<boolean>('showConfidence') ?? false,
      maxHistoryItems: config.get<number>('maxHistoryItems') || 100,
      openaiApiKey: config.get<string>('openaiApiKey') || '',
      deeplApiKey: config.get<string>('deeplApiKey') || ''
    };
  }

  /**
   * Update configuration value
   */
  async updateConfiguration(key: string, value: any, target: ConfigurationTarget = ConfigurationTarget.Global): Promise<void> {
    const config = workspace.getConfiguration(this.configPrefix);
    await config.update(key, value, target);
  }

  /**
   * Get enum value with validation
   */
  private getEnumValue(config: any, key: string, defaultValue: string): TranslationEngine {
    const validValues: TranslationEngine[] = ['google', 'simplytranslate', 'openai', 'deepl'];
    const value = config.get(key);
    if (typeof value === 'string' && validValues.includes(value as TranslationEngine)) {
      return value as TranslationEngine;
    }
    return defaultValue as TranslationEngine;
  }

  /**
   * Set default engine
   */
  async setDefaultEngine(engine: TranslationEngine): Promise<void> {
    await this.updateConfiguration('defaultEngine', engine);
  }

  /**
   * Set target language (auto-converts to standard format)
   */
  async setTargetLanguage(language: string): Promise<void> {
    const normalizedCode = LanguageCodeMapper.normalize(language);
    await this.updateConfiguration('defaultTargetLanguage', normalizedCode);
  }

  /**
   * Set source language
   */
  async setSourceLanguage(language: string): Promise<void> {
    const normalizedCode = LanguageCodeMapper.normalize(language);
    await this.updateConfiguration('defaultSourceLanguage', normalizedCode);
  }

  /**
   * Toggle auto-detection
   */
  async setAutoDetect(enabled: boolean): Promise<void> {
    await this.updateConfiguration('autoDetectLanguage', enabled);
  }

  /**
   * Toggle caching
   */
  async setCaching(enabled: boolean): Promise<void> {
    await this.updateConfiguration('enableCache', enabled);
  }

  /**
   * Set OpenAI API key
   */
  async setOpenAIApiKey(key: string): Promise<void> {
    await this.updateConfiguration('openaiApiKey', key);
  }

  /**
   * Clear OpenAI API key
   */
  async clearOpenAIApiKey(): Promise<void> {
    await this.updateConfiguration('openaiApiKey', '');
  }

  /**
   * Get configuration for a specific workspace folder
   */
  getConfigurationForFolder(folderUri: Uri): PluginConfiguration {
    const config = workspace.getConfiguration(this.configPrefix, folderUri);
    
    return {
      defaultEngine: this.getEnumValue(config, 'defaultEngine', 'google'),
      defaultSourceLanguage: config.get<string>('defaultSourceLanguage') || 'auto',
      defaultTargetLanguage: config.get<string>('defaultTargetLanguage') || 'zh-CN',
      autoDetectLanguage: config.get<boolean>('autoDetectLanguage') ?? true,
      enableCache: config.get<boolean>('enableCache') ?? true,
      cacheExpiration: config.get<number>('cacheExpiration') || 7,
      showConfidence: config.get<boolean>('showConfidence') ?? false,
      maxHistoryItems: config.get<number>('maxHistoryItems') || 100,
      openaiApiKey: config.get<string>('openaiApiKey') || '',
      deeplApiKey: config.get<string>('deeplApiKey') || ''
    };
  }

  /**
   * Observe configuration changes
   */
  onDidChangeConfiguration(callback: (config: PluginConfiguration) => void): any {
    return workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(`${this.configPrefix}`)) {
        callback(this.getConfiguration());
      }
    });
  }
}
