'use client';
// apps/admin/src/app/(dashboard)/centre-profile/page.tsx

import React, { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import type { CentreProfile } from '@citc/shared';
import { MediaField } from '@/components/media';
import { Save, Loader2, Store, MapPin, Phone, UserCheck, Star, Building2, SlidersHorizontal, Plus, Trash2 } from 'lucide-react';

type TabKey = 'identity' | 'location' | 'contact' | 'runBy' | 'rating' | 'nearby' | 'overrides';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'identity', label: 'Identity', icon: Store },
  { key: 'location', label: 'Location', icon: MapPin },
  { key: 'contact', label: 'Contact & Hours', icon: Phone },
  { key: 'runBy', label: 'Run By', icon: UserCheck },
  { key: 'rating', label: 'Google Rating', icon: Star },
  { key: 'nearby', label: 'Nearby Centres', icon: Building2 },
  { key: 'overrides', label: 'At-a-Glance Overrides', icon: SlidersHorizontal },
];

const DAYS: { key: keyof NonNullable<CentreProfile['hours']>; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

export default function CentreProfilePage() {
  const [tab, setTab] = useState<TabKey>('identity');
  const [profile, setProfile] = useState<CentreProfile>({ name: 'CITC Centre' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiRequest<CentreProfile>('/admin/settings/centre');
        if (data) setProfile(data);
      } catch (err) {
        setMessage({
          type: 'error',
          text: err instanceof ApiError ? err.message : 'Failed to load Centre Profile',
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await apiRequest<CentreProfile>('/admin/settings/centre', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setProfile(updated);
      setMessage({ type: 'success', text: 'Centre Profile saved and site cache revalidated.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to save Centre Profile',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading Centre Profile...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Centre Profile</h1>
          <p className="text-sm text-slate-500">
            Single source of truth for centre name, address, hours, Google rating, and {'{{centre.*}}'} variables.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Centre Profile
        </button>
      </div>

      {message && (
        <div
          className={`p-3 rounded-lg text-sm border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        {tab === 'identity' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Centre Name *</label>
              <input
                type="text"
                required
                value={profile.name || ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                placeholder="Ahmedabad"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Display Name</label>
              <input
                type="text"
                value={profile.fullName || ''}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                placeholder="CITC Ahmedabad"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={profile.city || ''}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                placeholder="Ahmedabad"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Locality / Area</label>
              <input
                type="text"
                value={profile.area || ''}
                onChange={(e) => setProfile({ ...profile, area: e.target.value })}
                placeholder="Navrangpura"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Short Description (for AI & SEO, max 400 chars)</label>
              <textarea
                rows={3}
                maxLength={400}
                value={profile.shortDescription || ''}
                onChange={(e) => setProfile({ ...profile, shortDescription: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Year Opened</label>
              <input
                type="number"
                value={profile.yearOpened || ''}
                onChange={(e) => setProfile({ ...profile, yearOpened: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <MediaField
                label="Logo Override"
                value={profile.logoOverrideId || ''}
                onChange={(id) => setProfile({ ...profile, logoOverrideId: id || undefined })}
              />
            </div>
          </div>
        )}

        {tab === 'location' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Street Address</label>
              <input
                type="text"
                value={profile.address?.street || ''}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, street: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Area</label>
              <input
                type="text"
                value={profile.address?.area || ''}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, area: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={profile.address?.city || ''}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, city: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={profile.address?.state || ''}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, state: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PIN Code</label>
              <input
                type="text"
                value={profile.address?.pin || ''}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, pin: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Google Maps Embed URL</label>
              <input
                type="url"
                value={profile.mapEmbedUrl || ''}
                onChange={(e) => setProfile({ ...profile, mapEmbedUrl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Google Business Profile URL</label>
              <input
                type="url"
                value={profile.googleBusinessUrl || ''}
                onChange={(e) => setProfile({ ...profile, googleBusinessUrl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <MediaField
                label="Entrance Photo"
                value={profile.entrancePhotoId || ''}
                onChange={(id) => setProfile({ ...profile, entrancePhotoId: id || undefined })}
              />
            </div>
          </div>
        )}

        {tab === 'contact' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Primary Phone</label>
                <input
                  type="text"
                  value={profile.phones?.[0] || ''}
                  onChange={(e) => {
                    const phones = [...(profile.phones || [])];
                    phones[0] = e.target.value;
                    setProfile({ ...profile, phones });
                  }}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={profile.whatsappNumber || ''}
                  onChange={(e) => setProfile({ ...profile, whatsappNumber: e.target.value })}
                  placeholder="+919876543210"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Centre Email</label>
                <input
                  type="email"
                  value={profile.email || ''}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Lead Response Promise</label>
                <input
                  type="text"
                  value={profile.leadResponsePromise || ''}
                  onChange={(e) => setProfile({ ...profile, leadResponsePromise: e.target.value })}
                  placeholder="We call back within 2 working hours"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-2">Opening Hours</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {DAYS.map((d) => (
                  <div key={d.key}>
                    <label className="block text-xs text-slate-600 mb-1">{d.label}</label>
                    <input
                      type="text"
                      value={profile.hours?.[d.key] || ''}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          hours: { ...profile.hours, [d.key]: e.target.value || undefined },
                        })
                      }
                      placeholder={d.key === 'sun' ? 'Closed' : '9 AM – 8 PM'}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'runBy' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Centre Head / Owner Name</label>
              <input
                type="text"
                value={profile.runBy?.name || ''}
                onChange={(e) =>
                  setProfile({ ...profile, runBy: { ...profile.runBy, name: e.target.value } })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
              <input
                type="text"
                value={profile.runBy?.designation || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    runBy: { name: profile.runBy?.name || '', ...profile.runBy, designation: e.target.value },
                  })
                }
                placeholder="Centre Head & Principal Trainer"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Bio</label>
              <textarea
                rows={3}
                value={profile.runBy?.bio || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    runBy: { name: profile.runBy?.name || '', ...profile.runBy, bio: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <MediaField
                label="Photo"
                value={profile.runBy?.photoId || ''}
                onChange={(id) =>
                  setProfile({
                    ...profile,
                    runBy: { name: profile.runBy?.name || '', ...profile.runBy, photoId: id || undefined },
                  })
                }
              />
            </div>
          </div>
        )}

        {tab === 'rating' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Google Rating (1–5)</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={profile.googleRating?.rating ?? ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    googleRating: {
                      placesApiSync: false,
                      ...profile.googleRating,
                      rating: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Review Count</label>
              <input
                type="number"
                value={profile.googleRating?.reviewCount ?? ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    googleRating: {
                      placesApiSync: false,
                      ...profile.googleRating,
                      reviewCount: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">As of Date</label>
              <input
                type="date"
                value={profile.googleRating?.asOfDate || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    googleRating: {
                      placesApiSync: false,
                      ...profile.googleRating,
                      asOfDate: e.target.value || undefined,
                    },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Google Reviews Link</label>
              <input
                type="url"
                value={profile.googleRating?.reviewLink || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    googleRating: {
                      placesApiSync: false,
                      ...profile.googleRating,
                      reviewLink: e.target.value || undefined,
                    },
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'nearby' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">Shown in the footer under &ldquo;Nearby CITC Centres&rdquo;.</p>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    nearbyCentres: [...(profile.nearbyCentres || []), { name: '', city: '', url: 'https://' }],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Centre
              </button>
            </div>
            {(profile.nearbyCentres || []).map((c, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end p-3 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Name</label>
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) => {
                      const list = [...(profile.nearbyCentres || [])];
                      list[idx] = { ...c, name: e.target.value };
                      setProfile({ ...profile, nearbyCentres: list });
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">City</label>
                  <input
                    type="text"
                    value={c.city}
                    onChange={(e) => {
                      const list = [...(profile.nearbyCentres || [])];
                      list[idx] = { ...c, city: e.target.value };
                      setProfile({ ...profile, nearbyCentres: list });
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">URL</label>
                  <input
                    type="text"
                    value={c.url}
                    onChange={(e) => {
                      const list = [...(profile.nearbyCentres || [])];
                      list[idx] = { ...c, url: e.target.value };
                      setProfile({ ...profile, nearbyCentres: list });
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="5 km away"
                    value={c.distance || ''}
                    onChange={(e) => {
                      const list = [...(profile.nearbyCentres || [])];
                      list[idx] = { ...c, distance: e.target.value || undefined };
                      setProfile({ ...profile, nearbyCentres: list });
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const list = (profile.nearbyCentres || []).filter((_, i) => i !== idx);
                      setProfile({ ...profile, nearbyCentres: list });
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'overrides' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Override auto-computed At-a-Glance facts if needed (leave blank to use live database values).
            </p>
            {(
              [
                ['nextBatchDate', 'Next Batch Date'],
                ['feesFrom', 'Fees Starting From'],
                ['trainerCount', 'Trainer Count'],
                ['googleRating', 'Google Rating'],
                ['coursesCount', 'Courses Count'],
                ['placedStudentsCount', 'Placed Students Count'],
              ] as const
            ).map(([key, label]) => {
              const cur = profile.overrides?.[key] || {};
              return (
                <div key={key} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center p-3 border border-slate-200 rounded-lg">
                  <div className="font-medium text-sm text-slate-800">{label}</div>
                  <input
                    type="text"
                    placeholder="Manual value override"
                    value={cur.value || ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        overrides: {
                          ...profile.overrides,
                          [key]: { ...cur, value: e.target.value || undefined },
                        },
                      })
                    }
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={Boolean(cur.hidden)}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          overrides: {
                            ...profile.overrides,
                            [key]: { ...cur, hidden: e.target.checked },
                          },
                        })
                      }
                    />
                    Hide this tile
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </form>
  );
}
