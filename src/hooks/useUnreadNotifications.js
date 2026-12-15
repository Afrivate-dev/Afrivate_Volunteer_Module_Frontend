import { useEffect, useState } from "react";
import { collectPaged, getAccessToken, notifications } from "../services/api";

export function useUnreadNotifications() {
  const [count, setCount] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) return undefined;
    let cancelled = false;
    const applyCount = (value) => {
      if (cancelled) return;
      setCount(value);
      setUnavailable(false);
    };
    const markUnavailable = () => {
      if (!cancelled) setUnavailable(true);
    };

    notifications
      .unreadCount()
      .then((response) => {
        const parsed = Number(response?.count);
        if (!Number.isFinite(parsed)) throw new Error("missing count");
        applyCount(parsed);
      })
      .catch(() =>
        collectPaged((page) => notifications.list({ page, page_size: 50 }))
          .then((raw) => {
            const unread = raw.filter((item) => item.current_user_read === false).length;
            applyCount(unread);
          })
          .catch(markUnavailable)
      );
    return () => {
      cancelled = true;
    };
  }, []);

  return { count, unavailable };
}
