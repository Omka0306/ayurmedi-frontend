import { ArrowRight, UserPlus, ClipboardList, Stethoscope, CreditCard, BarChart3 } from 'lucide-react';

const Workflow = () => {
    const steps = [
        {
            icon: <UserPlus className="w-6 h-6" />,
            title: 'Reception',
            description: 'Patient registration & visit creation',
            color: 'bg-blue-500',
        },
        {
            icon: <ClipboardList className="w-6 h-6" />,
            title: 'Assistant',
            description: 'Medical history & symptoms capture',
            color: 'bg-purple-500',
        },
        {
            icon: <Stethoscope className="w-6 h-6" />,
            title: 'Doctor',
            description: 'Consultation & prescription',
            color: 'bg-primary-500',
        },
        {
            icon: <CreditCard className="w-6 h-6" />,
            title: 'Billing',
            description: 'Invoice generation & payment',
            color: 'bg-secondary-500',
        },
        {
            icon: <BarChart3 className="w-6 h-6" />,
            title: 'Reports',
            description: 'Analytics & insights',
            color: 'bg-accent-500',
        },
    ];

    return (
        <section id="workflow" className="py-20 px-6 bg-white">
            <div className="max-w-7xl mx-auto">
                {/* Section Header */}
                <div className="text-center mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        Seamless Patient <span className="gradient-text">Workflow</span>
                    </h2>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        A complete end-to-end patient management system designed for Ayurvedic hospitals
                    </p>
                </div>

                {/* Workflow Timeline */}
                <div className="relative">
                    {/* Desktop Timeline */}
                    <div className="hidden md:flex items-center justify-between">
                        {steps.map((step, index) => (
                            <div key={index} className="flex items-center flex-1">
                                {/* Step Card */}
                                <div className="flex flex-col items-center flex-1 group">
                                    {/* Icon Circle */}
                                    <div className={`w-16 h-16 rounded-full ${step.color} text-white flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                                        {step.icon}
                                    </div>

                                    {/* Step Info */}
                                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                        {step.title}
                                    </h3>
                                    <p className="text-sm text-gray-600 text-center px-2">
                                        {step.description}
                                    </p>
                                </div>

                                {/* Arrow */}
                                {index < steps.length - 1 && (
                                    <ArrowRight className="w-8 h-8 text-gray-300 mx-2 flex-shrink-0" />
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Mobile Timeline */}
                    <div className="md:hidden space-y-6">
                        {steps.map((step, index) => (
                            <div key={index} className="relative">
                                <div className="flex items-start gap-4">
                                    {/* Icon Circle */}
                                    <div className={`w-12 h-12 rounded-full ${step.color} text-white flex items-center justify-center flex-shrink-0 shadow-lg`}>
                                        {step.icon}
                                    </div>

                                    {/* Step Info */}
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                            {step.title}
                                        </h3>
                                        <p className="text-sm text-gray-600">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>

                                {/* Connecting Line */}
                                {index < steps.length - 1 && (
                                    <div className="ml-6 h-8 w-0.5 bg-gray-200 my-2" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Workflow;
