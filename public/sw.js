// 6.11 Service worker de QuizAI: permite instalar la app, muestra una página sin conexión y
// recibe los avisos push (los mismos de la campana) aunque la app no esté abierta.
// No guarda la app en caché: los archivos cambian con cada versión y QuizAI necesita el servidor.

const CACHE = 'quizai-v1';
const SIN_CONEXION = '/sin-conexion.html';
const PRECARGA = [SIN_CONEXION, '/favicon.svg'];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECARGA)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

// Solo las páginas: si no hay red, la página sin conexión (lo demás va directo a la red)
self.addEventListener('fetch', (evento) => {
  if (evento.request.mode !== 'navigate') return;
  evento.respondWith(fetch(evento.request).catch(() => caches.match(SIN_CONEXION)));
});

self.addEventListener('push', (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = { titulo: evento.data ? evento.data.text() : '' };
  }
  const titulo = datos.titulo || 'QuizAI';
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: datos.cuerpo || '',
    icon: '/iconos/icono-192.png',
    badge: '/iconos/insignia-96.png',
    tag: datos.etiqueta || 'quizai',
    lang: 'es',
    data: { enlace: datos.enlace || '/app' },
  }));
});

// Al tocar el aviso: se abre (o se enfoca) QuizAI en la pantalla del aviso. Solo enlaces del mismo sitio.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  let destino = new URL('/app', self.location.origin);
  try {
    const enlace = new URL(evento.notification.data?.enlace || '/app', self.location.origin);
    if (enlace.origin === self.location.origin) destino = enlace;
  } catch { /* enlace inválido: al inicio */ }

  evento.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find((v) => new URL(v.url).origin === self.location.origin);
    if (abierta) {
      await abierta.focus();
      if ('navigate' in abierta) return abierta.navigate(destino.href).catch(() => self.clients.openWindow(destino.href));
      return undefined;
    }
    return self.clients.openWindow(destino.href);
  })());
});
