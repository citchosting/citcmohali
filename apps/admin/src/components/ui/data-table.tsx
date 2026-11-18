'use client';
// apps/admin/src/components/ui/data-table.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
  Pencil,
  MoreHorizontal,
  Search,
  ChevronDown,
  Trash2,
  Copy,
  ExternalLink,
  Eye,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/cn';

export interface ColumnDef<T> {
  key: string;
  header: string;
  className?: string;
  isTitle?: boolean; // If true, clicking this cell opens edit
  render?: (row: T) => React.ReactNode;
}

export interface ExtraAction<T> {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: (row: T) => void;
  variant?: 'default' | 'danger';
  hidden?: (row: T) => boolean;
}

export interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  onEdit?: (row: T) => void;
  editLabel?: string;
  extraActions?: ExtraAction<T>[];
  loading?: boolean;
  emptyMessage?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  onSearch?: (query: string) => void;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  onEdit,
  editLabel = 'Edit',
  extraActions = [],
  loading = false,
  emptyMessage = 'No records found',
  searchPlaceholder = 'Search records...',
  searchable = false,
  onSearch,
  className = '',
}: DataTableProps<T>) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    onSearch?.(val);
  };

  const filteredData = searchable && !onSearch
    ? data.filter((row) =>
        JSON.stringify(row).toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : data;

  return (
    <div className={`space-y-3 ${className}`}>
      {searchable && (
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className={cn('py-3.5 px-4', col.className)}>
                    {col.header}
                  </th>
                ))}
                {(onEdit || extraActions.length > 0) && (
                  <th className="py-3.5 px-4 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {columns.map((col) => (
                      <td key={col.key} className="py-4 px-4">
                        <div className="h-4 bg-slate-100 rounded-md w-3/4" />
                      </td>
                    ))}
                    <td className="py-4 px-4 text-right">
                      <div className="h-4 bg-slate-100 rounded-md w-16 ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + (onEdit || extraActions.length > 0 ? 1 : 0)}
                    className="py-12 px-4 text-center text-slate-400"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors group">
                    {columns.map((col) => {
                      const cellContent = col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? '');

                      if (col.isTitle && onEdit) {
                        return (
                          <td key={col.key} className={cn('py-3.5 px-4', col.className)}>
                            <button
                              type="button"
                              onClick={() => onEdit(row)}
                              className="font-semibold text-slate-900 hover:text-blue-600 transition-colors text-left"
                            >
                              {cellContent}
                            </button>
                          </td>
                        );
                      }

                      return (
                        <td key={col.key} className={cn('py-3.5 px-4', col.className)}>
                          {cellContent}
                        </td>
                      );
                    })}

                    {(onEdit || extraActions.length > 0) && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {/* First Row Action: Edit */}
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-200"
                              title={`${editLabel} record`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>{editLabel}</span>
                            </button>
                          )}

                          {/* Secondary actions dropdown */}
                          {extraActions.length > 0 && (
                            <div className="relative inline-block text-left" ref={openMenuId === row.id ? menuRef : undefined}>
                              <button
                                type="button"
                                onClick={() => setOpenMenuId(openMenuId === row.id ? null : row.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>

                              {openMenuId === row.id && (
                                <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white shadow-xl border border-slate-200 py-1.5 z-30 animate-in fade-in zoom-in-95">
                                  {extraActions
                                    .filter((action) => !action.hidden?.(row))
                                    .map((action, idx) => {
                                      const Icon = action.icon;
                                      return (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() => {
                                            action.onClick(row);
                                            setOpenMenuId(null);
                                          }}
                                          className={cn(
                                            'w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left transition-colors font-medium',
                                            action.variant === 'danger'
                                              ? 'text-red-600 hover:bg-red-50'
                                              : 'text-slate-700 hover:bg-slate-50',
                                          )}
                                        >
                                          {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                                          <span>{action.label}</span>
                                        </button>
                                      );
                                    })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
