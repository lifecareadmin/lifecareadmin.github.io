// Talks to the Apps Script backend. Also handles phone ID and GPS.

async function api(action, data = {}) {
  const token = localStorage.getItem('lm_token') || '';
  let res;
  try {
    // no Content-Type header on purpose: keeps it a "simple" request (no CORS preflight)
    res = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ action, token, data }) });
  } catch (e) {
    throw new Error(tServer('No internet connection or server not reachable.'));
  }
  const j = await res.json();
  if (!j.ok) {
    if (j.error === 'SESSION_EXPIRED') {
      localStorage.removeItem('lm_token');
      setTimeout(() => location.reload(), 1200);
      throw new Error(tServer('Your login expired. Please log in again.'));
    }
    throw new Error(tServer(j.error || 'Something went wrong.'));
  }
  return j.data;
}

/** A random ID saved in this phone's browser. Used to lock an account to one phone. */
function getDeviceId() {
  let id = localStorage.getItem('lm_device');
  if (!id) {
    id = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    localStorage.setItem('lm_device', id);
  }
  return id;
}

function deviceInfo() {
  return `${navigator.userAgent} | ${screen.width}x${screen.height}`;
}

function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error(tServer('This browser cannot read location.')));
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      e => reject(new Error(tServer({
        1: 'Location permission denied. Allow location for this site in your browser settings.',
        2: 'Location not available. Turn on GPS / Location on your phone.',
        3: 'Location timed out. Go near a window or outside and try again.'
      }[e.code] || e.message))),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  });
}
