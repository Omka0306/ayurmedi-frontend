import { Star, Quote } from 'lucide-react';
import { Card, CardBody } from '../../components/ui/Card';

const Testimonials = () => {
    const testimonials = [
        {
            name: 'Dr. Rajesh Patil',
            role: 'Chief Ayurvedic Physician',
            hospital: 'Vedic Wellness Center, Mumbai',
            content: 'AyurMedi has transformed how we manage our clinic. The prescription flow is intuitive and the medicine database is comprehensive.',
            rating: 5,
        },
        {
            name: 'Dr. Priya Sharma',
            role: 'Hospital Administrator',
            hospital: 'Ayurveda Healing Hospital, Pune',
            content: 'Managing multiple branches was a challenge. AyurMedi\'s centralized system made it seamless. Highly recommended!',
            rating: 5,
        },
        {
            name: 'Dr. Amit Kulkarni',
            role: 'Senior Consultant',
            hospital: 'Panchakarma Institute, Nashik',
            content: 'The patient workflow from reception to billing is perfectly designed. It saves us hours every day.',
            rating: 5,
        },
    ];

    return (
        <section className="py-20 px-6 bg-white">
            <div className="max-w-7xl mx-auto">
                {/* Section Header */}
                <div className="text-center mb-16">
                    <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                        Trusted by <span className="gradient-text">Ayurvedic Practitioners</span>
                    </h2>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Join hundreds of clinics and hospitals streamlining their operations
                    </p>
                </div>

                {/* Testimonials Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {testimonials.map((testimonial, index) => (
                        <Card
                            key={index}
                            className="relative animate-slide-up"
                            style={{ animationDelay: `${index * 150}ms` }}
                        >
                            <CardBody className="pt-8">
                                {/* Quote Icon */}
                                <Quote className="w-10 h-10 text-primary-200 mb-4" />

                                {/* Rating */}
                                <div className="flex gap-1 mb-4">
                                    {[...Array(testimonial.rating)].map((_, i) => (
                                        <Star key={i} className="w-5 h-5 fill-secondary-400 text-secondary-400" />
                                    ))}
                                </div>

                                {/* Content */}
                                <p className="text-gray-700 mb-6 italic">
                                    "{testimonial.content}"
                                </p>

                                {/* Author */}
                                <div className="border-t border-gray-200 pt-4">
                                    <p className="font-semibold text-gray-900">{testimonial.name}</p>
                                    <p className="text-sm text-gray-600">{testimonial.role}</p>
                                    <p className="text-xs text-gray-500 mt-1">{testimonial.hospital}</p>
                                </div>
                            </CardBody>
                        </Card>
                    ))}
                </div>

                {/* Trust Badge */}
                <div className="mt-16 text-center">
                    <div className="inline-flex flex-col items-center gap-2">
                        <div className="flex items-center gap-1">
                            {[...Array(5)].map((_, i) => (
                                <Star key={i} className="w-6 h-6 fill-secondary-400 text-secondary-400" />
                            ))}
                        </div>
                        <p className="text-xl font-semibold text-gray-900">
                            4.9 out of 5 stars
                        </p>
                        <p className="text-gray-600">
                            Based on 200+ reviews from healthcare professionals
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Testimonials;
