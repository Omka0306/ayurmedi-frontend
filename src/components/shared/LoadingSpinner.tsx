import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const LoadingSpinner = ({ size = 'md', className }: LoadingSpinnerProps) => {
    const sizes = {
        sm: 16,
        md: 24,
        lg: 32,
    };

    return (
        <div className={cn('flex items-center justify-center', className)}>
            <Loader2 className="animate-spin text-primary-600" size={sizes[size]} />
        </div>
    );
};

export default LoadingSpinner;
