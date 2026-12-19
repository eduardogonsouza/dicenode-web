export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const path = new URL(request.url).pathname;
    if (
      response.status !== 404 ||
      /^\/(guias|sistemas)(\/|$)/.test(path) ||
      !request.headers.get("accept")?.includes("text/html")
    )
      return response;
    return env.ASSETS.fetch(new URL("/", request.url));
  },
};
