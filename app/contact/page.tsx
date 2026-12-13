import React from 'react';
import type { Metadata } from 'next';
import { getProductionSiteUrl } from '@/lib/constants';
import { ContactClient } from './ContactClient';

export function generateMetadata(): Metadata {
  const canonicalUrl = `${getProductionSiteUrl()}/contact`;
  const description =
    'Connect with our private client concierge for sizing guidance, bespoke requests, and international delivery support.';

  return {
    title: 'Client Concierge | Contact Us',
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title: 'Client Concierge | Contact Us',
      description,
    },
  };
}

export default function ContactPage() {
  return <ContactClient />;
}
