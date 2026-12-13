import React, { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';

export default function NomineeImage({
  src,
  alt = '',
  className = 'h-16 w-16',
  iconClassName = 'h-6 w-6',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-ink-dim ${className}`}
        aria-hidden="true"
      >
        <Gamepad2 className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={98}
      height={66}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-lg border border-line bg-panel object-cover ${className}`}
    />
  );
}
