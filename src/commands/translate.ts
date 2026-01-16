/**
 * Translation Commands
 * Handles all translation-related commands
 */

import { 
  window, 
  commands, 
  env,
  Uri,
  workspace,
  Position,
  Selection
} from 'vscode';
import { TranslationService } from '../services/translationService';
import { HistoryManager } from '../services/historyManager';
import { ConfigManager } from '../utils/configManager';
import { LanguageDetector } from '../utils/languageDetector';
import { PluginConfiguration, TranslationResult } from '../types';

export class TranslateCommands {
  private translationService: TranslationService;
  private historyManager: HistoryManager;
  private configManager: ConfigManager;
  private languageDetector: LanguageDetector;
  private config: PluginConfiguration;

  constructor(
    translationService: TranslationService,
    historyManager: HistoryManager,
    configManager: ConfigManager
  ) {
    this.translationService = translationService;
    this.historyManager = historyManager;
    this.configManager = configManager;
    this.languageDetector = new LanguageDetector();
    this.config = this.configManager.getConfiguration();
  }

  /**
   * Translate selected text in editor - show in hover popup
   */
  async translateSelection(): Promise<void> {
    const editor = window.activeTextEditor;
    if (!editor) return;

    const selection = editor.selection;
    const selectedText = editor.document.getText(selection);
    
    if (!selectedText || selectedText.trim().length === 0) return;

    try {
      // Instead of inserting inline, we trigger the hover popup which now handles selections
      await commands.executeCommand('editor.action.showHover');

      // Still add to history for tracking
      const sourceLang = this.config.autoDetectLanguage 
        ? 'auto' 
        : (this.config.defaultSourceLanguage || 'auto');
      const targetLang = this.config.defaultTargetLanguage || 'zh-CN';

      const result = await this.translationService.translate({
        text: selectedText,
        from: sourceLang,
        to: targetLang
      });

      await this.historyManager.add({
        originalText: result.originalText,
        translatedText: result.translatedText,
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
        engine: result.engine
      });

      await commands.executeCommand('translate.history.refresh');

    } catch (error) {
      console.error('Translation command failed:', error);
    }
  }

  /**
   * Translate the entire document
   */
  async translateDocument(): Promise<void> {
    const editor = window.activeTextEditor;
    if (!editor) {
      window.showErrorMessage('No active editor found');
      return;
    }

    const document = editor.document;
    const fullText = document.getText();
    
    if (!fullText || fullText.trim().length === 0) {
      window.showWarningMessage('Document is empty');
      return;
    }

    // Show progress notification
    await window.withProgress({
      location: 15, // Notification location
      title: 'Translating document...',
      cancellable: true
    }, async (progress, token) => {
      try {
        const sourceLang = this.config.autoDetectLanguage ? 'auto' : this.config.defaultSourceLanguage;
        const targetLang = this.config.defaultTargetLanguage;

        // Split text into chunks if it's too large (typical engine limit is around 5000 chars)
        const maxChunkSize = 4000;
        const chunks = this.splitIntoChunks(fullText, maxChunkSize);
        let translatedContent = '';

        for (let i = 0; i < chunks.length; i++) {
          if (token.isCancellationRequested) {
            return;
          }

          progress.report({ 
            message: `Translating chunk ${i + 1}/${chunks.length}...`,
            increment: (1 / chunks.length) * 100
          });

          const result = await this.translationService.translate({
            text: chunks[i],
            from: sourceLang,
            to: targetLang
          });

          translatedContent += result.translatedText + '\n';
        }

        // Create a new temporary document with the translation
        const translatedDoc = await workspace.openTextDocument({
          content: translatedContent,
          language: document.languageId
        });

        await window.showTextDocument(translatedDoc, {
          viewColumn: 2, // Open side by side
          preview: true
        });

        window.showInformationMessage('Document translation complete!');

      } catch (error) {
        window.showErrorMessage(`Document translation failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  /**
   * Split text into chunks that don't break in the middle of a line if possible
   */
  private splitIntoChunks(text: string, maxSize: number): string[] {
    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > 0) {
      if (remaining.length <= maxSize) {
        chunks.push(remaining);
        break;
      }

      // Try to find the last newline within the maxSize
      let splitIndex = remaining.lastIndexOf('\n', maxSize);
      
      // If no newline found, just split at maxSize
      if (splitIndex === -1) {
        splitIndex = maxSize;
      }

      chunks.push(remaining.substring(0, splitIndex));
      remaining = remaining.substring(splitIndex).trimStart();
    }

    return chunks;
  }

  /**
   * Get display name for translation engine
   */
  private getEngineDisplayName(engine: string): string {
    const names: Record<string, string> = {
      'google': 'Google',
      'simplytranslate': 'SimplyTranslate',
      'openai': 'GPT',
      'deepl': 'DeepL'
    };
    return names[engine] || engine;
  }

  /**
   * Copy translation to clipboard
   */
  async copyTranslation(text: string): Promise<void> {
    try {
      await env.clipboard.writeText(text);
      await window.showInformationMessage('✓ Copied!', { modal: false });
    } catch (error) {
      // Silent fail
    }
  }

  /**
   * Set target language via quick pick
   */
  async setTargetLanguage(): Promise<void> {
    const languages = await this.translationService.getSupportedLanguages();
    
    const items = languages.map(lang => ({
      label: lang.name,
      description: lang.code,
      detail: lang.code === this.config.defaultTargetLanguage ? '✓' : undefined
    }));

    const selected = await window.showQuickPick(items, {
      placeHolder: 'Select language'
    });

    if (selected && selected.description) {
      await this.configManager.setTargetLanguage(selected.description);
      this.config = this.configManager.getConfiguration();
    }
  }

  /**
   * Clear translation history
   */
  async clearHistory(): Promise<void> {
    const confirmed = await window.showWarningMessage(
      'Clear history?',
      { modal: true },
      'Clear'
    );

    if (confirmed === 'Clear') {
      await this.historyManager.clear();
      await commands.executeCommand('translate.history.refresh');
    }
  }

  /**
   * Export translation history
   */
  async exportHistory(): Promise<void> {
    try {
      const jsonData = await this.historyManager.export();
      
      const uri = await window.showSaveDialog({
        defaultUri: Uri.file('translation-history.json'),
        filters: { 'JSON': ['json'] }
      });

      if (uri) {
        const encoder = new TextEncoder();
        await workspace.fs.writeFile(uri, encoder.encode(jsonData));
      }
    } catch (error) {
      // Silent fail
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: PluginConfiguration): void {
    this.config = config;
    this.translationService.configure(config);
    this.historyManager.updateConfig(config);
  }
}
