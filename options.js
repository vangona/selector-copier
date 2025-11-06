// Options page logic for Selector Copier

// Get DOM elements
const containerSelector = document.getElementById('containerSelector');
const fieldSchema = document.getElementById('fieldSchema');
const fieldDelimiter = document.getElementById('fieldDelimiter');
const recordDelimiter = document.getElementById('recordDelimiter');
const includeHeader = document.getElementById('includeHeader');
const domainSpecific = document.getElementById('domainSpecific');
const domainInput = document.getElementById('domainInput');
const domainSection = document.getElementById('domainSection');
const domainListSection = document.getElementById('domainListSection');
const domainList = document.getElementById('domainList');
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

// Domain-specific checkbox handler
domainSpecific.addEventListener('change', handleDomainSpecificChange);

/**
 * Handle domain-specific checkbox change
 */
function handleDomainSpecificChange() {
  if (domainSpecific.checked) {
    domainSection.style.display = 'block';
    domainListSection.style.display = 'block';
  } else {
    domainSection.style.display = 'none';
    domainListSection.style.display = 'none';
  }
}

/**
 * Load settings from chrome.storage.sync
 */
async function loadSettings() {
  try {
    // Load settings
    chrome.storage.sync.get(['settings', 'domainSettings'], (result) => {
      const globalSettings = result.settings || defaultSettings;
      const domainSettings = result.domainSettings || {};

      // Populate form fields with global settings by default
      containerSelector.value = globalSettings.containerSelector || '';
      fieldSchema.value = globalSettings.fieldSchema || '';
      fieldDelimiter.value = globalSettings.fieldDelimiter || '\\t';
      recordDelimiter.value = globalSettings.recordDelimiter || '\\n';
      includeHeader.checked = globalSettings.includeHeader !== false;
      domainSpecific.checked = false;

      // Display saved domain list
      displayDomainList(domainSettings);

      // Hide domain section by default
      domainSection.style.display = 'none';
      domainListSection.style.display = 'none';
    });
  } catch (error) {
    console.error('Error loading settings:', error);
    showStatus('설정을 불러오는 중 오류가 발생했습니다.', 'error');
  }
}

/**
 * Display list of saved domains
 */
function displayDomainList(domainSettings) {
  domainList.innerHTML = '';

  const domains = Object.keys(domainSettings);

  if (domains.length === 0) {
    domainList.innerHTML = '<p class="no-domains">저장된 도메인 설정이 없습니다.</p>';
    return;
  }

  domains.forEach((domain) => {
    const domainItem = document.createElement('div');
    domainItem.className = 'domain-item';

    const domainName = document.createElement('span');
    domainName.className = 'domain-name';
    domainName.textContent = domain;

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'domain-buttons';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'btn-small btn-load';
    loadBtn.textContent = '불러오기';
    loadBtn.onclick = () => loadDomainSettings(domain, domainSettings[domain]);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-small btn-delete';
    deleteBtn.textContent = '삭제';
    deleteBtn.onclick = () => deleteDomainSettings(domain);

    buttonGroup.appendChild(loadBtn);
    buttonGroup.appendChild(deleteBtn);

    domainItem.appendChild(domainName);
    domainItem.appendChild(buttonGroup);

    domainList.appendChild(domainItem);
  });
}

/**
 * Load settings for specific domain
 */
function loadDomainSettings(domain, settings) {
  containerSelector.value = settings.containerSelector || '';
  fieldSchema.value = settings.fieldSchema || '';
  fieldDelimiter.value = settings.fieldDelimiter || '\\t';
  recordDelimiter.value = settings.recordDelimiter || '\\n';
  includeHeader.checked = settings.includeHeader !== false;
  domainSpecific.checked = true;
  domainInput.value = domain;

  // Show domain section
  domainSection.style.display = 'block';
  domainListSection.style.display = 'block';

  showStatus(`${domain} 설정을 불러왔습니다.`, 'success');
}

/**
 * Delete domain-specific settings
 */
function deleteDomainSettings(domain) {
  if (confirm(`${domain}의 설정을 삭제하시겠습니까?`)) {
    chrome.storage.sync.get(['domainSettings'], (result) => {
      const domainSettings = result.domainSettings || {};
      delete domainSettings[domain];

      chrome.storage.sync.set({ domainSettings }, () => {
        showStatus(`${domain} 설정이 삭제되었습니다.`, 'success');
        displayDomainList(domainSettings);
      });
    });
  }
}

/**
 * Save settings to chrome.storage.sync
 */
async function saveSettings() {
  try {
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
    if (domainSpecific.checked) {
      const domain = domainInput.value.trim();

      if (!domain) {
        showStatus('도메인을 입력해주세요.', 'error');
        return;
      }

      // Validate domain format (basic check)
      if (!isValidDomain(domain)) {
        showStatus('유효한 도메인을 입력해주세요. (예: example.com, www.example.com)', 'error');
        return;
      }

      // Save to domain-specific settings
      chrome.storage.sync.get(['domainSettings'], (result) => {
        const domainSettings = result.domainSettings || {};
        domainSettings[domain] = settings;

        chrome.storage.sync.set({ domainSettings }, () => {
          showStatus(`설정이 저장되었습니다 (도메인: ${domain})`, 'success');
          // Refresh domain list
          displayDomainList(domainSettings);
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
 * Validate domain format
 */
function isValidDomain(domain) {
  // Basic domain validation
  const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/i;
  return domainRegex.test(domain);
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
    domainInput.value = '';

    // Hide domain section
    domainSection.style.display = 'none';
    domainListSection.style.display = 'none';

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
