import type { MiddlewareHandler } from 'hono';
import { context, reddit } from '@devvit/web/server';

/**
 * True only when the signed-in Reddit user moderates the subreddit the app
 * is running in. Identity comes from the Devvit request context, which the
 * platform sets; nothing in the request body or query is consulted.
 * Any failure answers false, so the caller is refused rather than let in.
 */
export async function isSubredditModerator(): Promise<boolean> {
  try {
    const subredditName = context.subredditName;
    if (!subredditName || !context.userId) return false;

    const username = await reddit.getCurrentUsername();
    if (!username) return false;

    const mods = await reddit
      .getModerators({ subredditName, username })
      .all();
    const wanted = username.toLowerCase();
    return mods.some((m) => m.username.toLowerCase() === wanted);
  } catch (err) {
    console.error('Moderator check failed:', err);
    return false;
  }
}

/** Hono middleware: 403 unless the caller moderates this subreddit. */
export const requireModerator: MiddlewareHandler = async (c, next) => {
  if (!(await isSubredditModerator())) {
    return c.json({ status: 'error', message: 'Moderators only' }, 403);
  }
  await next();
  return;
};
