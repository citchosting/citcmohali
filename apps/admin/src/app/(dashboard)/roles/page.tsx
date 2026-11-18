'use client';
// apps/admin/src/app/(dashboard)/roles/page.tsx

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import {
  ShieldCheck,
  ShieldAlert,
  Plus,
  Trash2,
  Lock,
  Check,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react';

interface Role {
  id: string;
  name: string;
  description?: string;
  isSystem: boolean;
  permissions: string[];
}

const RESOURCES = [
  'pages',
  'services',
  'industries',
  'projects',
  'posts',
  'media',
  'menus',
  'themes',
  'forms',
  'submissions',
  'careers',
  'seo',
  'settings',
  'users',
];

const ACTIONS = ['read', 'create', 'update', 'delete', 'publish'];

export default function RolesPage() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create Role Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  async function loadRoles() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<Role[]>('/admin/roles');
      setRoles(data);
      if (data.length > 0 && !selectedRole) {
        const first = data[0] || null;
        setSelectedRole(first);
        setPermissions(first?.permissions || []);
      } else if (selectedRole) {
        const refreshed = data.find((r) => r.id === selectedRole.id) || data[0] || null;
        setSelectedRole(refreshed);
        setPermissions(refreshed?.permissions || []);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadRoles();
  }, []);

  const handleSelectRole = (r: Role) => {
    setSelectedRole(r);
    setPermissions(r.permissions || []);
  };

  const canManageRoles = user?.roleName === 'Admin' || user?.permissions?.includes('*') || user?.permissions?.includes('roles.write');

  const handleTogglePerm = (perm: string) => {
    if (selectedRole?.isSystem && (selectedRole.name === 'Admin' || selectedRole.name === 'Super Admin')) return;
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSavePermissions = async () => {
    if (!selectedRole) return;
    setIsSaving(true);
    try {
      await api.patch(`/admin/roles/${selectedRole.id}`, { permissions });
      await loadRoles();
      alert('Permissions saved successfully');
    } catch (err: any) {
      alert(err?.message || 'Failed to save permissions');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const created = await api.post<Role>('/admin/roles', {
        name: newRoleName.trim(),
        description: newRoleDesc.trim(),
        permissions: ['pages:read', 'services:read', 'posts:read'],
      });
      setModalOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
      await loadRoles();
      setSelectedRole(created);
      setPermissions(created.permissions || []);
    } catch (err: any) {
      alert(err?.message || 'Failed to create role');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteRole = async (role: Role) => {
    if (role.isSystem) {
      alert('Built-in system roles cannot be deleted.');
      return;
    }
    if (!confirm(`Are you sure you want to delete role "${role.name}"?`)) return;
    try {
      await api.delete(`/admin/roles/${role.id}`);
      setSelectedRole(null);
      await loadRoles();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete role');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Roles & Permissions Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure granular RBAC permissions across all CMS resources and enforce least-privilege security.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadRoles()}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {canManageRoles && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Role</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Roles List (left) & Permissions Matrix (right) */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {/* Roles List */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden h-fit">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Available Roles
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {roles.map((r) => {
              const isSelected = selectedRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRole(r)}
                  className={`w-full p-3.5 text-left flex items-start justify-between gap-2 transition-colors ${
                    isSelected ? 'bg-blue-50/80 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? 'text-blue-900' : 'text-slate-800'
                        }`}
                      >
                        {r.name}
                      </span>
                      {r.isSystem && (
                        <span title="System Role">
                          <Lock className="w-3 h-3 text-slate-400" />
                        </span>
                      )}
                    </div>
                    {r.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {r.description}
                      </p>
                    )}
                    <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                      {r.permissions.includes('*') ? 'All permissions (*)' : `${r.permissions.length} grants`}
                    </span>
                  </div>

                  {!r.isSystem && canManageRoles && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteRole(r);
                      }}
                      className="p-1 text-slate-400 hover:text-red-600"
                      title="Delete role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Permissions Matrix */}
        <div className="md:col-span-2 lg:col-span-3 bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
          {selectedRole ? (
            <div>
              {/* Selected Role Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{selectedRole.name}</h2>
                    {selectedRole.isSystem ? (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 text-[10px] font-semibold">
                        System Built-in
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-semibold">
                        Custom Role
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedRole.description || 'Custom security policy configuration.'}
                  </p>
                </div>

                {!selectedRole.isSystem && canManageRoles && (
                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-xs disabled:opacity-50 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isSaving ? 'Saving...' : 'Save Permissions'}</span>
                  </button>
                )}
              </div>

              {/* Matrix Table */}
              <div className="overflow-x-auto p-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Resource</th>
                      {ACTIONS.map((action) => (
                        <th key={action} className="py-2.5 px-3 text-center capitalize">
                          {action}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {RESOURCES.map((resource) => {
                      const hasWildcard = permissions.includes('*') || permissions.includes(`${resource}:*`);
                      return (
                        <tr key={resource} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-slate-800 capitalize">
                            {resource}
                          </td>
                          {ACTIONS.map((action) => {
                            const permKey = `${resource}:${action}`;
                            const isChecked = hasWildcard || permissions.includes(permKey);
                            const isSuper = selectedRole.isSystem && (selectedRole.name === 'Admin' || selectedRole.name === 'Super Admin');

                            return (
                              <td key={action} className="py-2.5 px-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={isSuper || selectedRole.isSystem}
                                  onChange={() => handleTogglePerm(permKey)}
                                  className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 disabled:opacity-60 cursor-pointer"
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              Select a role on the left to inspect and configure its permissions matrix.
            </div>
          )}
        </div>
      </div>

      {/* CREATE ROLE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Custom Role</h3>
                <p className="text-xs text-slate-500">Define a new authorization role</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Name *
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Content Reviewer"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Summarize the responsibilities and scope of this role..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {isCreating ? 'Creating...' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
