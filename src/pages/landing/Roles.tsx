import { Shield, Users, Building2, UserCog } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';

const Roles = () => {
    const roles = [
        {
            icon: <Shield className="w-8 h-8" />,
            title: 'Admin',
            description: 'Full system access with hospital management, user administration, and analytics.',
            color: 'text-red-600 bg-red-100',
        },
        {
            icon: <UserCog className="w-8 h-8" />,
            title: 'Doctor',
            description: 'Patient consultation, prescription writing, and medical history access.',
            color: 'text-primary-600 bg-primary-100',
        },
        {
            icon: <Users className="w-8 h-8" />,
            title: 'Assistant',
            description: 'Patient history forms, symptom documentation, and visit preparation.',
            color: 'text-purple-600 bg-purple-100',
        },
        {
            icon: <Building2 className="w-8 h-8" />,
            title: 'Reception',
            description: 'Patient registration, appointment scheduling, and billing management.',
            color: 'text-blue-600 bg-blue-100',
        },
    ];

    return (
        <section className="py-20 px-6 bg-gradient-to-br from-gray-50 to-white">
            <div className="max-w-7xl mx-auto">
                {/* Section Header */}
                <div className="text-center mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        Role-Based <span className="gradient-text">Access Control</span>
                    </h2>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Secure, permission-based access for different user roles with multi-branch support
                    </p>
                </div>

                {/* Roles Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {roles.map((role, index) => (
                        <Card
                            key={index}
                            hoverable
                            className="animate-slide-up"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <CardBody className="text-center">
                                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-xl ${role.color} mb-4`}>
                                    {role.icon}
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                    {role.title}
                                </h3>
                                <p className="text-gray-600 text-sm">
                                    {role.description}
                                </p>
                            </CardBody>
                        </Card>
                    ))}
                </div>

                {/* Additional Info */}
                <div className="mt-12 text-center">
                    <div className="inline-flex items-center gap-2 px-6 py-3 bg-primary-50 border border-primary-200 rounded-lg">
                        <Building2 className="w-5 h-5 text-primary-600" />
                        <span className="text-primary-800 font-medium">
                            Multi-Branch Support with Centralized Management
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Roles;
