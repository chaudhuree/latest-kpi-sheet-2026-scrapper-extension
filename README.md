# Google Sheet Data Extractor Chrome Extension

This Chrome extension extracts completed and delivered orders from Google Sheets and downloads them as a formatted text file.

## Features

- Extracts data from Google Sheets based on status column
- Filters rows where Status (Column G) is "Completed" or "Delivered"
- Formats data according to specified requirements
- Calculates total delivered amount
- Downloads formatted text file automatically

## Column Mapping

- **Column A**: Client Name
- **Column B**: Order Id
- **Column C**: Profile Name
- **Column G**: Status (filtered for "Completed" or "Delivered")
- **Column K**: Delivery Last Date
- **Column M**: Current$ (Total Amount)

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked"
4. Select the folder containing these extension files

## Usage

1. Open your Google Sheet with the order data
2. Click the extension icon in Chrome toolbar
3. Click "Extract Data" button
4. The extension will scan the sheet and download a formatted text file

## Output Format

```
Order Id: FO21B406A5786
Client ID: pillypro
Delivery Last Date: 24 December 2025
Total Amount: 2016
--------------------------------------
Order Id: FO72ED9DF6AC7
Client ID: serviciosremans
Delivery Last Date: 16 December 2025
Total Amount: 100

--------------------------------------
Total Delivered Amount: 12815.20
```

## Files

- `manifest.json` - Extension configuration
- `popup.html` - Extension popup interface
- `popup.js` - Popup logic
- `popup.css` - Popup styling
- `content.js` - Script to extract data from Google Sheets
- `background.js` - Script to handle file downloads

## Permissions

- `activeTab` - Access the currently active tab
- `downloads` - Download the generated text file
- `*://docs.google.com/spreadsheets/*` - Run content script on Google Sheets

## Troubleshooting

- Make sure you're on a Google Sheet URL (`docs.google.com/spreadsheets`)
- Ensure the sheet is fully loaded before clicking extract
- Check that your columns match the specified mapping
- Verify that status values exactly match "Completed" or "Delivered"
