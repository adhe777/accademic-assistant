import { useState, useEffect } from 'react';
import api from '../api/axios';
import {
    Users,
    ShieldCheck,
    Clock,
    Eye,
    Search,
    Contact,
    ExternalLink,
    UserCheck,
    UserX,
    Trash2,
    UserCog,
    ChevronDown,
    RefreshCw,
    X,
    CheckCircle2,
    AlertCircle,
    ArrowUpRight,
    LayoutGrid,
    Activity,
    Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLayout from '../components/DashboardLayout';

interface User {
    id: string;
    username: string;
    name: string;
    email: string;
    role: string;
    department: string;
    semester: string;
    roll_number: string;
    year_class: string;
    employee_id: string;
    id_card_path?: string;
    is_active?: boolean;
}

const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error', onClose: () => void }) => (
    <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className={`fixed bottom-8 right-8 z-[200] flex items-center gap-4 px-6 py-4 rounded-3xl shadow-2xl border backdrop-blur-xl ${type === 'success' ? 'bg-white/90 border-emerald-100 shadow-emerald-500/10' : 'bg-white/90 border-rose-100 shadow-rose-500/10'
            }`}
    >
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
        </div>
        <div className="flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">{type === 'success' ? 'Success' : 'Error'}</p>
            <p className="text-sm font-black text-slate-800 tracking-tight">{message}</p>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
            <X size={18} />
        </button>
    </motion.div>
);

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState<'pending' | 'all'>('pending');
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [roleFilter, setRoleFilter] = useState<string>('All');
    const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    useEffect(() => {
        if (activeTab === 'pending') {
            fetchPendingUsers();
        } else {
            fetchAllUsers();
        }
    }, [activeTab]);

    const fetchPendingUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/auth/pending-users');
            setPendingUsers(response.data);
        } catch (error: any) {
            console.error("Error fetching pending users", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAllUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/auth/users');
            setAllUsers(response.data);
        } catch (error: any) {
            console.error("Error fetching all users", error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (userId: string) => {
        try {
            await api.put(`/auth/approve/${userId}`);
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            setToast({ message: "User approved successfully.", type: 'success' });
        } catch (error) {
            setToast({ message: "Failed to approve user.", type: 'error' });
        }
    };

    const handleReject = async (userId: string) => {
        if (!window.confirm("Are you sure you want to reject this application?")) return;
        try {
            await api.put(`/auth/reject/${userId}`);
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            setToast({ message: "Application rejected.", type: 'success' });
        } catch (error) {
            setToast({ message: "Failed to reject application.", type: 'error' });
        }
    };

    const handleUpdateRole = async (userId: string, newRole: string) => {
        try {
            await api.put(`/auth/users/${userId}/role`, { role: newRole });
            setAllUsers(allUsers.map(u => u.id === userId ? { ...u, role: newRole } : u));
            if (selectedUser?.id === userId) setSelectedUser({ ...selectedUser, role: newRole });
            setToast({ message: `Role updated to ${newRole}.`, type: 'success' });
        } catch (error) {
            setToast({ message: "Failed to update role.", type: 'error' });
        }
    };

    const handleDeleteUser = async (userId: string) => {
        if (!window.confirm("Are you sure you want to PERMANENTLY delete this user? This action cannot be undone.")) return;
        try {
            await api.delete(`/auth/users/${userId}`);
            setAllUsers(allUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            setToast({ message: "User deleted successfully.", type: 'success' });
        } catch (error: any) {
            const errorData = error.response?.data?.detail || "Failed to delete user.";
            setToast({ message: errorData, type: 'error' });
        }
    };

    const displayedUsers = activeTab === 'pending'
        ? pendingUsers.filter(u =>
            (u.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
            (u.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
        )
        : allUsers.filter(u => {
            if (u.email === 'admin@example.com') return false;

            const matchesSearch = (u.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
                (u.email?.toLowerCase() || '').includes(searchQuery.toLowerCase());
            const matchesRole = roleFilter === 'All' || u.role === roleFilter;
            return matchesSearch && matchesRole;
        });

    return (
        <DashboardLayout>
            <div className="space-y-10 pb-20">
                {/* Header Section */}
                <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-slate-900 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-indigo-500/20 border border-slate-800">
                                <ShieldCheck size={32} className="text-indigo-400" />
                            </div>
                            <div>
                                <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Admin Dashboard</h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Access Level: Administrator</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        {/* Tab Switcher */}
                        <div className="flex p-1.5 bg-slate-200/50 rounded-2xl border border-slate-200/60 backdrop-blur-md">
                            <button
                                onClick={() => { setActiveTab('pending'); setSelectedUser(null); setSearchQuery(''); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 flex items-center gap-2 ${activeTab === 'pending'
                                    ? 'bg-white text-indigo-600 shadow-xl border border-slate-200/60'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <Clock size={16} strokeWidth={2.5} />
                                New Requests
                            </button>
                            <button
                                onClick={() => { setActiveTab('all'); setSelectedUser(null); setSearchQuery(''); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 flex items-center gap-2 ${activeTab === 'all'
                                    ? 'bg-white text-indigo-600 shadow-xl border border-slate-200/60'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                <Database size={16} strokeWidth={2.5} />
                                User Directory
                            </button>
                        </div>

                        {/* Search */}
                        <div className="relative group min-w-[300px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                            <input
                                type="text"
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white border-2 border-slate-200 rounded-2xl pl-12 pr-5 py-3 text-sm font-black tracking-tight outline-none focus:border-indigo-500 focus:ring-8 focus:ring-indigo-500/5 transition-all shadow-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    {/* List Panel */}
                    <div className="lg:col-span-12 xl:col-span-8 card-v2 !p-0 overflow-hidden border-slate-200/60 shadow-2xl shadow-slate-200/40">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-white">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-xl ${activeTab === 'pending' ? 'bg-amber-500 shadow-amber-500/20' : 'bg-indigo-600 shadow-indigo-600/20'
                                    }`}>
                                    {activeTab === 'pending' ? <Activity size={24} /> : <Users size={24} />}
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-slate-800 tracking-tight">
                                        {activeTab === 'pending' ? 'Pending Approval' : 'User List'}
                                    </h3>
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">
                                        {displayedUsers.length} Registered Users
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                {activeTab === 'all' && (
                                    <div className="relative">
                                        <select
                                            value={roleFilter}
                                            onChange={(e) => setRoleFilter(e.target.value)}
                                            className="bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-[0.1em] text-slate-600 outline-none focus:border-indigo-500 transition-all appearance-none pr-10 cursor-pointer"
                                        >
                                            <option value="All">All Roles</option>
                                            <option value="Student">Students</option>
                                            <option value="Teacher">Teacher</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    </div>
                                )}
                                <button
                                    onClick={() => activeTab === 'pending' ? fetchPendingUsers() : fetchAllUsers()}
                                    className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-white hover:shadow-lg rounded-xl transition-all border border-transparent hover:border-slate-200"
                                >
                                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100">
                                        <th className="px-8 py-5">User Info</th>
                                        <th className="px-8 py-5">Role</th>
                                        <th className="px-8 py-5 text-center">Status</th>
                                        <th className="px-8 py-5 text-right">Operations</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={4} className="py-32 text-center">
                                                <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mx-auto mb-6" />
                                                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] animate-pulse">Loading users...</span>
                                            </td>
                                        </tr>
                                    ) : displayedUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="py-32 text-center opacity-30">
                                                <div className="w-20 h-20 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6">
                                                    <LayoutGrid size={40} className="text-slate-300" />
                                                </div>
                                                <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">No Users Found</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        displayedUsers.map(user => (
                                            <motion.tr
                                                key={user.id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className={`group hover:bg-slate-50/80 transition-all cursor-pointer border-b border-slate-50 last:border-0 ${selectedUser?.id === user.id ? 'bg-indigo-50/40 border-indigo-100' : ''
                                                    }`}
                                                onClick={() => setSelectedUser(user)}
                                            >
                                                <td className="px-8 py-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black text-xl group-hover:bg-indigo-600 group-hover:text-white group-hover:shadow-xl group-hover:shadow-indigo-500/20 transition-all duration-500">
                                                            {user.name ? user.name.charAt(0) : '?'}
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-slate-800 text-sm tracking-tight leading-none group-hover:text-indigo-600 transition-colors uppercase">{user.name}</p>
                                                            <p className="text-[11px] text-slate-400 mt-2 font-black tracking-tight">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6">
                                                    <div className="flex flex-col gap-2">
                                                        <span className={`text-[9px] font-black uppercase tracking-[0.15em] w-fit px-2.5 py-1 rounded-lg border ${user.role === 'Admin' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                                            user.role === 'Teacher' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                                                                'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                            }`}>
                                                            {user.role}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-black tracking-widest flex items-center gap-1.5">
                                                            <div className="w-1 h-1 bg-slate-300 rounded-full" />
                                                            {user.department || 'GENERAL'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6 text-center">
                                                    <div className="flex justify-center">
                                                        <div className="w-10 h-10 bg-slate-50 text-slate-300 group-hover:bg-white group-hover:text-indigo-600 group-hover:shadow-lg rounded-xl flex items-center justify-center transition-all">
                                                            <Eye size={20} strokeWidth={2} />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6 text-right">
                                                    <div className="flex items-center justify-end gap-3">
                                                        {activeTab === 'pending' ? (
                                                            <>
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleApprove(user.id); }}
                                                                    className="w-10 h-10 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white hover:shadow-lg hover:shadow-emerald-500/20 transition-all duration-300"
                                                                >
                                                                    <UserCheck size={18} strokeWidth={2.5} />
                                                                </button>
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleReject(user.id); }}
                                                                    className="w-10 h-10 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white hover:shadow-lg hover:shadow-rose-500/20 transition-all duration-300"
                                                                >
                                                                    <UserX size={18} strokeWidth={2.5} />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id); }}
                                                                    className="w-10 h-10 flex items-center justify-center bg-slate-50 text-slate-300 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100 duration-300"
                                                                    title="Delete User"
                                                                >
                                                                    <Trash2 size={18} strokeWidth={2} />
                                                                </button>
                                                                <div className="w-10 h-10 flex items-center justify-center bg-slate-50 text-slate-300 rounded-xl">
                                                                    <ArrowUpRight size={16} />
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Inspection Sidebar */}
                    <div className="lg:col-span-12 xl:col-span-4 sticky top-10">
                        <AnimatePresence mode="wait">
                            {selectedUser ? (
                                <motion.div
                                    key={`${activeTab}-${selectedUser.id}`}
                                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                    transition={{ duration: 0.4, ease: "circOut" }}
                                    className="card-v2 !p-0 overflow-hidden border-indigo-100 shadow-2xl shadow-indigo-500/10"
                                >
                                    {/* Modal Header */}
                                    <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-[60px] opacity-20 -mr-16 -mt-16" />
                                        <div className="relative z-10">
                                            <div className="flex items-center justify-between mb-8">
                                                <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full">
                                                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
                                                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Request Details</span>
                                                </div>
                                                <button
                                                    onClick={() => setSelectedUser(null)}
                                                    className="p-2 hover:bg-white/10 rounded-xl transition-colors text-slate-400"
                                                >
                                                    <X size={18} />
                                                </button>
                                            </div>

                                            <div className="flex items-center gap-6">
                                                <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center text-3xl font-black border border-white/10 shadow-inner">
                                                    {selectedUser.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <h4 className="text-2xl font-black tracking-tight uppercase">{selectedUser.name}</h4>
                                                    <p className="text-xs font-black text-indigo-400 tracking-[0.1em] mt-1">UID_{selectedUser.id.substring(0, 8)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8 space-y-10 bg-white">
                                        {/* Security Protocol Level */}
                                        {activeTab === 'all' && (
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <ShieldCheck size={14} className="text-indigo-600" />
                                                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-800">Assign Role</h5>
                                                </div>
                                                <div className="flex p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
                                                    {['Student', 'Teacher', 'Admin'].map(r => (
                                                        <button
                                                            key={r}
                                                            disabled={selectedUser.role === 'Admin' && r !== 'Admin'}
                                                            onClick={() => handleUpdateRole(selectedUser.id, r)}
                                                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-300 ${selectedUser.role === r
                                                                ? 'bg-white text-indigo-600 shadow-xl border border-slate-100'
                                                                : 'text-slate-400 hover:text-slate-600'
                                                                } ${selectedUser.role === 'Admin' && r !== 'Admin' ? 'opacity-30 cursor-not-allowed' : ''}`}
                                                        >
                                                            {r}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Profiler Analysis */}
                                        <div className="space-y-6">
                                            <div className="flex items-center gap-2">
                                                <UserCog size={14} className="text-indigo-600" />
                                                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-800">User Details</h5>
                                            </div>

                                            <div className="grid grid-cols-1 gap-4">
                                                <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 flex justify-between items-center group hover:bg-white hover:border-indigo-200 transition-all duration-300">
                                                    <div className="space-y-1">
                                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Department</p>
                                                        <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{selectedUser.department || 'GENERAL OPS'}</p>
                                                    </div>
                                                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-300 border border-slate-100 shadow-sm group-hover:text-indigo-600 transition-colors">
                                                        <Contact size={18} strokeWidth={2.5} />
                                                    </div>
                                                </div>

                                                <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 group hover:bg-white hover:border-indigo-200 transition-all duration-300">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-2 h-2 rounded-full ${selectedUser.is_active !== false ? 'bg-emerald-500 shadow-lg shadow-emerald-500/40' : 'bg-amber-500 shadow-lg shadow-amber-500/40 animate-pulse'}`} />
                                                        <p className="text-xs font-black text-slate-800 uppercase tracking-tight">
                                                            {selectedUser.is_active !== false ? 'Approved' : 'Pending Verification'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {selectedUser.role === 'Student' && (
                                                    <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 grid grid-cols-2 gap-4">
                                                        <div className="space-y-1">
                                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Roll Number</p>
                                                            <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{selectedUser.roll_number || '---'}</p>
                                                        </div>
                                                        <div className="space-y-1 pl-4 border-l border-slate-200">
                                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Semester</p>
                                                            <p className="text-xs font-bold text-slate-800 uppercase tracking-tight">{selectedUser.semester || '---'}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedUser.role === 'Teacher' && (
                                                    <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 flex justify-between items-center group hover:bg-white hover:border-indigo-200 transition-all duration-300">
                                                        <div className="space-y-1">
                                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Employee ID</p>
                                                            <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{selectedUser.employee_id || '---'}</p>
                                                        </div>
                                                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-300 border border-slate-100 shadow-sm transition-colors">
                                                            <LayoutGrid size={18} strokeWidth={2.5} />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Credentials Validation */}
                                        {(activeTab === 'pending' || selectedUser.id_card_path) && (
                                            <div className="space-y-6">
                                                <div className="flex items-center gap-2">
                                                    <ShieldCheck size={14} className="text-indigo-600" />
                                                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-800">ID Card Preview</h5>
                                                </div>

                                                <div className="aspect-[16/10] bg-slate-100 rounded-[2rem] border-2 border-dashed border-slate-200 overflow-hidden group cursor-pointer hover:border-indigo-400 transition-all duration-500 relative">
                                                    {selectedUser.id_card_path ? (
                                                        <>
                                                            <img src={`http://localhost:8090/${selectedUser.id_card_path}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="ID Card" />
                                                            <div className="absolute inset-0 bg-indigo-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                                                                <ExternalLink className="text-white" size={32} />
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                                                            <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center text-slate-200 mb-4 shadow-sm border border-slate-100">
                                                                <Contact size={32} />
                                                            </div>
                                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">No ID Card uploaded</p>
                                                        </div>
                                                    )}
                                                </div>
                                                <button className="w-full flex items-center justify-center gap-3 text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] hover:text-indigo-800 transition-colors group">
                                                    View Full Image
                                                    <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                                </button>
                                            </div>
                                        )}

                                        {/* Protocol Actions */}
                                        <div className="pt-8 border-t border-slate-100">
                                            {activeTab === 'pending' ? (
                                                <div className="grid grid-cols-2 gap-6">
                                                    <button
                                                        onClick={() => handleReject(selectedUser.id)}
                                                        className="py-5 rounded-2xl border-2 border-slate-100 text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition-all duration-300"
                                                    >
                                                        REJECT
                                                    </button>
                                                    <button
                                                        onClick={() => handleApprove(selectedUser.id)}
                                                        className="py-5 rounded-2xl bg-indigo-600 text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/30 hover:bg-indigo-700 hover:-translate-y-1 transition-all duration-300"
                                                    >
                                                        APPROVE
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleDeleteUser(selectedUser.id)}
                                                    className="w-full py-5 rounded-2xl bg-rose-50 text-rose-600 font-black text-[10px] uppercase tracking-[0.2em] border border-rose-100 hover:bg-rose-600 hover:text-white hover:shadow-2xl hover:shadow-rose-500/30 transition-all duration-300 flex items-center justify-center gap-4"
                                                >
                                                    <Trash2 size={18} strokeWidth={2.5} />
                                                    DELETE USER
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <div className="card-v2 h-[600px] flex flex-col items-center justify-center text-center p-12 opacity-30 border-dashed border-2 bg-slate-50/50">
                                    <div className="w-24 h-24 bg-white rounded-[3rem] flex items-center justify-center text-slate-300 mb-8 shadow-inner border border-slate-100">
                                        <UserCog size={48} strokeWidth={1} />
                                    </div>
                                    <h4 className="text-xl font-black text-slate-800 uppercase tracking-widest mb-4">User Details</h4>
                                    <p className="text-xs text-slate-500 font-black uppercase tracking-[0.2em] leading-loose max-w-xs">
                                        Select a user from the list to view their details and manage their access.
                                    </p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}
            </AnimatePresence>
        </DashboardLayout>
    );
};

export default AdminDashboard;
