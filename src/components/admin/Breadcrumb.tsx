'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumb() {
  const pathname = usePathname();
  
  if (!pathname) return null;

  // Split by '/' and remove empty strings
  const segments = pathname.split('/').filter(Boolean);

  // Capitalize first letter of each segment
  const formatSegment = (segment: string) => {
    if (segment === 'tax-charges') return 'Tax & Charges';
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  };

  return (
    <nav className="flex items-center gap-1 text-sm">
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;
        const href = '/' + segments.slice(0, index + 1).join('/');
        
        return (
          <React.Fragment key={href}>
            {index > 0 && <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />}
            {isLast ? (
              <span className="text-gray-900 dark:text-gray-100 font-semibold">
                {formatSegment(segment)}
              </span>
            ) : (
              <Link 
                href={href}
                className="text-gray-500 dark:text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 transition-colors duration-200"
              >
                {formatSegment(segment)}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
