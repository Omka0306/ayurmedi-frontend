import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const DashboardLayout = () => {
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);

    const toggleMobileSidebar = () => {
        setIsMobileSidebarOpen(!isMobileSidebarOpen);
    };

    const closeMobileSidebar = () => {
        setIsMobileSidebarOpen(false);
    };

    const toggleDesktopSidebar = () => {
        setIsDesktopSidebarCollapsed(!isDesktopSidebarCollapsed);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar onToggleSidebar={toggleMobileSidebar} />

            <div className="flex">
                <Sidebar
                    isMobileOpen={isMobileSidebarOpen}
                    onMobileClose={closeMobileSidebar}
                    isDesktopCollapsed={isDesktopSidebarCollapsed}
                    onDesktopToggle={toggleDesktopSidebar}
                />

                <main className="flex-1 p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
