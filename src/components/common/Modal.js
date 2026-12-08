import React, { useState, useEffect } from "react";

const Modal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  type = "confirm",
  requireTypedConfirm = "",
}) => {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (isOpen) setTyped("");
  }, [isOpen]);

  if (!isOpen) return null;

  const needsTyped = Boolean(requireTypedConfirm);
  const canConfirm = !needsTyped || typed.trim() === requireTypedConfirm;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose}></div>
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 z-10">
        <div className="p-6">
          <h3 className="text-xl font-bold text-black mb-4">{title}</h3>
          <p className="text-gray-700 mb-4">{message}</p>
          {needsTyped ? (
            <div className="mb-6">
              <label className="block text-xs text-gray-500 mb-1.5">
                Type <span className="font-bold text-gray-800">{requireTypedConfirm}</span> to confirm
              </label>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#8D4087]"
                autoComplete="off"
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-3">
            {(type === "confirm" || type === "danger") ? (
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
              >
                {cancelText}
              </button>
            ) : null}
            <button
              disabled={!canConfirm}
              onClick={() => {
                if (!canConfirm) return;
                if (onConfirm) onConfirm();
                onClose();
              }}
              className={`px-4 py-2 rounded-lg text-white font-medium transition-colors disabled:opacity-40 ${
                type === "danger"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-[#8D4087] hover:bg-[#5A0091]"
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Modal;
