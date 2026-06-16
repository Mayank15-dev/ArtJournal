import { NextResponse } from 'next/server';
import { requireProfile } from '@/lib/auth';
import { errorResponse } from '@/lib/http';

/**
 * Returns the authenticated user's profile, creating it on first call.
 * The mobile app hits this after sign-in to bootstrap the profile and confirm
 * the Clerk token verifies end-to-end.
 */
export async function GET() {
  try {
    const profile = await requireProfile();
    return NextResponse.json({
      profile: {
        id: profile.id,
        reminderSettings: profile.reminderSettings,
        createdAt: profile.createdAt.toISOString(),
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
