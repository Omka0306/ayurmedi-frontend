import { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    hoverable?: boolean;
    animated?: boolean;
}

const Card = ({ className, hoverable = false, animated = false, children, ...props }: CardProps) => {
    return (
        <div
            className={cn(
                'bg-white rounded-xl border border-gray-200 shadow-sm',
                hoverable && 'hover:shadow-lg transition-smooth cursor-pointer hover:scale-[1.02]',
                animated && 'card-enter',
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
};

const CardHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => {
    return <div className={cn('px-6 py-4 border-b border-gray-200', className)} {...props} />;
};

const CardTitle = ({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) => {
    return <h3 className={cn('text-lg font-semibold text-gray-900', className)} {...props} />;
};

const CardBody = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => {
    return <div className={cn('px-6 py-4', className)} {...props} />;
};

const CardFooter = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => {
    return <div className={cn('px-6 py-4 border-t border-gray-200', className)} {...props} />;
};

export { Card, CardHeader, CardTitle, CardBody, CardFooter };
