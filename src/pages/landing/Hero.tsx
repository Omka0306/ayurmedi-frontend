import { ArrowRight } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary-50 via-white to-accent-50">
            {/* Animated Background Elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-20 left-10 w-72 h-72 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" />
                <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" style={{ animationDelay: '2s' }} />
                <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-secondary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{ animationDelay: '4s' }} />
            </div>

            {/* Content */}
            <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 text-center">
                <div className="animate-fade-in">
                    {/* Badge */}
                    <div className="inline-flex items-center px-4 py-2 rounded-full bg-primary-100 text-primary-700 text-sm font-medium mb-6">
                        ✨ Modern Hospital Management for Ayurveda
                    </div>

                    {/* Main Heading */}
                    <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
                        Smart Ayurvedic <br />
                        <span className="gradient-text">Hospital Management</span>
                    </h1>

                    {/* Subheading */}
                    <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto mb-8 leading-relaxed">
                        Streamline your entire patient journey — from Reception to Doctor consultation,
                        Prescription generation, Billing, and comprehensive Analytics.
                    </p>

                    {/* Patient Flow Pills */}
                    <div className="flex flex-wrap justify-center gap-3 mb-10">
                        {['Reception', 'Assistant', 'Doctor', 'Billing', 'Reports'].map((step, index) => (
                            <div
                                key={step}
                                className="px-4 py-2 rounded-lg bg-white shadow-md text-sm font-medium text-gray-700 animate-slide-up"
                                style={{ animationDelay: `${index * 100}ms` }}
                            >
                                {step}
                            </div>
                        ))}
                    </div>

                    {/* CTA Buttons */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <Button
                            size="lg"
                            variant="primary"
                            rightIcon={<ArrowRight size={20} />}
                            onClick={() => navigate('/login')}
                            className="min-w-[200px]"
                        >
                            Get Started
                        </Button>
                        <Button
                            size="lg"
                            variant="outline"
                            onClick={() => {
                                const featuresSection = document.getElementById('features');
                                featuresSection?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="min-w-[200px]"
                        >
                            Learn More
                        </Button>
                    </div>
                </div>
            </div>

            {/* Scroll Indicator */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
                <div className="w-6 h-10 rounded-full border-2 border-gray-400 flex items-start justify-center p-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                </div>
            </div>
        </section>
    );
};

export default Hero;
