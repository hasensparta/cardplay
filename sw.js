const CACHE_NAME = 'leitner-flashcards-v2';
const ASSETS = [
  './english_card.html',
  './',
  'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;900&display=swap'
];

// تثبيت الـ Service Worker وحفظ الملفات في الكاش
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// تفعيل الـ Service Worker وحذف الكاش القديم
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// اعتراض الطلبات وتقديم الملفات من الكاش عند انقطاع الإنترنت
self.addEventListener('fetch', (e) => {
  // عدم اعتراض طلبات التحديث أو الـ chrome-extension
  if (e.request.url.startsWith('chrome-extension') || e.request.method !== 'GET') {
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        // تحديث الكاش في الخلفية (Stale-While-Revalidate)
        fetch(e.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, networkResponse);
            });
          }
        }).catch(() => {/* تجاهل الفشل عند انقطاع الشبكة */});
        
        return cachedResponse;
      }

      // إذا لم يكن بالطلب في الكاش، قم بجلبه من الشبكة
      return fetch(e.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // يمكنك إرجاع صفحة خطأ أو السماح بالمرور
      });
    })
  );
});
