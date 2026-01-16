/**
 * VSCode IDE Translate Plugin - Main Extension Entry Point
 */

import {
  commands,
  ExtensionContext,
  window
} from 'vscode';
import { TranslateCommands } from './commands/translate';
import { TranslationHoverProvider } from './providers/hoverProvider';
import { TranslationHistoryProvider } from './providers/webviewProvider';
import { HistoryManager } from './services/historyManager';
import { TranslationService } from './services/translationService';
import { ConfigManager } from './utils/configManager';

// Extension instance
let translationService: TranslationService;
let historyManager: HistoryManager;
let configManager: ConfigManager;
let translateCommands: TranslateCommands;
let hoverProvider: TranslationHoverProvider;
let historyProvider: TranslationHistoryProvider;

/**
 * Activate extension
 */
export async function activate(context: ExtensionContext): Promise<void> {
  console.log('IDE Translate: Extension is activating...');

  try {
    // Initialize managers with extra safety
    configManager = new ConfigManager();
    const config = configManager.getConfiguration();
    console.log('IDE Translate: Config loaded');

    // Initialize services
    translationService = new TranslationService(config);
    historyManager = new HistoryManager(context, config);
    console.log('IDE Translate: Services initialized');

    // Initialize commands
    translateCommands = new TranslateCommands(
      translationService,
      historyManager,
      configManager
    );
    console.log('IDE Translate: Commands initialized');

    // Register commands
    registerCommands(context);
    console.log('IDE Translate: Commands registered');

    // Register hover provider
    hoverProvider = new TranslationHoverProvider(translationService, historyManager, configManager);
    context.subscriptions.push(hoverProvider.register());
    console.log('IDE Translate: Hover provider registered');

    // Register webview provider
    historyProvider = new TranslationHistoryProvider(context, historyManager, configManager);
    context.subscriptions.push(
      window.registerWebviewViewProvider(
        'translate.history',
        historyProvider,
        { webviewOptions: { retainContextWhenHidden: true } }
      )
    );
    console.log('IDE Translate: Webview provider registered');

    // Setup configuration change listener
    context.subscriptions.push(
      configManager.onDidChangeConfiguration((newConfig) => {
        handleConfigurationChange(newConfig);
      })
    );

    // Setup selection change listener to auto-show translation hover
    let selectionTimeout: NodeJS.Timeout | undefined;
    context.subscriptions.push(
      window.onDidChangeTextEditorSelection((e) => {
        if (selectionTimeout) {
          clearTimeout(selectionTimeout);
        }

        const selection = e.selections[0];
        if (selection && !selection.isEmpty) {
          const text = e.textEditor.document.getText(selection);
          if (text.trim().length > 1) {
            selectionTimeout = setTimeout(() => {
              // Only trigger if selection still exists and is the same
              if (window.activeTextEditor?.selection.isEqual(selection)) {
                commands.executeCommand('editor.action.showHover');
              }
            }, 400); // Reduced to 400ms for faster response
          }
        }
      })
    );

    console.log('IDE Translate: Extension activated successfully');
    window.showInformationMessage('IDE Translate activated! Selection will be translated automatically.', { modal: false });

  } catch (error) {
    console.error('IDE Translate: Failed to activate extension:', error);
    // Log more details about the error if it's a JSON error
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    window.showErrorMessage('Failed to activate IDE Translate extension: ' + (error instanceof Error ? error.message : String(error)), { modal: false });
  }
}

/**
 * Register all extension commands
 */
function registerCommands(context: ExtensionContext): void {
  // Translate document command
  context.subscriptions.push(
    commands.registerCommand('extension.translateDocument', async () => {
      await translateCommands.translateDocument();
    })
  );

  // Copy translation command
  context.subscriptions.push(
    commands.registerCommand('extension.copyTranslation', async (text: string) => {
      await translateCommands.copyTranslation(text);
    })
  );

  // Set target language
  context.subscriptions.push(
    commands.registerCommand('extension.setTargetLanguage', async () => {
      await translateCommands.setTargetLanguage();
    })
  );

  // Clear history
  context.subscriptions.push(
    commands.registerCommand('extension.translateClearHistory', async () => {
      await translateCommands.clearHistory();
    })
  );

  // Export history
  context.subscriptions.push(
    commands.registerCommand('extension.translateExportHistory', async () => {
      await translateCommands.exportHistory();
    })
  );

  // Refresh history view
  context.subscriptions.push(
    commands.registerCommand('translate.history.refresh', async () => {
      await historyProvider.refresh();
    })
  );
}

/**
 * Handle configuration changes
 */
function handleConfigurationChange(config: any): void {
  translateCommands.updateConfig(config);
  hoverProvider.updateConfig(config);
  translationService.configure(config);
}

/**
 * Deactivate extension
 */
export function deactivate(): void {
  console.log('IDE Translate: Extension is being deactivated');
}
