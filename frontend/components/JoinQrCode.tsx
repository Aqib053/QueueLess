"use client";

import { QRCodeSVG } from "qrcode.react";

type Props = {
  joinUrl: string;
  caption?: string;
};

export function JoinQrCode({ joinUrl, caption }: Props) {
  if (!joinUrl?.trim()) {
    return (
      <p className="text-center text-sm text-zinc-400">
        Preparing QR code…
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
        <QRCodeSVG
          key={joinUrl}
          value={joinUrl}
          size={208}
          level="M"
          marginSize={2}
        />
      </div>
      {caption ? (
        <p className="max-w-[260px] text-center text-xs text-zinc-400">
          {caption}
        </p>
      ) : null}
      <code className="max-w-full break-all rounded-lg bg-zinc-900 px-2 py-1.5 text-[10px] text-zinc-300 ring-1 ring-zinc-800">
        {joinUrl}
      </code>
    </div>
  );
}
