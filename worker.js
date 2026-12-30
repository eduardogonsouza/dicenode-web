import { isAppRoute } from "./appRoutes.js";

function keepForever(response) {
  const kept = new Response(response.body, response);
  kept.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return kept;
}

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const path = new URL(request.url).pathname;
    if (response.status === 200 && path.startsWith("/assets/")) return keepForever(response);
    if (response.status !== 404 || !isAppRoute(path)) return response;
    return env.ASSETS.fetch(new URL("/app", request.url));
  },
};
