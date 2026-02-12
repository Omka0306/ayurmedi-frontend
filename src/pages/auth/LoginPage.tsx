import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Heart, AlertCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { authService } from '../../services';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { APP_NAME } from '../../utils/constants';

const LoginPage = () => {
    const navigate = useNavigate();
    const setUser = useAuthStore((state) => state.setUser);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const response = await authService.login({ email, password });

            if (response.success && response.data) {
                const { accessToken, idToken } = response.data;

                // Decode JWT to extract user data
                const { extractUserFromToken } = await import('../../utils/jwt');
                const user = extractUserFromToken(idToken);

                if (!user) {
                    setError('Failed to extract user information from token');
                    return;
                }

                setUser(user, accessToken);
                toast.success(`Welcome back, ${user.full_name}!`);
                navigate('/dashboard');
            } else {
                setError('Login failed. Please check your credentials.');
            }
        } catch (err: any) {
            const errorMessage = err.message || 'Login failed. Please try again.';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Side - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 p-12 flex-col justify-between relative overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
                    <div className="absolute bottom-10 right-10 w-96 h-96 bg-white rounded-full blur-3xl" />
                </div>

                {/* Content */}
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Heart className="w-7 h-7 text-white" />
                        </div>
                        <span className="text-3xl font-bold text-white">{APP_NAME}</span>
                    </div>

                    <h1 className="text-4xl font-bold text-white mb-4">
                        Welcome Back!
                    </h1>
                    <p className="text-xl text-primary-100">
                        Sign in to continue managing your Ayurvedic hospital operations
                    </p>
                </div>

                <div className="relative z-10">
                    <p className="text-primary-200 text-sm">
                        Trusted by 200+ Ayurvedic hospitals and clinics across India
                    </p>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
                <div className="w-full max-w-md">
                    {/* Mobile Logo */}
                    <div className="lg:hidden flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-lg bg-primary-600 flex items-center justify-center">
                            <Heart className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-2xl font-bold text-gray-900">{APP_NAME}</span>
                    </div>

                    <div className="bg-white rounded-2xl shadow-xl p-8">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Sign In</h2>
                        <p className="text-gray-600 mb-8">Enter your credentials to access your account</p>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-red-800">{error}</p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <Input
                                label="Email Address"
                                type="email"
                                placeholder="admin@ayurmedi.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                leftIcon={<Mail size={18} />}
                                required
                            />

                            <Input
                                label="Password"
                                type="password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                leftIcon={<Lock size={18} />}
                                required
                            />

                            <div className="flex items-center justify-between">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                                    <span className="text-sm text-gray-600">Remember me</span>
                                </label>

                                <button
                                    type="button"
                                    onClick={() => navigate('/forgot-password')}
                                    className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                                >
                                    Forgot password?
                                </button>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                isLoading={isLoading}
                                className="w-full"
                            >
                                Sign In
                            </Button>
                        </form>

                        <div className="mt-6 text-center">
                            <button
                                onClick={() => navigate('/')}
                                className="text-sm text-gray-600 hover:text-gray-900"
                            >
                                ← Back to Home
                            </button>
                        </div>
                    </div>

                    {/* Test Credentials Info */}
                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm font-medium text-blue-900 mb-2">Test Credentials:</p>
                        <p className="text-xs text-blue-700">Email: admin@ayurmedi.com</p>
                        <p className="text-xs text-blue-700">Password: Admin@2026</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
