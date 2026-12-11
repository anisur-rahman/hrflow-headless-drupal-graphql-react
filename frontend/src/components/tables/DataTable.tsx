import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { EmptyState, TableSkeleton } from '../common/States';

interface DataTableProps<T> {
  /** Accessible table caption (visually hidden). */
  caption: string;
  columns: ColumnDef<T, unknown>[];
  data: T[];
  loading?: boolean;
  /** Server-side pagination: total rows and zero-based page. */
  total?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Server-side sorting (single column). */
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  emptyTitle?: string;
  emptyText?: string;
  getRowId?: (row: T) => string;
}

/**
 * Accessible, responsive data table built on TanStack Table (headless
 * logic) and MUI (markup). Pagination and sorting are server-driven so
 * the browser never loads the full data set.
 */
export function DataTable<T>({
  caption,
  columns,
  data,
  loading,
  total,
  page = 0,
  pageSize = 25,
  onPageChange,
  onPageSizeChange,
  sorting,
  onSortingChange,
  emptyTitle = 'No records found',
  emptyText,
  getRowId,
}: DataTableProps<T>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    state: { sorting: sorting ?? [] },
    onSortingChange: (updater) => {
      if (!onSortingChange) return;
      onSortingChange(typeof updater === 'function' ? updater(sorting ?? []) : updater);
    },
    getRowId,
  });

  if (loading && data.length === 0) {
    return <TableSkeleton />;
  }

  return (
    <Box>
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 640 }}>
          <caption style={visuallyHidden as React.CSSProperties}>{caption}</caption>
          <TableHead>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sortable =
                    header.column.getCanSort() &&
                    !!onSortingChange &&
                    header.column.columnDef.enableSorting !== false;
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableCell
                      key={header.id}
                      scope="col"
                      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {header.isPlaceholder ? null : sortable ? (
                        <TableSortLabel
                          active={!!sorted}
                          direction={sorted || 'asc'}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </TableSortLabel>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableHead>
          <TableBody sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} hover>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {data.length === 0 && !loading && <EmptyState title={emptyTitle} text={emptyText} />}
      {total !== undefined && onPageChange && (
        <TablePagination
          component="div"
          count={total}
          page={page}
          rowsPerPage={pageSize}
          onPageChange={(_, p) => onPageChange(p)}
          rowsPerPageOptions={onPageSizeChange ? [10, 25, 50, 100] : [pageSize]}
          onRowsPerPageChange={(e) => onPageSizeChange?.(Number(e.target.value))}
        />
      )}
    </Box>
  );
}
