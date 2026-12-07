import { Star } from 'lucide-react';

interface StarsProps {
  count: number;
  size?: number;
  className?: string;
  animate?: boolean;
}

export function Stars({ count, size = 14, className = '', animate = false }: StarsProps) {
  return (
    <span className={`stars ${className}`} aria-label={`${count} 颗星`}>
      {[0, 1, 2].map((index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.8}
          className={`stars__item ${index < count ? 'is-filled' : ''} ${animate ? 'is-animated' : ''}`}
          style={animate ? { animationDelay: `${180 + index * 120}ms` } : undefined}
          fill={index < count ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
