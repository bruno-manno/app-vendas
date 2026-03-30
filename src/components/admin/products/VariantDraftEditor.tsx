import type { VariantDraft } from "@/components/admin/products/types";

type Props = {
  rows: VariantDraft[];
  onAddRow: () => void;
  onRemoveRow: (index: number) => void;
  onUpdateRow: (index: number, patch: Partial<VariantDraft>) => void;
  /** When true, show per-row remove and disable when only one row remains. */
  showRemoveColumn?: boolean;
  addRowLabel?: string;
  gridClassName?: string;
};

export function VariantDraftEditor({
  rows,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
  showRemoveColumn = true,
  addRowLabel = "+ Adicionar variante",
  gridClassName = "grid gap-2 rounded border p-2 sm:grid-cols-2 lg:grid-cols-5",
}: Props) {
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className={gridClassName}>
          <input
            className="rounded border p-2 text-sm"
            placeholder="Tamanho"
            value={row.size}
            onChange={(e) => onUpdateRow(index, { size: e.target.value })}
          />
          <input
            className="rounded border p-2 text-sm"
            placeholder="Cor"
            value={row.color}
            onChange={(e) => onUpdateRow(index, { color: e.target.value })}
          />
          <input
            className="rounded border p-2 text-sm"
            placeholder="Estoque"
            type="number"
            min={0}
            value={row.stockQuantity}
            onChange={(e) => onUpdateRow(index, { stockQuantity: e.target.value })}
          />
          <input
            className="rounded border p-2 text-sm"
            placeholder="Preço (R$)"
            type="number"
            min={0}
            step="0.01"
            value={row.resellerPrice}
            onChange={(e) => onUpdateRow(index, { resellerPrice: e.target.value })}
          />
          {showRemoveColumn ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded border px-2 py-1 text-xs"
                onClick={() => onRemoveRow(index)}
                disabled={rows.length <= 1}
              >
                Remover
              </button>
            </div>
          ) : null}
        </div>
      ))}
      <button
        type="button"
        className="mt-2 rounded border px-3 py-1 text-sm"
        onClick={onAddRow}
      >
        {addRowLabel}
      </button>
    </div>
  );
}
