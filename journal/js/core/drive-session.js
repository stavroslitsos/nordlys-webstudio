// Keep the short-lived Drive grant in the Nordlys tab session only.
// Setup windows opened from the journal share their opener's session.
const key = 'nordlys_drive_grant_v1';
function owner() {
  let host = window.top;
  try {
    const visited = new Set();
    while (!visited.has(host) && host.opener && !host.opener.closed && host.opener !== host &&
      host.opener.location.origin === location.origin &&
      host.opener.location.pathname.startsWith('/journal/')) {
      visited.add(host);
      host = host.opener.top;
    }
    return host.sessionStorage;
  } catch { return window.sessionStorage; }
}
export function forgetDrive(token) {
  if (!token) pending = undefined;
  try {
    for (const store of new Set([owner(), window.sessionStorage])) {
      if (!token || JSON.parse(store.getItem(key) || 'null')?.token === token) store.removeItem(key);
    }
  } catch {}
}
export function driveGrant(client) {
  try {
    const store = owner();
    if (store !== window.sessionStorage) window.sessionStorage.removeItem(key);
    const grant = JSON.parse(store.getItem(key) || 'null');
    if (grant?.client === client && grant.expires > Date.now() && typeof grant.token === 'string') return grant.token;
    store.removeItem(key);
  } catch {}
  return '';
}
let pending;
export function connectDrive(client, request) {
  const token = driveGrant(client);
  if (token) return Promise.resolve(token);
  if (pending?.client === client) return pending.promise;
  const promise = request().then(response => {
    const seconds = Math.min(3600, Number(response.expires_in)) - 60;
    if (seconds > 0 && pending?.promise === promise) {
      try { owner().setItem(key, JSON.stringify({client, token:response.access_token, expires:Date.now()+seconds*1000})); } catch {}
    }
    return response.access_token;
  }).finally(() => { if (pending?.promise === promise) pending = undefined; });
  pending = {client, promise};
  return promise;
}
