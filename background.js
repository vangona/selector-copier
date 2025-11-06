// Background service worker for Selector Copier
// Handles keyboard shortcuts and coordinates between tabs

/**
 * Extract domain from URL safely
 */
function extractDomain(url) {
  try {
    const urlObj = new URL(url);

    // Only allow http and https protocols
    if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
      return null;
    }

    return urlObj.hostname;
  } catch (error) {
    console.error('Error extracting domain from URL:', url, error);
    return null;
  }
}

/**
 * Listen for keyboard command
 */
chrome.commands.onCommand.addListener((command) => {
  if (command === 'copy-by-selector') {
    executeCopyBySelector();
  }
});

/**
 * Execute copy-by-selector command
 */
async function executeCopyBySelector() {
  try {
    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.id) {
      console.error('No active tab found');
      return;
    }

    // Get current domain (with error handling)
    const domain = extractDomain(tab.url);

    // Check if this is a special page where extensions can't run
    if (!domain) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          alert('이 페이지에서는 확장 프로그램을 사용할 수 없습니다.\\n\\n일반 웹페이지(http:// 또는 https://)에서 시도해주세요.');
        }
      }).catch(() => {
        // If script injection fails, just log the error
        console.error('Cannot execute on this page (special URL)');
      });
      return;
    }

    // Load settings
    const settings = await loadSettings(domain);

    if (!settings.containerSelector || !settings.fieldSchema) {
      // Show alert if settings not configured
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          alert('설정을 먼저 구성해주세요.\\n\\n확장 프로그램 옵션 페이지에서 컨테이너 선택자와 필드 스키마를 설정하세요.');
        }
      });
      return;
    }

    // Send extraction request to content script
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'extractBySchema',
      settings: settings
    });

    if (response.success) {
      // Copy to clipboard
      await copyToClipboard(tab.id, response.data);

      // Show toast notification
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (count) => {
          // Create toast notification
          const existingToast = document.getElementById('selector-copier-toast');
          if (existingToast) {
            existingToast.remove();
          }

          const toast = document.createElement('div');
          toast.id = 'selector-copier-toast';
          toast.textContent = `${count}개 항목 복사됨`;
          toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background-color: #4caf50;
            color: white;
            padding: 16px 24px;
            border-radius: 4px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
            z-index: 2147483647;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
            font-size: 14px;
            font-weight: 500;
          `;

          document.body.appendChild(toast);

          setTimeout(() => {
            toast.style.transition = 'opacity 0.3s';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
          }, 3000);
        },
        args: [response.count]
      });
    } else {
      // Show error
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (error) => {
          alert(`오류: ${error}`);
        },
        args: [response.error]
      });
    }
  } catch (error) {
    console.error('Error executing copy-by-selector:', error);
  }
}

/**
 * Load settings from storage
 */
async function loadSettings(domain) {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['settings', 'domainSettings'], (result) => {
      const globalSettings = result.settings || {};
      const domainSettings = result.domainSettings || {};

      // Check if domain-specific settings exist
      if (domain && domainSettings[domain]) {
        resolve(domainSettings[domain]);
      } else {
        resolve(globalSettings);
      }
    });
  });
}

/**
 * Copy text to clipboard using content script
 */
async function copyToClipboard(tabId, text) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: (textToCopy) => {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      },
      args: [text]
    });
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    throw error;
  }
}

/**
 * Listen for messages from content script or popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'copyToClipboard') {
    copyToClipboard(sender.tab.id, request.text)
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }
});
