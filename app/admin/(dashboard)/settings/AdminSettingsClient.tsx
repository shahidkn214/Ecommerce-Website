'use client';

import React, { useState } from 'react';
import {
  Store,
  Globe,
  ShoppingCart,
  Mail,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import type { AdminStoreSettingsPayload } from '@/lib/data/adminDashboard';

interface AdminSettingsClientProps {
  initialData: AdminStoreSettingsPayload;
  initialError?: string | null;
}

const COUNTRY_OPTIONS = [
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'AE', label: 'United Arab Emirates (AE)' },
  { code: 'CA', label: 'Canada (CA)' },
] as const;

const CURRENCY_OPTIONS = ['USD', 'GBP', 'AED', 'CAD'] as const;

const TIMEZONE_OPTIONS = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Asia/Dubai',
];

const LOCALE_OPTIONS = ['en-US', 'en-GB', 'en-AE', 'en-CA'];

export function AdminSettingsClient({
  initialData,
  initialError = null,
}: AdminSettingsClientProps) {
  const [contactEmail, setContactEmail] = useState(initialData.settings.contactEmail);
  const [contactPhone, setContactPhone] = useState(initialData.settings.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(initialData.settings.whatsappNumber);

  const [defaultCurrency, setDefaultCurrency] = useState<'USD' | 'GBP' | 'AED' | 'CAD'>(
    initialData.settings.defaultCurrency
  );
  const [activeCurrencies, setActiveCurrencies] = useState<string[]>(() => {
    const active = initialData.currencies
      .filter((c) => c.is_active)
      .map((c) => c.currency_code);
    return active.length > 0 ? active : ['USD', 'GBP', 'AED', 'CAD'];
  });
  const [storeCountry, setStoreCountry] = useState<'US' | 'GB' | 'AE' | 'CA'>(
    initialData.settings.storeCountry
  );
  const [timezone, setTimezone] = useState(initialData.settings.timezone);
  const [locale, setLocale] = useState(initialData.settings.locale);

  const [minimumOrderAmountUsd, setMinimumOrderAmountUsd] = useState(
    String(initialData.settings.minimumOrderAmountUsd)
  );
  const [allowGuestCheckout, setAllowGuestCheckout] = useState(
    initialData.settings.allowGuestCheckout
  );
  const [whatsappOrderingEnabled, setWhatsappOrderingEnabled] = useState(
    initialData.settings.whatsappOrderingEnabled
  );

  const [tableAvailable, setTableAvailable] = useState(initialData.settingsTableAvailable);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const toggleCurrency = (code: string) => {
    if (code === 'USD') return; // USD is base ledger currency
    setActiveCurrencies((prev) => {
      if (prev.includes(code)) {
        const next = prev.filter((c) => c !== code);
        if (defaultCurrency === code) {
          setDefaultCurrency('USD');
        }
        return next;
      }
      return [...prev, code];
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedMin = Number(minimumOrderAmountUsd);
    if (Number.isNaN(parsedMin) || parsedMin < 0) {
      setErrorMsg('Minimum order amount must be 0 or greater.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/v1/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactEmail: contactEmail.trim() || null,
          contactPhone: contactPhone.trim() || null,
          whatsappNumber: whatsappNumber.trim() || null,
          defaultCurrency,
          activeCurrencies,
          storeCountry,
          timezone,
          locale,
          minimumOrderAmountUsd: parsedMin,
          allowGuestCheckout,
          whatsappOrderingEnabled,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error?.message || 'Unable to save store settings.');
        return;
      }
      setTableAvailable(true);
      setSuccessMsg('Store settings saved successfully.');
    } catch {
      setErrorMsg('Network error saving store settings.');
    } finally {
      setSaving(false);
    }
  };

  const emailStatus = initialData.emailStatus;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e2e5e8]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#6e757c] font-sans font-semibold block">
            Configuration
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#3e454c] mt-0.5">
            Store Settings
          </h1>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-wider font-semibold transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {!tableAvailable && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-sans">
          <strong>Database Notice:</strong> The <code className="font-mono">store_settings</code>{' '}
          table is not yet initialized in Supabase. Apply{' '}
          <code className="font-mono">supabase/migrations/20261212010000_store_settings.sql</code>{' '}
          to persist changes.
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-sans">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-sans">
          {successMsg}
        </div>
      )}

      {/* 1. Store Contact Information */}
      <section className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-5 text-xs font-sans">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#3e454c]">
          <Store className="w-4 h-4 text-[#e5bc41]" />
          <span>Contact & Concierge Channels</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Contact Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="concierge@yourdomain.com"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Contact Phone
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+1 555 010 0000"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              WhatsApp Concierge Number
            </label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+1234567890"
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>
        </div>
      </section>

      {/* 2. Store & Regional Configuration */}
      <section className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-5 text-xs font-sans">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#3e454c]">
          <Globe className="w-4 h-4 text-[#e5bc41]" />
          <span>Store & Regional Configuration</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Default Currency
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) =>
                setDefaultCurrency(e.target.value as 'USD' | 'GBP' | 'AED' | 'CAD')
              }
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {CURRENCY_OPTIONS.filter((c) => activeCurrencies.includes(c)).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Store Country
            </label>
            <select
              value={storeCountry}
              onChange={(e) => setStoreCountry(e.target.value as 'US' | 'GB' | 'AE' | 'CA')}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Locale
            </label>
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c]"
            >
              {LOCALE_OPTIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c]">
            Supported Currencies (USD base ledger is always active)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(initialData.currencies.length > 0
              ? initialData.currencies
              : CURRENCY_OPTIONS.map((code) => ({
                  currency_code: code,
                  currency_name: code,
                  symbol: code,
                  exchange_rate_to_usd: 1,
                  safety_buffer_pct: 0,
                  is_active: true,
                }))
            ).map((cur) => {
              const checked = activeCurrencies.includes(cur.currency_code);
              const isUsd = cur.currency_code === 'USD';
              return (
                <label
                  key={cur.currency_code}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    checked
                      ? 'border-[#3e454c] bg-[#f7f7f7]'
                      : 'border-[#eaeaea] bg-white'
                  } ${isUsd ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div>
                    <span className="font-semibold text-[#3e454c] block">
                      {cur.currency_code} ({cur.symbol})
                    </span>
                    <span className="text-[11px] text-[#6e757c]">
                      Rate: {cur.exchange_rate_to_usd}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isUsd}
                    onChange={() => toggleCurrency(cur.currency_code)}
                    className="rounded border-gray-300"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Order, Shopping & Shipping Visibility */}
      <section className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-5 text-xs font-sans">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#3e454c]">
          <ShoppingCart className="w-4 h-4 text-[#e5bc41]" />
          <span>Order, Shopping & Shipping Settings</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block font-semibold uppercase text-[10px] tracking-wider text-[#3e454c] mb-1.5">
              Minimum Order Amount (USD)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={minimumOrderAmountUsd}
              onChange={(e) => setMinimumOrderAmountUsd(e.target.value)}
              className="w-full p-2.5 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c]"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-[#3e454c] font-medium pt-4 md:pt-5">
            <input
              type="checkbox"
              checked={allowGuestCheckout}
              onChange={(e) => setAllowGuestCheckout(e.target.checked)}
              className="rounded border-gray-300"
            />
            <span>Allow Guest Checkout</span>
          </label>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-[#3e454c] font-medium pt-2 md:pt-5">
            <input
              type="checkbox"
              checked={whatsappOrderingEnabled}
              onChange={(e) => setWhatsappOrderingEnabled(e.target.checked)}
              className="rounded border-gray-300"
            />
            <span>Enable WhatsApp Concierge Ordering</span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#eaeaea] space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold text-[#6e757c]">
            <Truck className="w-3.5 h-3.5" />
            <span>Configured Shipping Zones (Read-Only)</span>
          </div>

          {initialData.shippingZones.length === 0 ? (
            <p className="text-[#6e757c]">No shipping zones loaded from database.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#eaeaea] text-[10px] uppercase tracking-wider text-[#6e757c]">
                    <th className="py-2 pr-4">Country</th>
                    <th className="py-2 pr-4">Flat Rate (USD)</th>
                    <th className="py-2 pr-4">Free Threshold (USD)</th>
                    <th className="py-2 pr-4">Transit</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaeaea]">
                  {initialData.shippingZones.map((z) => (
                    <tr key={z.id}>
                      <td className="py-2.5 pr-4 font-medium text-[#3e454c]">
                        {z.country_name} ({z.country_code})
                      </td>
                      <td className="py-2.5 pr-4 text-[#3e454c]">
                        ${z.express_flat_rate_usd.toFixed(2)}
                      </td>
                      <td className="py-2.5 pr-4 text-[#6e757c]">
                        {z.free_shipping_threshold_usd !== null
                          ? `$${z.free_shipping_threshold_usd.toFixed(2)}`
                          : 'None'}
                      </td>
                      <td className="py-2.5 pr-4 text-[#6e757c]">
                        {z.estimated_transit_days_min}–{z.estimated_transit_days_max} days
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            z.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {z.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 4. Email Provider Status (Read-Only, Secrets Hidden) */}
      <section className="bg-white p-5 sm:p-7 rounded-[15px] border border-[#eaeaea] space-y-4 text-xs font-sans">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#3e454c]">
            <Mail className="w-4 h-4 text-[#e5bc41]" />
            <span>Transactional Email Configuration (Read-Only)</span>
          </div>

          {emailStatus.status === 'configured' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" />
              Configured
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-amber-50 text-amber-800 border border-amber-200">
              <AlertTriangle className="w-3 h-3" />
              {emailStatus.status === 'mock' ? 'Mock Mode' : 'Not Configured'}
            </span>
          )}
        </div>

        <p className="text-[#6e757c]">{emailStatus.statusNote}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-[#f7f7f7] border border-[#eaeaea]">
            <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block">
              Provider Mode
            </span>
            <span className="font-mono font-semibold text-[#3e454c]">
              {emailStatus.provider}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#f7f7f7] border border-[#eaeaea]">
            <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block">
              API Key
            </span>
            <span className="font-semibold text-[#3e454c]">
              {emailStatus.apiKeyConfigured ? 'Set (Hidden)' : 'Not Set'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#f7f7f7] border border-[#eaeaea]">
            <span className="text-[10px] uppercase tracking-wider text-[#6e757c] block">
              Verified Sender Address
            </span>
            <span className="font-semibold text-[#3e454c]">
              {emailStatus.fromAddressConfigured ? 'Configured' : 'Not Configured'}
            </span>
          </div>
        </div>
      </section>
    </form>
  );
}
