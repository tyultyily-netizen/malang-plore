import React, { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { MALANG_AREAS } from '../lib/geo';
import { Translations } from '../i18n/translations';
import { GemCategory, LatLngLiteral } from '../types';

interface DropPinModalProps {
  coord: LatLngLiteral;
  onSave: (payload: {
    title: string;
    category: GemCategory;
    area: string;
    note: string;
    isHiddenGem: boolean;
    lat: number;
    lng: number;
  }) => Promise<void>;
  onCancel: () => void;
  t: Translations;
}

export function DropPinModal({ coord, onSave, onCancel, t }: DropPinModalProps) {
  const [title, setTitle] = useState('');
  const [area, setArea] = useState(MALANG_AREAS[0].label);
  const [category, setCategory] = useState<GemCategory>('hidden_gem');
  const [note, setNote] = useState('');
  const [isHiddenGem, setIsHiddenGem] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: title.trim().slice(0, 140),
        category,
        area: area.trim().slice(0, 80) || 'Malang City',
        note: note.trim().slice(0, 500),
        isHiddenGem,
        lat: coord.lat,
        lng: coord.lng,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl border border-[#E2E6E4] bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E6E4] px-5 py-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#B47B2B]" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[#14211E]">
              {t.customPinTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.close}
            className="p-1 text-[#566561] hover:text-[#14211E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs font-mono tabular-nums text-[#566561]">
            {coord.lat.toFixed(5)}, {coord.lng.toFixed(5)}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#14211E] mb-1.5">
              {t.pinName}
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Coban viewpoint parking, Dawn coffee stall..."
              className="w-full rounded-lg border border-[#D4DBD7] bg-white px-3 py-2 text-sm text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#14211E] mb-1.5">
                {t.pinCategory}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GemCategory)}
                className="w-full rounded-lg border border-[#D4DBD7] bg-white px-3 py-2 text-sm text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
              >
                <option value="hidden_gem">Hidden gem</option>
                <option value="cafe">{t.catCafe}</option>
                <option value="hotel">{t.catHotel}</option>
                <option value="attraction">{t.catAttraction}</option>
                <option value="umkm">{t.catUmkm}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#14211E] mb-1.5">
                {t.pinArea}
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-lg border border-[#D4DBD7] bg-white px-3 py-2 text-sm text-[#14211E] focus:border-[#0D6E52] focus:outline-none"
              >
                {MALANG_AREAS.map((a) => (
                  <option key={a.id} value={a.label}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#14211E] mb-1.5">
              {t.pinNote}
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Best arrival hour, entrance fee note, cash-only tip..."
              className="w-full rounded-lg border border-[#D4DBD7] bg-white px-3 py-2 text-sm text-[#14211E] focus:border-[#0D6E52] focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[#14211E] cursor-pointer">
            <input
              type="checkbox"
              checked={isHiddenGem}
              onChange={(e) => setIsHiddenGem(e.target.checked)}
              className="h-4 w-4 accent-[#B47B2B] rounded"
            />
            <span>{t.markHiddenGem}</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#E2E6E4] px-4 py-2 text-sm font-medium text-[#566561] hover:text-[#14211E] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="rounded-lg bg-[#0D6E52] px-4 py-2 text-sm font-medium text-white hover:bg-[#095640] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? '...' : t.savePin}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
