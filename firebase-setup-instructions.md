# Firebase Setup Instructions

## Problem: Storage CORS Error

The file upload is failing because Firebase Storage security rules are blocking uploads from localhost.

## Solution Steps:

### 1. Install Firebase CLI (if not installed)

```bash
npm install -g firebase-tools
```

### 2. Login to Firebase

```bash
firebase login
```

### 3. Initialize Firebase in your project

```bash
firebase init
```

- Select "Firestore" and "Storage"
- Choose your existing project: `cafe-qr-d8169`
- Use default settings

### 4. Deploy Storage Rules

```bash
firebase deploy --only storage
```

### 5. Deploy Firestore Rules

```bash
firebase deploy --only firestore
```

## Alternative: Manual Setup via Firebase Console

### Option A: Firebase Console (Easier)

1. Go to: https://console.firebase.google.com/
2. Select your project: `cafe-qr-d8169`
3. Go to **Storage** → **Rules**
4. Replace the rules with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow anyone to upload shop documents (for registration)
    match /shop-documents/{allPaths=**} {
      allow read, write: if true;
    }

    // Default rule for other files
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

5. Click **Publish**

### Option B: Firestore Rules

1. Go to **Firestore Database** → **Rules**
2. Replace with the content from `firestore.rules` file
3. Click **Publish**

## Testing After Setup

1. Restart your React app: `npm start`
2. Try uploading files again at: `http://localhost:3000/register`
3. Files should upload successfully to Firebase Storage

## Security Note

The current rules allow anyone to upload files for testing. In production, you should:

1. Require authentication for uploads
2. Add file size limits
3. Validate file types
4. Add rate limiting
