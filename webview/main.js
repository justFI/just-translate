/**
 * Translation History & Settings Webview Script
 */

(function() {
  // Use a reliable way to get the VS Code API
  let vscode;
  try {
    vscode = acquireVsCodeApi();
  } catch (e) {
    console.error('Failed to acquire VS Code API:', e);
  }

  class TranslationApp {
    constructor() {
      this.vscode = vscode;
      this.historyList = document.getElementById('historyList');
      this.searchInput = document.getElementById('searchInput');
      
      // Settings elements
      this.targetLangSelect = document.getElementById('targetLang');
      this.engineSelect = document.getElementById('engineSelect');
      this.autoDetectCheckbox = document.getElementById('autoDetect');
      this.openaiSettings = document.getElementById('openaiSettings');
      this.openaiKeyInput = document.getElementById('openaiKey');
      this.deeplSettings = document.getElementById('deeplSettings');
      this.deeplKeyInput = document.getElementById('deeplKey');
      this.simplySettings = document.getElementById('simplytranslateSettings');
      this.saveSettingsBtn = document.getElementById('saveSettingsBtn');

      this.setupTabs();
      this.setupEventListeners();
      this.setupVSCodeListener();

      // Initial state
      console.log('Webview App Initialized');
      if (this.vscode) {
        this.vscode.postMessage({ type: 'load' });
      }
    }

    setupTabs() {
      const tabs = document.querySelectorAll('.tab-btn');
      tabs.forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-tab');
          console.log('Switching to tab:', target);
          
          tabs.forEach(b => b.classList.remove('active'));
          document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
          
          btn.classList.add('active');
          const content = document.getElementById(target + 'Tab');
          if (content) {
            content.classList.add('active');
          }
        });
      });
    }

    setupEventListeners() {
      // Export & Clear
      document.getElementById('exportBtn')?.addEventListener('click', () => {
        this.vscode?.postMessage({ type: 'export' });
      });
      document.getElementById('clearBtn')?.addEventListener('click', () => {
        this.vscode?.postMessage({ type: 'clear' });
      });

      // Search
      this.searchInput?.addEventListener('input', (e) => {
        this.vscode?.postMessage({ type: 'search', query: e.target.value });
      });

      // Engine change (show/hide API key input)
      this.engineSelect?.addEventListener('change', (e) => {
        this.toggleEngineSettings(e.target.value);
      });

      // Save Settings
      this.saveSettingsBtn?.addEventListener('click', () => {
        console.log('Saving settings...');
        const settings = {
          targetLanguage: this.targetLangSelect.value,
          engine: this.engineSelect.value,
          autoDetect: this.autoDetectCheckbox.checked,
          openaiApiKey: this.openaiKeyInput.value,
          deeplApiKey: this.deeplKeyInput.value
        };
        this.vscode?.postMessage({
          type: 'updateSettings',
          settings: settings
        });
      });
    }

    setupVSCodeListener() {
      window.addEventListener('message', (event) => {
        const message = event.data;
        console.log('Received message from extension:', message.type);
        switch (message.type) {
          case 'updateHistory':
            this.renderHistory(message.data);
            break;
          case 'updateSettings':
            this.applySettings(message.data);
            break;
          case 'notification':
            this.showNotification(message.message);
            break;
        }
      });
    }

    toggleEngineSettings(engine) {
      if (this.openaiSettings) this.openaiSettings.style.display = engine === 'openai' ? 'block' : 'none';
      if (this.deeplSettings) this.deeplSettings.style.display = engine === 'deepl' ? 'block' : 'none';
      if (this.simplySettings) this.simplySettings.style.display = engine === 'simplytranslate' ? 'block' : 'none';
    }

    applySettings(settings) {
      console.log('Applying settings to UI:', settings);
      if (this.targetLangSelect) this.targetLangSelect.value = settings.defaultTargetLanguage || 'zh-CN';
      if (this.engineSelect) {
        this.engineSelect.value = settings.defaultEngine || 'google';
        this.toggleEngineSettings(this.engineSelect.value);
      }
      if (this.autoDetectCheckbox) this.autoDetectCheckbox.checked = !!settings.autoDetectLanguage;
      if (this.openaiKeyInput) this.openaiKeyInput.value = settings.openaiApiKey || '';
      if (this.deeplKeyInput) this.deeplKeyInput.value = settings.deeplApiKey || '';
    }

    renderHistory(items) {
      if (!this.historyList) return;

      if (!items || items.length === 0) {
        this.historyList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><p>No history yet</p></div>';
        return;
      }

      this.historyList.innerHTML = items.map(item => `
        <div class="history-item">
          <div class="history-item-header">
            <div class="history-item-meta">
              <span class="engine-badge">${item.engine}</span>
              <span class="language-badge">${item.sourceLanguage} → ${item.targetLanguage}</span>
            </div>
            <span class="timestamp">${this.formatDate(item.timestamp)}</span>
          </div>
          <div class="history-item-content">
            <div class="original-text">${this.escapeHtml(item.originalText)}</div>
            <div class="translated-text">${this.escapeHtml(item.translatedText)}</div>
          </div>
          <div class="history-item-actions">
            <button class="action-btn copy-btn" data-text="${this.escapeHtml(item.translatedText)}">📋 Copy</button>
            <button class="action-btn delete-btn" data-id="${item.id}">🗑️</button>
          </div>
        </div>
      `).join('');

      // Re-attach event listeners to buttons
      this.historyList.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.vscode?.postMessage({ type: 'copy', text: btn.getAttribute('data-text') });
        });
      });

      this.historyList.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.vscode?.postMessage({ type: 'delete', id: btn.getAttribute('data-id') });
        });
      });
    }

    formatDate(timestamp) {
      const date = new Date(timestamp);
      return date.toLocaleString();
    }

    escapeHtml(text) {
      if (!text) return '';
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    showNotification(message) {
      const notification = document.createElement('div');
      notification.className = 'notification';
      notification.textContent = message;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 2000);
    }
  }

  // Initialize app
  new TranslationApp();
})();