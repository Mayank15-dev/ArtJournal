// crypto.ts reads ENTRY_ENCRYPTION_KEY at module load, so it must exist before
// any test imports the data layer.
process.env.ENTRY_ENCRYPTION_KEY ??= 'test-only-encryption-key-not-for-production-use';
