import { Stethoscope, Users, FileText, Pill, TrendingUp, Building2 } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';

const Features = () => {
    const features = [
        {
            icon: <Users className="w-8 h-8" />,
            title: 'Reception - Patient Registration',
            description: 'Streamlined patient onboarding with comprehensive demographic and contact information capture.',
        },
        {
            icon: <FileText className="w-8 h-8" />,
            title: 'Assistant - Medical History',
            description: 'Digital history forms capturing patient symptoms, medical history, and diagnostic information.',
        },
        {
            icon: <Stethoscope className="w-8 h-8" />,
            title: 'Doctor - Prescription Flow',
            description: 'AI-assisted prescription writing with Ayurvedic medicine database and dosage recommendations.',
        },
        {
            icon: <Pill className="w-8 h-8" />,
            title: 'Inventory Management',
            description: 'Real-time medicine inventory tracking with automatic reorder alerts and stock management.',
        },
        {
            icon: <TrendingUp className="w-8 h-8" />,
            title: 'Billing & Invoicing',
            description: 'Automated billing generation with payment tracking and financial reporting capabilities.',
        },
        {
            icon: <Building2 className="w-8 h-8" />,
            title: 'Multi-Branch Support',
            description: 'Manage multiple clinic branches with centralized control and branch-specific reporting.',
        },
    ];

    return (
        <section className="py-20 px-6 bg-gray-50">
            <div className="max-w-7xl mx-auto">
                {/* Section Header */}
                <div className="text-center mb-16 animate-fade-in">
                    <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        Complete Hospital <span className="gradient-text">Management Solution</span>
                    </h2>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Everything you need to run an efficient Ayurvedic hospital or clinic, from patient registration to billing.
                    </p>
                </div>

                {/* Feature Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {features.map((feature, index) => (
                        <Card
                            key={index}
                            hoverable
                            className="group animate-slide-up"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <CardBody className="text-center">
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary-100 text-primary-600 mb-4 group-hover:scale-110 transition-transform">
                                    {feature.icon}
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                    {feature.title}
                                </h3>
                                <p className="text-gray-600">
                                    {feature.description}
                                </p>
                            </CardBody>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Features;
