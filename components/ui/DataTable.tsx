"use client";

export interface DataTableColumn {
  key: string;
  header: string;
}

export interface DataTableCell {
  value: string;
  className?: string;
}

export interface DataTableRow {
  key: string | number;
  cells: Record<string, DataTableCell>;
}

export interface DataTableData {
  columns: DataTableColumn[];
  rows: DataTableRow[];
  emptyMessage?: string;
}

export interface DataTableProps {
  data: DataTableData;
  wrapperClassName?: string;
  tableClassName?: string;
}

export default function DataTable({
  data,
  wrapperClassName = "ledger-table-wrap",
  tableClassName = "ledger-table",
}: DataTableProps) {
  return (
    <div className={wrapperClassName}>
      <table className={tableClassName}>
        <thead>
          <tr>
            {data.columns.map((col) => (
              <th key={col.key}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(1, data.columns.length)}>{data.emptyMessage ?? "No records"}</td>
            </tr>
          ) : (
            data.rows.map((row) => (
              <tr key={row.key}>
                {data.columns.map((col) => {
                  const cell = row.cells[col.key];
                  return (
                    <td key={col.key} className={cell?.className}>
                      {cell?.value ?? "—"}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
