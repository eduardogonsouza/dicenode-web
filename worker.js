import { isAppRoute } from "./appRoutes.js";
import { sliceFor } from "./mediaRange.js";

const FOREVER = "public, max-age=31536000, immutable";
const MONTH = "public, max-age=2592000";

function keep(response, period) {
  const kept = new Response(response.body, response);
  kept.headers.set("Cache-Control", period);
  return kept;
}

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const path = new URL(request.url).pathname;
    if (response.status === 200 && path.startsWith("/assets/")) return keep(response, FOREVER);
    if (response.status === 200 && /^\/(midia|social)\//.test(path)) {
      const kept = keep(response, MONTH);
      return path.endsWith(".mp4") ? sliceFor(kept, request.headers.get("Range")) : kept;
    }
    if (response.status !== 404 || !isAppRoute(path)) return response;
    return env.ASSETS.fetch(new URL("/app", request.url));
  },
};
