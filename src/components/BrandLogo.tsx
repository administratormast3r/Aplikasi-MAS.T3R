import React from 'react';
import { DEFAULT_LOGO_PATH } from '../data/seedData';

interface BrandLogoProps {
  logoDataUrl: string | null;
  appName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoDataUrl,
  appName,
  size = 'md',
}) => {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'xl'
      ? 'h-16 w-16 rounded-2xl p-1'
      : 'h-9 w-9 rounded-xl';

  const [failed, setFailed] = React.useState(false);
  const resolvedSrc = !failed && logoDataUrl ? logoDataUrl : DEFAULT_LOGO_PATH;

  return (
    <img
      src={resolvedSrc}
      alt={`Logo ${appName}`}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed && logoDataUrl) {
          setFailed(true);
        }
      }}
      className={`${sizeClass} object-contain border border-slate-200 bg-white p-0.5 shrink-0`}
    />
  );
};
