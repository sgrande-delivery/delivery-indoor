import { CSSProperties } from 'react';

interface BrandIconProps {
  size: number;
  background: string;
  logoSrc: string | null;
  logoFraction: number;
}

export default function BrandIcon({ size, background, logoSrc, logoFraction }: BrandIconProps) {
  const logoSize = Math.round(size * logoFraction);

  const canvasStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    backgroundColor: background,
  };

  return (
    <div style={canvasStyle}>
      {logoSrc && <img src={logoSrc} alt="" width={logoSize} height={logoSize} style={{ objectFit: 'contain' }} />}
    </div>
  );
}
