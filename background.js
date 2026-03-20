// Background script for handling extension icon click
chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.create({ url: 'options.html' });
});

// Listen for tab updates to check if domain needs locking
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading' && tab.url) {
    checkAndLockDomain(tabId, tab.url);
  }
});

// Listen for tab activation
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url) {
      checkAndLockDomain(activeInfo.tabId, tab.url);
    }
  });
});

function checkAndLockDomain(tabId, url) {
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    
    // Skip chrome://, chrome-extension://, and other internal URLs
    if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || 
        url.startsWith('about:') || url.startsWith('data:')) {
      return;
    }
    
    // Check if this domain has a password set
    chrome.storage.local.get(['domainPasswords', 'unlockedDomains'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      const unlockedDomains = result.unlockedDomains || {};
      
      // Check if any domain pattern matches
      const shouldLock = Object.keys(domainPasswords).some(protectedDomain => {
        return isDomainMatch(domain, protectedDomain);
      });
      
      if (shouldLock && !unlockedDomains[domain]) {
        // Inject content script to show lock screen
        chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['content.js']
        }).catch(error => {
          console.log('Script injection failed:', error);
        });
      }
    });
  } catch (e) {
    console.log('Invalid URL:', url);
  }
}

// Helper function to match domains with subdomains
function isDomainMatch(currentDomain, protectedDomain) {
  // Exact match
  if (currentDomain === protectedDomain) {
    return true;
  }
  
  // Subdomain match (e.g., www.youtube.com matches youtube.com)
  if (currentDomain.endsWith('.' + protectedDomain)) {
    return true;
  }
  
  return false;
}

// Clear unlocked domains when browser starts (optional)
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.set({ unlockedDomains: {} });
});