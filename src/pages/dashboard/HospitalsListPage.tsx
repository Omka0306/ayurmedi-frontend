import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Loader2, Building2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { hospitalApi } from '../../api/hospitalApi';
import type { Hospital } from '../../types/hospital.types';

export default function HospitalsListPage() {
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [deleteConfirm, setDeleteConfirm] = useState<{
        show: boolean;
        hospital: Hospital | null;
    }>({ show: false, hospital: null });
    const navigate = useNavigate();

    useEffect(() => {
        loadHospitals();
    }, []);

    const loadHospitals = async () => {
        setIsLoading(true);
        try {
            const response = await hospitalApi.getHospitals();
            setHospitals(response.data.items);
        } catch (error: any) {
            toast.error(error?.message || 'Failed to load hospitals');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (hospital: Hospital) => {
        try {
            await hospitalApi.deleteHospital(hospital.hospital_id);
            toast.success('Hospital deactivated successfully');
            setDeleteConfirm({ show: false, hospital: null });
            loadHospitals();
        } catch (error: any) {
            toast.error(error?.message || 'Failed to delete hospital');
        }
    };

    const getStatusBadge = (status: string) => {
        if (status === 'ACTIVE') {
            return (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></span>
                    Active
                </span>
            );
        }
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-700 border border-gray-200">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1.5"></span>
                Inactive
            </span>
        );
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">Loading hospitals...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Hospitals</h1>
                            <p className="mt-1 text-sm text-gray-600">
                                Manage all registered hospitals in the system
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/dashboard/hospitals/register')}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 transition-all hover:-translate-y-0.5 shadow-sm"
                        >
                            <Plus className="w-5 h-5" />
                            Register Hospital
                        </button>
                    </div>
                </div>

                {/* Table */}
                {hospitals.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                        <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No hospitals yet</h3>
                        <p className="text-gray-600 mb-6">Get started by registering your first hospital</p>
                        <button
                            onClick={() => navigate('/dashboard/hospitals/register')}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 transition-all"
                        >
                            <Plus className="w-5 h-5" />
                            Register Hospital
                        </button>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-100">
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Hospital Code
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Name
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Location
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Contact
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {hospitals.map((hospital) => (
                                        <tr
                                            key={hospital.hospital_id}
                                            className="hover:bg-gray-50 transition-colors"
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <code className="text-sm font-mono font-semibold text-gray-900 bg-gray-50 px-2 py-1 rounded">
                                                    {hospital.hospital_code}
                                                </code>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {hospital.name}
                                                </div>
                                                {hospital.email && (
                                                    <div className="text-sm text-gray-500">{hospital.email}</div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-gray-900">{hospital.city}</div>
                                                <div className="text-sm text-gray-500">{hospital.state}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-gray-900">
                                                    {hospital.contact_number}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getStatusBadge(hospital.status)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() =>
                                                            navigate(
                                                                `/dashboard/hospitals/edit/${hospital.hospital_id}`
                                                            )
                                                        }
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit hospital"
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            setDeleteConfirm({ show: true, hospital })
                                                        }
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete hospital"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                            <p className="text-sm text-gray-600">
                                Showing <span className="font-medium text-gray-900">{hospitals.length}</span>{' '}
                                {hospitals.length === 1 ? 'hospital' : 'hospitals'}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirm.show && deleteConfirm.hospital && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-fade-in-up">
                        <div className="flex items-start gap-4">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertCircle className="w-5 h-5 text-red-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                    Deactivate Hospital?
                                </h3>
                                <p className="text-sm text-gray-600 mb-1">
                                    Are you sure you want to deactivate{' '}
                                    <span className="font-semibold text-gray-900">
                                        {deleteConfirm.hospital.name}
                                    </span>
                                    ?
                                </p>
                                <p className="text-sm text-gray-500">
                                    This will set the hospital status to INACTIVE.
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirm({ show: false, hospital: null })}
                                className="px-4 py-2 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirm.hospital!)}
                                className="px-4 py-2 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-all"
                            >
                                Deactivate
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
