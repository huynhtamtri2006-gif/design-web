/**
 * Tiện ích cuộn trang tôn trọng tùy chọn `prefers-reduced-motion` của người dùng.
 */

export function getPreferredScrollBehavior(): ScrollBehavior {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'auto';
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export function scrollToSectionById(sectionId: string): boolean {
  if (typeof document === 'undefined' || !sectionId) return false;
  const target = document.getElementById(sectionId);
  if (!target) return false;

  target.scrollIntoView({
    behavior: getPreferredScrollBehavior(),
    block: 'start',
  });
  return true;
}

export function scrollToPageTop(): void {
  if (typeof window === 'undefined') return;
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: 'auto',
  });
}
