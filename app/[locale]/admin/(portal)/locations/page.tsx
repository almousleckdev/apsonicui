'use client';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';

import React, { useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { serviceLocationService } from '@/services/service-location-service';
import { addLocation, createEmptyLocation, moveLocation, removeLocation, resolvedShowOnHomepage } from '@/lib/service-location/location';
import { ServiceLocation, ServiceLocationType } from '@/lib/types/service-location';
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
  const { toast } = useToast();
  const { t } = useAdminText();

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const list = await serviceLocationService.getServiceLocationsStrict();
      setLocations(list);
      setLoadError(false);
    } catch (error) {
      console.error('Failed to load locations', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const updateLocation = <K extends keyof ServiceLocation>(id: string, field: K, value: ServiceLocation[K]) =>
    setLocations((current) => current.map((l) => (l.id === id ? { ...l, [field]: value } : l)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadError) return;
    try {
      await serviceLocationService.saveServiceLocations(locations);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('serviceLocations.saveFailed'));
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-500 font-medium"><T id="serviceLocations.loading" /></div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 font-sans max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-zinc-100 shadow-sm">
        <div>
          <h1 className="text-base font-extrabold text-zinc-900 tracking-tight"><T id="serviceLocations.title" layout="stack" /></h1>
          <p className="text-2xs text-zinc-500 font-medium"><T id="serviceLocations.subtitle" /></p>
        </div>

        <div className="flex items-center gap-3">
          {loadError && (
            <button
              type="button"
              onClick={fetchLocations}
              className="inline-flex items-center gap-2 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer"
            >
              <T id="serviceLocations.retry" />
            </button>
          )}
          {saved && (
            <span className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold bg-emerald-50 px-3.5 py-2.5 rounded-xl border border-emerald-200/60 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-brand-green" /> <T id="serviceLocations.saved" />
            </span>
          )}
          <button
            type="button"
            onClick={() => setLocations((current) => addLocation(current, createEmptyLocation()))}
            className="inline-flex items-center gap-2 px-3 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-2xs uppercase tracking-wider rounded-lg transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> <T id="serviceLocations.add" />
          </button>
          <button
            type="submit"
            disabled={loadError}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-green text-white font-bold text-2xs uppercase tracking-wider rounded-lg hover:bg-green-700 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save className="w-3.5 h-3.5" /> <T id="serviceLocations.save" />
          </button>
        </div>
      </div>

      {loadError && (
        <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200/60 rounded-xl px-4 py-3">
          <T id="serviceLocations.loadFailed" />
        </p>
      )}

      <ul className="space-y-3">
        {locations.map((location, index) => (
          <li key={location.id} className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-2xs font-extrabold uppercase tracking-widest text-zinc-400">
                <T id="serviceLocations.item" values={{ number: index + 1 }} />
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setLocations((current) => moveLocation(current, location.id, 'up'))} disabled={index === 0} aria-label={t('serviceLocations.moveUp')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setLocations((current) => moveLocation(current, location.id, 'down'))} disabled={index === locations.length - 1} aria-label={t('serviceLocations.moveDown')} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200/70 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setLocations((current) => removeLocation(current, location.id))} aria-label={t('serviceLocations.remove', { number: index + 1 })} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer">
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
        ))}
      </ul>
    </form>
  );
}
