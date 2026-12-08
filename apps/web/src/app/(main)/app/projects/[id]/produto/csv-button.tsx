"use client";

import type { ProductTable } from "@honeymoney/agents";
import { Button } from "@honeymoney/ui";
import { Sheet } from "lucide-react";

/** RFC 4180 CSV. Cells that start with = + - @ are prefixed so spreadsheets never run them as formulas. */
export function toCsv(table: ProductTable): string {
  const cell = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [table.columns, ...table.rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export function CsvButton({ table, name }: { table: ProductTable; name: string }) {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => {
        // BOM so Excel opens accents correctly.
        const blob = new Blob(["\ufeff" + toCsv(table)], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${name}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      <Sheet aria-hidden /> {table.title} (planilha)
    </Button>
  );
}
