// Popup logic for Selector Copier

// DOM elements
const selectorInput = document.getElementById('selector');
const dataTypeSelect = document.getElementById('dataType');
const attributeSection = document.getElementById('attributeSection');
const attributeInput = document.getElementById('attribute');
const outputFormatSelect = document.getElementById('outputFormat');
const extractBtn = document.getElementById('extractBtn');
const inspectorBtn = document.getElementById('inspectorBtn');
const settingsBtn = document.getElementById('settingsBtn');
const preview = document.getElementById('preview');
const countLabel = document.getElementById('countLabel');
const openOptions = document.getElementById('openOptions');

// State
let inspectorActive = false;
let currentTabId = null;

// Initialize
init();

function init() {
  setupEventListeners();
  getCurrentTab();
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  dataTypeSelect.addEventListener('change', handleDataTypeChange);
  extractBtn.addEventListener('click', handleExtract);
  inspectorBtn.addEventListener('click', handleInspector);
  settingsBtn.addEventListener('click', openOptionsPage);
  openOptions.addEventListener('click', (e) => {
    e.preventDefault();
    openOptionsPage();
  });

  // Listen for selector selection from content script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'selectorSelected') {
      selectorInput.value = request.selector;
      inspectorActive = false;
      inspectorBtn.textContent = '🎯';
      inspectorBtn.classList.remove('active');
    }
  });
}

/**
 * Get current tab
 */
async function getCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTabId = tab?.id;

    // Check if tab is valid
    if (!currentTabId) {
      showPreview('활성 탭을 찾을 수 없습니다.', 'error');
    }
  } catch (error) {
    console.error('Error getting current tab:', error);
    showPreview('탭 정보를 가져올 수 없습니다.', 'error');
  }
}

/**
 * Handle data type change
 */
function handleDataTypeChange() {
  if (dataTypeSelect.value === 'attribute') {
    attributeSection.style.display = 'block';
  } else {
    attributeSection.style.display = 'none';
  }
}

/**
 * Handle extract button click
 */
async function handleExtract() {
  try {
    const selector = selectorInput.value.trim();

    if (!selector) {
      showPreview('CSS 선택자를 입력해주세요.', 'error');
      return;
    }

    // Show loading state
    extractBtn.disabled = true;
    extractBtn.textContent = '추출 중...';
    showPreview('데이터를 추출하는 중...', 'info');

    // Extract data from content script
    const options = {
      dataType: dataTypeSelect.value,
      attribute: attributeInput.value || 'href'
    };

    const response = await chrome.tabs.sendMessage(currentTabId, {
      action: 'extractData',
      selector: selector,
      options: options
    });

    if (!response.success) {
      showPreview(`오류: ${response.error}`, 'error');
      return;
    }

    // Format data
    const formattedData = formatData(response.data, outputFormatSelect.value);

    // Copy to clipboard
    await copyToClipboard(formattedData);

    // Show preview
    showPreview(formattedData, 'success');
    countLabel.textContent = `${response.data.length}개 항목`;

  } catch (error) {
    console.error('Extract error:', error);
    showPreview(`오류: ${error.message}`, 'error');
  } finally {
    extractBtn.disabled = false;
    extractBtn.textContent = '추출 & 복사';
  }
}

/**
 * Handle inspector button click
 */
async function handleInspector() {
  try {
    inspectorActive = !inspectorActive;

    if (inspectorActive) {
      inspectorBtn.textContent = '✖️';
      inspectorBtn.classList.add('active');
      showPreview('페이지에서 요소를 클릭하세요...', 'info');
    } else {
      inspectorBtn.textContent = '🎯';
      inspectorBtn.classList.remove('active');
    }

    // Toggle inspector mode in content script
    await chrome.tabs.sendMessage(currentTabId, {
      action: 'toggleInspector'
    });
  } catch (error) {
    console.error('Inspector error:', error);
    showPreview(`오류: ${error.message}`, 'error');
  }
}

/**
 * Format data based on output format
 */
function formatData(data, format) {
  switch (format) {
    case 'plain':
      return data.join('\n');

    case 'tab':
      return data.join('\t');

    case 'json':
      return JSON.stringify(data, null, 2);

    case 'csv':
      return data.map(item => {
        // Escape quotes and wrap in quotes if contains comma/quote/newline
        if (item.includes(',') || item.includes('"') || item.includes('\n')) {
          return `"${item.replace(/"/g, '""')}"`;
        }
        return item;
      }).join(',');

    default:
      return data.join('\n');
  }
}

/**
 * Copy text to clipboard
 */
async function copyToClipboard(text) {
  try {
    // Use modern Clipboard API if available
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  } catch (error) {
    console.error('Clipboard error:', error);
    throw error;
  }
}

/**
 * Show preview with styling
 */
function showPreview(text, type = 'success') {
  preview.textContent = text;
  preview.className = `preview ${type}`;

  if (type === 'error' || type === 'info') {
    countLabel.textContent = '';
  }
}

/**
 * Open options page
 */
function openOptionsPage() {
  chrome.runtime.openOptionsPage();
}
