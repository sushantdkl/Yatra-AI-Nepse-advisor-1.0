import React from 'react';
import { Signal } from '../../types';
import { getSignalColor, getSignalLabel } from '../../utils/formatters';

interface SignalBadgeProps {
  signal: Signal;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-0.5 text-xs',
  lg: 'px-3 py-1 text-sm',
};

const SignalBadge: React.FC<SignalBadgeProps> = ({ signal, size = 'md' }) => {
  return (
    <span className={`${sizeClasses[size]} rounded-full font-semibold whitespace-nowrap ${getSignalColor(signal)}`}>
      {getSignalLabel(signal)}
    </span>
  );
};

export default SignalBadge;
