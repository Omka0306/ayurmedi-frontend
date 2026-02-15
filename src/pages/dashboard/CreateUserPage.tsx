import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { UserPlus, Mail, Phone, User, Lock, Loader2, Shield, Stethoscope, ClipboardList, PhoneCall, Building2, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { userApi } from '../../api/userApi';
import { hospitalApi } from '../../api/hospitalApi';
import { useAuthStore } from '../../store/authStore';
import { USER_ROLES } from '../../utils/constants';
import type { CreateUserRequest, UpdateUserRequest } from '../../types/user.types';
import type { Hospital } from '../../types/hospital.types';
import type { UserRole } from '../../utils/constants';

// Role options with metadata
const ROLE_OPTIONS = [
    {
        value: USER_ROLES.DOCTOR,
        label: 'Doctor',
        description: 'Can manage patients, visits, and create prescriptions',
        icon: Stethoscope,
        color: 'text-blue-600',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
    },
    {
        value: USER_ROLES.ASSISTANT,
        label: 'Assistant Doctor',
        description: 'Can assist doctors and fill patient history forms',
        icon: ClipboardList,
        color: 'text-green-600',
        bg: 'bg-green-50',
        border: 'border-green-200',
    },
    {
        value: USER_ROLES.RECEPTION,
        label: 'Receptionist',
        description: 'Can manage appointments, billing, and front desk',
        icon: PhoneCall,
        color: 'text-purple-600',
        bg: 'bg-purple-50',
        border: 'border-purple-200',
    },
];

// Form validation schema
const createUserSchema = z.object({
    full_name: z.string().min(3, 'Name must be at least 3 characters'),
    email: z.string().email('Invalid email address'),
    mobile: z.string().regex(/^\d{10}$/, 'Mobile number must be 10 digits'),
    role: z.enum([USER_ROLES.DOCTOR, USER_ROLES.ASSISTANT, USER_ROLES.RECEPTION]),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number')
        .or(z.literal('')), // Optional in edit mode
    hospital_id: z.string().optional(), // Required only for Super Admin
});

type FormData = z.infer<typeof createUserSchema>;

const CreateUserPage = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const { user } = useAuthStore();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [isLoadingHospitals, setIsLoadingHospitals] = useState(false);
    const [isLoadingData, setIsLoadingData] = useState(false);

    // Check if current user is Super Admin
    const isSuperAdmin = user?.role === USER_ROLES.SUPER_ADMIN;

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors },
    } = useForm<FormData>({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            role: USER_ROLES.DOCTOR,
            password: '',
        },
    });

    const selectedRole = watch('role');

    // Fetch hospitals if Super Admin
    useEffect(() => {
        if (isSuperAdmin) {
            fetchHospitals();
        }
    }, [isSuperAdmin]);

    // Fetch user details in edit mode
    useEffect(() => {
        if (isEditMode && id) {
            fetchUserDetails(id);
        }
    }, [isEditMode, id]);

    const fetchHospitals = async () => {
        setIsLoadingHospitals(true);
        try {
            const response = await hospitalApi.getHospitals(100);
            setHospitals(response.data.items);
        } catch (error) {
            toast.error('Failed to load hospitals');
        } finally {
            setIsLoadingHospitals(false);
        }
    };

    const fetchUserDetails = async (userId: string) => {
        setIsLoadingData(true);
        try {
            const userData = await userApi.getUserById(userId);
            // Populate form
            setValue('full_name', userData.full_name);
            setValue('email', userData.email);
            setValue('mobile', userData.mobile);
            // Ensure role is one of the valid enum values
            if ([USER_ROLES.DOCTOR, USER_ROLES.ASSISTANT, USER_ROLES.RECEPTION].includes(userData.role as any)) {
                setValue('role', userData.role as any);
            }
            if (isSuperAdmin && userData.hospital_id) {
                setValue('hospital_id', userData.hospital_id);
            }
            // Password field is left empty for editing
        } catch (error) {
            toast.error('Failed to load user details');
            navigate('/dashboard/users');
        } finally {
            setIsLoadingData(false);
        }
    };

    const onSubmit = async (data: FormData) => {
        // Validation for Super Admin in create mode or edit mode if changing
        if (isSuperAdmin && !data.hospital_id && !isEditMode) {
            toast.error('Please select a hospital');
            return;
        }

        // Prepare request data
        const requestData: any = {
            full_name: data.full_name,
            email: data.email,
            mobile: data.mobile,
            role: data.role as UserRole,
            hospital_id: isSuperAdmin ? data.hospital_id : user?.hospital_id,
        };

        // Only include password if it's provided (always required in create, optional in edit)
        if (data.password) {
            requestData.password = data.password;
        } else if (!isEditMode) {
            // Should be caught by Zod but double checking
            toast.error('Password is required for new users');
            return;
        }

        setIsSubmitting(true);
        try {
            if (isEditMode && id) {
                await userApi.updateUser(id, requestData as UpdateUserRequest);
                toast.success('User Updated Successfully!');
            } else {
                await userApi.createUser(requestData as CreateUserRequest);
                toast.success('User Created Successfully!');
            }
            navigate('/dashboard/users');
        } catch (error: any) {
            toast.error(error?.message || `Failed to ${isEditMode ? 'update' : 'create'} user`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoadingData) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-10 text-center">
                    <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 mb-6">
                        <span className="text-sm font-semibold text-blue-700 tracking-wide uppercase">
                            Team Management
                        </span>
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-4 tracking-tight">
                        {isEditMode ? 'Edit User' : 'Create New User'}
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        {isEditMode
                            ? 'Update user details and role permissions.'
                            : 'Add a new Doctor, Assistant, or Receptionist to the hospital team.'}
                    </p>
                </div>

                {/* Main Form Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <form onSubmit={handleSubmit(onSubmit)} className="p-8 sm:p-10">
                        <div className="space-y-10">

                            {/* Hospital Selection (Super Admin Only) */}
                            {isSuperAdmin && (
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        Select Hospital
                                    </h3>
                                    <div className="relative">
                                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <select
                                            {...register('hospital_id')}
                                            className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none cursor-pointer"
                                            disabled={isLoadingHospitals}
                                        >
                                            <option value="">Select a Hospital</option>
                                            {hospitals.map((hospital) => (
                                                <option key={hospital.hospital_id} value={hospital.hospital_id}>
                                                    {hospital.name} ({hospital.city})
                                                </option>
                                            ))}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                            {isLoadingHospitals ? (
                                                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                                            ) : (
                                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                                </svg>
                                            )}
                                        </div>
                                    </div>
                                    <p className="mt-2 text-sm text-gray-500">
                                        Choose the hospital where this user will be assigned.
                                    </p>
                                </div>
                            )}

                            {/* Role Selection */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                    Select User Role
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {ROLE_OPTIONS.map((option) => {
                                        const Icon = option.icon;
                                        const isSelected = selectedRole === option.value;
                                        return (
                                            <label
                                                key={option.value}
                                                className={`relative flex flex-col p-5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${isSelected
                                                    ? `${option.bg} ${option.border} ring-1 ring-${option.color.split('-')[1]}-500`
                                                    : 'bg-white border-gray-100 hover:border-gray-200 hover:bg-gray-50'
                                                    }`}
                                            >
                                                <input
                                                    {...register('role')}
                                                    type="radio"
                                                    value={option.value}
                                                    className="sr-only"
                                                />
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${isSelected ? 'bg-white' : option.bg
                                                    }`}>
                                                    <Icon className={`w-6 h-6 ${option.color}`} />
                                                </div>
                                                <span className={`font-semibold text-lg mb-1 ${isSelected ? 'text-gray-900' : 'text-gray-700'
                                                    }`}>
                                                    {option.label}
                                                </span>
                                                <span className="text-sm text-gray-500 leading-relaxed">
                                                    {option.description}
                                                </span>

                                                {isSelected && (
                                                    <div className="absolute top-4 right-4">
                                                        <div className={`w-3 h-3 rounded-full ${option.color.replace('text', 'bg')}`} />
                                                    </div>
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                                {errors.role && (
                                    <p className="mt-2 text-sm text-red-600">{errors.role.message}</p>
                                )}
                            </div>

                            <div className="h-px bg-gray-100" />

                            {/* User Details */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-6">
                                    Personal Information
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Full Name */}
                                    <div className="col-span-2 md:col-span-1">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                                            <input
                                                {...register('full_name')}
                                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                                placeholder="Dr. John Doe"
                                            />
                                        </div>
                                        {errors.full_name && (
                                            <p className="mt-2 text-sm text-red-600">{errors.full_name.message}</p>
                                        )}
                                    </div>

                                    {/* Mobile */}
                                    <div className="col-span-2 md:col-span-1">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Mobile Number <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Phone className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                                            <input
                                                {...register('mobile')}
                                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                                placeholder="9876543210"
                                                maxLength={10}
                                            />
                                        </div>
                                        {errors.mobile && (
                                            <p className="mt-2 text-sm text-red-600">{errors.mobile.message}</p>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Email Address <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                                            <input
                                                {...register('email')}
                                                type="email"
                                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                                placeholder="doctor@hospital.com"
                                            />
                                        </div>
                                        {errors.email && (
                                            <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>
                                        )}
                                    </div>

                                    {/* Password */}
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            {isEditMode ? 'New Password (Optional)' : 'Initial Password'} <span className={isEditMode ? 'hidden' : 'text-red-500'}>*</span>
                                        </label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                                            <input
                                                {...register('password')}
                                                type="password"
                                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                                placeholder={isEditMode ? "Leave blank to keep current password" : "Create a strong password"}
                                            />
                                        </div>
                                        {errors.password && (
                                            <p className="mt-2 text-sm text-red-600">{errors.password.message}</p>
                                        )}
                                        <div className="mt-3 flex items-start gap-2">
                                            <Shield className="w-4 h-4 text-green-600 mt-0.5" />
                                            <p className="text-sm text-gray-500">
                                                Password must be at least 8 characters long and include uppercase, lowercase, and numbers.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-10 pt-8 border-t border-gray-100 flex items-center justify-end gap-4">
                            <button
                                type="button"
                                onClick={() => isEditMode ? navigate('/dashboard/users') : reset()}
                                className="px-6 py-3 rounded-xl border-2 border-gray-100 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-200 transition-all"
                            >
                                {isEditMode ? 'Cancel' : 'Reset Form'}
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-8 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        {isEditMode ? 'Updating User...' : 'Creating Account...'}
                                    </>
                                ) : (
                                    <>
                                        {isEditMode ? <RefreshCw className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                                        {isEditMode ? 'Update User' : 'Create Account'}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CreateUserPage;
