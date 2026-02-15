import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Building2, Loader2, RefreshCw, ArrowLeft } from 'lucide-react';
import { hospitalApi } from '../../api/hospitalApi';
import { locationApi } from '../../api/locationApi';
import type { HospitalRegistrationRequest } from '../../types/hospital.types';
import type { Country, State, City } from '../../types/location.types';
import { generateHospitalCode } from '../../utils/hospitalUtils';

// Form validation schema
// Form validation schema (Register Mode)
const registerHospitalSchema = z.object({
    hospital_code: z.string().min(1, 'Hospital code is required'),
    name: z.string().min(3, 'Hospital name must be at least 3 characters'),
    address: z.string().min(10, 'Address must be at least 10 characters'),
    country: z.string().min(1, 'Country is required'),
    state: z.string().min(1, 'State is required'),
    city: z.string().min(1, 'City is required'),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    contact_number: z.string().regex(/^\d{10}$/, 'Contact number must be 10 digits'),
    email: z.string().email('Invalid email address'),
    admin_full_name: z.string().min(3, 'Admin name must be at least 3 characters'),
    admin_email: z.string().email('Invalid admin email'),
    admin_password: z.string().min(8, 'Password must be at least 8 characters'),
});

// Edit validation schema (excludes admin fields)
const editHospitalSchema = z.object({
    hospital_code: z.string().min(1, 'Hospital code is required'),
    name: z.string().min(3, 'Hospital name must be at least 3 characters'),
    address: z.string().min(10, 'Address must be at least 10 characters'),
    country: z.string().min(1, 'Country is required'),
    state: z.string().min(1, 'State is required'),
    city: z.string().min(1, 'City is required'),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    contact_number: z.string().regex(/^\d{10}$/, 'Contact number must be 10 digits'),
    email: z.string().email('Invalid email address'),
    // Admin fields are optional/ignored in edit mode
    admin_full_name: z.string().optional(),
    admin_email: z.string().optional(),
    admin_password: z.string().optional(),
});

type FormData = z.infer<typeof editHospitalSchema>;

const RegisterHospitalPage = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingLocations, setIsLoadingLocations] = useState(false);
    const [isLoadingData, setIsLoadingData] = useState(false);

    // Location data
    const [countries, setCountries] = useState<Country[]>([]);
    const [states, setStates] = useState<State[]>([]);
    const [cities, setCities] = useState<City[]>([]);

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm<FormData>({
        // Use edit schema if in edit mode, otherwise register schema
        resolver: zodResolver(isEditMode ? editHospitalSchema : registerHospitalSchema),
        defaultValues: {
            hospital_code: '',
            country: 'India',
            state: 'Maharashtra',
            city: 'Mumbai',
        },
    });

    // Watch location changes
    const selectedCountry = watch('country');
    const selectedState = watch('state');
    const selectedCity = watch('city');

    // Load initial data (countries + hospital if edit mode)
    useEffect(() => {
        const init = async () => {
            await loadCountries();
            if (isEditMode && id) {
                loadHospitalData(id);
            }
        };
        init();
    }, [id, isEditMode]);

    // Load states when country changes
    useEffect(() => {
        if (selectedCountry) {
            loadStates(selectedCountry);
        }
    }, [selectedCountry]);

    // Load cities when state changes
    useEffect(() => {
        if (selectedCountry && selectedState) {
            loadCities(selectedCountry, selectedState);
        }
    }, [selectedCountry, selectedState]);

    // Generate hospital code when city changes (ONLY in create mode)
    useEffect(() => {
        if (!isEditMode && selectedCity) {
            const code = generateHospitalCode(selectedCity);
            setValue('hospital_code', code);
        }
    }, [selectedCity, setValue, isEditMode]);

    const loadHospitalData = async (hospitalId: string) => {
        setIsLoadingData(true);
        try {
            const hospital = await hospitalApi.getHospitalById(hospitalId);

            // Populate form fields
            setValue('hospital_code', hospital.hospital_code);
            setValue('name', hospital.name);
            setValue('address', hospital.address || ''); // Handle optional fields safely
            setValue('email', hospital.email || '');
            setValue('contact_number', hospital.contact_number || '');
            setValue('pincode', hospital.pincode || '');

            // Handle location cascade
            if (hospital.country) {
                setValue('country', hospital.country);
                // States will load automatically due to useEffect, but we need to set value after they load?
                // Actually, due to async nature, we might need to manually trigger loadStates and then setValue
                // But for simplicity let's set values and hopefully the options load quickly or matches
                // Better approach:
                if (hospital.state) {
                    await loadStates(hospital.country); // Ensure states loaded
                    setValue('state', hospital.state);
                    if (hospital.city) {
                        await loadCities(hospital.country, hospital.state); // Ensure cities loaded
                        setValue('city', hospital.city);
                    }
                }
            }
        } catch (error) {
            toast.error('Failed to load hospital details');
            navigate('/dashboard/hospitals');
        } finally {
            setIsLoadingData(false);
        }
    };

    const loadCountries = async () => {
        setIsLoadingLocations(true);
        try {
            const data = await locationApi.fetchCountries();
            setCountries(data);
            if (!isEditMode) {
                const india = data.find((c) => c.name === 'India');
                if (india) setValue('country', india.name);
            }
        } catch (error) {
            toast.error('Failed to load countries');
        } finally {
            setIsLoadingLocations(false);
        }
    };

    const loadStates = async (country: string) => {
        setIsLoadingLocations(true);
        try {
            const data = await locationApi.fetchStates(country);
            setStates(data);
            if (!isEditMode && country === 'India') {
                const maharashtra = data.find((s) => s.name === 'Maharashtra');
                if (maharashtra) setValue('state', maharashtra.name);
            }
        } catch (error) {
            toast.error('Failed to load states');
            setStates([]);
        } finally {
            setIsLoadingLocations(false);
        }
    };

    const loadCities = async (country: string, state: string) => {
        setIsLoadingLocations(true);
        try {
            const data = await locationApi.fetchCities(country, state);
            setCities(data);
            if (!isEditMode && country === 'India' && state === 'Maharashtra') {
                const mumbai = data.find((c) => c.name === 'Mumbai');
                if (mumbai) setValue('city', mumbai.name);
            }
        } catch (error) {
            toast.error('Failed to load cities');
            setCities([]);
        } finally {
            setIsLoadingLocations(false);
        }
    };

    const onSubmit = async (data: FormData) => {
        setIsSubmitting(true);
        try {
            if (isEditMode && id) {
                // Update existing hospital
                await hospitalApi.updateHospital(id, {
                    name: data.name,
                    email: data.email,
                    address: data.address,
                    city: data.city,
                    state: data.state,
                    country: data.country,
                    pincode: data.pincode,
                    contact_number: data.contact_number,
                });
                toast.success('Hospital updated successfully!');
            } else {
                // Register new hospital
                await hospitalApi.registerHospital(data as HospitalRegistrationRequest);
                toast.success('Hospital registered successfully!');
            }
            navigate('/dashboard/hospitals');
        } catch (error: any) {
            toast.error(error?.message || `Failed to ${isEditMode ? 'update' : 'register'} hospital`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoadingData) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">Loading hospital details...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto">
                {/* Header ... */}
                <div className="mb-10">
                    <button
                        onClick={() => navigate('/dashboard/hospitals')}
                        className="inline-flex items-center gap-2 px-4 py-2 mb-4 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Hospitals
                    </button>

                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 border border-blue-100 mb-4">
                        <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Super Admin</span>
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-2 tracking-tight">
                        {isEditMode ? 'Edit Hospital' : 'Register a New Hospital'}
                    </h1>
                    <p className="text-lg text-gray-600">
                        {isEditMode ? 'Update hospital information' : 'Create a hospital workspace and admin account'}
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="bg-white rounded-2xl shadow-sm border border-gray-100"
                >
                    {/* Hidden input for hospital_code validation */}
                    <input type="hidden" {...register('hospital_code')} />

                    {/* Hospital Code Badge - Read Only in Edit Mode */}
                    <div className="p-8 pb-0">
                        <div className="mb-8 p-4 bg-gray-50 rounded-xl border border-gray-200">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                                {isEditMode ? 'Hospital Code (Read Only)' : 'Auto-Generated Hospital Code'}
                            </label>
                            <div className="flex items-center gap-3">
                                <code className="text-lg font-mono font-semibold text-gray-900 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                                    {watch('hospital_code') || 'Select a city to generate code'}
                                </code>
                                {watch('hospital_code') && (
                                    <button
                                        type="button"
                                        onClick={() => navigator.clipboard.writeText(watch('hospital_code'))}
                                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                        title="Copy hospital code"
                                    >
                                        <RefreshCw className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-8">
                            {/* Left Column - Hospital Information */}
                            <div className="space-y-6">
                                <div className="mb-6">
                                    <h2 className="text-xl font-semibold text-gray-900 mb-1">
                                        Hospital Information
                                    </h2>
                                    <p className="text-sm text-gray-600">
                                        Basic details about the hospital
                                    </p>
                                </div>

                                {/* Fields ... (name, address, email, contact) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Hospital Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        {...register('name')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Enter hospital name"
                                    />
                                    {errors.name && (
                                        <p className="mt-2 text-sm text-red-600">{errors.name.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Address <span className="text-red-500">*</span>
                                    </label>
                                    <textarea
                                        {...register('address')}
                                        rows={3}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                                        placeholder="Enter full address"
                                    />
                                    {errors.address && (
                                        <p className="mt-2 text-sm text-red-600">{errors.address.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Hospital Email <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        {...register('email')}
                                        type="email"
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="hospital@example.com"
                                    />
                                    {errors.email && (
                                        <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Contact Number <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        {...register('contact_number')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Enter contact number"
                                        maxLength={10}
                                    />
                                    {errors.contact_number && (
                                        <p className="mt-2 text-sm text-red-600">
                                            {errors.contact_number.message}
                                        </p>
                                    )}
                                </div>

                                <div className="h-px bg-gray-100 my-8" />

                                <div className="mb-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                        Location Details
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        Hospital address and geographic information
                                    </p>
                                </div>

                                {/* Location Dropdowns ... */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Country <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        {...register('country')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none cursor-pointer"
                                        disabled={isLoadingLocations}
                                    >
                                        <option value="">Select Country</option>
                                        {countries.map((country) => (
                                            <option key={country.name} value={country.name}>
                                                {country.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.country && (
                                        <p className="mt-2 text-sm text-red-600">{errors.country.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        State <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        {...register('state')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none cursor-pointer disabled:bg-gray-50 disabled:text-gray-400"
                                        disabled={isLoadingLocations || !selectedCountry}
                                    >
                                        <option value="">Select State</option>
                                        {states.map((state) => (
                                            <option key={state.name} value={state.name}>
                                                {state.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.state && (
                                        <p className="mt-2 text-sm text-red-600">{errors.state.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        City <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        {...register('city')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none cursor-pointer disabled:bg-gray-50 disabled:text-gray-400"
                                        disabled={isLoadingLocations || !selectedState}
                                    >
                                        <option value="">Select City</option>
                                        {cities.map((city) => (
                                            <option key={city.name} value={city.name}>
                                                {city.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.city && (
                                        <p className="mt-2 text-sm text-red-600">{errors.city.message}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Pincode <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        {...register('pincode')}
                                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                        placeholder="Enter pincode"
                                        maxLength={6}
                                    />
                                    {errors.pincode && (
                                        <p className="mt-2 text-sm text-red-600">{errors.pincode.message}</p>
                                    )}
                                </div>
                            </div>

                            {/* Right Column - Admin Account Setup (Only visible in Register Mode) */}
                            {!isEditMode && (
                                <div className="space-y-6">
                                    <div className="mb-6">
                                        <h2 className="text-xl font-semibold text-gray-900 mb-1">
                                            Admin Account Setup
                                        </h2>
                                        <p className="text-sm text-gray-600">
                                            Create the primary administrator account
                                        </p>
                                    </div>

                                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
                                        <p className="text-sm text-blue-900">
                                            <strong>Note:</strong> You are creating a <strong>new admin account</strong> for this hospital.
                                            Enter the login credentials for the person who will manage this facility.
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            {...register('admin_full_name')}
                                            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                            placeholder="Enter full name"
                                        />
                                        {errors.admin_full_name && (
                                            <p className="mt-2 text-sm text-red-600">
                                                {errors.admin_full_name.message}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Login Email <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            {...register('admin_email')}
                                            type="email"
                                            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                            placeholder="admin@example.com"
                                        />
                                        {errors.admin_email && (
                                            <p className="mt-2 text-sm text-red-600">{errors.admin_email.message}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Login Password <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            {...register('admin_password')}
                                            type="password"
                                            className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                            placeholder="Enter password (min 8 characters)"
                                        />
                                        {errors.admin_password && (
                                            <p className="mt-2 text-sm text-red-600">
                                                {errors.admin_password.message}
                                            </p>
                                        )}
                                        <p className="mt-2 text-xs text-gray-500">
                                            Password must be at least 8 characters long
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Right Column placeholder in Edit Mode to balance layout (optional) */}
                            {isEditMode && (
                                <div className="space-y-6">
                                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-200 h-full flex items-center justify-center text-center">
                                        <div>
                                            <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                            <p className="text-gray-500">
                                                Admin details cannot be changed from this form.<br />
                                                Use User Management to manage admins.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-10 pt-8 border-t border-gray-100 flex gap-4">
                            <button
                                type="button"
                                onClick={() => navigate('/dashboard/hospitals')}
                                className="flex-1 px-6 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting || isLoadingLocations}
                                className="flex-1 px-6 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2 shadow-sm"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        {isEditMode ? 'Updating...' : 'Registering...'}
                                    </>
                                ) : (
                                    <>
                                        <Building2 className="w-5 h-5" />
                                        {isEditMode ? 'Update Hospital' : 'Register Hospital'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RegisterHospitalPage;
