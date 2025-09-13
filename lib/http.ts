export function json(data: any, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function badRequest(message: string, info?: any) {
  return json({ error: message, info }, { status: 400 });
}

export function notFound(message = 'Not found') {
  return json({ error: message }, { status: 404 });
}
