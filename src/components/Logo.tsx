import React from 'react';
import logoImage from '../assets/URBAN_EYES_LOGO.png';

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <img src={logoImage} alt="Urban Eyes Logo" className={className} />
  );
}
