/* التثبيت كـ PWA (يظهر أول مرة فقط) + إشعار وجود تحديث جديد للبرنامج */
(function () {
  const { installBtn, updateBanner, updateNowBtn, updateDismissBtn } = SmartCam.dom;
  const INSTALLED_KEY = 'smart_cam_hazem_2026_installed';

  let deferredPrompt = null;
  let waitingWorker = null;
  let refreshing = false;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function wasInstalled() {
    try {
      return isStandaloneMode() || localStorage.getItem(INSTALLED_KEY) === '1';
    } catch (err) {
      return isStandaloneMode();
    }
  }

  function markInstalled() {
    try {
      localStorage.setItem(INSTALLED_KEY, '1');
    } catch (err) {
      // تجاهل خطأ التخزين المحلي
    }
    if (installBtn) installBtn.style.display = 'none';
  }

  // إخفاء زر التثبيت إذا كان التطبيق مثبتاً بالفعل أو فُتح من الاختصار
  if (wasInstalled() && installBtn) {
    installBtn.style.display = 'none';
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    if (wasInstalled()) return;
    deferredPrompt = e;
    if (installBtn) installBtn.style.display = 'inline-flex';
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (outcome === 'accepted') {
        markInstalled();
      } else {
        installBtn.style.display = 'none';
      }
    });
  }

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    markInstalled();
    SmartCam.showAlert('تم تثبيت التطبيق بنجاح على جهازك.', 'success');
  });

  // إشعار التحديث الجديد عبر Service Worker
  function showUpdateBanner(worker) {
    waitingWorker = worker;
    if (updateBanner) updateBanner.classList.add('show');
  }

  if (updateNowBtn) {
    updateNowBtn.addEventListener('click', () => {
      if (waitingWorker) {
        updateNowBtn.disabled = true;
        updateNowBtn.textContent = 'جاري التحديث...';
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
    });
  }

  if (updateDismissBtn) {
    updateDismissBtn.addEventListener('click', () => {
      if (updateBanner) updateBanner.classList.remove('show');
    });
  }

  // يعمل Service Worker على https:// أو localhost فقط (لا يعمل على file://)
  const isLocalhost =
    location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || isLocalhost)) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          if (reg.waiting && navigator.serviceWorker.controller) {
            showUpdateBanner(reg.waiting);
          }

          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateBanner(newWorker);
              }
            });
          });

          // فحص دوري للتحديثات عند عودة المستخدم للتطبيق
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              reg.update().catch(() => {});
            }
          });
        })
        .catch(() => {
          // تجاهل خطأ التسجيل
        });
    });
  }
})();
