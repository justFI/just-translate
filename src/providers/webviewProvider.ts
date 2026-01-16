/**
 * Webview Provider for Translation History Sidebar
 */

import {
  WebviewViewProvider,
  WebviewView,
  Uri,
  window,
  commands,
  Webview,
  ExtensionContext,
  env,
  workspace
} from 'vscode';
import { HistoryManager } from '../services/historyManager';
import { TranslationHistory } from '../types';
import { ConfigManager } from '../utils/configManager';

export class TranslationHistoryProvider implements WebviewViewProvider {
  private view?: WebviewView;
  private historyManager: HistoryManager;
  private configManager: ConfigManager;
  private context: ExtensionContext;

  constructor(context: ExtensionContext, historyManager: HistoryManager, configManager: ConfigManager) {
    this.context = context;
    this.historyManager = historyManager;
    this.configManager = configManager;
  }

  /**
   * Resolve webview view
   */
  resolveWebviewView(
    webviewView: WebviewView,
    _context: any,
    _token: any
  ): void | Thenable<void> {
    this.view = webviewView;

    // Configure webview
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri]
    };

    // Set HTML content
    webviewView.webview.html = this.getHtmlContent(webviewView.webview);

    // Handle messages from webview
    webviewView.webview.onDidReceiveMessage(async (message) => {
      await this.handleWebviewMessage(message);
    });
  }

  /**
   * Refresh the view with latest history
   */
  async refresh(): Promise<void> {
    if (!this.view) {
      return;
    }

    try {
      const history = await this.historyManager.getRecent(50);
      this.view.webview.postMessage({
        type: 'updateHistory',
        data: history
      });
    } catch (error) {
      console.error('Failed to refresh history:', error);
    }
  }

  /**
   * Handle messages from webview
   */
  private async handleWebviewMessage(message: any): Promise<void> {
    switch (message.type) {
      case 'load':
        await this.refresh();
        await this.sendSettings();
        break;
      case 'copy':
        await this.copyToClipboard(message.text);
        break;
      case 'delete':
        await this.deleteHistoryItem(message.id);
        break;
      case 'clear':
        await this.clearHistory();
        break;
      case 'translateAgain':
        await this.translateAgain(message.item);
        break;
      case 'export':
        await this.exportHistory();
        break;
      case 'search':
        await this.searchHistory(message.query);
        break;
      case 'updateSettings':
        await this.updateSettings(message.settings);
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }

  /**
   * Send current settings to webview
   */
  private async sendSettings(): Promise<void> {
    if (!this.view) return;
    const config = this.configManager.getConfiguration();
    this.view.webview.postMessage({
      type: 'updateSettings',
      data: config
    });
  }

  /**
   * Update settings from webview
   */
  private async updateSettings(settings: any): Promise<void> {
    console.log('[WebviewProvider] Updating settings:', settings);
    try {
      if (settings.targetLanguage) {
        await this.configManager.setTargetLanguage(settings.targetLanguage);
      }
      if (settings.engine) {
        await this.configManager.setDefaultEngine(settings.engine);
      }
      if (typeof settings.autoDetect === 'boolean') {
        await this.configManager.setAutoDetect(settings.autoDetect);
      }
      if (typeof settings.openaiApiKey === 'string') {
        await this.configManager.setOpenAIApiKey(settings.openaiApiKey);
      }
      if (typeof settings.deeplApiKey === 'string') {
        await this.configManager.updateConfiguration('deeplApiKey', settings.deeplApiKey);
      }
      
      this.view?.webview.postMessage({ type: 'notification', message: 'Settings saved!' });
    } catch (error) {
      console.error('[WebviewProvider] Failed to save settings:', error);
      this.view?.webview.postMessage({ type: 'notification', message: 'Failed to save settings' });
    }
  }

  /**
   * Copy text to clipboard
   */
  private async copyToClipboard(text: string): Promise<void> {
    try {
      await env.clipboard.writeText(text);
      this.view?.webview.postMessage({ type: 'notification', message: 'Copied to clipboard!' });
    } catch (error) {
      this.view?.webview.postMessage({ type: 'notification', message: 'Failed to copy' });
    }
  }

  /**
   * Delete history item
   */
  private async deleteHistoryItem(id: string): Promise<void> {
    await this.historyManager.delete(id);
    await this.refresh();
  }

  /**
   * Clear all history
   */
  private async clearHistory(): Promise<void> {
    const confirmed = await window.showWarningMessage(
      'Clear all translation history?',
      { modal: true },
      'Clear'
    );

    if (confirmed === 'Clear') {
      await this.historyManager.clear();
      await this.refresh();
    }
  }

  /**
   * Translate the same text again
   */
  private async translateAgain(item: TranslationHistory): Promise<void> {
    await commands.executeCommand('extension.translateSelection');
  }

  /**
   * Export history
   */
  private async exportHistory(): Promise<void> {
    await commands.executeCommand('extension.translateExportHistory');
  }

  /**
   * Search history
   */
  private async searchHistory(query: string): Promise<void> {
    if (!query.trim()) {
      await this.refresh();
      return;
    }

    const results = await this.historyManager.search(query);
    this.view?.webview.postMessage({
      type: 'updateHistory',
      data: results
    });
  }

  /**
   * Get HTML content for webview
   */
  private getHtmlContent(webview: Webview): string {
    const stylesUri = webview.asWebviewUri(
      Uri.joinPath(this.context.extensionUri, 'webview', 'styles.css')
    );
    // Use .js instead of .ts for the webview script
    const scriptUri = webview.asWebviewUri(
      Uri.joinPath(this.context.extensionUri, 'webview', 'main.js')
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Translation</title>
  <link rel="stylesheet" href="${stylesUri}">
</head>
<body>
  <div class="container">
    <div class="tabs">
      <button class="tab-btn active" data-tab="history">History</button>
      <button class="tab-btn" data-tab="settings">Settings</button>
    </div>

    <div id="historyTab" class="tab-content active">
      <div class="header">
        <div class="actions">
          <button id="exportBtn" class="btn btn-secondary" title="Export history">📤 Export</button>
          <button id="clearBtn" class="btn btn-danger" title="Clear history">🗑️ Clear</button>
        </div>
      </div>
      
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="Search history..." />
      </div>
      
      <div id="historyList" class="history-list">
        <div class="loading">Loading...</div>
      </div>
    </div>

    <div id="settingsTab" class="tab-content">
      <div class="settings-group">
        <label>Target Language</label>
        <select id="targetLang">
          <option value="zh-CN">Chinese (Simplified)</option>
          <option value="zh-TW">Chinese (Traditional)</option>
          <option value="en">English</option>
          <option value="ja">Japanese</option>
          <option value="ko">Korean</option>
          <option value="fr">French</option>
          <option value="de">German</option>
          <option value="es">Spanish</option>
        </select>
      </div>

      <div class="settings-group">
        <label>Translation Engine</label>
        <select id="engineSelect">
          <option value="google">Google Translate</option>
          <option value="simplytranslate">SimplyTranslate</option>
          <option value="openai">OpenAI (GPT)</option>
          <option value="deepl">DeepL</option>
        </select>
      </div>

      <div class="settings-group">
        <label class="checkbox-label">
          <input type="checkbox" id="autoDetect"> Auto-detect source language
        </label>
      </div>

      <div id="openaiSettings" class="settings-group" style="display: none;">
        <label>OpenAI API Key</label>
        <input type="password" id="openaiKey" placeholder="sk-..." />
      </div>

      <div id="deeplSettings" class="settings-group" style="display: none;">
        <label>DeepL API Key</label>
        <input type="password" id="deeplKey" placeholder="DeepL Auth Key" />
      </div>

      <div id="simplytranslateSettings" class="settings-group" style="display: none;">
        <p style="font-size: 11px; color: var(--text-secondary);">SimplyTranslate is a free, anonymous AI translation service and doesn't require an API key.</p>
      </div>

      <button id="saveSettingsBtn" class="btn btn-primary" style="width: 100%; margin-top: 16px;">
        Save Settings
      </button>
    </div>
  </div>

  <script src="${scriptUri}"></script>
</body>
</html>`;
  }
}
