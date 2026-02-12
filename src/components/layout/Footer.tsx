import { Heart, Mail, Phone, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { APP_NAME } from '../../utils/constants';

const Footer = () => {
    const navigate = useNavigate();

    return (
        <footer className="bg-gray-900 text-gray-300">
            <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                    {/* Brand */}
                    <div className="col-span-1">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-primary-600 flex items-center justify-center">
                                <Heart className="w-6 h-6 text-white" />
                            </div>
                            <span className="text-2xl font-bold text-white">{APP_NAME}</span>
                        </div>
                        <p className="text-sm text-gray-400">
                            Modern Hospital Management System for Ayurvedic Clinics
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">Quick Links</h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <button
                                    onClick={() => navigate('/login')}
                                    className="hover:text-primary-400 transition-colors"
                                >
                                    Login
                                </button>
                            </li>
                            <li>
                                <a href="#features" className="hover:text-primary-400 transition-colors">
                                    Features
                                </a>
                            </li>
                            <li>
                                <a href="#workflow" className="hover:text-primary-400 transition-colors">
                                    Workflow
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">Contact</h3>
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-center gap-2">
                                <Mail className="w-4 h-4" />
                                <a href="mailto:contact@ayurmedi.com" className="hover:text-primary-400 transition-colors">
                                    contact@ayurmedi.com
                                </a>
                            </li>
                            <li className="flex items-center gap-2">
                                <Phone className="w-4 h-4" />
                                <a href="tel:+918080808080" className="hover:text-primary-400 transition-colors">
                                    +91 80808 08080
                                </a>
                            </li>
                            <li className="flex items-center gap-2">
                                <MapPin className="w-4 h-4" />
                                <span>Mumbai, Maharashtra, India</span>
                            </li>
                        </ul>
                    </div>

                    {/* Legal */}
                    <div>
                        <h3 className="text-white font-semibold mb-4">Legal</h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <a href="#" className="hover:text-primary-400 transition-colors">
                                    Privacy Policy
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-primary-400 transition-colors">
                                    Terms of Service
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-primary-400 transition-colors">
                                    Data Security
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm">
                    <p className="text-gray-400">
                        © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
                    </p>
                    <p className="text-gray-400">
                        Made with <Heart className="w-4 h-4 inline-block text-red-500 fill-red-500" /> for Ayurveda
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
