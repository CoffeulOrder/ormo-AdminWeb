import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Badge, type BadgeTone } from './Badge';

/** Table / Header Cell */
export function TH({ children, align = 'left', style, className }: { children?: ReactNode; align?: 'left' | 'right'; style?: CSSProperties; className?: string }) {
  return <div role="columnheader" className={cx('ds-th', align === 'right' && 'ds-th--right', className)} style={style}><span className="t-body-md-medium hug">{children}</span></div>;
}

export type CellContent =
  | { type: 'text'; text: ReactNode }
  | { type: 'two'; text: ReactNode; sub: ReactNode }
  | { type: 'badge'; label: string; tone: BadgeTone }
  | { type: 'node'; node: ReactNode };

/** Table / Cell (Text · Two Lines · Badge) */
export function TD({ content, align = 'left', selected, style, className }: { content: CellContent; align?: 'left' | 'right'; selected?: boolean; style?: CSSProperties; className?: string }) {
  return (
    <div role="cell" className={cx('ds-td', align === 'right' && 'ds-td--right', selected && 'ds-td--selected', className)} style={style}>
      {content.type === 'text' && <span className="ds-td__text t-body-md-regular ellipsis">{content.text}</span>}
      {content.type === 'two' && (
        <>
          <span className="ds-td__text t-body-md-semibold ellipsis">{content.text}</span>
          <span className="ds-td__sub t-body-sm-regular ellipsis">{content.sub}</span>
        </>
      )}
      {content.type === 'badge' && <Badge tone={content.tone}>{content.label}</Badge>}
      {content.type === 'node' && content.node}
    </div>
  );
}

export interface Column<R> {
  key: string;
  header: ReactNode;
  /** px 폭(Figma 열 폭). 비우면 남는 폭을 나눠요 */
  width?: number;
  align?: 'left' | 'right';
  cell: (row: R) => CellContent;
}

export interface DataTableProps<R> {
  columns: Column<R>[];
  rows: R[];
  rowKey: (row: R) => string;
  selectedKey?: string | null;
  onRowClick?: (row: R) => void;
  rowLabel?: (row: R) => string;
  className?: string;
}

/** 표 = Header Row 44 + 줄 64 (DS Table / Header Cell · Table / Cell) */
export function DataTable<R>({ columns, rows, rowKey, selectedKey, onRowClick, rowLabel, className }: DataTableProps<R>) {
  const colStyle = (c: Column<R>): CSSProperties => (c.width ? { width: c.width, flex: 'none' } : { flex: '1 1 0', minWidth: 0 });
  return (
    <div role="table" className={cx('ds-table', className)}>
      <div role="row" className="ds-table__row">
        {columns.map(c => <TH key={c.key} align={c.align} style={colStyle(c)}>{c.header}</TH>)}
      </div>
      {rows.map(r => {
        const k = rowKey(r);
        const sel = selectedKey === k;
        return (
          <div
            key={k}
            role="row"
            aria-selected={selectedKey !== undefined ? sel : undefined}
            aria-label={rowLabel?.(r)}
            tabIndex={onRowClick ? 0 : undefined}
            className={cx('ds-table__row', onRowClick && 'ds-table__row--clickable')}
            onClick={onRowClick ? () => onRowClick(r) : undefined}
            onKeyDown={onRowClick ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(r); } } : undefined}
          >
            {columns.map(c => <TD key={c.key} content={c.cell(r)} align={c.align} selected={sel} style={colStyle(c)} />)}
          </div>
        );
      })}
    </div>
  );
}
