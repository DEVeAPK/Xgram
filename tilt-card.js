(function () {
  // Добавляем стили для 3D-пространства и светового блика
  const style = document.createElement('style');
  style.textContent = `
    .xg-tilt-parent {
      perspective: 1100px;
    }
    .xg-tilt-card {
      transform-style: preserve-3d;
      will-change: transform;
      position: relative;
      overflow: hidden;
      touch-action: pan-y; /* Чтобы страница нормально скроллилась, но карта реагировала */
    }
    .xg-tilt-glare {
      position: absolute;
      inset: 0;
      pointer-events: none;
      border-radius: inherit;
      opacity: 0;
      transition: opacity 0.3s ease;
      z-index: 10;
    }
  `;
  document.head.appendChild(style);

  function initCardTilt(card) {
    if (!card || card.dataset.tiltAttached) return;
    card.dataset.tiltAttached = 'true';

    // Задаем перспективу родительскому контейнеру
    if (card.parentElement) {
      card.parentElement.classList.add('xg-tilt-parent');
    }
    card.classList.add('xg-tilt-card');

    // Создаем слой для светового блика
    const glare = document.createElement('div');
    glare.className = 'xg-tilt-glare';
    card.appendChild(glare);

    const maxTilt = 12; // Максимальный угол наклона (в градусах)
    const ease = 0.08;  // Плавность инерции

    let targetX = 0, targetY = 0;
    let currentX = 0, currentY = 0;

    function updateTilt(clientX, clientY) {
      const rect = card.getBoundingClientRect();
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const y = Math.max(0, Math.min(clientY - rect.top, rect.height));

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      targetX = ((y - centerY) / centerY) * -maxTilt;
      targetY = ((x - centerX) / centerX) * maxTilt;

      const percentX = (x / rect.width) * 100;
      const percentY = (y / rect.height) * 100;
      glare.style.opacity = '1';
      glare.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(255, 255, 255, 0.25), transparent 65%)`;
    }

    function resetTilt() {
      targetX = 0;
      targetY = 0;
      glare.style.opacity = '0';
    }

    // События мыши (ПК)
    card.addEventListener('mousemove', (e) => updateTilt(e.clientX, e.clientY));
    card.addEventListener('mouseleave', resetTilt);

    // События касания (Смартфоны)
    card.addEventListener('touchstart', (e) => {
      if (e.touches[0]) updateTilt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    card.addEventListener('touchmove', (e) => {
      if (e.touches[0]) updateTilt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    card.addEventListener('touchend', resetTilt);

    // Гироскоп на телефоне
    window.addEventListener('deviceorientation', (e) => {
      if (e.beta === null || e.gamma === null) return;
      const tiltY = Math.max(-30, Math.min(30, e.gamma));
      const tiltX = Math.max(-30, Math.min(30, e.beta - 45));

      targetY = (tiltY / 30) * maxTilt;
      targetX = (tiltX / 30) * -maxTilt;

      const percentX = 50 + (tiltY / 30) * 40;
      const percentY = 50 + (tiltX / 30) * 40;
      glare.style.opacity = '0.8';
      glare.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(255, 255, 255, 0.2), transparent 65%)`;
    });

    // Цикл плавной анимации
    function animate() {
      // Останавливаем расчет, если карточка удалена из DOM
      if (!document.body.contains(card)) return;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      card.style.transform = `rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;
      requestAnimationFrame(animate);
    }
    animate();
  }

  // Автоматически отслеживаем появление карточки на экране (так как это SPA-приложение)
  function findAndAttach() {
    const elements = document.querySelectorAll('div');
    for (const el of elements) {
      // Ищем блок, содержащий заголовок XGRAM STARS
      if (
        el.textContent.includes('XGRAM STARS') &&
        el.offsetHeight > 100 &&
        el.offsetHeight < 260 &&
        el.offsetWidth > 250 &&
        el.offsetWidth < 700
      ) {
        // Берем самый внешний контейнер самой карточки (с градиентом)
        const bg = getComputedStyle(el).backgroundImage;
        if (bg && bg.includes('gradient')) {
          initCardTilt(el);
          break;
        }
      }
    }
  }

  // Наблюдатель за изменениями на странице (сработает сразу после входа и перехода в Профиль)
  const observer = new MutationObserver(() => findAndAttach());
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('DOMContentLoaded', findAndAttach);
})();
