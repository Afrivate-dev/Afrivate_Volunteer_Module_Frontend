import { useEffect, useState } from "react";
import { collectPaged, getAccessToken, notifications } from "../services/api";

export function useUnreadNotifications() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!getAccessToken()) return undefined;
    let cancelled = false;
    notifications
      .unreadCount()
      .then((response) => {
        if (!cancelled) setCount(Number(response?.count) || 0);
      })
      .catch(() =>
        collectPaged((page) => notifications.list({ page, page_size: 50 }))
          .then((raw) => {
            const unread = raw.filter((item) => item.current_user_read === false).length;
            if (!cancelled) setCount(unread);
          })
          .catch(() => {
            if (!cancelled) setCount(0);
          })
      );
    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}
