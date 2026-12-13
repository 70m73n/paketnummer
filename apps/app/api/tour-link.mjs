import { handleTourLink, redisStore } from '../server/tour-link.js';

export default {
  async fetch(request) {
    const { VERCEL_ENV, PAKETNUMMER_REDIS_URL, PAKETNUMMER_REDIS_TOKEN } = process.env;
    if (VERCEL_ENV !== 'preview' || !PAKETNUMMER_REDIS_URL || !PAKETNUMMER_REDIS_TOKEN) {
      return handleTourLink(request, null);
    }
    try {
      return await handleTourLink(request, redisStore(PAKETNUMMER_REDIS_URL, PAKETNUMMER_REDIS_TOKEN));
    } catch {
      return handleTourLink(request, null);
    }
  },
};
