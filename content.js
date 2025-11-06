// Content script for Selector Copier
// Handles element inspection, data extraction, and UI feedback

// Inspector mode state
let inspectorMode = false;
let hoveredElement = null;
let selectedElements = [];

// Highlight overlay elements
let highlightOverlay = null;
let selectionOverlays = [];

/**
 * Initialize content script
 */
function init() {
  createHighlightOverlay();
  setupMessageListener();
}

/**
 * Create highlight overlay for inspector mode
 */
function createHighlightOverlay() {
  highlightOverlay = document.createElement('div');
  highlightOverlay.id = 'selector-copier-highlight';
  highlightOverlay.style.cssText = `
    position: absolute;
    pointer-events: none;
    border: 2px solid #4285f4;
    background-color: rgba(66, 133, 244, 0.1);
    z-index: 2147483647;
    display: none;
  `;
  document.body.appendChild(highlightOverlay);
}

/**
 * Setup message listener from popup/background
 */
function setupMessageListener() {
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    try {
      if (request.action === 'toggleInspector') {
        toggleInspectorMode();
        sendResponse({ success: true });
      } else if (request.action === 'extractData') {
        const result = extractData(request.selector, request.options);
        sendResponse(result);
      } else if (request.action === 'extractBySchema') {
        const result = extractBySchema(request.settings);
        sendResponse(result);
      }
    } catch (error) {
      console.error('Content script error:', error);
      sendResponse({ success: false, error: error.message });
    }
    return true; // Keep message channel open for async response
  });
}

/**
 * Toggle inspector mode
 */
function toggleInspectorMode() {
  inspectorMode = !inspectorMode;

  if (inspectorMode) {
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('click', handleClick, true);
    document.body.style.cursor = 'crosshair';
  } else {
    document.removeEventListener('mouseover', handleMouseOver);
    document.removeEventListener('mouseout', handleMouseOut);
    document.removeEventListener('click', handleClick, true);
    document.body.style.cursor = '';
    highlightOverlay.style.display = 'none';
  }
}

/**
 * Handle mouse over element
 */
function handleMouseOver(e) {
  if (!inspectorMode) return;

  hoveredElement = e.target;
  const rect = hoveredElement.getBoundingClientRect();

  highlightOverlay.style.top = `${rect.top + window.scrollY}px`;
  highlightOverlay.style.left = `${rect.left + window.scrollX}px`;
  highlightOverlay.style.width = `${rect.width}px`;
  highlightOverlay.style.height = `${rect.height}px`;
  highlightOverlay.style.display = 'block';
}

/**
 * Handle mouse out of element
 */
function handleMouseOut(e) {
  if (!inspectorMode) return;
  hoveredElement = null;
}

/**
 * Handle element click in inspector mode
 */
function handleClick(e) {
  if (!inspectorMode) return;

  e.preventDefault();
  e.stopPropagation();

  const element = e.target;
  const selector = generateSelector(element);

  // Send selector back to popup
  chrome.runtime.sendMessage({
    action: 'selectorSelected',
    selector: selector
  });

  // Disable inspector mode
  toggleInspectorMode();
}

/**
 * Generate CSS selector for element
 */
function generateSelector(element) {
  if (element.id) {
    return `#${element.id}`;
  }

  if (element.className) {
    const classes = element.className.split(/\s+/).filter(c => c).join('.');
    if (classes) {
      return `${element.tagName.toLowerCase()}.${classes}`;
    }
  }

  // Fallback to tag name
  return element.tagName.toLowerCase();
}

/**
 * Extract data from page using selector and options
 */
function extractData(selector, options = {}) {
  try {
    const elements = document.querySelectorAll(selector);

    if (elements.length === 0) {
      return { success: false, error: '선택자와 일치하는 요소가 없습니다.' };
    }

    const data = [];
    const dataType = options.dataType || 'text';
    const attribute = options.attribute || 'href';

    elements.forEach((element) => {
      let value = '';

      if (dataType === 'text') {
        value = element.innerText || '';
      } else if (dataType === 'html') {
        value = element.outerHTML || '';
      } else if (dataType === 'attribute') {
        value = element.getAttribute(attribute) || '';
      }

      // Replace newlines and tabs with spaces
      value = value.replace(/[\n\r\t]+/g, ' ').trim();

      data.push(value);
    });

    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Extract data by schema (for hotkey command)
 */
function extractBySchema(settings) {
  try {
    const {
      containerSelector,
      fieldSchema,
      fieldDelimiter = '\t',
      recordDelimiter = '\n',
      includeHeader = true
    } = settings;

    // Validate inputs
    if (!containerSelector || !fieldSchema) {
      return { success: false, error: '컨테이너 선택자와 필드 스키마를 설정해주세요.' };
    }

    // Parse field schema
    const fields = parseFieldSchema(fieldSchema);
    if (fields.length === 0) {
      return { success: false, error: '유효한 필드 스키마가 없습니다.' };
    }

    // Find container elements
    const containers = document.querySelectorAll(containerSelector);
    if (containers.length === 0) {
      return { success: false, error: '컨테이너 선택자와 일치하는 요소가 없습니다.' };
    }

    // Convert escape sequences
    const realFieldDelim = unescapeString(fieldDelimiter);
    const realRecordDelim = unescapeString(recordDelimiter);

    // Build output
    let output = '';

    // Add header if enabled
    if (includeHeader) {
      const headerLabels = fields.map(f => f.label);
      output += headerLabels.join(realFieldDelim) + realRecordDelim;
    }

    // Extract data from each container
    containers.forEach((container) => {
      const rowData = [];

      fields.forEach((field) => {
        const value = extractFieldValue(container, field);
        rowData.push(value);
      });

      output += rowData.join(realFieldDelim) + realRecordDelim;
    });

    return { success: true, data: output, count: containers.length };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Parse field schema string
 * Format: label=selector|mode
 */
function parseFieldSchema(schemaText) {
  const fields = [];
  const lines = schemaText.split('\n').filter(line => line.trim());

  lines.forEach((line) => {
    try {
      const [labelPart, rest] = line.split('=');
      if (!rest) return;

      const [selector, mode] = rest.split('|');
      if (!selector || !mode) return;

      fields.push({
        label: labelPart.trim(),
        selector: selector.trim(),
        mode: mode.trim()
      });
    } catch (error) {
      console.error('Error parsing schema line:', line, error);
    }
  });

  return fields;
}

/**
 * Extract field value from container element
 */
function extractFieldValue(container, field) {
  try {
    const element = container.querySelector(field.selector);
    if (!element) return '';

    let value = '';

    if (field.mode === 'text') {
      value = element.innerText || '';
    } else if (field.mode === 'html') {
      value = element.outerHTML || '';
    } else if (field.mode.startsWith('attr:')) {
      const attrName = field.mode.substring(5);
      value = element.getAttribute(attrName) || '';
    }

    // Replace newlines and tabs with spaces
    value = value.replace(/[\n\r\t]+/g, ' ').trim();

    return value;
  } catch (error) {
    console.error('Error extracting field:', field, error);
    return '';
  }
}

/**
 * Convert escape sequences to actual characters
 */
function unescapeString(str) {
  return str
    .replace(/\\t/g, '\t')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\\\/g, '\\');
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
  // Remove existing toast if any
  const existingToast = document.getElementById('selector-copier-toast');
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement('div');
  toast.id = 'selector-copier-toast';
  toast.textContent = message;

  const bgColor = type === 'success' ? '#4caf50' : '#f44336';

  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background-color: ${bgColor};
    color: white;
    padding: 16px 24px;
    border-radius: 4px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
    z-index: 2147483647;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    font-size: 14px;
    font-weight: 500;
    animation: slideIn 0.3s ease-out;
  `;

  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(toast);

  // Auto-remove after 3 seconds
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Initialize on load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
