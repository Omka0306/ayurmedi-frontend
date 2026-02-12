import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { APP_NAME } from '../../utils/constants';
import { Heart } from 'lucide-react';

const ForgotPasswordPage = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        // Simulate API call
        setTimeout(() => {
            setIsSubmitted(true);
            setIsLoading(false);
        }, 1500);
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-primary-50 via-white to-accent-50">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-primary-600 flex items-center justify-center">
                        <Heart className="w-7 h-7 text-white" />
                    </div>
                    <span className="text-3xl font-bold text-gray-900">{APP_NAME}</span>
                </div>

                <div className="bg-white rounded-2xl shadow-xl p-8">
                    {!isSubmitted ? (
                        <>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Forgot Password?</h2>
                            <p className="text-gray-600 mb-8">
                                No worries! Enter your email and we'll send you reset instructions.
                            </p>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <Input
                                    label="Email Address"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    leftIcon={<Mail size={18} />}
                                    required
                                />

                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="lg"
                                    isLoading={isLoading}
                                    className="w-full"
                                >
                                    Send Reset Instructions
                                </Button>
                            </form>

                            <div className="mt-6">
                                <button
                                    onClick={() => navigate('/login')}
                                    className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium mx-auto"
                                >
                                    <ArrowLeft size={16} />
                                    Back to Login
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-4">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                                <CheckCircle className="w-8 h-8 text-green-600" />
                            </div>

                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Check Your Email</h2>
                            <p className="text-gray-600 mb-8">
                                We've sent password reset instructions to <strong>{email}</strong>
                            </p>

                            <Button
                                variant="primary"
                                size="lg"
                                onClick={() => navigate('/login')}
                                className="w-full"
                            >
                                Back to Login
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;
