'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  MapPin,
  Heart,
  Package,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Check,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useWishlist } from '@/components/storefront/WishlistContext';
import { useCart } from '@/components/storefront/CartContext';
import { useCurrency } from '@/components/storefront/CurrencyContext';
import { useStoreSettings } from '@/components/storefront/StoreSettingsContext';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export interface AccountProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  phone: string;
  whatsappNumber: string;
  countryCode: 'US' | 'GB' | 'AE' | 'CA';
  createdAt: string | null;
}

export interface AccountAddress {
  id: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  countryCode: 'US' | 'GB' | 'AE' | 'CA';
  phone: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
}

export interface AccountOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  currencyCode: string;
  totalAmount: number;
  createdAt: string;
  itemCount: number;
}

interface AccountDashboardViewProps {
  initialProfile: AccountProfile;
  initialAddresses: AccountAddress[];
  initialOrders: AccountOrder[];
}

type TabKey = 'profile' | 'addresses' | 'wishlist' | 'orders';

const EMPTY_ADDRESS_FORM = {
  addressLine1: '',
  addressLine2: '',
  city: '',
  stateProvince: '',
  postalCode: '',
  countryCode: 'US' as 'US' | 'GB' | 'AE' | 'CA',
  phone: '',
  isDefaultShipping: false,
  isDefaultBilling: false,
};

export function AccountDashboardView({
  initialProfile,
  initialAddresses,
  initialOrders,
}: AccountDashboardViewProps) {
  const router = useRouter();
  const { items: wishlistItems, removeWishlistItem, refreshWishlist } = useWishlist();
  const { refreshCart } = useCart();
  const { formatPrice } = useCurrency();
  const storeSettings = useStoreSettings();

  const [activeTab, setActiveTab] = useState<TabKey>('profile');
  const [signingOut, setSigningOut] = useState(false);

  // Profile state
  const [profile, setProfile] = useState<AccountProfile>(initialProfile);
  const [profileForm, setProfileForm] = useState({
    firstName: initialProfile.firstName,
    lastName: initialProfile.lastName,
    phone: initialProfile.phone,
    whatsappNumber: initialProfile.whatsappNumber,
    countryCode: initialProfile.countryCode,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Addresses state
  const [addresses, setAddresses] = useState<AccountAddress[]>(initialAddresses);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      await Promise.all([refreshWishlist(), refreshCart()]);
      router.push('/auth/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);

    try {
      const res = await fetch('/api/v1/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setProfileMessage({
          type: 'error',
          text: json.error?.message || 'Could not update profile.',
        });
        return;
      }

      setProfile(json.data);
      setProfileMessage({ type: 'success', text: 'Profile updated successfully.' });
      router.refresh();
    } catch {
      setProfileMessage({ type: 'error', text: 'Network error while saving profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewAddressForm = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      countryCode: profile.countryCode,
      isDefaultShipping: addresses.length === 0,
      isDefaultBilling: addresses.length === 0,
    });
    setAddressError(null);
    setShowAddressForm(true);
  };

  const openEditAddressForm = (addr: AccountAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2,
      city: addr.city,
      stateProvince: addr.stateProvince,
      postalCode: addr.postalCode,
      countryCode: addr.countryCode,
      phone: addr.phone,
      isDefaultShipping: addr.isDefaultShipping,
      isDefaultBilling: addr.isDefaultBilling,
    });
    setAddressError(null);
    setShowAddressForm(true);
  };

  const refreshAddresses = async () => {
    const res = await fetch('/api/v1/account/addresses', { cache: 'no-store' });
    const json = await res.json();
    if (res.ok && json.success) {
      setAddresses(json.data);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddress(true);
    setAddressError(null);

    try {
      const endpoint = editingAddressId
        ? `/api/v1/account/addresses/${editingAddressId}`
        : '/api/v1/account/addresses';
      const method = editingAddressId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addressForm),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setAddressError(json.error?.message || 'Unable to save address.');
        return;
      }

      await refreshAddresses();
      setShowAddressForm(false);
      setEditingAddressId(null);
    } catch {
      setAddressError('Network error while saving address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    setAddressError(null);
    try {
      const res = await fetch(`/api/v1/account/addresses/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setAddresses((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      setAddressError('Unable to delete address.');
    }
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { key: 'addresses', label: 'Addresses', icon: <MapPin className="w-4 h-4" />, badge: addresses.length },
    { key: 'wishlist', label: 'Wishlist', icon: <Heart className="w-4 h-4" />, badge: wishlistItems.length },
    { key: 'orders', label: 'Orders', icon: <Package className="w-4 h-4" />, badge: initialOrders.length },
  ];

  return (
    <div className="min-h-screen bg-[#f7f7f7] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Card */}
        <Perspective3DCard className="bg-white rounded-[15px] border border-gray-100 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#e5bc41] font-semibold">
              {storeSettings.storeName} Client Suite
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#3e454c] mt-1">
              {profile.firstName || profile.lastName
                ? `${profile.firstName} ${profile.lastName}`.trim()
                : 'Your Account'}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
              <span>{profile.email}</span>
              {profile.emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Email
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                  Verification Pending
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#3e454c] text-white text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#2c3136] transition-colors disabled:opacity-60"
          >
            {signingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            Sign Out
          </button>
        </Perspective3DCard>

        {/* Tab Navigation */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] transition-all ${
                  active
                    ? 'bg-[#3e454c] text-white shadow-sm'
                    : 'bg-white text-[#3e454c] border border-gray-200 hover:border-[#e5bc41]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      active ? 'bg-[#e5bc41] text-[#3e454c]' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-[15px] border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="font-serif text-xl text-[#3e454c]">Personal Details</h2>
            <p className="text-xs text-gray-500 mt-1">
              Manage your contact details and preferred boutique region. Account email and ID are protected.
            </p>

            {profileMessage && (
              <div
                className={`mt-4 rounded-xl px-4 py-3 text-xs font-medium ${
                  profileMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {profileMessage.text}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.firstName}
                  onChange={(e) => setProfileForm((f) => ({ ...f, firstName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#3e454c] focus:outline-none focus:border-[#e5bc41]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Last Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.lastName}
                  onChange={(e) => setProfileForm((f) => ({ ...f, lastName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#3e454c] focus:outline-none focus:border-[#e5bc41]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Email Address (Protected)
                </label>
                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Preferred Region
                </label>
                <select
                  value={profileForm.countryCode}
                  onChange={(e) =>
                    setProfileForm((f) => ({
                      ...f,
                      countryCode: e.target.value as 'US' | 'GB' | 'AE' | 'CA',
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#3e454c] focus:outline-none focus:border-[#e5bc41]"
                >
                  <option value="US">United States (USD)</option>
                  <option value="GB">United Kingdom (GBP)</option>
                  <option value="AE">United Arab Emirates (AED)</option>
                  <option value="CA">Canada (CAD)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#3e454c] focus:outline-none focus:border-[#e5bc41]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                  WhatsApp Concierge Number
                </label>
                <input
                  type="tel"
                  value={profileForm.whatsappNumber}
                  onChange={(e) => setProfileForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#3e454c] focus:outline-none focus:border-[#e5bc41]"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#e5bc41] text-[#3e454c] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#d8af34] transition-colors disabled:opacity-60"
                >
                  {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'addresses' && (
          <div className="bg-white rounded-[15px] border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl text-[#3e454c]">Saved Addresses</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Manage your default shipping and billing destinations.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewAddressForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3e454c] text-white text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#2c3136] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Address
              </button>
            </div>

            {addressError && (
              <div className="rounded-xl px-4 py-3 text-xs bg-red-50 text-red-700 border border-red-200">
                {addressError}
              </div>
            )}

            {showAddressForm && (
              <form
                onSubmit={handleSaveAddress}
                className="rounded-2xl border border-gray-200 bg-[#f7f7f7]/60 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Address Line 1
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.addressLine1}
                    onChange={(e) => setAddressForm((f) => ({ ...f, addressLine1: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Address Line 2 (Optional)
                  </label>
                  <input
                    type="text"
                    value={addressForm.addressLine2}
                    onChange={(e) => setAddressForm((f) => ({ ...f, addressLine2: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    State / Province
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.stateProvince}
                    onChange={(e) => setAddressForm((f) => ({ ...f, stateProvince: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm((f) => ({ ...f, postalCode: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Country
                  </label>
                  <select
                    value={addressForm.countryCode}
                    onChange={(e) =>
                      setAddressForm((f) => ({
                        ...f,
                        countryCode: e.target.value as 'US' | 'GB' | 'AE' | 'CA',
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  >
                    <option value="US">United States</option>
                    <option value="GB">United Kingdom</option>
                    <option value="AE">United Arab Emirates</option>
                    <option value="CA">Canada</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1">
                    Delivery Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3e454c] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefaultShipping}
                      onChange={(e) => setAddressForm((f) => ({ ...f, isDefaultShipping: e.target.checked }))}
                      className="rounded border-gray-300"
                    />
                    Default Shipping Address
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3e454c] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefaultBilling}
                      onChange={(e) => setAddressForm((f) => ({ ...f, isDefaultBilling: e.target.checked }))}
                      className="rounded border-gray-300"
                    />
                    Default Billing Address
                  </label>
                </div>

                <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddressForm(false);
                      setEditingAddressId(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:bg-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#e5bc41] text-[#3e454c] text-xs font-bold uppercase tracking-wider hover:bg-[#d8af34] disabled:opacity-60"
                  >
                    {savingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {editingAddressId ? 'Update Address' : 'Save Address'}
                  </button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-500">
                No saved addresses yet. Add your preferred shipping or billing address above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-2xl border border-gray-200 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {addr.isDefaultShipping && (
                          <span className="px-2 py-0.5 rounded-full bg-[#e5bc41]/25 text-[#3e454c] text-[10px] font-bold uppercase tracking-wider">
                            Default Shipping
                          </span>
                        )}
                        {addr.isDefaultBilling && (
                          <span className="px-2 py-0.5 rounded-full bg-[#3e454c]/10 text-[#3e454c] text-[10px] font-bold uppercase tracking-wider">
                            Default Billing
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#3e454c]">{addr.addressLine1}</p>
                      {addr.addressLine2 && <p className="text-xs text-gray-600">{addr.addressLine2}</p>}
                      <p className="text-xs text-gray-600">
                        {addr.city}
                        {addr.stateProvince ? `, ${addr.stateProvince}` : ''} {addr.postalCode}
                      </p>
                      <p className="text-xs text-gray-500">Country: {addr.countryCode}</p>
                      {addr.phone && <p className="text-xs text-gray-500">Phone: {addr.phone}</p>}
                    </div>

                    <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => openEditAddressForm(addr)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3e454c] hover:text-[#e5bc41]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div className="bg-white rounded-[15px] border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-serif text-xl text-[#3e454c]">Saved Wishlist</h2>
              <p className="text-xs text-gray-500 mt-1">
                Pieces synchronized with the live {storeSettings.storeName} catalog.
              </p>
            </div>

            {wishlistItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 py-10 px-4 text-center space-y-3">
                <p className="text-sm text-gray-500">Your wishlist is currently empty.</p>
                <Link
                  href="/shop/woman-handbags"
                  className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#3e454c] text-white text-xs font-semibold uppercase tracking-[0.15em]"
                >
                  Explore Collections
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[375px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {wishlistItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-gray-200 p-3 sm:p-4 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="aspect-[4/3] rounded-xl bg-[#f7f7f7] overflow-hidden mb-3 flex items-center justify-center">
                        {item.primaryImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.primaryImage}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs uppercase tracking-widest text-gray-400">
                            {storeSettings.storeName}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/product/${item.slug}`}
                        className="font-serif text-base text-[#3e454c] hover:text-[#e5bc41] transition-colors block truncate"
                      >
                        {item.title}
                      </Link>
                      <p className="text-sm font-semibold text-[#3e454c] mt-1">
                        {formatPrice(item.basePriceUsd)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                      <Link
                        href={`/product/${item.slug}`}
                        className="text-xs font-semibold uppercase tracking-wider text-[#3e454c] hover:text-[#e5bc41]"
                      >
                        View Piece
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeWishlistItem(item.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="bg-white rounded-[15px] border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-serif text-xl text-[#3e454c]">Order History</h2>
              <p className="text-xs text-gray-500 mt-1">
                Orders placed under your {storeSettings.storeName} account.
              </p>
            </div>

            {initialOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 py-10 text-center space-y-3">
                <p className="text-sm text-gray-500">You have not placed any orders yet.</p>
                <Link
                  href="/shop/woman-handbags"
                  className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#3e454c] text-white text-xs font-semibold uppercase tracking-[0.15em]"
                >
                  Browse Catalog
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {initialOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#3e454c]">{order.orderNumber}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString()} &middot; {order.itemCount} item
                        {order.itemCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] font-semibold uppercase tracking-wider text-[#3e454c]">
                        {order.status}
                      </span>
                      <span className="text-sm font-bold text-[#3e454c]">
                        {order.currencyCode} {order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
