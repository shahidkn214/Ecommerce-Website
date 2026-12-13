import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export function CollectionBreadcrumb({ categoryName }: { categoryName: string }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-[#6e757c] font-sans"
    >
      <Link href="/" className="hover:text-[#3e454c] transition-colors">
        Home
      </Link>
      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
      <span className="text-[#3e454c] font-medium" aria-current="page">
        {categoryName}
      </span>
    </nav>
  );
}
