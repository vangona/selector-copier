// Options page logic for Selector Copier

// Get DOM elements
const containerSelector = document.getElementById('containerSelector');
const fieldSchema = document.getElementById('fieldSchema');
const fieldDelimiter = document.getElementById('fieldDelimiter');
const recordDelimiter = document.getElementById('recordDelimiter');
const includeHeader = document.getElementById('includeHeader');
const domainSpecific = document.getElementById('domainSpecific');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const statusMessage = document.getElementById('statusMessage');

// Default settings
const defaultSettings = {
  containerSelector: '',
  fieldSchema: '',
  fieldDelimiter: '\\t',
  recordDelimiter: '\\n',
  includeHeader: true,
  domainSpecific: false
};

// Load settings on page load
document.addEventListener('DOMContentLoaded', loadSettings);

// Save button handler
saveBtn.addEventListener('click', saveSettings);

// Reset button handler
resetBtn.addEventListener('click', resetSettings);

/**
 * Load settings from chrome.storage.sync
 */
async function loadSettings() {
  try {
    // Get current tab to determine domain
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentDomain = tabs[0] ? new URL(tabs[0].url).hostname : null;

    // Load settings
    chrome.storage.sync.get(['settings', 'domainSettings'], (result) => {
      const globalSettings = result.settings || defaultSettings;
      const domainSettings = result.domainSettings || {};

      // Check if domain-specific settings exist for current domain
      let settings = globalSettings;
      if (currentDomain && domainSettings[currentDomain]) {
        settings = domainSettings[currentDomain];
        domainSpecific.checked = true;
      }

      // Populate form fields
      containerSelector.value = settings.containerSelector || '';
      fieldSchema.value = settings.fieldSchema || '';
      fieldDelimiter.value = settings.fieldDelimiter || '\\t';
      recordDelimiter.value = settings.recordDelimiter || '\\n';
      includeHeader.checked = settings.includeHeader !== false;

      // Domain-specific checkbox reflects if we loaded domain settings
      if (currentDomain && domainSettings[currentDomain]) {
        domainSpecific.checked = true;
      } else {
        domainSpecific.checked = settings.domainSpecific || false;
      }
    });
  } catch (error) {
    console.error('Error loading settings:', error);
    showStatus('설정을 불러오는 중 오류가 발생했습니다.', 'error');
  }
}

/**
 * Save settings to chrome.storage.sync
 */
async function saveSettings() {
  try {
    // Get current tab for domain
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentDomain = tabs[0] ? new URL(tabs[0].url).hostname : null;

    // Collect form data
    const settings = {
      containerSelector: containerSelector.value.trim(),
      fieldSchema: fieldSchema.value.trim(),
      fieldDelimiter: fieldDelimiter.value,
      recordDelimiter: recordDelimiter.value,
      includeHeader: includeHeader.checked,
      domainSpecific: domainSpecific.checked
    };

    // Validate required fields
    if (!settings.containerSelector) {
      showStatus('컨테이너 선택자를 입력해주세요.', 'error');
      return;
    }

    if (!settings.fieldSchema) {
      showStatus('필드 스키마를 입력해주세요.', 'error');
      return;
    }

    // Parse and validate field schema
    const schemaLines = settings.fieldSchema.split('\n').filter(line => line.trim());
    for (const line of schemaLines) {
      if (!line.includes('=') || !line.includes('|')) {
        showStatus(`잘못된 스키마 형식: ${line}\n형식: label=selector|mode`, 'error');
        return;
      }
    }

    // Save based on domain-specific preference
    if (domainSpecific.checked && currentDomain) {
      // Save to domain-specific settings
      chrome.storage.sync.get(['domainSettings'], (result) => {
        const domainSettings = result.domainSettings || {};
        domainSettings[currentDomain] = settings;

        chrome.storage.sync.set({ domainSettings }, () => {
          showStatus(`설정이 저장되었습니다 (도메인: ${currentDomain})`, 'success');
        });
      });
    } else {
      // Save to global settings
      chrome.storage.sync.set({ settings }, () => {
        showStatus('설정이 저장되었습니다 (전역)', 'success');
      });
    }
  } catch (error) {
    console.error('Error saving settings:', error);
    showStatus('설정 저장 중 오류가 발생했습니다.', 'error');
  }
}

/**
 * Reset settings to defaults
 */
function resetSettings() {
  if (confirm('설정을 초기화하시겠습니까?')) {
    containerSelector.value = '';
    fieldSchema.value = '';
    fieldDelimiter.value = '\\t';
    recordDelimiter.value = '\\n';
    includeHeader.checked = true;
    domainSpecific.checked = false;

    showStatus('설정이 초기화되었습니다. 저장 버튼을 눌러 저장하세요.', 'success');
  }
}

/**
 * Show status message
 */
function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.style.display = 'block';

  // Auto-hide after 5 seconds
  setTimeout(() => {
    statusMessage.style.display = 'none';
  }, 5000);
}
