# Troubleshooting Guide

## ERR_BLOCKED_BY_CLIENT Error

If you're seeing `ERR_BLOCKED_BY_CLIENT` errors in the console, this is typically caused by ad blockers or browser extensions blocking Firebase requests.

### Solutions:

1. **Disable Ad Blocker for this site:**

   - Add your local development URL (e.g., `localhost:3000`) to your ad blocker's whitelist
   - Common ad blockers: uBlock Origin, AdBlock Plus, etc.

2. **Disable Browser Extensions temporarily:**

   - Try opening the app in an incognito/private window
   - This will help identify if extensions are causing the issue

3. **Check Network Settings:**

   - Ensure your firewall isn't blocking Firebase domains
   - Try using a different network if possible

4. **Firebase Domains to Whitelist:**
   - `firestore.googleapis.com`
   - `firebase.googleapis.com`
   - `*.firebaseapp.com`

## Firestore Index Errors

The app has been updated to avoid complex queries that require composite indexes. If you still see index errors:

1. **Click the provided link** in the error message to create the index automatically
2. **Or use simple queries** - the app now sorts data in JavaScript instead of Firestore

## Button Issues Fixed

The following issues have been resolved:

- ✅ Mark Out/Mark In buttons now work properly
- ✅ Edit button functionality restored
- ✅ Delete button working correctly
- ✅ Save/Cancel buttons in edit mode fixed
- ✅ Added proper event handling to prevent conflicts
- ✅ Added loading states and user feedback

## Testing the Fixes

1. Try marking an item as out of stock
2. Try editing an item's price or description
3. Check if the refresh button works
4. Verify that new items appear after adding them

If issues persist, check the browser console for specific error messages.
