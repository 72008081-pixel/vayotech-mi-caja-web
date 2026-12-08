import { useMemo, useRef, useState } from "react";
import { ArrowRight, ImagePlus, Minus, Package, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import {
  INITIAL_STOCK_ITEMS,
  evalSheetExpr,
  fileToThumbDataUrl,
  resolveStockImage,
  type StockItem,
} from "./stockData";

type StockFilter = "all" | "inStock" | "outOfStock";
type EditableCol = "name" | "quantity" | "price" | "stock";

type Props = {
  items: StockItem[];
  onChange: (next: StockItem[]) => void;
  money: (cents: number) => string;
  addOpen: boolean;
  onOpenAdd: () => void;
  onCloseAdd: () => void;
};

export default function StockView({ items, onChange, money, addOpen, onOpenAdd, onCloseAdd }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const [editing, setEditing] = useState<{ id: string; col: EditableCol; value: string } | null>(null);
  const [imgError, setImgError] = useState("");

  // Add product modal state
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("1");
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("1");
  const [newImage, setNewImage] = useState("");
  const [modalError, setModalError] = useState("");

  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const rowFileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const summary = useMemo(() => {
    let totalQuantity = 0;
    let totalStock = 0;
    let totalValueCents = 0;
    let inStockCount = 0;
    let outOfStockCount = 0;

    for (const item of items) {
      totalQuantity += item.quantity;
      totalStock += item.stock;
      totalValueCents += item.priceCents * item.stock;
      if (item.stock > 0) inStockCount++;
      else outOfStockCount++;
    }

    return { totalQuantity, totalStock, totalValueCents, inStockCount, outOfStockCount };
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(item => {
      if (filter === "inStock" && item.stock <= 0) return false;
      if (filter === "outOfStock" && item.stock > 0) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, filter]);

  function updateItem(id: string, patch: Partial<StockItem>) {
    onChange(items.map(item => (item.id === id ? { ...item, ...patch } : item)));
  }

  function stepField(id: string, field: "stock" | "quantity", delta: number) {
    onChange(
      items.map(item => {
        if (item.id !== id) return item;
        const nextVal = Math.max(0, item[field] + delta);
        return { ...item, [field]: nextVal };
      })
    );
  }

  function deleteItem(item: StockItem) {
    const label = item.name.trim() || "esta fila";
    if (!confirm(`¿Eliminar "${label}" del inventario?`)) return;
    onChange(items.filter(x => x.id !== item.id));
  }

  function startEdit(item: StockItem, col: EditableCol) {
    let value = "";
    if (col === "name") value = item.name;
    else if (col === "quantity") value = String(item.quantity);
    else if (col === "stock") value = String(item.stock);
    else if (col === "price") value = (item.priceCents / 100).toFixed(2);
    setEditing({ id: item.id, col, value });
  }

  function commitEdit(item: StockItem, col: EditableCol, rawValue: string) {
    if (col === "name") {
      updateItem(item.id, { name: rawValue.trim() });
      return;
    }
    const evaluated = evalSheetExpr(rawValue);
    if (evaluated === null) return;

    if (col === "quantity") {
      updateItem(item.id, { quantity: Math.max(0, Math.round(evaluated)) });
    } else if (col === "stock") {
      updateItem(item.id, { stock: Math.max(0, Math.round(evaluated)) });
    } else if (col === "price") {
      updateItem(item.id, { priceCents: Math.max(0, Math.round(evaluated * 100)) });
    }
  }

  function handleCellKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    item: StockItem,
    col: EditableCol,
    rowIndex: number
  ) {
    if (e.key === "Escape") {
      e.preventDefault();
      setEditing(null);
      e.currentTarget.blur();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const currentVal = editing && editing.id === item.id && editing.col === col ? editing.value : e.currentTarget.value;
      commitEdit(item, col, currentVal);
      setEditing(null);
      const nextItem = visible[rowIndex + 1];
      if (nextItem) {
        const nextEl = cellRefs.current[`${nextItem.id}:${col}`];
        if (nextEl) {
          nextEl.focus();
          nextEl.select();
          return;
        }
      }
      e.currentTarget.blur();
    }
  }

  async function handleRowImageChange(id: string, file?: File) {
    if (!file) return;
    setImgError("");
    try {
      const thumb = await fileToThumbDataUrl(file);
      updateItem(id, { image: thumb });
    } catch (err) {
      setImgError(err instanceof Error ? err.message : "No se pudo cargar la imagen.");
    }
  }

  function addQuickRow() {
    const id = `stk-${Date.now().toString(36)}`;
    const blank: StockItem = {
      id,
      name: "",
      quantity: 0,
      priceCents: 0,
      stock: 0,
      image: "",
    };
    setQuery("");
    setFilter("all");
    onChange([...items, blank]);
    setTimeout(() => {
      const el = cellRefs.current[`${id}:name`];
      if (el) el.focus();
    }, 40);
  }

  function resetStock() {
    if (!confirm("¿Restablecer la lista a los 26 productos iniciales del inventario?")) return;
    onChange(INITIAL_STOCK_ITEMS.map(item => ({ ...item })));
    setQuery("");
    setFilter("all");
  }

  function closeModal() {
    setNewName("");
    setNewQty("1");
    setNewPrice("");
    setNewStock("1");
    setNewImage("");
    setModalError("");
    onCloseAdd();
  }

  async function handleModalImage(file?: File) {
    if (!file) return;
    setModalError("");
    try {
      const thumb = await fileToThumbDataUrl(file);
      setNewImage(thumb);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "No se pudo procesar la imagen.");
    }
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    const q = evalSheetExpr(newQty);
    const p = evalSheetExpr(newPrice);
    const s = evalSheetExpr(newStock);

    if (!name) {
      setModalError("Ingresa el nombre del producto.");
      return;
    }
    if (q === null || q < 0 || p === null || p < 0 || s === null || s < 0) {
      setModalError("Revisa cantidad, precio y stock (deben ser 0 o mayores).");
      return;
    }

    const item: StockItem = {
      id: `stk-${Date.now().toString(36)}`,
      name,
      quantity: Math.round(q),
      priceCents: Math.round(p * 100),
      stock: Math.round(s),
      image: newImage,
    };

    onChange([...items, item]);
    closeModal();
  }

  const previewPrice = evalSheetExpr(newPrice) ?? 0;
  const previewStock = Math.max(0, Math.round(evalSheetExpr(newStock) ?? 0));
  const previewValueCents = Math.max(0, Math.round(previewPrice * 100)) * previewStock;

  return (
    <div className="stock-page">
      <section className="stock-kpi-grid" aria-label="Resumen de inventario">
        <div className="stock-kpi-card dark">
          <div className="stock-kpi-label">VALOR TOTAL EN STOCK</div>
          <strong>{money(summary.totalValueCents)}</strong>
          <small>Suma automática de Precio × Stock</small>
        </div>

        <div className="stock-kpi-card">
          <div className="stock-kpi-label">UNIDADES EN STOCK</div>
          <strong>{summary.totalStock} uds</strong>
          <small>{summary.totalQuantity} unidades registradas en total</small>
        </div>

        <button
          type="button"
          className={`stock-kpi-card clickable ${filter === "inStock" ? "selected" : ""}`}
          onClick={() => setFilter(prev => (prev === "inStock" ? "all" : "inStock"))}
        >
          <div className="stock-kpi-label">PRODUCTOS CON STOCK</div>
          <strong className="positive">{summary.inStockCount}</strong>
          <small>de {items.length} modelos · clic para filtrar</small>
        </button>

        <button
          type="button"
          className={`stock-kpi-card clickable ${summary.outOfStockCount > 0 ? "shortfall" : ""} ${filter === "outOfStock" ? "selected" : ""}`}
          onClick={() => setFilter(prev => (prev === "outOfStock" ? "all" : "outOfStock"))}
        >
          <div className="stock-kpi-label">AGOTADOS (STOCK 0)</div>
          <strong className={summary.outOfStockCount > 0 ? "negative" : ""}>{summary.outOfStockCount}</strong>
          <small>clic para ver agotados</small>
        </button>
      </section>

      {imgError && (
        <div className="error-banner" role="alert">
          {imgError}
          <button onClick={() => setImgError("")} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="surface stock-surface">
        <div className="stock-toolbar">
          <div className="filter-title">
            <Package size={19} />
            <h2>INVENTARIO Y CAJA VAYOTECH · 2026</h2>
            <span className="count-tag">{visible.length}</span>
          </div>

          <div className="stock-controls">
            <div className="stock-search-wrap">
              <Search size={15} />
              <input
                aria-label="Buscar producto"
                placeholder="Buscar producto..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </div>

            <div className="stock-filter-pills" role="group" aria-label="Filtrar stock">
              <button
                type="button"
                className={`stock-pill ${filter === "all" ? "active" : ""}`}
                onClick={() => setFilter("all")}
              >
                Todos ({items.length})
              </button>
              <button
                type="button"
                className={`stock-pill ${filter === "inStock" ? "active" : ""}`}
                onClick={() => setFilter("inStock")}
              >
                Con stock ({summary.inStockCount})
              </button>
              <button
                type="button"
                className={`stock-pill ${filter === "outOfStock" ? "active" : ""}`}
                onClick={() => setFilter("outOfStock")}
              >
                Sin stock ({summary.outOfStockCount})
              </button>
            </div>

            <button type="button" className="outline-btn" onClick={addQuickRow}>
              <Plus size={15} /> Fila rápida
            </button>

            <button
              type="button"
              className="outline-btn stock-reset-btn"
              onClick={resetStock}
              title="Restablecer inventario inicial"
            >
              <RotateCcw size={15} /> Restablecer
            </button>
          </div>
        </div>

        <div className="stock-table-wrap">
          <table className="stock-table">
            <thead>
              <tr>
                <th className="col-idx">#</th>
                <th className="col-img">IMAGEN</th>
                <th className="col-name">NOMBRE</th>
                <th className="col-num">CANTIDAD</th>
                <th className="col-price">PRECIO (S/)</th>
                <th className="col-stock">STOCK</th>
                <th className="col-total">VALOR EN STOCK</th>
                <th className="col-act" aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={8} className="stock-empty-cell">
                    No hay productos que coincidan con tu búsqueda.
                  </td>
                </tr>
              ) : (
                visible.map((item, idx) => {
                  const rowValueCents = item.priceCents * item.stock;
                  const isEditingName = editing?.id === item.id && editing.col === "name";
                  const isEditingQty = editing?.id === item.id && editing.col === "quantity";
                  const isEditingPrice = editing?.id === item.id && editing.col === "price";
                  const isEditingStock = editing?.id === item.id && editing.col === "stock";

                  return (
                    <tr key={item.id}>
                      <td className="col-idx">{idx + 1}</td>

                      <td className="col-img">
                        <input
                          ref={el => {
                            rowFileRefs.current[item.id] = el;
                          }}
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={e => {
                            handleRowImageChange(item.id, e.target.files?.[0]);
                            e.currentTarget.value = "";
                          }}
                        />
                        <button
                          type="button"
                          className="stock-thumb-btn"
                          onClick={() => rowFileRefs.current[item.id]?.click()}
                          title="Cambiar imagen"
                        >
                          {item.image ? (
                            <img src={resolveStockImage(item.image)} alt={item.name || "Producto"} loading="lazy" />
                          ) : (
                            <Package size={20} />
                          )}
                          <span className="stock-thumb-overlay">
                            <ImagePlus size={14} />
                          </span>
                        </button>
                      </td>

                      <td className="col-name">
                        <input
                          ref={el => {
                            cellRefs.current[`${item.id}:name`] = el;
                          }}
                          className="sheet-input name-input"
                          value={isEditingName ? editing.value : item.name}
                          placeholder="Nombre del producto..."
                          onFocus={() => startEdit(item, "name")}
                          onChange={e => setEditing({ id: item.id, col: "name", value: e.target.value })}
                          onBlur={() => {
                            if (isEditingName) {
                              commitEdit(item, "name", editing.value);
                              setEditing(null);
                            }
                          }}
                          onKeyDown={e => handleCellKeyDown(e, item, "name", idx)}
                        />
                      </td>

                      <td className="col-num">
                        <div className="stepper-cell">
                          <button
                            type="button"
                            className="step-btn"
                            disabled={item.quantity <= 0}
                            onClick={() => stepField(item.id, "quantity", -1)}
                            aria-label={`Restar cantidad a ${item.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <input
                            ref={el => {
                              cellRefs.current[`${item.id}:quantity`] = el;
                            }}
                            className="sheet-input num-input"
                            inputMode="decimal"
                            value={isEditingQty ? editing.value : String(item.quantity)}
                            onFocus={e => {
                              startEdit(item, "quantity");
                              e.currentTarget.select();
                            }}
                            onChange={e => setEditing({ id: item.id, col: "quantity", value: e.target.value })}
                            onBlur={() => {
                              if (isEditingQty) {
                                commitEdit(item, "quantity", editing.value);
                                setEditing(null);
                              }
                            }}
                            onKeyDown={e => handleCellKeyDown(e, item, "quantity", idx)}
                          />
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => stepField(item.id, "quantity", 1)}
                            aria-label={`Sumar cantidad a ${item.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>

                      <td className="col-price">
                        <div className="price-cell-wrap">
                          <span className="price-prefix">S/</span>
                          <input
                            ref={el => {
                              cellRefs.current[`${item.id}:price`] = el;
                            }}
                            className="sheet-input num-input price-input"
                            inputMode="decimal"
                            value={isEditingPrice ? editing.value : (item.priceCents / 100).toFixed(2)}
                            onFocus={e => {
                              startEdit(item, "price");
                              e.currentTarget.select();
                            }}
                            onChange={e => setEditing({ id: item.id, col: "price", value: e.target.value })}
                            onBlur={() => {
                              if (isEditingPrice) {
                                commitEdit(item, "price", editing.value);
                                setEditing(null);
                              }
                            }}
                            onKeyDown={e => handleCellKeyDown(e, item, "price", idx)}
                          />
                        </div>
                      </td>

                      <td className={`col-stock ${item.stock > 0 ? "in-stock" : "out-stock"}`}>
                        <div className="stepper-cell">
                          <button
                            type="button"
                            className="step-btn"
                            disabled={item.stock <= 0}
                            onClick={() => stepField(item.id, "stock", -1)}
                            aria-label={`Restar stock a ${item.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <input
                            ref={el => {
                              cellRefs.current[`${item.id}:stock`] = el;
                            }}
                            className="sheet-input num-input"
                            inputMode="decimal"
                            value={isEditingStock ? editing.value : String(item.stock)}
                            onFocus={e => {
                              startEdit(item, "stock");
                              e.currentTarget.select();
                            }}
                            onChange={e => setEditing({ id: item.id, col: "stock", value: e.target.value })}
                            onBlur={() => {
                              if (isEditingStock) {
                                commitEdit(item, "stock", editing.value);
                                setEditing(null);
                              }
                            }}
                            onKeyDown={e => handleCellKeyDown(e, item, "stock", idx)}
                          />
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => stepField(item.id, "stock", 1)}
                            aria-label={`Sumar stock a ${item.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>

                      <td className={`col-total ${rowValueCents === 0 ? "zero-val" : ""}`}>{money(rowValueCents)}</td>

                      <td className="col-act">
                        <button
                          type="button"
                          className="stock-del-btn"
                          onClick={() => deleteItem(item)}
                          title="Eliminar fila"
                          aria-label={`Eliminar ${item.name || "fila"}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="stock-total-row">
                <td colSpan={3}>TOTAL GENERAL</td>
                <td className="col-num">{summary.totalQuantity}</td>
                <td className="col-price">—</td>
                <td className="col-stock">{summary.totalStock}</td>
                <td className="col-total">{money(summary.totalValueCents)}</td>
                <td className="col-act" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {addOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="stock-modal-title">
            <div className="modal-header">
              <div>
                <div className="eyebrow">INVENTARIO</div>
                <h2 id="stock-modal-title">Añadir producto al stock</h2>
              </div>
              <button className="icon-btn" onClick={closeModal} aria-label="Cerrar">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="stock-modal-photo">
                <div className="stock-modal-preview">
                  {newImage ? <img src={newImage} alt="Vista previa" /> : <Package size={28} />}
                </div>
                <div className="stock-modal-photo-actions">
                  <label className="outline-btn stock-upload-label">
                    <ImagePlus size={16} /> Subir imagen
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={e => {
                        handleModalImage(e.target.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {newImage && (
                    <button type="button" className="text-btn" onClick={() => setNewImage("")}>
                      Quitar foto
                    </button>
                  )}
                  <small>Opcional · se comprime automáticamente</small>
                </div>
              </div>

              <label>
                Nombre del producto
                <input
                  required
                  maxLength={140}
                  placeholder="Ej. KZ Castor Pro Silver"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
              </label>

              <div className="form-row">
                <label>
                  Cantidad adquirida
                  <input
                    required
                    placeholder="1"
                    value={newQty}
                    onChange={e => setNewQty(e.target.value)}
                  />
                </label>
                <label>
                  Precio unitario (S/)
                  <input
                    required
                    inputMode="decimal"
                    placeholder="0.00"
                    value={newPrice}
                    onChange={e => setNewPrice(e.target.value)}
                  />
                </label>
              </div>

              <label>
                Stock actual
                <input
                  required
                  placeholder="1"
                  value={newStock}
                  onChange={e => setNewStock(e.target.value)}
                />
              </label>

              <div className="modal-total">
                <span>Valor en stock (Precio × Stock)</span>
                <strong>{money(previewValueCents)}</strong>
              </div>

              {modalError && <p className="form-error">{modalError}</p>}

              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  Guardar producto <ArrowRight size={17} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
