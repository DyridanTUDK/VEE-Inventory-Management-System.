import * as React from 'react';
import { cn } from '../../lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, type, ...props }, ref) => (
  <input type={type} className={cn('flex h-10 w-full rounded-md border border-[#D7DEE7] bg-white px-3 py-2 text-sm text-[#18231F] outline-none transition-colors placeholder:text-[#98A2B3] focus:border-[#005AAA] focus:ring-2 focus:ring-[#005AAA]/10 disabled:cursor-not-allowed disabled:opacity-50', className)} ref={ref} {...props} />
));
Input.displayName = 'Input';

export { Input };
