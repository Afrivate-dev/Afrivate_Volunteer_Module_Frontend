import React, { useEffect, useRef, useState } from "react";
import { clampPhotoOffset } from "../../utils/profilePhoto";

const VIEWPORT = 280;
const OUTPUT = 512;

export default function ProfilePhotoCropper({ file, onCancel, onConfirm }) {
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  const [src, setSrc] = useState("");
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError("");
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const cover = natural.w && natural.h ? Math.max(VIEWPORT / natural.w, VIEWPORT / natural.h) : 1;
  const scale = cover * zoom;
  const drawW = natural.w * scale;
  const drawH = natural.h * scale;

  const moveBy = (dx, dy) => {
    setOffset((prev) => ({
      x: clampPhotoOffset(prev.x + dx, drawW, VIEWPORT),
      y: clampPhotoOffset(prev.y + dy, drawH, VIEWPORT),
    }));
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current = { x: e.clientX, y: e.clientY };
    moveBy(dx, dy);
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const handleZoom = (value) => {
    const next = Number(value);
    setZoom(next);
    const nextScale = cover * next;
    setOffset((prev) => ({
      x: clampPhotoOffset(prev.x, natural.w * nextScale, VIEWPORT),
      y: clampPhotoOffset(prev.y, natural.h * nextScale, VIEWPORT),
    }));
  };

  const handleConfirm = async () => {
    const img = imgRef.current;
    if (!img || !natural.w) return;
    setSaving(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT;
      canvas.height = OUTPUT;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, OUTPUT, OUTPUT);
      const ratio = OUTPUT / VIEWPORT;
      const left = ((VIEWPORT - drawW) / 2 + offset.x) * ratio;
      const top = ((VIEWPORT - drawH) / 2 + offset.y) * ratio;
      ctx.drawImage(img, left, top, drawW * ratio, drawH * ratio);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("Could not crop this photo."));
        }, "image/jpeg", 0.92);
      });
      const cropped = new File([blob], "profile-photo.jpg", { type: "image/jpeg" });
      await onConfirm(cropped);
    } catch (err) {
      setError(err.message || "Could not crop this photo.");
    } finally {
      setSaving(false);
    }
  };

  if (!file) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl">
        <h2 className="text-lg font-bold text-gray-900">Crop photo</h2>
        <p className="text-sm text-gray-500 mt-1">Drag to position. Use zoom so the face sits inside the circle.</p>

        <div className="mt-4 flex justify-center">
          <div
            className="relative overflow-hidden rounded-full bg-gray-100 cursor-grab active:cursor-grabbing touch-none"
            style={{ width: VIEWPORT, height: VIEWPORT }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {src && (
              <img
                ref={imgRef}
                src={src}
                alt="Photo to crop"
                draggable={false}
                onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                className="absolute max-w-none select-none pointer-events-none"
                style={{
                  width: drawW || "auto",
                  height: drawH || "auto",
                  left: (VIEWPORT - drawW) / 2 + offset.x,
                  top: (VIEWPORT - drawH) / 2 + offset.y,
                }}
              />
            )}
            <div className="absolute inset-0 rounded-full ring-2 ring-white/90 pointer-events-none" />
          </div>
        </div>

        <label className="block mt-4 text-xs font-semibold text-gray-500">
          Zoom
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => handleZoom(e.target.value)}
            className="w-full mt-1"
          />
        </label>

        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving || !natural.w}
            className="px-4 py-2 rounded-xl bg-[#8D4087] text-white text-sm font-semibold hover:bg-[#651F5F] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Use photo"}
          </button>
        </div>
      </div>
    </div>
  );
}
