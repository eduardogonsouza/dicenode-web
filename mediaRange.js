const RANGE = /^bytes=(\d*)-(\d*)$/;

export async function sliceFor(response, range) {
  const wanted = RANGE.exec(range ?? "");
  if (response.status !== 200 || !wanted || (!wanted[1] && !wanted[2])) return response;
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const start = wanted[1] ? Number(wanted[1]) : Math.max(0, size - Number(wanted[2]));
  const end = wanted[1] && wanted[2] ? Math.min(Number(wanted[2]), size - 1) : size - 1;
  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}
