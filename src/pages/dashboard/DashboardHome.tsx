import { Users, CalendarDays, TrendingUp, DollarSign } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '../../components/ui/Card';
import { useAuthStore } from '../../store/authStore';

const DashboardHome = () => {
    const { user } = useAuthStore();

    const stats = [
        {
            title: 'Total Patients',
            value: '1,234',
            change: '+12.5%',
            icon: <Users className="w-6 h-6" />,
            color: 'text-blue-600 bg-blue-100',
        },
        {
            title: "Today's Visits",
            value: '45',
            change: '+8.2%',
            icon: <CalendarDays className="w-6 h-6" />,
            color: 'text-primary-600 bg-primary-100',
        },
        {
            title: 'Prescriptions',
            value: '892',
            change: '+15.3%',
            icon: <TrendingUp className="w-6 h-6" />,
            color: 'text-purple-600 bg-purple-100',
        },
        {
            title: 'Revenue',
            value: '₹2.4L',
            change: '+20.1%',
            icon: <DollarSign className="w-6 h-6" />,
            color: 'text-secondary-600 bg-secondary-100',
        },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    Welcome back, {user?.full_name}! 👋
                </h1>
                <p className="text-gray-600">
                    Here's what's happening in your hospital today.
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                    <Card
                        key={index}
                        hoverable
                        className="animate-slide-up"
                        style={{ animationDelay: `${index * 100}ms` }}
                    >
                        <CardBody>
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                                    <p className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</p>
                                    <span className="text-sm text-green-600 font-medium">{stat.change}</span>
                                </div>
                                <div className={`p-3 rounded-lg ${stat.color}`}>
                                    {stat.icon}
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                ))}
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Recent Patients</CardTitle>
                    </CardHeader>
                    <CardBody>
                        <p className="text-gray-500">Patient list will appear here...</p>
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardBody>
                        <p className="text-gray-500">Quick action buttons will appear here...</p>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
};

export default DashboardHome;
