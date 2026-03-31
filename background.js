chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'downloadData') {
    try {
      const formattedData = formatDataForDownload(request.data, request.totalAmount);
      downloadFile(formattedData);
      sendResponse({success: true});
    } catch (error) {
      sendResponse({success: false, error: error.message});
    }
  }
  if (request.action === 'fetchUrl') {
    fetch(request.url, {
      credentials: 'include',
      redirect: 'follow'
    })
      .then(async (res) => {
        const text = await res.text();
        sendResponse({
          success: true,
          ok: res.ok,
          status: res.status,
          finalUrl: res.url,
          text: text
        });
      })
      .catch((err) => {
        sendResponse({
          success: false,
          error: err && err.message ? err.message : String(err)
        });
      });
  }
  return true;
});

function formatDataForDownload(orders, totalAmount) {
  let content = '';
  
  // Format each order
  orders.forEach(order => {
    content += `Order Id: ${order.orderId}\n`;
    content += `Client ID: ${order.clientName}\n`;
    content += `Delivery Last Date: ${order.deliveryDate}\n`;
    content += `Total Amount: ${order.amount}\n`;
    content += `--------------------------------------\n`;
  });
  
  // Add total amount at the end (match requested format)
  content += `\n--------------------------------------\n`;
  content += `Total Delivered Amount: ${Number(totalAmount || 0).toFixed(2)}`;
  
  return content;
}

function downloadFile(content) {
  // Create filename with current date
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD format
  const filename = `delivered_orders_${dateStr}.txt`;

  const url = `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`;
  
  chrome.downloads.download({
    url: url,
    filename: filename,
    saveAs: true
  }, function(downloadId) {
    if (chrome.runtime.lastError) {
      console.error('Download failed:', chrome.runtime.lastError);
    } else {
      console.log('Download started with ID:', downloadId);
    }
  });
}
