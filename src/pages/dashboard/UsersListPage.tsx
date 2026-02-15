import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search,
    Plus,
    Edit2,
    Trash2,
    User,
    Shield,
    Mail,
    Phone,
    Loader2,
    Filter,
    Stethoscope,
    ClipboardList,
    PhoneCall
} from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../api/userApi';
import { useAuthStore } from '../../store/authStore';
import { USER_ROLES } from '../../utils/constants';
import type { User as UserType } from '../../types/user.types';

const UsersListPage = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [users, setUsers] = useState<UserType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('all');
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<string | null>(null);

    // Initial fetch
    useEffect(() => {
        fetchUsers();
    }, [user]);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            let response;
            if (user?.role === USER_ROLES.SUPER_ADMIN) {
                response = await userApi.getAllUsers(1, 100);
            } else if (user?.role === USER_ROLES.HOSPITAL_ADMIN && user?.hospital_id) {
                response = await userApi.getHospitalUsers(user.hospital_id, 1, 100);
            } else {
                // Fallback or error for other roles if they somehow access this
                setUsers([]);
                return;
            }
            // Add safety check for response data
            const userList = response?.data?.items || [];
            if (Array.isArray(userList)) {
                setUsers(userList);
            } else {
                setUsers([]);
                console.error('API response format error: expected array of users');
            }
        } catch (error) {
            toast.error('Failed to load users');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteClick = (userId: string) => {
        setUserToDelete(userId);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!userToDelete) return;

        try {
            await userApi.deleteUser(userToDelete);
            toast.success('User deleted successfully');
            fetchUsers(); // Refresh list
        } catch (error) {
            toast.error('Failed to delete user');
        } finally {
            setIsDeleteModalOpen(false);
            setUserToDelete(null);
        }
    };

    // Filter users based on search and role
    const filteredUsers = (users || []).filter((user) => {
        const matchesSearch =
            (user.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (user.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (user.mobile || '').includes(searchQuery);

        const matchesRole = roleFilter === 'all' || user.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case USER_ROLES.DOCTOR:
                return 'bg-blue-50 text-blue-700 border-blue-200';
            case USER_ROLES.ASSISTANT:
                return 'bg-green-50 text-green-700 border-green-200';
            case USER_ROLES.RECEPTION:
                return 'bg-purple-50 text-purple-700 border-purple-200';
            case USER_ROLES.HOSPITAL_ADMIN:
                return 'bg-orange-50 text-orange-700 border-orange-200';
            case USER_ROLES.SUPER_ADMIN:
                return 'bg-red-50 text-red-700 border-red-200';
            default:
                return 'bg-gray-50 text-gray-700 border-gray-200';
        }
    };

    const getRoleIcon = (role: string) => {
        switch (role) {
            case USER_ROLES.DOCTOR:
                return <Stethoscope className="w-3.5 h-3.5 mr-1.5" />;
            case USER_ROLES.ASSISTANT:
                return <ClipboardList className="w-3.5 h-3.5 mr-1.5" />;
            case USER_ROLES.RECEPTION:
                return <PhoneCall className="w-3.5 h-3.5 mr-1.5" />;
            default:
                return <Shield className="w-3.5 h-3.5 mr-1.5" />;
        }
    };

    return (
        <div className="p-6 max-w-[1600px] mx-auto">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                        User Management
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Manage your doctors, assistants, and staff members.
                    </p>
                </div>
                <button
                    onClick={() => navigate('/dashboard/create-user')}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-gray-900 text-white font-medium hover:bg-gray-800 transition-all hover:shadow-lg hover:-translate-y-0.5"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Add New User
                </button>
            </div>

            {/* Filters Section */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative flex-1 w-full md:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    <Filter className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <div className="flex bg-gray-100/50 p-1 rounded-xl">
                        {['all', USER_ROLES.DOCTOR, USER_ROLES.ASSISTANT, USER_ROLES.RECEPTION].map((role) => (
                            <button
                                key={role}
                                onClick={() => setRoleFilter(role)}
                                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${roleFilter === role
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {role === 'all' ? 'All Users' : role.charAt(0) + role.slice(1).toLowerCase()}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Table Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    User Details
                                </th>
                                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Role
                                </th>
                                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Contact Info
                                </th>
                                <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
                                            <p className="text-gray-500 font-medium">Loading users...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                                <User className="w-8 h-8 text-gray-400" />
                                            </div>
                                            <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                                No users found
                                            </h3>
                                            <p className="text-gray-500 max-w-sm mx-auto mb-6">
                                                We couldn't find any users matching your search. Try adding a new user.
                                            </p>
                                            <button
                                                onClick={() => navigate('/dashboard/create-user')}
                                                className="px-4 py-2 rounded-xl bg-gray-900 text-white font-medium hover:bg-gray-800 transition-all"
                                            >
                                                Add First User
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr
                                        key={user.user_id}
                                        className="group hover:bg-gray-50/50 transition-colors"
                                    >
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium shadow-sm">
                                                    {user.full_name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-gray-900">
                                                        {user.full_name}
                                                    </p>
                                                    <p className="text-xs text-gray-500 font-mono">
                                                        ID: {user.user_id.slice(0, 8)}...
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border ${getRoleBadgeColor(user.role)}`}>
                                                {getRoleIcon(user.role)}
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="space-y-1">
                                                <div className="flex items-center text-sm text-gray-600">
                                                    <Mail className="w-3.5 h-3.5 mr-2 text-gray-400" />
                                                    {user.email}
                                                </div>
                                                <div className="flex items-center text-sm text-gray-600">
                                                    <Phone className="w-3.5 h-3.5 mr-2 text-gray-400" />
                                                    {user.mobile}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${user.status === 'active'
                                                ? 'bg-green-50 text-green-700 border-green-200'
                                                : 'bg-red-50 text-red-700 border-red-200'
                                                }`}>
                                                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${user.status === 'active' ? 'bg-green-500' : 'bg-red-500'
                                                    }`} />
                                                {user.status?.toUpperCase() || 'ACTIVE'}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => navigate(`/dashboard/edit-user/${user.user_id}`)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                                                    title="Edit User"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(user.user_id)}
                                                    className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all"
                                                    title="Delete User"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-4 mx-auto">
                            <Trash2 className="w-6 h-6 text-red-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                            Delete User
                        </h3>
                        <p className="text-gray-500 text-center mb-8">
                            Are you sure you want to delete this user? This action cannot be undone and they will lose access to the system.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setIsDeleteModalOpen(false)}
                                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-all shadow-lg shadow-red-500/30"
                            >
                                Delete User
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersListPage;
