document.addEventListener('DOMContentLoaded', function() {
  const extractBtn = document.getElementById('extractBtn');
  const status = document.getElementById('status');

  extractBtn.addEventListener('click', function() {
    status.textContent = 'Extracting data...';
    status.className = 'status loading';
    extractBtn.disabled = true;

    // Get the active tab
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      const activeTab = tabs[0];
      
      // Check if we're on a Google Sheet
      if (activeTab.url && activeTab.url.includes('docs.google.com/spreadsheets')) {
        // Send message to content script
        chrome.tabs.sendMessage(activeTab.id, {action: 'extractData'}, function(response) {
          extractBtn.disabled = false;
          
          if (chrome.runtime.lastError) {
            status.textContent = 'Error: ' + chrome.runtime.lastError.message;
            status.className = 'status error';
            return;
          }

          if (response && response.success) {
            status.textContent = `Found ${response.data.length} delivered orders`;
            status.className = 'status success';
            
            // Send data to background script for download
            chrome.runtime.sendMessage({
              action: 'downloadData',
              data: response.data,
              totalAmount: response.totalAmount
            });
          } else {
            status.textContent = response ? response.error : 'Unknown error occurred';
            status.className = 'status error';
          }
        });
      } else {
        status.textContent = 'Please open a Google Sheet first';
        status.className = 'status error';
        extractBtn.disabled = false;
      }
    });
  });
});
