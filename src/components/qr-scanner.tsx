"use client";

import jsQR from "jsqr";
import { Camera, ImageUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { parseTicketCode } from "@/lib/logic";

/** Draws the video frame or picture on a canvas and looks for a QR code in it. */
function readQr(source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement) {
  // Large photos are scaled down: faster, and just as readable.
  const scale = Math.min(1, 1000 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height)?.data ?? null;
}

/** Scans a ticket with the camera, or from a picture of it. */
export function QrScanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState("");
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const canvas = document.createElement("canvas");

    function scanFrame() {
      const v = video.current;
      if (stopped || !v) return;
      if (v.videoWidth) {
        const text = readQr(v, v.videoWidth, v.videoHeight, canvas);
        const code = text && parseTicketCode(text);
        if (code) {
          setScanning(false);
          onCodeRef.current(code);
          return;
        }
        if (text) setMessage("این کد QR مربوط به بلیت ایونتورا نیست.");
      }
      timer = setTimeout(scanFrame, 200);
    }

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.current!.srcObject = stream;
        await video.current!.play();
        scanFrame();
      } catch {
        setScanning(false);
        setMessage("دسترسی به دوربین ممکن نشد. اجازه‌ی دوربین را بدهید یا عکس بلیت را انتخاب کنید.");
      }
    })();

    // Always switch the camera off when leaving.
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning]);

  async function fromFile(file: File) {
    setMessage("");
    try {
      const bitmap = await createImageBitmap(file);
      const text = readQr(bitmap, bitmap.width, bitmap.height, document.createElement("canvas"));
      const code = text && parseTicketCode(text);
      if (code) onCodeRef.current(code);
      else setMessage("کد QR بلیت در این عکس پیدا نشد.");
    } catch {
      setMessage("این فایل عکس قابل خواندن نیست.");
    }
  }

  return (
    <div className="card mt-6 p-4">
      {scanning && (
        <div className="relative mb-3 overflow-hidden rounded-2xl bg-ink">
          <video ref={video} muted playsInline className="aspect-square w-full object-cover" />
          <div className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-accent shadow-[0_0_0_999px_rgb(23_11_46/0.45)]" />
          <p role="status" className="absolute inset-x-0 bottom-3 text-center text-sm font-bold text-white">کد QR را داخل کادر بگیرید</p>
        </div>
      )}
      <div className="flex flex-wrap items-stretch gap-2">
        <button
          type="button"
          onClick={() => {
            setMessage("");
            setScanning(!scanning);
          }}
          className={`btn flex-1 ${scanning ? "btn-ghost" : "btn-primary"}`}
        >
          {scanning ? <X size={18} /> : <Camera size={18} />} {scanning ? "بستن دوربین" : "اسکن با دوربین"}
        </button>
        <label className="btn btn-ghost flex-1 cursor-pointer focus-within:border-brand">
          <ImageUp size={18} /> از روی عکس
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void fromFile(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {message && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{message}</p>}
    </div>
  );
}
