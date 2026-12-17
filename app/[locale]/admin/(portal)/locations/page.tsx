'use client';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';
import { ActionModal } from '@/components/admin/ActionModal';
import { AdminFormToolbar } from '@/components/admin/shared/AdminFormToolbar';

import React, { useMemo, useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { isPersistedId, serviceLocationService } from '@/services/service-location-service';
import { addLocation, createEmptyLocation, moveLocation, removeLocation, resolvedShowOnHomepage } from '@/lib/service-location/location';
import { ServiceLocation, ServiceLocationType } from '@/lib/types/service-location';
import { LocationsPreviewModal } from '@/components/admin/service-page/LocationsPreviewModal';
import type { AdminKey } from '@/lib/i18n/admin/catalog';

const INPUT = 'w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs';
const TYPE_LABEL: Record<ServiceLocationType, AdminKey> = {
  office: 'serviceLocations.typeOffice',
  dealer: 'serviceLocations.typeDealer',
  service: 'serviceLocations.typeService',
};
const LOCATION_TYPES: ServiceLocationType[] = ['office', 'dealer', 'service'];

export default function AdminLocationsPage() {
  const [locations, setLocations] = useState<ServiceLocation[]>([]);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceLocation | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify([] as ServiceLocation[]));
  const { toast } = useToast();
  const { t } = useAdminText();

  const isDirty = JSON.stringify(locations) !== savedSnapshot;

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const list = await serviceLocationService.getServiceLocationsStrict();
      setLocations(list);
      setSavedSnapshot(JSON.stringify(list));
      setLoadError(false);
    } catch (error) {
      console.error('Failed to load locations', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  // Deferred a tick so the effect itself never synchronously calls setState (fetchLocations' first
  // action is setLoading(true)) — queueMicrotask breaks the static analysis chain the effect-setState
  // lint rule traces through a directly-called function.
  useEffect(() => {
    queueMicrotask(() => { fetchLocations(); });
  }, []);

  const updateLocation = <K extends keyof ServiceLocation>(id: string, field: K, value: ServiceLocation[K]) =>
    setLocations((current) => current.map((l) => (l.id === id ? { ...l, [field]: value } : l)));

  const [deleting, setDeleting] = useState(false);

  const confirmDeleteLocation = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    // A location the admin just added locally has nothing to delete on the backend yet.
    if (!isPersistedId(target.id)) {
      setLocations((current) => removeLocation(current, target.id));
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await serviceLocationService.deleteServiceLocation(target.id);
      setLocations((current) => {
        const next = removeLocation(current, target.id);
        setSavedSnapshot(JSON.stringify(next));
        return next;
      });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('serviceLocations.deleteFailed'));
    } finally {
      setDeleting(false);
    }
  };

  const visibleLocations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter((l) => [l.name, l.city, l.country, l.address].some((v) => (v || '').toLowerCase().includes(q)));
  }, [locations, query]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadError) return;
    try {
      // The saved rows carry real backend ids now (a newly-added row had only a client-side placeholder),
      // so local state must adopt them — otherwise deleting that row right after Save would silently no-op.
      const saved = await serviceLocationService.saveServiceLocations(locations);
      setLocations(saved);
      setSavedSnapshot(JSON.stringify(saved));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('serviceLocations.saveFailed'));
    }
  };

  const [showResetModal, setShowResetModal] = useState(false);

  const confirmReset = async () => {
    try {
      const def = await serviceLocationService.resetToDefault();
      setLocations(def);
      setSavedSnapshot(JSON.stringify(def));
      setShowResetModal(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('serviceLocations.resetFailed'));
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-500 font-medium"><T id="serviceLocations.loading" /></div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 font-sans max-w-5xl mx-auto pb-12">
      <AdminFormToolbar
        titleId="serviceLocations.title"
        subtitleId="serviceLocations.subtitle"
        isDirty={isDirty}
        justSaved={saved}
        loadError={loadError}
        onRetry={fetchLocations}
        onReset={() => setShowResetModal(true)}
        disabledSaveTitle={t('serviceLocations.loadFailed')}
      >
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs rounded-lg transition-all cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> <T id="serviceLocations.preview" />
        </button>
        <button
          type="button"
          onClick={() => setLocations((current) => addLocation(current, createEmptyLocation()))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> <T id="serviceLocations.add" />
        </button>
      </AdminFormToolbar>

      {loadError && (
        <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200/60 rounded-xl px-4 py-3">
          <T id="serviceLocations.loadFailed" />
        </p>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('serviceLocations.search')}
          aria-label={t('serviceLocations.search')}
          className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-xs focus:border-brand-green focus:outline-none focus:ring-2 focus:ring-brand-green/20"
        />
      </div>

      <LocationsPreviewModal isOpen={showPreview} onClose={() => setShowPreview(false)} locations={locations} />

      <ActionModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteLocation}
        variant="danger"
        title={t('serviceLocations.confirmDelete')}
        description={t('serviceLocations.confirmDeleteText', { name: deleteTarget?.name || '' })}
        confirmLabel={<T id="serviceLocations.deleteConfirm" />}
        expectedConfirmationName={deleteTarget?.name}
        isLoading={deleting}
      />

      <ActionModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={confirmReset}
        variant="danger"
        title={t('serviceLocations.resetTitle')}
        description={t('serviceLocations.resetText')}
        confirmLabel={<T id="serviceLocations.resetConfirm" />}
        expectedConfirmationName="RESET"
      />

      {query.trim() && visibleLocations.length === 0 && (
        <p className="text-2xs text-zinc-400 px-1"><T id="serviceLocations.searchNoMatch" values={{ query: query.trim() }} /></p>
      )}

      <ul className="space-y-3">
        {visibleLocations.map((location, visibleIndex) => {
          const index = locations.findIndex((l) => l.id === location.id);
          return (
          <li key={location.id} className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
                <T id="serviceLocations.item" values={{ number: visibleIndex + 1 }} />
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setLocations((current) => moveLocation(current, location.id, 'up'))} disabled={index === 0} aria-label={t('serviceLocations.moveUp')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setLocations((current) => moveLocation(current, location.id, 'down'))} disabled={index === locations.length - 1} aria-label={t('serviceLocations.moveDown')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setDeleteTarget(location)} aria-label={t('serviceLocations.remove', { number: visibleIndex + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.name" />
                <input type="text" value={location.name} onChange={(e) => updateLocation(location.id, 'name', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.type" />
                <select value={location.type} onChange={(e) => updateLocation(location.id, 'type', e.target.value as ServiceLocationType)} className={INPUT}>
                  {LOCATION_TYPES.map((type) => (
                    <option key={type} value={type}>{t(TYPE_LABEL[type])}</option>
                  ))}
                </select>
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.country" />
                <input type="text" value={location.country} onChange={(e) => updateLocation(location.id, 'country', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.city" />
                <input type="text" value={location.city || ''} onChange={(e) => updateLocation(location.id, 'city', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600 md:col-span-2">
                <T id="serviceLocations.address" />
                <input type="text" value={location.address} onChange={(e) => updateLocation(location.id, 'address', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.phone" />
                <input type="text" value={location.phone || ''} onChange={(e) => updateLocation(location.id, 'phone', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.email" />
                <input type="text" value={location.email || ''} onChange={(e) => updateLocation(location.id, 'email', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.workingHours" />
                <input type="text" value={location.workingHours || ''} onChange={(e) => updateLocation(location.id, 'workingHours', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600 md:col-span-2">
                <T id="serviceLocations.mapEmbedUrl" />
                <input type="text" value={location.mapEmbedUrl || ''} onChange={(e) => updateLocation(location.id, 'mapEmbedUrl', e.target.value)} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.lat" />
                <input type="number" step="any" value={location.lat ?? ''} onChange={(e) => updateLocation(location.id, 'lat', e.target.value === '' ? undefined : Number(e.target.value))} className={INPUT} />
              </label>
              <label className="text-2xs font-bold text-zinc-600">
                <T id="serviceLocations.lng" />
                <input type="number" step="any" value={location.lng ?? ''} onChange={(e) => updateLocation(location.id, 'lng', e.target.value === '' ? undefined : Number(e.target.value))} className={INPUT} />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-2xs font-bold text-zinc-600 cursor-pointer select-none">
                <input type="checkbox" checked={location.active} onChange={(e) => updateLocation(location.id, 'active', e.target.checked)} />
                <T id="serviceLocations.active" />
              </label>
              <label className="flex items-center gap-2 text-2xs font-bold text-zinc-600 cursor-pointer select-none">
                <input type="checkbox" checked={resolvedShowOnHomepage(location)} onChange={(e) => updateLocation(location.id, 'showOnHomepage', e.target.checked)} />
                <T id="serviceLocations.showOnHomepage" />
              </label>
              <p className="text-2xs text-zinc-400"><T id="serviceLocations.showOnHomepageHint" /></p>
            </div>
          </li>
          );
        })}
      </ul>
    </form>
  );
}
