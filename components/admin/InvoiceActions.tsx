"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowUpRight, Download, Printer } from "lucide-react";

export default function InvoiceActions({
  invoiceId,
  invoiceNo,
  canReturn,
}: {
  invoiceId: number;
  invoiceNo: string;
  canReturn: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`/api/admin/invoices/${invoiceId}/pdf`} className="btn-primary btn-sm">
        <Download className="h-3.5 w-3.5" /> Download PDF
      </a>
      <button onClick={() => window.print()} className="btn-outline btn-sm no-print">
        <Printer className="h-3.5 w-3.5" /> Print
      </button>
      {canReturn && (
        <Link href={`/admin/returns?invoice=${encodeURIComponent(invoiceNo)}`} className="btn-dark btn-sm">
          <ArrowLeftRight className="h-3.5 w-3.5" /> Return stock
        </Link>
      )}
      <Link href="/admin/invoices" className="btn-outline btn-sm no-print">
        <ArrowUpRight className="h-3.5 w-3.5" /> All invoices
      </Link>
    </div>
  );
}
