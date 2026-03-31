chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'extractData') {
    extractSheetData()
      .then((extractedData) => {
        sendResponse({
          success: true,
          data: extractedData.orders,
          totalAmount: extractedData.totalAmount
        });
      })
      .catch((error) => {
        sendResponse({
          success: false,
          error: error && error.message ? error.message : String(error)
        });
      });
  }
  return true; // Keep the message channel open for async response
});

async function extractSheetData() {
  const orders = [];
  let totalAmount = 0;

  const { sheetId, gid } = getSheetIdAndGidFromUrl(location.href);
  if (!sheetId) {
    throw new Error('Could not detect Sheet ID from the URL. Please open a Google Sheet tab.');
  }

  const csvText = await fetchSheetCsv(sheetId, gid);
  const rows = parseCsv(csvText);
  if (!rows.length) {
    throw new Error('No rows found in the exported CSV.');
  }

  const header = rows[0] || [];
  const colMap = buildColumnMap(header);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] || [];

    const clientName = getCell(row, colMap.clientName).trim();
    const orderId = getCell(row, colMap.orderId).trim();
    const statusRaw = getCell(row, colMap.status).trim();
    const deliveryDate = getCell(row, colMap.deliveryLastDate).trim();
    const currentAmountRaw = getCell(row, colMap.currentAmount).trim();

    if (!orderId) continue;

    const status = statusRaw.toLowerCase();
    if (status !== 'completed' && status !== 'delivered') continue;

    const amountNumber = parseFloat(currentAmountRaw.replace(/[^0-9.-]/g, ''));
    if (!isNaN(amountNumber)) {
      totalAmount += amountNumber;
    }

    orders.push({
      orderId: orderId,
      clientName: clientName,
      deliveryDate: deliveryDate,
      amount: currentAmountRaw
    });
  }

  if (orders.length === 0) {
    throw new Error('No completed or delivered orders found');
  }

  return {
    orders: orders,
    totalAmount: totalAmount
  };
}

function getSheetIdAndGidFromUrl(url) {
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const sheetId = match ? match[1] : null;

  const gidMatch = url.match(/[?#&]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';

  return { sheetId, gid };
}

async function fetchSheetCsv(sheetId, gid) {
  const urls = [
    `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${encodeURIComponent(gid)}`,
    `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?gid=${encodeURIComponent(gid)}&tqx=out:csv`,
    `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`
  ];

  let lastErr = null;
  for (const url of urls) {
    try {
      const resp = await fetchViaBackground(url);
      if (!resp.success) {
        lastErr = new Error(resp.error || 'Failed to fetch');
        continue;
      }

      const text = resp.text || '';
      if (!resp.ok) {
        lastErr = new Error(`CSV fetch failed (${resp.status}) at ${resp.finalUrl || url}`);
        continue;
      }

      if (!text.trim()) {
        lastErr = new Error(`CSV fetch returned empty data at ${resp.finalUrl || url}`);
        continue;
      }

      if (text.toLowerCase().includes('<html')) {
        lastErr = new Error(`CSV fetch returned HTML instead of CSV at ${resp.finalUrl || url}. Make sure you are logged in and have access.`);
        continue;
      }

      return text;
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }

  throw lastErr || new Error('Failed to fetch CSV from Google Sheets');
}

function fetchViaBackground(url) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'fetchUrl', url }, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response || { success: false, error: 'No response from background' });
    });
  });
}

function parseCsv(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = i + 1 < csvText.length ? csvText[i + 1] : '';

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
        continue;
      }
      if (ch === '"') {
        inQuotes = false;
        continue;
      }
      field += ch;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      continue;
    }

    if (ch === ',') {
      row.push(field);
      field = '';
      continue;
    }

    if (ch === '\n') {
      row.push(field);
      field = '';
      if (!(row.length === 1 && row[0] === '')) {
        rows.push(row);
      }
      row = [];
      continue;
    }

    if (ch === '\r') {
      continue;
    }

    field += ch;
  }

  row.push(field);
  if (!(row.length === 1 && row[0] === '')) {
    rows.push(row);
  }

  while (rows.length && rows[rows.length - 1].every((c) => !String(c || '').trim())) {
    rows.pop();
  }

  return rows;
}

function buildColumnMap(headerRow) {
  const normalized = (headerRow || []).map((h) => String(h || '').trim().toLowerCase());
  const find = (candidates) => {
    for (const c of candidates) {
      const idx = normalized.indexOf(c);
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const clientName = find(['client name', 'client id']) >= 0 ? find(['client name', 'client id']) : 0;
  const orderId = find(['order id', 'orderid']) >= 0 ? find(['order id', 'orderid']) : 1;
  const status = find(['status']) >= 0 ? find(['status']) : 6;
  const deliveryLastDate = find(['delivery last date', 'delivery date']) >= 0 ? find(['delivery last date', 'delivery date']) : 10;
  const currentAmount = find(['current$', 'current', 'total amount', 'amount']) >= 0
    ? find(['current$', 'current', 'total amount', 'amount'])
    : 12;

  return {
    clientName,
    orderId,
    status,
    deliveryLastDate,
    currentAmount
  };
}

function getCell(row, idx) {
  if (!row || idx == null || idx < 0) return '';
  return row[idx] == null ? '' : String(row[idx]);
}
