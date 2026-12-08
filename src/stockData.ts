/// <reference types="vite/client" />

export type StockItem = {
  id: string;
  name: string;
  quantity: number;
  priceCents: number;
  stock: number;
  image: string;
};

export const STOCK_KEY = "vayotech_stock_v1";

export const INITIAL_STOCK_ITEMS: StockItem[] = [
  { id: "stk-01", name: "KZ CASTOR BASS EDITION / HARMAN EDITION", quantity: 6, priceCents: 6500, stock: 1, image: "stock-img/p01.webp" },
  { id: "stk-02", name: "KZ EDX PRO", quantity: 5, priceCents: 3900, stock: 4, image: "stock-img/p02.webp" },
  { id: "stk-03", name: "KZ EDX PRO X", quantity: 5, priceCents: 4500, stock: 1, image: "stock-img/p03.webp" },
  { id: "stk-04", name: "KZ EDC", quantity: 0, priceCents: 3000, stock: 0, image: "stock-img/p04.webp" },
  { id: "stk-05", name: "KZ GALE", quantity: 3, priceCents: 5000, stock: 0, image: "stock-img/p05.webp" },
  { id: "stk-06", name: "CABLE ADAPTADOR JACK 3.5 MM A TYPE C", quantity: 4, priceCents: 1000, stock: 5, image: "stock-img/p06.webp" },
  { id: "stk-07", name: "KZ VADER", quantity: 2, priceCents: 9000, stock: 0, image: "stock-img/p07.webp" },
  { id: "stk-08", name: "CABLE M2 TYPE C", quantity: 1, priceCents: 4900, stock: 1, image: "stock-img/p08.webp" },
  { id: "stk-09", name: "KZ AZ09", quantity: 3, priceCents: 8900, stock: 0, image: "stock-img/p09.webp" },
  { id: "stk-10", name: "KZ AZ10", quantity: 1, priceCents: 9900, stock: 0, image: "stock-img/p10.webp" },
  { id: "stk-11", name: "KZ DUONIC", quantity: 5, priceCents: 11000, stock: 1, image: "stock-img/p11.webp" },
  { id: "stk-12", name: "KZ CASTOR PRO - BASS EDITION / HARMAN EDITION", quantity: 4, priceCents: 8500, stock: 2, image: "stock-img/p12.webp" },
  { id: "stk-13", name: "CABLE TYPE C SILVER", quantity: 7, priceCents: 3000, stock: 0, image: "stock-img/p13.webp" },
  { id: "stk-14", name: "KZ DQS HiFi", quantity: 1, priceCents: 6000, stock: 0, image: "stock-img/p14.webp" },
  { id: "stk-15", name: "KZ PIESCES 2DD TYPE C", quantity: 1, priceCents: 6500, stock: 0, image: "stock-img/p15.webp" },
  { id: "stk-16", name: "KZ EDX LITE", quantity: 2, priceCents: 2700, stock: 2, image: "stock-img/p16.webp" },
  { id: "stk-17", name: "KZ EDX Pro 2", quantity: 1, priceCents: 5500, stock: 1, image: "stock-img/p17.webp" },
  { id: "stk-18", name: "KZ ESTUCHE PARA AUDIFONOS", quantity: 6, priceCents: 1200, stock: 5, image: "stock-img/p18.webp" },
  { id: "stk-19", name: "KZ ZSN Pro 2", quantity: 2, priceCents: 7500, stock: 3, image: "stock-img/p19.webp" },
  { id: "stk-20", name: "KZ Cable de Cobre", quantity: 2, priceCents: 1500, stock: 2, image: "stock-img/p20.webp" },
  { id: "stk-21", name: "KZ ZSN PRO X", quantity: 1, priceCents: 7000, stock: 1, image: "stock-img/p21.webp" },
  { id: "stk-22", name: "KZ AXAS", quantity: 1, priceCents: 15000, stock: 1, image: "stock-img/p22.webp" },
  { id: "stk-23", name: "KZ CASTOR PRO 2", quantity: 2, priceCents: 12000, stock: 3, image: "stock-img/p23.webp" },
  { id: "stk-24", name: "CABLE M2 Jack 3.5 mm", quantity: 3, priceCents: 4500, stock: 3, image: "stock-img/p24.webp" },
  { id: "stk-25", name: "Kit Manicure", quantity: 1, priceCents: 2500, stock: 1, image: "stock-img/p25.webp" },
  { id: "stk-26", name: "Audífonos Aislamiento", quantity: 1, priceCents: 4000, stock: 1, image: "stock-img/p26.webp" },
];

export function resolveStockImage(src: string): string {
  if (!src) return "";
  if (src.startsWith("data:") || src.startsWith("http://") || src.startsWith("https://")) return src;
  const base = import.meta.env.BASE_URL || "/";
  return `${base.endsWith("/") ? base : `${base}/`}${src.replace(/^\/+/, "")}`;
}

/**
 * Evaluates Excel-like arithmetic expressions (e.g. "=2+3-1", "65*1.5", "45,50")
 * using a recursive descent parser without eval or Function.
 */
export function evalSheetExpr(input: string): number | null {
  const raw = input.trim().replace(/^=/, "").replace(/,/g, ".").replace(/\s+/g, "");
  if (!raw) return null;

  let pos = 0;
  const peek = () => raw[pos] ?? "";
  const consume = () => raw[pos++] ?? "";

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parseFactor();
      if (right === null) return null;
      if (op === "/") {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    if (peek() === "+" || peek() === "-") {
      const sign = consume() === "-" ? -1 : 1;
      const val = parseFactor();
      return val === null ? null : sign * val;
    }
    if (peek() === "(") {
      consume();
      const val = parseExpr();
      if (val === null || peek() !== ")") return null;
      consume();
      return val;
    }
    const start = pos;
    let dots = 0;
    while ((peek() >= "0" && peek() <= "9") || peek() === ".") {
      if (peek() === ".") {
        dots++;
        if (dots > 1) return null;
      }
      consume();
    }
    if (pos === start) return null;
    const numStr = raw.slice(start, pos);
    if (numStr === ".") return null;
    const num = Number(numStr);
    return Number.isFinite(num) ? num : null;
  }

  const result = parseExpr();
  if (result === null || pos !== raw.length || !Number.isFinite(result)) return null;
  return result;
}

export function loadStock(): StockItem[] {
  try {
    const raw = localStorage.getItem(STOCK_KEY);
    if (!raw) return INITIAL_STOCK_ITEMS.map(item => ({ ...item }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_STOCK_ITEMS.map(item => ({ ...item }));
    const valid = parsed.filter(
      (item): item is StockItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.quantity === "number" &&
        Number.isFinite(item.quantity) &&
        typeof item.priceCents === "number" &&
        Number.isFinite(item.priceCents) &&
        typeof item.stock === "number" &&
        Number.isFinite(item.stock) &&
        typeof item.image === "string"
    );
    return valid.length ? valid : INITIAL_STOCK_ITEMS.map(item => ({ ...item }));
  } catch {
    return INITIAL_STOCK_ITEMS.map(item => ({ ...item }));
  }
}

export function saveStock(items: StockItem[]): void {
  try {
    localStorage.setItem(STOCK_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportStockCsv(items: StockItem[], dateStr: string): void {
  const header = ["#", "Nombre", "Cantidad", "Precio (S/)", "Stock", "Valor en Stock (S/)"];
  let totalQty = 0;
  let totalStock = 0;
  let totalValueCents = 0;

  const lines = items.map((item, idx) => {
    const rowValue = item.priceCents * item.stock;
    totalQty += item.quantity;
    totalStock += item.stock;
    totalValueCents += rowValue;
    return [
      idx + 1,
      item.name,
      item.quantity,
      (item.priceCents / 100).toFixed(2),
      item.stock,
      (rowValue / 100).toFixed(2),
    ];
  });

  lines.push([
    "",
    "TOTAL GENERAL",
    totalQty,
    "",
    totalStock,
    (totalValueCents / 100).toFixed(2),
  ]);

  const csv =
    "\uFEFF" +
    [header, ...lines]
      .map(line => line.map(v => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\r\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `vayotech-stock-${dateStr}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fileToThumbDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Formato de imagen no válido."));
    el.src = dataUrl;
  });

  const maxDim = 160;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round((img.width || maxDim) * scale));
  const height = Math.max(1, Math.round((img.height || maxDim) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const webp = canvas.toDataURL("image/webp", 0.85);
  if (webp.startsWith("data:image/webp")) return webp;
  return canvas.toDataURL("image/jpeg", 0.85);
}
