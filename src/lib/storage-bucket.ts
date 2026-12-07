// Resolves the Firebase Storage bucket name from the available environment
// configuration. Shared by server modules that read from or write to Storage.
export function getStorageBucketName(): string | undefined {
  for (const raw of [process.env.FIREBASE_WEBAPP_CONFIG, process.env.FIREBASE_CONFIG]) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed.storageBucket) return parsed.storageBucket;
    } catch {
      // Malformed config — try the next source
    }
  }
  return process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
}
