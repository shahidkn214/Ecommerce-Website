'use client';

import React, { useState } from 'react';
import { Mail, Phone, Clock, MapPin, Check, Send, MessageCircle } from 'lucide-react';
import { useStoreSettings } from '@/components/storefront/StoreSettingsContext';
import { Perspective3DCard } from '@/components/storefront/Perspective3DCard';

export function ContactClient() {
  const storeSettings = useStoreSettings();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    country: 'United States',
    inquiryType: 'Product Sizing & Fit',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const baseWaNumber = storeSettings.whatsappNumber.replace(/[^0-9]/g, '');
  const waUrl = `https://wa.me/${baseWaNumber}?text=${encodeURIComponent(
    `Hello ${storeSettings.storeName}, I would like to connect with a private concierge stylist.`
  )}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-[#f7f7f7] min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 md:px-8 max-w-6xl space-y-12">
        {/* Page Header */}
        <div className="text-center max-w-xl mx-auto space-y-2.5">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#e5bc41] bg-[#3e454c] px-3 py-1 rounded-full font-sans font-semibold inline-block">
            Client Services &amp; Salon Support
          </span>
          <h1 className="text-4xl md:text-5xl font-serif text-[#3e454c] tracking-tight">
            Client Concierge
          </h1>
          <p className="text-xs sm:text-sm text-[#6e757c] font-sans leading-relaxed">
            Our senior stylists and private fitting specialists are at your disposal for sizing guidance, custom requests, and international delivery updates.
          </p>
        </div>

        {/* Main Contact Grid (2 Columns with Sticky Scrollable Sidebar) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: 3D Elevated Contact Form (7 Columns) */}
          <div className="lg:col-span-7">
            <Perspective3DCard
              maxTilt={3}
              scaleOnHover={1.005}
              glareOpacity={0.08}
              className="rounded-[15px] shadow-[0_24px_50px_-14px_rgba(62,69,76,0.14)]"
            >
              <div className="bg-white p-6 md:p-10 rounded-[15px] border border-[#eaeaea]">
                <h2 className="text-2xl font-serif text-[#3e454c] mb-1">
                  Send a Private Inquiry
                </h2>
                <p className="text-xs text-[#6e757c] font-sans mb-7">
                  We reply within 12 hours on business days across all supported timezones.
                </p>

                {submitted ? (
                  <div className="p-8 text-center space-y-3 bg-[#f7f7f7] rounded-[12px] border border-[#eaeaea]">
                    <div className="w-11 h-11 rounded-full bg-[#3e454c] text-[#e5bc41] flex items-center justify-center mx-auto">
                      <Check className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-xl text-[#3e454c]">
                      Inquiry Received
                    </h3>
                    <p className="text-xs text-[#6e757c] font-sans max-w-sm mx-auto leading-relaxed">
                      Thank you, {formData.name}. A senior client concierge associate will review your inquiry and reply via email within 12 hours.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5 text-xs font-sans">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                          Your Name
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Ms. Jane Doe"
                          className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c] transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="name@domain.com"
                          className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c] transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                          Destination Country
                        </label>
                        <select
                          value={formData.country}
                          onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                          className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c] transition-all"
                        >
                          <option value="United States">United States (USD)</option>
                          <option value="United Kingdom">United Kingdom (GBP)</option>
                          <option value="United Arab Emirates">United Arab Emirates (AED)</option>
                          <option value="Canada">Canada (CAD)</option>
                          <option value="Other">Other International</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                          Inquiry Nature
                        </label>
                        <select
                          value={formData.inquiryType}
                          onChange={(e) => setFormData({ ...formData, inquiryType: e.target.value })}
                          className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c] transition-all"
                        >
                          <option value="Product Sizing & Fit">Product Sizing &amp; Fit</option>
                          <option value="International Delivery Schedule">International Delivery Schedule</option>
                          <option value="Custom / Bespoke Order">Custom / Bespoke Order</option>
                          <option value="Exchanges & Returns">Exchanges &amp; Returns</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[#3e454c] font-semibold mb-1.5 uppercase text-[10px] tracking-wider">
                        Your Message
                      </label>
                      <textarea
                        rows={5}
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Please describe your styling requirements, size questions, or piece of interest..."
                        className="w-full p-3 bg-[#f7f7f7] border border-[#e2e5e8] rounded-lg text-[#3e454c] focus:outline-none focus:bg-white focus:border-[#3e454c] transition-all"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 bg-[#3e454c] hover:bg-[#2d3339] text-[#e5bc41] text-xs font-sans uppercase tracking-widest font-semibold rounded-lg transition-all shadow-sm flex items-center justify-center gap-2"
                    >
                      <span>Transmit Inquiry</span>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </div>
            </Perspective3DCard>
          </div>

          {/* Right: Sticky Scrollable 3D Concierge Cards (5 Columns) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            {/* WhatsApp Concierge 3D Card */}
            {storeSettings.whatsappOrderingEnabled && (
              <Perspective3DCard
                maxTilt={5}
                scaleOnHover={1.015}
                glareOpacity={0.14}
                className="rounded-[15px] shadow-[0_20px_44px_-12px_rgba(62,69,76,0.18)]"
              >
                <div className="p-6 md:p-7 rounded-[15px] bg-[#3e454c] text-white space-y-4">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#e5bc41] font-sans font-semibold block">
                    Personal Shopping Assistance
                  </span>
                  <h3 className="font-serif text-2xl font-normal text-white">
                    Private Concierge via WhatsApp
                  </h3>
                  <p className="text-xs text-white/80 font-sans leading-relaxed">
                    Inquire regarding sizing, Italian leather care, or international express delivery directly with our atelier specialists.
                  </p>
                  <div className="pt-1">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#e5bc41] hover:bg-[#d8af34] text-[#3e454c] text-xs font-sans uppercase tracking-wider font-semibold rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Contact Concierge</span>
                    </a>
                  </div>
                </div>
              </Perspective3DCard>
            )}

            {/* Direct Communication Channels 3D Card */}
            <Perspective3DCard
              maxTilt={5}
              scaleOnHover={1.015}
              glareOpacity={0.1}
              className="rounded-[15px] shadow-[0_18px_40px_-14px_rgba(62,69,76,0.12)]"
            >
              <div className="p-6 md:p-7 rounded-[15px] bg-white border border-[#eaeaea] space-y-5">
                <h3 className="font-serif text-xl text-[#3e454c]">
                  Direct Concierge Coordinates
                </h3>

                <div className="space-y-4 text-xs font-sans text-[#6e757c]">
                  {storeSettings.contactEmail && (
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-[#e5bc41] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[#3e454c] font-semibold mb-0.5">
                          Concierge Email
                        </span>
                        <a
                          href={`mailto:${storeSettings.contactEmail}`}
                          className="hover:text-[#3e454c] underline"
                        >
                          {storeSettings.contactEmail}
                        </a>
                      </div>
                    </div>
                  )}

                  {storeSettings.contactPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#e5bc41] shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[#3e454c] font-semibold mb-0.5">
                          Concierge Phone
                        </span>
                        <span>{storeSettings.contactPhone}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#e5bc41] shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[#3e454c] font-semibold mb-0.5">
                        Salon Hours
                      </span>
                      <span>Monday &ndash; Saturday, 09:00 &ndash; 20:00 (GMT+1)</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#e5bc41] shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[#3e454c] font-semibold mb-0.5">
                        Atelier &amp; International Dispatch
                      </span>
                      <span>Milan &amp; Paris Studios &bull; Worldwide Express</span>
                    </div>
                  </div>
                </div>
              </div>
            </Perspective3DCard>
          </div>
        </div>
      </div>
    </div>
  );
}
