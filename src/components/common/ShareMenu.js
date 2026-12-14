import React, { useEffect, useId, useRef, useState } from "react";

function shareLinks({ title, text, url }) {
  const message = `${text} ${url}`.trim();
  return [
    {
      id: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(message)}`,
    },
    {
      id: "x",
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      id: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      id: "telegram",
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
    {
      id: "email",
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(title || "AfriVate")}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
    },
  ];
}

function PlatformIcon({ id }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", "aria-hidden": true };
  if (id === "whatsapp") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M20.5 3.5A11 11 0 0 0 2.1 17.2L1 23l6-1.6A11 11 0 0 0 20.5 3.5zM12 20.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.5.9.9-3.4-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.8c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.5-.6.2-.4c0-.1 0-.3-.1-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 3.9 3.4 1.4.6 2 .6 2.6.5.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1 0-.1-.2-.2-.4-.3z" />
      </svg>
    );
  }
  if (id === "x") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M14.7 10.3 22.4 1.5h-1.8l-6.7 7.6L8.4 1.5H1.6l8.1 11.5L1.6 22.5h1.8l7.1-8.1 5.7 8.1h6.8l-8.3-12.2zm-2.5 2.8-.8-1.2-6.5-9.2h2.8l5.3 7.5.8 1.2 6.8 9.7h-2.8l-5.6-8z" />
      </svg>
    );
  }
  if (id === "facebook") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" />
      </svg>
    );
  }
  if (id === "linkedin") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M6.5 9H3.7v11h2.8V9zM5.1 3.3A1.7 1.7 0 1 0 5.1 6.7 1.7 1.7 0 0 0 5.1 3.3zM20.3 13.3c0-3-1.6-4.4-3.7-4.4-1.7 0-2.5.9-2.9 1.6V9H11v11h2.8v-6.1c0-1.6.3-3.1 2.2-3.1s1.9 1.7 1.9 3.2V20H20.3v-6.7z" />
      </svg>
    );
  }
  if (id === "telegram") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M21.5 4.4 3.2 11.5c-1.2.5-1.2 1.1-.2 1.4l4.7 1.5 10.9-6.9c.5-.3 1-.1.6.2l-8.8 8-.3 4.6c.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15.1c.3-1.3-.5-1.9-1.9-1.4z" />
      </svg>
    );
  }
  return (
    <svg {...common} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 6h16v12H4z" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

/**
 * Opens a list of apps. Each link carries the opportunity title and URL
 * so the destination opens with that message already filled in.
 */
export default function ShareMenu({ title, text, url, className = "", onCopied, onCopyFailed }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuId = useId();
  const links = shareLinks({ title, text, url });

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      onCopied?.();
      setOpen(false);
    } catch {
      onCopyFailed?.();
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-600 py-3 rounded-xl text-sm font-semibold hover:border-[#8D4087] hover:text-[#8D4087] transition-colors"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5 15.4 17.5M15.4 6.5 8.6 10.5" />
        </svg>
        Share
      </button>
      {open && (
        <div
          id={menuId}
          role="dialog"
          aria-label="Share this opportunity"
          className="absolute right-0 bottom-full z-30 mb-2 w-56 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl"
        >
          <p className="px-2 py-1.5 text-xs font-bold text-gray-400 uppercase tracking-wider">Share to</p>
          <ul className="space-y-0.5">
            {links.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#651F5F]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 text-[#651F5F]">
                    <PlatformIcon id={item.id} />
                  </span>
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={copyLink}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-semibold text-gray-700 hover:bg-purple-50 hover:text-[#651F5F]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 text-[#651F5F]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="9" y="9" width="11" height="11" rx="2" />
                    <path d="M5 15V5a2 2 0 0 1 2-2h10" />
                  </svg>
                </span>
                Copy link
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
