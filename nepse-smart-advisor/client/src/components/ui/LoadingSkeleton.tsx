import React from 'react';

export type SkeletonVariant = 'card' | 'table-row' | 'chart' | 'text';

interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
}

const base = 'bg-white/5 rounded animate-pulse';

const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ variant = 'card', className = '' }) => {
  let styles = '';
  switch (variant) {
    case 'table-row':
      styles = 'h-4 w-full';
      break;
    case 'chart':
      styles = 'h-64 w-full';
      break;
    case 'text':
      styles = 'h-3 w-32';
      break;
    case 'card':
    default:
      styles = 'h-24 w-full';
  }
  return <div className={`${base} ${styles} ${className}`} />;
};

export default LoadingSkeleton;
