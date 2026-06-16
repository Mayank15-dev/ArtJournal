import { clerkMiddleware } from '@clerk/nextjs/server';

// Verifies the Clerk session on every request; handlers then call requireUserId().
export default clerkMiddleware();

export const config = {
  matcher: ['/api/(.*)'],
};
