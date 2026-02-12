import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    CalendarDays,
    FileText,
    Pill,
    CreditCard,
    BarChart3,
    LogOut,
    X,
    Heart,
    Menu,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { APP_NAME } from '../../utils/constants';

interface SidebarProps {
    isMobileOpen: boolean;
    onMobileClose: () => void;
    isDesktopCollapsed: boolean;
    onDesktopToggle: () => void;
}

const Sidebar = ({
    isMobileOpen,
    onMobileClose,
    isDesktopCollapsed,
    onDesktopToggle,
}: SidebarProps) => {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    // Role-based menu items
    const menuItems = [
        {
            name: 'Dashboard',
            path: '/dashboard',
            icon: <LayoutDashboard size={20} />,
            roles: ['super_admin', 'hospital_admin', 'doctor', 'assistant', 'reception'],
        },
        {
            name: 'Patients',
            path: '/dashboard/patients',
            icon: <Users size={20} />,
            roles: ['super_admin', 'hospital_admin', 'doctor', 'assistant', 'reception'],
        },
        {
            name: 'Visits',
            path: '/dashboard/visits',
            icon: <CalendarDays size={20} />,
            roles: ['super_admin', 'hospital_admin', 'doctor', 'assistant', 'reception'],
        },
        {
            name: 'History Form',
            path: '/dashboard/history-form',
            icon: <FileText size={20} />,
            roles: ['super_admin', 'hospital_admin', 'assistant'],
        },
        {
            name: 'Prescriptions',
            path: '/dashboard/prescriptions',
            icon: <Pill size={20} />,
            roles: ['super_admin', 'hospital_admin', 'doctor'],
        },
        {
            name: 'Billing',
            path: '/dashboard/billing',
            icon: <CreditCard size={20} />,
            roles: ['super_admin', 'hospital_admin', 'reception'],
        },
        {
            name: 'Reports',
            path: '/dashboard/reports',
            icon: <BarChart3 size={20} />,
            roles: ['super_admin', 'hospital_admin', 'doctor'],
        },
    ];

    // Filter menu items based on user role
    const filteredMenuItems = menuItems.filter((item) =>
        item.roles.includes(user?.role || '')
    );

    return (
        <>
            {/* Mobile Overlay */}
            {isMobileOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={onMobileClose}
                />
            )}

            {/* Sidebar */}
            <aside
                className={cn(
                    'fixed lg:static inset-y-0 left-0 z-50 bg-white border-r border-gray-200 transform transition-all duration-300 ease-in-out flex flex-col',
                    // Mobile styles
                    isMobileOpen ? 'translate-x-0' : '-translate-x-full',
                    'lg:translate-x-0',
                    // Desktop width - collapsed or expanded
                    isDesktopCollapsed ? 'lg:w-20' : 'lg:w-64',
                    // Mobile always full width
                    'w-64'
                )}
            >
                {/* Header - Only visible on mobile */}
                <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 lg:hidden">
                    <div className="flex items-center gap-2 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center flex-shrink-0">
                            <Heart className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-lg font-bold text-gray-900 whitespace-nowrap">
                            {APP_NAME}
                        </span>
                    </div>

                    {/* Close button for mobile */}
                    <button
                        onClick={onMobileClose}
                        className="p-2 rounded-lg hover:bg-gray-100 flex-shrink-0"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Toggle button for desktop - shown at top when expanded */}
                {!isDesktopCollapsed && (
                    <div className="hidden lg:flex justify-end px-4 py-4 border-b border-gray-200">
                        <button
                            onClick={onDesktopToggle}
                            className="p-2 rounded-lg hover:bg-gray-100"
                            title="Collapse sidebar"
                        >
                            <X size={20} />
                        </button>
                    </div>
                )}

                {/* Hamburger menu when collapsed (desktop only) */}
                {isDesktopCollapsed && (
                    <div className="hidden lg:flex justify-center py-4 border-b border-gray-200">
                        <button
                            onClick={onDesktopToggle}
                            className="p-2 rounded-lg hover:bg-gray-100"
                            title="Expand sidebar"
                        >
                            <Menu size={20} className="text-gray-700" />
                        </button>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-1 px-4 py-6 overflow-y-auto">
                    <div className="space-y-1">
                        {filteredMenuItems.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={onMobileClose}
                                className={({ isActive }) =>
                                    cn(
                                        'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                                        isActive
                                            ? 'bg-primary-50 text-primary-700'
                                            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900',
                                        isDesktopCollapsed && 'lg:justify-center'
                                    )
                                }
                                title={isDesktopCollapsed ? item.name : undefined}
                            >
                                <span className="flex-shrink-0">{item.icon}</span>
                                <span
                                    className={cn(
                                        'transition-opacity duration-300',
                                        isDesktopCollapsed && 'lg:opacity-0 lg:w-0 lg:hidden'
                                    )}
                                >
                                    {item.name}
                                </span>
                            </NavLink>
                        ))}
                    </div>
                </nav>

                {/* Logout Button */}
                <div className="p-4 border-t border-gray-200">
                    <button
                        onClick={handleLogout}
                        className={cn(
                            'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors',
                            isDesktopCollapsed && 'lg:justify-center'
                        )}
                        title={isDesktopCollapsed ? 'Logout' : undefined}
                    >
                        <LogOut size={20} className="flex-shrink-0" />
                        <span
                            className={cn(
                                'transition-opacity duration-300',
                                isDesktopCollapsed && 'lg:opacity-0 lg:w-0 lg:hidden'
                            )}
                        >
                            Logout
                        </span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
