'use client';
// apps/admin/src/app/(dashboard)/users/page.tsx

import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { apiRequest, ApiError } from '@/lib/api';
import {
  Users,
  Plus,
  Shield,
  Trash2,
  CheckCircle2,
  XCircle,
  KeyRound,
  Mail,
  X,
  AlertCircle,
  RefreshCw,
  Search,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { DataTable, ColumnDef, ExtraAction } from '@/components/ui/data-table';
import { MediaField } from '@/components/media';

interface Role {
  id: string;
  name: string;
  isSystem: boolean;
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  roleId?: string;
  role?: { id: string; name: string };
  avatarId?: string | null;
  isActive: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State (Create or Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roleId: '',
    avatarId: null as string | null,
    isActive: true,
    twoFactorEnabled: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetting2Fa, setResetting2Fa] = useState(false);

  // Check how many active admins exist
  const activeAdminCount = useMemo(() => {
    return users.filter((u) => u.isActive && (u.role?.name === 'Admin' || u.roleId === roles.find((r) => r.name === 'Admin')?.id)).length;
  }, [users, roles]);

  async function loadData() {
    setIsLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        apiRequest<{ data: UserItem[] } | UserItem[]>('/admin/users'),
        apiRequest<Role[]>('/admin/roles'),
      ]);

      const usersList = Array.isArray(usersRes)
        ? usersRes
        : (usersRes as { data: UserItem[] })?.data || [];
      const rolesList = Array.isArray(rolesRes) ? rolesRes : [];

      setUsers(usersList);
      setRoles(rolesList);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    const adminRole = roles.find((r) => r.name === 'Admin') || roles[0];
    setEditingUserId(null);
    setForm({
      name: '',
      email: '',
      password: '',
      roleId: adminRole?.id || '',
      avatarId: null,
      isActive: true,
      twoFactorEnabled: false,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (user: UserItem) => {
    setEditingUserId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      roleId: user.roleId || user.role?.id || roles[0]?.id || '',
      avatarId: user.avatarId || null,
      isActive: user.isActive,
      twoFactorEnabled: user.twoFactorEnabled,
    });
    setModalOpen(true);
  };

  const handleToggleActive = async (user: UserItem) => {
    if (user.id === currentUser?.id) {
      alert('You cannot deactivate your own account.');
      return;
    }
    const isAdmin = user.role?.name === 'Admin' || user.roleId === roles.find((r) => r.name === 'Admin')?.id;
    if (isAdmin && user.isActive && activeAdminCount <= 1) {
      alert('Cannot deactivate the only remaining Administrator.');
      return;
    }

    try {
      await apiRequest(`/admin/users/${user.id}/active`, {
        method: 'PATCH',
        body: { isActive: !user.isActive },
      });
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Failed to update user status');
    }
  };

  const handleDeleteUser = async (user: UserItem) => {
    if (user.id === currentUser?.id) {
      alert('You cannot delete your own account.');
      return;
    }
    const isAdmin = user.role?.name === 'Admin' || user.roleId === roles.find((r) => r.name === 'Admin')?.id;
    if (isAdmin && activeAdminCount <= 1) {
      alert('Cannot delete the only remaining Administrator.');
      return;
    }
    if (!confirm(`Are you sure you want to delete user "${user.name}"?`)) return;

    try {
      await apiRequest(`/admin/users/${user.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Failed to delete user');
    }
  };

  const handleReset2Fa = async () => {
    if (!editingUserId) return;
    if (editingUserId === currentUser?.id) {
      alert('You cannot reset your own 2FA from here. Use your profile settings.');
      return;
    }
    if (!confirm('Are you sure you want to reset two-factor authentication for this user? They will be able to log in with password only.')) {
      return;
    }
    setResetting2Fa(true);
    try {
      await apiRequest(`/admin/users/${editingUserId}/reset-2fa`, { method: 'POST' });
      setForm((prev) => ({ ...prev, twoFactorEnabled: false }));
      alert('2FA has been reset for this user.');
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Failed to reset 2FA');
    } finally {
      setResetting2Fa(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingUserId) {
        // Edit existing user
        const isSelf = editingUserId === currentUser?.id;
        const payload: Record<string, unknown> = {
          name: form.name,
          email: form.email,
          avatarId: form.avatarId,
        };
        // Don't allow changing own role or active status
        if (!isSelf) {
          payload.roleId = form.roleId;
          payload.isActive = form.isActive;
        }
        if (form.password) {
          payload.password = form.password;
        }
        await apiRequest(`/admin/users/${editingUserId}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        // Create new user
        if (!form.password) {
          alert('Password is required when creating a new user.');
          setIsSubmitting(false);
          return;
        }
        await apiRequest('/admin/users', {
          method: 'POST',
          body: {
            name: form.name,
            email: form.email,
            password: form.password,
            roleId: form.roleId,
            avatarId: form.avatarId,
          },
        });
      }

      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      alert(err instanceof ApiError ? err.message : 'Failed to save user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<UserItem>[] = [
    {
      key: 'name',
      header: 'User',
      isTitle: true,
      render: (u) => {
        const initials = u.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

        return (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 overflow-hidden">
              {u.avatarId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`http://localhost:4000/media/${u.avatarId}`}
                  alt={u.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {u.name}
                </span>
                {u.id === currentUser?.id && (
                  <span className="text-[10px] bg-blue-100 text-blue-700 font-semibold px-1.5 py-0.2 rounded">
                    You
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{u.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => {
        const roleName = u.role?.name || roles.find((r) => r.id === u.roleId)?.name || 'Staff';
        const isAdm = roleName === 'Admin';
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
              isAdm
                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            <Shield className="w-3 h-3" />
            <span>{roleName}</span>
          </span>
        );
      },
    },
    {
      key: 'twoFactorEnabled',
      header: '2FA',
      render: (u) => (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            u.twoFactorEnabled
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          <KeyRound className="w-3 h-3" />
          <span>{u.twoFactorEnabled ? 'Enabled' : 'Disabled'}</span>
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (u) => (
        <button
          type="button"
          onClick={() => handleToggleActive(u)}
          disabled={u.id === currentUser?.id}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
            u.isActive
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
          } ${u.id === currentUser?.id ? 'cursor-default opacity-80' : 'cursor-pointer'}`}
          title={u.id === currentUser?.id ? 'Cannot change your own status' : 'Click to toggle active state'}
        >
          {u.isActive ? (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Active</span>
            </>
          ) : (
            <>
              <XCircle className="w-3 h-3 text-slate-400" />
              <span>Disabled</span>
            </>
          )}
        </button>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created At',
      render: (u) => (
        <span className="text-slate-400 font-mono text-[11px]">
          {new Date(u.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const extraActions: ExtraAction<UserItem>[] = [
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      hidden: (u) => u.id === currentUser?.id,
      onClick: handleDeleteUser,
    },
  ];

  const isSelfEditing = editingUserId === currentUser?.id;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Users & Roles</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage administrative team members, system roles, and login access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => loadData()}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff User</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <DataTable
        data={users}
        columns={columns}
        loading={isLoading}
        onEdit={handleOpenEdit}
        extraActions={extraActions}
        emptyMessage="No users found"
        searchable
      />

      {/* User Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {editingUserId ? 'Edit Staff User' : 'Add New Staff User'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Sarah Connor"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@citc.in"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">System Role *</label>
                <select
                  value={form.roleId}
                  onChange={(e) => setForm({ ...form, roleId: e.target.value })}
                  disabled={isSelfEditing}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.isSystem ? '(System)' : ''}
                    </option>
                  ))}
                </select>
                {isSelfEditing && (
                  <p className="text-[11px] text-slate-400 mt-1">You cannot modify your own role.</p>
                )}
              </div>

              <div>
                <MediaField
                  label="User Profile Avatar"
                  value={form.avatarId}
                  onChange={(id) => setForm({ ...form, avatarId: id })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password {editingUserId ? '(Leave blank to keep unchanged)' : '*'}
                </label>
                <input
                  type="password"
                  required={!editingUserId}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingUserId ? '••••••••' : 'Enter strong password'}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-800">Account Active</span>
                  <p className="text-[11px] text-slate-500">Allow this user to sign in to the CMS</p>
                </div>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  disabled={isSelfEditing}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
              </div>

              {/* 2FA Reset Button */}
              {editingUserId && form.twoFactorEnabled && !isSelfEditing && (
                <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <div>
                    <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                      <span>2FA Enabled</span>
                    </span>
                    <p className="text-[11px] text-amber-700">Reset 2FA if the staff member lost their authenticator app</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset2Fa}
                    disabled={resetting2Fa}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors shadow-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{resetting2Fa ? 'Resetting...' : 'Reset 2FA'}</span>
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : editingUserId ? 'Update User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
