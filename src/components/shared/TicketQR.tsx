"use client";

import { QRCodeSVG } from "qrcode.react";

const TicketQR = ({ code, size = 160 }: { code: string; size?: number }) => {
  return (
    <div className="inline-grid rounded-2xl bg-white p-3">
      <QRCodeSVG value={code} size={size} level="M" fgColor="#0b1530" bgColor="#ffffff" title={`QR code for ticket ${code}`} />
    </div>
  );
};

export default TicketQR;
