import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToPageTop, scrollToSectionById } from '../../utils/scroll';

/**
 * Điều phối cuộn trang thống nhất cho React Router:
 * - Có `#hash`: đợi frame render xong rồi cuộn đúng tới section mục tiêu
 *   (hoạt động cả khi đang ở Trang chủ lẫn chuyển từ trang con về `/#section`).
 * - Không có `#hash`: cuộn tức thì về đầu trang khi chuyển route, tránh xung đột với hash.
 */
export function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      let targetId = hash.slice(1);
      try {
        targetId = decodeURIComponent(targetId);
      } catch {
        // N12: Bỏ qua chuỗi phần trăm dị dạng thay vì ném URIError làm sập giao diện
      }
      const frameId = window.requestAnimationFrame(() => {
        scrollToSectionById(targetId);
      });
      return () => window.cancelAnimationFrame(frameId);
    }

    scrollToPageTop();
    return undefined;
  }, [pathname, hash, key]);

  return null;
}
