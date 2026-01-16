/**
 * Hover Provider for Translation
 * Shows translation when user hovers over selected text
 */

import {
  CancellationToken,
  commands,
  Hover,
  languages,
  MarkdownString,
  Position,
  Range,
  TextDocument,
  window
} from 'vscode';
import { HistoryManager } from '../services/historyManager';
import { TranslationService } from '../services/translationService';
import { PluginConfiguration } from '../types';
import { ConfigManager } from '../utils/configManager';

export class TranslationHoverProvider {
  private translationService: TranslationService;
  private historyManager: HistoryManager;
  private configManager: ConfigManager;
  private config: PluginConfiguration;
  private lastHistoryKey: string | null = null;
  private lastHistoryAt = 0;

  constructor(
    translationService: TranslationService,
    historyManager: HistoryManager,
    configManager: ConfigManager
  ) {
    this.translationService = translationService;
    this.historyManager = historyManager;
    this.configManager = configManager;
    this.config = this.configManager.getConfiguration();
  }

  /**
   * Register the hover provider
   */
  register(): any {
    return languages.registerHoverProvider('*', {
      provideHover: (document, position, token) => this.provideHover(document, position, token)
    });
  }

  /**
   * Provide hover content with translation
   */
  async provideHover(
    document: TextDocument,
    position: Position,
    _token: CancellationToken
  ): Promise<Hover | null> {
    const editor = window.activeTextEditor;
    let textToTranslate = '';
    let range: Range | undefined;

    // 1. Only translate if there is a selection and if the hover position is within it
    if (editor && !editor.selection.isEmpty) {
      const selection = editor.selection;
      // Also allow being slightly outside (at the edges)
      if (selection.contains(position) ||
        position.isEqual(selection.start) ||
        position.isEqual(selection.end)) {
        textToTranslate = document.getText(selection);
        range = new Range(selection.start, selection.end);
      }
    }

    // 2. If no selection or hover is not on selection, we don't translate anymore
    // (As per user request: "如果没有选中区域，就不进行翻译")
    if (!textToTranslate || textToTranslate.trim().length === 0) {
      return null;
    }

    try {
      const sourceLang = this.config.autoDetectLanguage
        ? 'auto'
        : this.config.defaultSourceLanguage;
      const targetLang = this.config.defaultTargetLanguage;

      const result = await this.translationService.translate({
        text: textToTranslate,
        from: sourceLang,
        to: targetLang
      });

      // Create markdown content
      const markdown = new MarkdownString();
      markdown.isTrusted = true;

      const languageName = this.getLanguageName(result.targetLanguage);

      markdown.appendMarkdown(
        `### Translation\n\n` +
        `${result.translatedText}\n\n` +
        `*${result.sourceLanguage} → ${languageName} (${result.engine})*\n\n` +
        `---\n\n` +
        `[📋 Copy](command:extension.copyTranslation?${encodeURIComponent(JSON.stringify(result.translatedText))})\n`
      );

      await this.addToHistoryIfNeeded(result);

      return new Hover(markdown, range);

    } catch (error) {
      // Silently fail for hover - don't show errors
      console.log(`Hover translation failed: ${error}`);
      return null;
    }
  }

  /**
   * Get documentation from other hover providers
   */
  private async getOtherHovers(document: TextDocument, position: Position): Promise<string | undefined> {
    try {
      const hovers = await commands.executeCommand<Hover[]>(
        'vscode.executeHoverProvider',
        document.uri,
        position
      );

      if (!hovers || hovers.length === 0) {
        return undefined;
      }

      const contents: string[] = [];

      for (const hover of hovers) {
        // Skip our own hover content if it somehow ends up here
        for (const content of hover.contents) {
          let text = '';
          if (typeof content === 'string') {
            text = content;
          } else if ('value' in content) {
            text = content.value;
          }

          if (text && !text.includes('### Translation') && text.trim().length > 0) {
            // Clean up some common VS Code hover artifacts
            const cleanText = text
              .replace(/&nbsp;/g, ' ')
              .replace(/\[.*\]\(command:.*\)/g, '') // Remove command links
              .trim();

            if (cleanText) {
              contents.push(cleanText);
            }
          }
        }
      }

      return contents.length > 0 ? contents.join('\n\n') : undefined;
    } catch (error) {
      return undefined;
    }
  }

  /**
   * Split identifier into separate words
   */
  private splitIdentifier(text: string): string {
    // 1. Handle snake_case and CONSTANT_CASE
    let result = text.replace(/_/g, ' ');

    // 2. Handle camelCase and PascalCase
    // Insert space between lowercase and uppercase
    result = result.replace(/([a-z])([A-Z])/g, '$1 $2');

    // 3. Handle consecutive uppercase (e.g., XMLParser -> XML Parser)
    result = result.replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');

    return result.trim();
  }

  /**
   * Check if text looks like a code identifier
   */
  private isCodeIdentifier(text: string): boolean {
    // Check for common code patterns
    const codePatterns = [
      /^[a-zA-Z_$][a-zA-Z0-9_$]*$/, // Variable/function names
      /^[A-Z][a-zA-Z0-9_]*$/, // PascalCase
      /^[a-z]+([A-Z][a-z0-9]*)+$/, // camelCase
      /^[A-Z]+(_[A-Z]+)*$/, // SCREAMING_CASE
      /^[0-9]+(\.[0-9]+)?$/, // Numbers
      /^['"`].*['"`]$/, // Strings
      /^\/\/.*$/, // Single line comments
      /^\/\*[\s\S]*\*\/$/, // Multi-line comments
      /^<!--.*-->$/, // HTML comments
      /^#.*$/ // Shell/Python comments
    ];

    return codePatterns.some(pattern => pattern.test(text));
  }

  /**
   * Get language name from code
   */
  private getLanguageName(code: string): string {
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
      'id': 'Indonesian'
    };

    return names[code] || code;
  }

  /**
   * Update configuration
   */
  updateConfig(config: PluginConfiguration): void {
    this.config = config;
  }

  /**
   * Add translation to history with a simple de-dupe window
   */
  private async addToHistoryIfNeeded(result: {
    originalText: string;
    translatedText: string;
    sourceLanguage: string;
    targetLanguage: string;
    engine: string;
  }): Promise<void> {
    const key = `${result.sourceLanguage}:${result.targetLanguage}:${result.engine}:${result.originalText}`;
    const now = Date.now();
    if (this.lastHistoryKey === key && now - this.lastHistoryAt < 1500) {
      return;
    }
    this.lastHistoryKey = key;
    this.lastHistoryAt = now;

    await this.historyManager.add({
      originalText: result.originalText,
      translatedText: result.translatedText,
      sourceLanguage: result.sourceLanguage,
      targetLanguage: result.targetLanguage,
      engine: result.engine as any
    });

    await commands.executeCommand('translate.history.refresh');
  }
}
