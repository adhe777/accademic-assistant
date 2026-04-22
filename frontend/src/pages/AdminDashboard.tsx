import { useState, useEffect, Fragment } from 'react';
import { useNotification } from '../context/NotificationContext';

import api from '../api/axios';
import {
    Users,
    ShieldCheck,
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
    Database,
    TrendingUp,
    FileText,
    Book,
    MessageSquare,
    Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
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
    classes: string[];
    courses: string[];
}

interface SystemLog {
    _id: string;
    createdAt: string;
    user_name: string;
    user_email: string;
    user_role: string;
    action: string;
    details: string;
    course: string;
}


const UserRow = ({ user, selectedUser, activeTab, onSelect, onDelete, onUpdateRole }: { 
    user: User, 
    selectedUser: User | null, 
    activeTab: string, 
    onSelect: (u: User) => void, 
    onDelete: (id: string) => void, 
    onUpdateRole: (id: string, role: string) => void 
}) => (
    <motion.tr
        key={user.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="group cursor-pointer border-b last:border-0 transition-all duration-200"
        style={{
            borderColor: 'rgba(124,58,237,0.08)',
            background: selectedUser?.id === user.id ? 'rgba(124,58,237,0.08)' : 'transparent'
        }}
        onClick={() => onSelect(user)}
        onMouseEnter={e => { if (selectedUser?.id !== user.id) (e.currentTarget as HTMLElement).style.background = 'rgba(124,58,237,0.04)'; }}
        onMouseLeave={e => { if (selectedUser?.id !== user.id) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
    >
        <td className="px-8 py-5">
            <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-base transition-all duration-300"
                    style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                    {user.name ? user.name.charAt(0) : '?'}
                </div>
                <div>
                    <p className="font-black text-sm tracking-tight uppercase" style={{ color: '#e2e8f0' }}>{user.name}</p>
                    <p className="text-[11px] mt-1.5 font-black tracking-tight" style={{ color: '#475569' }}>{user.email}</p>
                </div>
            </div>
        </td>
        <td className="px-8 py-5">
            <div className="flex flex-col gap-2">
                <span className={`text-[9px] font-black uppercase tracking-[0.15em] w-fit px-2.5 py-1 rounded-lg border`}
                    style={user.role === 'Admin'
                        ? { background: 'rgba(239,68,68,0.08)', color: '#f87171', borderColor: 'rgba(239,68,68,0.2)' }
                        : user.role === 'Teacher'
                            ? { background: 'rgba(6,182,212,0.08)', color: '#22d3ee', borderColor: 'rgba(6,182,212,0.2)' }
                            : { background: 'rgba(124,58,237,0.08)', color: '#a78bfa', borderColor: 'rgba(124,58,237,0.2)' }}>
                    {user.role}
                </span>
                <span className="text-[10px] font-black tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                    <div className="w-1 h-1 rounded-full" style={{ background: 'rgba(124,58,237,0.4)' }} />
                    {user.department || 'GENERAL'}
                </span>
            </div>
        </td>
        <td className="px-8 py-5 text-center">
            <div className="flex justify-center">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'rgba(124,58,237,0.06)', color: 'rgba(124,58,237,0.4)', border: '1px solid rgba(124,58,237,0.12)' }}>
                    <Eye size={15} strokeWidth={2} />
                </div>
            </div>
        </td>
        <td className="px-8 py-5 text-right">
            <div className="flex items-center justify-end gap-3">
                <button onClick={(e) => { e.stopPropagation(); onDelete(user.id); }}
                    className="w-9 h-9 flex items-center justify-center rounded-lg transition-all opacity-0 group-hover:opacity-100 duration-300"
                    style={{ background: 'rgba(239,68,68,0.06)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.15)' }}
                    title="Delete User">
                    <Trash2 size={16} strokeWidth={2} />
                </button>
                {user.role === 'Teacher' && (
                    <button onClick={(e) => { e.stopPropagation(); onUpdateRole(user.id, 'HOD'); }}
                        className="px-3 h-9 flex items-center gap-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border"
                        style={{ background: 'rgba(124,58,237,0.08)', color: '#a78bfa', borderColor: 'rgba(124,58,237,0.2)' }}
                        title="Promote to HOD">
                        <ShieldCheck size={12} /> HOD
                    </button>
                )}
                {user.role === 'HOD' && (
                    <button onClick={(e) => { e.stopPropagation(); onUpdateRole(user.id, 'Teacher'); }}
                        className="px-3 h-9 flex items-center gap-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border"
                        style={{ background: 'rgba(239,68,68,0.06)', color: '#f87171', borderColor: 'rgba(239,68,68,0.15)' }}
                        title="Remove HOD role">
                        <UserX size={12} /> Remove HOD
                    </button>
                )}
                <div className="w-10 h-10 flex items-center justify-center rounded-xl" style={{ background: '#0f1923', color: '#334155', border: '1px solid #1e3448' }}>
                    <ArrowUpRight size={14} />
                </div>
            </div>
        </td>
    </motion.tr>
);


const AdminDashboard = () => {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState<'pending' | 'all' | 'analytics' | 'logs'>('pending');
    const [analytics, setAnalytics] = useState<any>(null);
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [userSemesters, setUserSemesters] = useState<any[]>([]);
    const [loadingSemesters, setLoadingSemesters] = useState(false);

    useEffect(() => {
        const fetchUserSemesters = async () => {
            if (!selectedUser || !selectedUser.department) {
                setUserSemesters([]);
                return;
            }
            setLoadingSemesters(true);
            try {
                const res = await api.get(`/api/management/courses/name/${selectedUser.department}/semesters`);
                setUserSemesters(res.data);
            } catch (err) {
                console.error("Failed to fetch user semesters", err);
            } finally {
                setLoadingSemesters(false);
            }
        };
        fetchUserSemesters();
    }, [selectedUser?.id, selectedUser?.department]);

    const handleViewFullImage = (path?: string) => {
        if (!path) return;
        const fullPath = `http://localhost:5050/${path.replace(/\\/g, '/')}`;
        window.open(fullPath, '_blank');
    };
    const [roleFilter, setRoleFilter] = useState<string>('All');
    const { showNotification, confirm } = useNotification();
    const [allCoursesList, setAllCoursesList] = useState<any[]>([]);
    
    // Logging feature states
    const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
    const [selectedLogCourse, setSelectedLogCourse] = useState<string>('All');

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const res = await api.get('/api/management/courses');
                setAllCoursesList(res.data);
            } catch (err) {
                console.error("Failed to fetch courses", err);
            }
        };
        fetchCourses();
    }, []);

    useEffect(() => {
        if (location.hash === '#all') {
            setActiveTab('all');
        } else if (location.hash === '#pending') {
            setActiveTab('pending');
        }
    }, [location.hash]);


    useEffect(() => {
        if (activeTab === 'pending') fetchPendingUsers();
        else if (activeTab === 'all') fetchAllUsers();
        else if (activeTab === 'analytics') fetchAnalytics();
        else if (activeTab === 'logs') fetchSystemLogs();
    }, [activeTab, selectedLogCourse]);

    const fetchSystemLogs = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/api/management/system-logs?course=${selectedLogCourse}`);
            setSystemLogs(res.data);
        } catch (error) {
            console.error("Error fetching system logs:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const res = await api.get('/auth/analytics');
            setAnalytics(res.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const fetchPendingUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/auth/pending-users');
            setPendingUsers(response.data);
        } catch (error: any) { console.error("Error fetching pending users", error); }
        finally { setLoading(false); }
    };

    const fetchAllUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/auth/users');
            setAllUsers(response.data);
        } catch (error: any) { console.error("Error fetching all users", error); }
        finally { setLoading(false); }
    };

    const handleApprove = async (userId: string) => {
        const ok = await confirm({
            title: 'Approve User Registration',
            message: 'Are you sure you want to approve this user? They will gain full access to their respective role features.',
            confirmLabel: 'Approve User',
            cancelLabel: 'Keep Pending'
        });
        if (!ok) return;
        try {
            await api.put(`/auth/approve/${userId}`);
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            showNotification("User approved successfully.", 'success');
        } catch (error) { showNotification("Failed to approve user.", 'error'); }
    };

    const handleReject = async (userId: string) => {
        const ok = await confirm({
            title: 'Reject Application',
            message: 'Are you sure you want to reject this application? This user will not be able to log in and their data will be removed from pending.',
            confirmLabel: 'Reject Application',
            cancelLabel: 'Keep Pending'
        });
        if (!ok) return;
        try {
            await api.put(`/auth/reject/${userId}`);
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            showNotification("Application rejected.", 'success');
        } catch (error) { showNotification("Failed to reject application.", 'error'); }
    };

    const handleUpdateRole = async (userId: string, newRole: string) => {
        const ok = await confirm({
            title: 'Change User Role',
            message: `Are you sure you want to change this user's role to ${newRole.toUpperCase()}? This will update their platform permissions immediately.`,
            confirmLabel: 'Update Role',
            cancelLabel: 'Cancel'
        });
        if (!ok) return;
        try {
            await api.put(`/auth/users/${userId}/role`, { role: newRole });
            setAllUsers(allUsers.map(u => u.id === userId ? { ...u, role: newRole } : u));
            if (selectedUser?.id === userId) setSelectedUser({ ...selectedUser, role: newRole });
            showNotification(`Role updated to ${newRole}.`, 'success');
        } catch (error) { showNotification("Failed to update role.", 'error'); }
    };

    const handleUpdateSemester = async (userId: string, semester: string) => {
        try {
            await api.put(`/auth/users/${userId}/semester`, { semester });
            showNotification("Semester updated successfully", 'success');
            setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, semester } : u));
            if (selectedUser?.id === userId) setSelectedUser(prev => prev ? { ...prev, semester } : null);
        } catch (error) {
            showNotification("Failed to update semester", 'error');
        }
    };

    const handleUpdateCourses = async (userId: string, courses: string[]) => {
        const ok = await confirm({
            title: 'Update Permissions',
            message: 'Are you sure you want to update the assigned courses/departments for this user?',
            confirmLabel: 'Update Permissions',
            cancelLabel: 'Cancel'
        });
        if (!ok) return;
        try {
            await api.put(`/auth/users/${userId}/classes`, { classes: courses });
            showNotification("Permissions updated successfully", 'success');
            // Update state locally for immediate feedback
            setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, courses } : u));
            if (selectedUser?.id === userId) setSelectedUser(prev => prev ? { ...prev, courses } : null);
        } catch (error) {
            showNotification("Failed to update permissions", 'error');
        }
    };

    const handleDeleteUser = async (userId: string) => {
        const ok = await confirm({
            title: 'Delete User',
            message: 'Are you sure you want to PERMANENTLY delete this user? This action cannot be undone and will remove all their data.',
            confirmLabel: 'Delete Permanently',
            cancelLabel: 'Cancel'
        });
        if (!ok) return;
        try {
            await api.delete(`/auth/users/${userId}`);
            setAllUsers(allUsers.filter(u => u.id !== userId));
            if (selectedUser?.id === userId) setSelectedUser(null);
            showNotification("User deleted successfully.", 'success');
        } catch (error: any) {
            const errorData = error.response?.data?.detail || "Failed to delete user.";
            showNotification(errorData, 'error');
        }
    };

    const displayedUsers = (() => {
        if (activeTab === 'pending') {
            return pendingUsers.filter(u =>
                (u.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
                (u.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
            );
        }
        
        return allUsers.filter(u => {
            if (u.email === 'admin@example.com') return false;
            const matchesSearch =
                (u.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
                (u.email?.toLowerCase() || '').includes(searchQuery.toLowerCase());
            const matchesRole = roleFilter === 'All' || u.role === roleFilter;
            return matchesSearch && matchesRole;
        });
    })();

    const getGroupedUsers = () => {
        if (activeTab !== 'all') return null;
        
        const groups: Record<string, { staff: User[], students: User[] }> = {};
        
        displayedUsers.forEach(u => {
            const dept = u.department || 'General';
            if (!groups[dept]) groups[dept] = { staff: [], students: [] };
            
            if (u.role === 'Teacher' || u.role === 'HOD' || u.role === 'Admin') {
                groups[dept].staff.push(u);
            } else {
                groups[dept].students.push(u);
            }
        });
        
        // Sort keys: BCA, BBA, then others
        return Object.keys(groups).sort().reduce((acc, key) => {
            acc[key] = groups[key];
            return acc;
        }, {} as Record<string, { staff: User[], students: User[] }>);
    };

    const groupedUsers = getGroupedUsers();

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-20">
                {/* Header */}
                <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-[2rem] flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 0 30px rgba(124,58,237,0.4)' }}>
                                <ShieldCheck size={28} style={{ color: 'white' }} />
                            </div>
                            <div>
                                <h1 className="text-4xl font-black text-white tracking-tighter">Admin Dashboard</h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-pulse" style={{ boxShadow: '0 0 8px rgba(167,139,250,0.8)' }} />
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: 'var(--text-muted)' }}>Access Level: Administrator</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        {/* Tabs */}
                        <div className="flex p-1.5 rounded-xl" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                            {[
                                { key: 'pending', label: 'New Requests', icon: <Activity size={14} strokeWidth={2.5} /> },
                                { key: 'all', label: 'User Directory', icon: <Database size={14} strokeWidth={2.5} /> },
                                { key: 'logs', label: 'System Logs', icon: <FileText size={14} strokeWidth={2.5} /> },
                                { key: 'analytics', label: 'Analytics', icon: <TrendingUp size={14} strokeWidth={2.5} /> },
                            ].map(tab => (
                                <button key={tab.key}
                                    onClick={() => { setActiveTab(tab.key as any); setSelectedUser(null); setSearchQuery(''); }}
                                    className="px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 flex items-center gap-2"
                                    style={activeTab === tab.key
                                        ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(168,85,247,0.1))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)', boxShadow: '0 0 15px rgba(124,58,237,0.15)' }
                                        : { color: 'var(--text-muted)' }}>
                                    {tab.icon}{tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Search */}
                        <div className="relative group min-w-[280px]">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 transition-colors" size={14} style={{ color: 'var(--text-muted)' }} />
                            <input
                                type="text"
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-xl pl-11 pr-5 py-3 text-sm font-semibold tracking-tight outline-none transition-all"
                                style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-primary)' }}
                                onFocus={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(124,58,237,0.5)'}
                                onBlur={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(124,58,237,0.2)'}
                            />
                        </div>
                    </div>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {activeTab === 'analytics' ? (
                        <div className="lg:col-span-12 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card-v2 !p-7 bg-gradient-to-br from-purple-600/10 to-transparent border-purple-500/20">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center text-purple-400">
                                            <Users size={24} />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Total Users</p>
                                            <h4 className="text-2xl font-black text-white leading-none">{analytics?.totalUsers || 0}</h4>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className="text-[9px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-black">{analytics?.usersByRole?.Student || 0} Students</span>
                                        <span className="text-[9px] px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 font-black">{analytics?.usersByRole?.Teacher || 0} Teachers</span>
                                    </div>
                                </motion.div>

                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card-v2 !p-7 bg-gradient-to-br from-blue-600/10 to-transparent border-blue-500/20">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                                            <FileText size={24} />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Content Items</p>
                                            <h4 className="text-2xl font-black text-white leading-none">{analytics?.totalNotes || 0}</h4>
                                        </div>
                                    </div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Across {analytics?.totalSubjects || 0} Subject Folders</p>
                                </motion.div>

                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card-v2 !p-7 bg-gradient-to-br from-emerald-600/10 to-transparent border-emerald-500/20">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                            <MessageSquare size={24} />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">AI Sessions</p>
                                            <h4 className="text-2xl font-black text-white leading-none">{analytics?.totalAIHistory || 0}</h4>
                                        </div>
                                    </div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{analytics?.bookmarksCount || 0} Total Bookmarks Saved</p>
                                </motion.div>

                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card-v2 !p-7 bg-gradient-to-br from-amber-600/10 to-transparent border-amber-500/20">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                                            <Sparkles size={24} />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Platform Stats</p>
                                            <h4 className="text-2xl font-black text-white leading-none">Healthy</h4>
                                        </div>
                                    </div>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active System Status</p>
                                </motion.div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                <div className="card-v2 !p-8">
                                    <h4 className="text-sm font-black text-white uppercase tracking-widest mb-8 flex items-center gap-2">
                                        <Book size={16} className="text-purple-400" />
                                        Department Distribution
                                    </h4>
                                    <div className="space-y-6">
                                        {Object.entries(analytics?.usersByDepartment || {}).map(([dept, count]: any) => (
                                            <div key={dept} className="space-y-2">
                                                <div className="flex justify-between items-end">
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{dept || 'Unknown'}</span>
                                                    <span className="text-xs font-black text-white">{count} Users</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                    <motion.div 
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${(count / (analytics?.totalUsers || 1)) * 100}%` }}
                                                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="card-v2 !p-8 overflow-hidden relative">
                                    <div className="absolute top-0 right-0 p-8 opacity-10">
                                        <TrendingUp size={120} />
                                    </div>
                                    <h4 className="text-sm font-black text-white uppercase tracking-widest mb-8 flex items-center gap-2">
                                        <Activity size={16} className="text-teal-400" />
                                        Engagement Overview
                                    </h4>
                                    <div className="grid grid-cols-2 gap-6 relative z-10">
                                        <div className="p-6 rounded-2xl bg-black/20 border border-white/5">
                                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Total Bookmarks</p>
                                            <h5 className="text-3xl font-black text-pink-500">{analytics?.bookmarksCount || 0}</h5>
                                        </div>
                                        <div className="p-6 rounded-2xl bg-black/20 border border-white/5">
                                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">AI Interactions</p>
                                            <h5 className="text-3xl font-black text-amber-500">{analytics?.totalAIHistory || 0}</h5>
                                        </div>
                                        <div className="col-span-2 p-6 rounded-2xl bg-teal-500/5 border border-teal-500/10">
                                            <p className="text-[10px] font-black text-teal-500 uppercase tracking-widest mb-2">Platform Efficiency</p>
                                            <div className="flex items-center gap-4">
                                                <div className="flex-1 h-2 bg-black/20 rounded-full overflow-hidden">
                                                    <div className="h-full bg-teal-500 w-[94%]" />
                                                </div>
                                                <span className="text-xs font-black text-white">94%</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Table */}
                            <div className="lg:col-span-12 xl:col-span-8 rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.15)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
                        <div className="p-6 border-b flex items-center justify-between" style={{ background: 'var(--bg-main)', borderColor: 'rgba(124,58,237,0.12)' }}>
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                                    style={activeTab === 'pending'
                                        ? { background: 'linear-gradient(135deg, #f59e0b, #d97706)', boxShadow: '0 4px 15px rgba(245,158,11,0.3)' }
                                        : { background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 4px 15px rgba(124,58,237,0.3)' }}>
                                    {activeTab === 'pending' ? <Activity size={18} /> : <Users size={18} />}
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-white tracking-tight">
                                        {activeTab === 'pending' ? 'Pending Approval' : activeTab === 'logs' ? 'System Logs' : 'User List'}
                                    </h3>
                                    {activeTab !== 'logs' && (
                                        <p className="text-[10px] font-black uppercase tracking-[0.2em] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                            {displayedUsers.length} Registered Users
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                {activeTab === 'all' && (
                                    <div className="relative">
                                        <select
                                            value={roleFilter}
                                            onChange={(e) => setRoleFilter(e.target.value)}
                                            className="rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-[0.1em] outline-none transition-all appearance-none pr-8 cursor-pointer"
                                            style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-secondary)' }}
                                        >
                                            <option value="All" className="bg-[#162032]">All Roles</option>
                                            <option value="Admin">Admin</option>
                                            <option value="HOD">HOD</option>
                                            <option value="Teacher">Teacher</option>
                                            <option value="Student">Student</option>
                                        </select>
                                        <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#475569' }} />
                                    </div>
                                )}
                                {activeTab === 'logs' && (
                                    <div className="relative">
                                        <select
                                            value={selectedLogCourse}
                                            onChange={(e) => setSelectedLogCourse(e.target.value)}
                                            className="rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-[0.1em] outline-none transition-all appearance-none pr-8 cursor-pointer"
                                            style={{ background: 'var(--bg-card-2)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--text-secondary)' }}
                                        >
                                            <option value="All" className="bg-[#162032]">All Courses</option>
                                            {allCoursesList.map(c => (
                                                <option key={c._id} value={c.course_name} className="bg-[#162032]">{c.course_name}</option>
                                            ))}
                                        </select>
                                        <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#475569' }} />
                                    </div>
                                )}
                                <button
                                    onClick={() => {
                                        if (activeTab === 'pending') fetchPendingUsers();
                                        else if (activeTab === 'all') fetchAllUsers();
                                        else if (activeTab === 'logs') fetchSystemLogs();
                                    }}
                                    className="p-3 rounded-xl transition-all border"
                                    style={{ background: '#0f1923', color: '#475569', borderColor: '#1e3448' }}
                                >
                                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="text-[10px] font-black uppercase tracking-[0.2em] border-b" style={{ background: 'rgba(13,17,23,0.6)', borderColor: 'rgba(124,58,237,0.1)', color: 'var(--text-muted)' }}>
                                        {activeTab === 'logs' ? (
                                            <>
                                                <th className="px-8 py-5">Date & Time</th>
                                                <th className="px-8 py-5">User</th>
                                                <th className="px-8 py-5">Action</th>
                                                <th className="px-8 py-5">Course</th>
                                            </>
                                        ) : (
                                            <>
                                                <th className="px-8 py-5">User Info</th>
                                                <th className="px-8 py-5">Role</th>
                                                <th className="px-8 py-5 text-center">Status</th>
                                                <th className="px-8 py-5 text-right">Operations</th>
                                            </>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan={4} className="py-32 text-center">
                                                <div className="w-10 h-10 rounded-full animate-spin mx-auto mb-5 border-[3px]"
                                                    style={{ borderColor: 'rgba(124,58,237,0.15)', borderTopColor: '#a78bfa' }} />
                                                <span className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: '#a78bfa' }}>
                                                    {activeTab === 'logs' ? 'Loading logs...' : 'Loading users...'}
                                                </span>
                                            </td>
                                        </tr>
                                    ) : activeTab === 'logs' ? (
                                        systemLogs.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="py-32 text-center">
                                                    <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-5"
                                                        style={{ background: '#0f1923', border: '1px solid #1e3448' }}>
                                                        <FileText size={36} style={{ color: '#334155' }} />
                                                    </div>
                                                    <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: '#475569' }}>No Logs Found</p>
                                                    <p className="text-[10px] mt-2" style={{ color: '#334155' }}>Actions on this course will appear here.</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            systemLogs.map((log, i) => {
                                                const actionColor: Record<string, string> = {
                                                    'Folder Created': '#a78bfa',
                                                    'Folder Deleted': '#f87171',
                                                    'File Uploaded': '#34d399',
                                                    'File Deleted': '#fb923c',
                                                    'Assignment Created': '#60a5fa',
                                                    'Assignment Deleted': '#f87171',
                                                };
                                                const color = actionColor[log.action] || '#94a3b8';
                                                return (
                                                    <motion.tr
                                                        key={log._id}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: i * 0.02 }}
                                                        className="border-b last:border-0"
                                                        style={{ borderColor: 'rgba(124,58,237,0.08)' }}
                                                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(124,58,237,0.04)'}
                                                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                                                    >
                                                        <td className="px-8 py-4">
                                                            <p className="text-xs font-black text-white">
                                                                {new Date(log.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                            </p>
                                                            <p className="text-[10px] font-semibold mt-0.5" style={{ color: '#475569' }}>
                                                                {new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                                            </p>
                                                        </td>
                                                        <td className="px-8 py-4">
                                                            <p className="text-xs font-black text-white">{log.user_name}</p>
                                                            <p className="text-[10px] mt-0.5" style={{ color: '#475569' }}>{log.user_email}</p>
                                                            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mt-1"
                                                                style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                                {log.user_role}
                                                            </span>
                                                        </td>
                                                        <td className="px-8 py-4">
                                                            <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg inline-block"
                                                                style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                                                                {log.action}
                                                            </span>
                                                            <p className="text-[10px] mt-1.5 max-w-xs" style={{ color: '#64748b' }}>{log.details}</p>
                                                        </td>
                                                        <td className="px-8 py-4">
                                                            <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg"
                                                                style={{ background: 'rgba(16,185,129,0.08)', color: '#34d399', border: '1px solid rgba(16,185,129,0.15)' }}>
                                                                {log.course || '—'}
                                                            </span>
                                                        </td>
                                                    </motion.tr>
                                                );
                                            })
                                        )
                                    ) : activeTab === 'pending' ? (
                                        displayedUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="py-32 text-center">
                                                    <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-5"
                                                        style={{ background: '#0f1923', border: '1px solid #1e3448' }}>
                                                        <LayoutGrid size={36} style={{ color: '#334155' }} />
                                                    </div>
                                                    <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: '#475569' }}>No Pending Requests Found</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            displayedUsers.map(user => (
                                                <motion.tr
                                                    key={user.id}
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="group cursor-pointer border-b last:border-0 transition-all duration-200"
                                                    style={{
                                                        borderColor: 'rgba(124,58,237,0.08)',
                                                        background: selectedUser?.id === user.id ? 'rgba(124,58,237,0.08)' : 'transparent'
                                                    }}
                                                    onClick={() => setSelectedUser(user)}
                                                >
                                                    <td className="px-8 py-5">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-base transition-all duration-300"
                                                                style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                                {user.name ? user.name.charAt(0) : '?'}
                                                            </div>
                                                            <div>
                                                                <p className="font-black text-sm tracking-tight uppercase" style={{ color: '#e2e8f0' }}>{user.name}</p>
                                                                <p className="text-[11px] mt-1.5 font-black tracking-tight" style={{ color: '#475569' }}>{user.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5">
                                                        <span className="text-[9px] font-black uppercase tracking-[0.15em] w-fit px-2.5 py-1 rounded-lg border bg-violet-500/10 text-violet-400 border-violet-500/20">
                                                            {user.role}
                                                        </span>
                                                    </td>
                                                    <td className="px-8 py-5 text-center">
                                                        <div className="flex justify-center">
                                                            <div className="w-9 h-9 rounded-lg flex items-center justify-center transition-all"
                                                                style={{ background: 'rgba(124,58,237,0.06)', color: 'rgba(124,58,237,0.4)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                                <Eye size={15} strokeWidth={2} />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-5 text-right">
                                                        <div className="flex items-center justify-end gap-3">
                                                            <button onClick={(e) => { e.stopPropagation(); handleApprove(user.id); }}
                                                                className="w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-300 border"
                                                                style={{ background: 'rgba(52,211,153,0.06)', color: '#34d399', borderColor: 'rgba(52,211,153,0.15)' }}>
                                                                <UserCheck size={16} strokeWidth={2.5} />
                                                            </button>
                                                            <button onClick={(e) => { e.stopPropagation(); handleReject(user.id); }}
                                                                className="w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-300 border"
                                                                style={{ background: 'rgba(239,68,68,0.06)', color: '#f87171', borderColor: 'rgba(239,68,68,0.15)' }}>
                                                                <UserX size={16} strokeWidth={2.5} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </motion.tr>
                                            ))
                                        )
                                    ) : (
                                        // ALL USERS DIRECTORY: Grouped by Department and Role
                                        displayedUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="py-32 text-center">
                                                    <div className="w-20 h-20 rounded-[2.5rem] flex items-center justify-center mx-auto mb-5"
                                                        style={{ background: '#0f1923', border: '1px solid #1e3448' }}>
                                                        <LayoutGrid size={36} style={{ color: '#334155' }} />
                                                    </div>
                                                    <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: '#475569' }}>No Users Found</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            groupedUsers && Object.entries(groupedUsers).map(([dept, data]) => (
                                                <Fragment key={dept}>
                                                    {/* Department Header Row */}
                                                    <tr style={{ background: 'rgba(124,58,237,0.05)' }}>
                                                        <td colSpan={4} className="px-8 py-3">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-1 h-4 bg-violet-500 rounded-full" />
                                                                <h4 className="text-[12px] font-black text-white uppercase tracking-[0.2em]">{dept}</h4>
                                                            </div>
                                                        </td>
                                                    </tr>

                                                    {/* Staff Section */}
                                                    {data.staff.length > 0 && (
                                                        <>
                                                            <tr style={{ background: 'rgba(6,182,212,0.02)' }}>
                                                                <td colSpan={4} className="px-10 py-2 border-b border-white/5">
                                                                    <p className="text-[9px] font-black text-cyan-500 uppercase tracking-widest italic">Departmental Staff / Faculty</p>
                                                                </td>
                                                            </tr>
                                                            {data.staff.map(user => (
                                                                <UserRow key={user.id} user={user} selectedUser={selectedUser} activeTab={activeTab} onSelect={setSelectedUser} onDelete={handleDeleteUser} onUpdateRole={handleUpdateRole} />
                                                            ))}
                                                        </>
                                                    )}

                                                    {/* Students Section */}
                                                    {data.students.length > 0 && (
                                                        <>
                                                            <tr style={{ background: 'rgba(14,165,233,0.02)' }}>
                                                                <td colSpan={4} className="px-10 py-2 border-b border-white/5">
                                                                    <p className="text-[9px] font-black text-sky-500 uppercase tracking-widest italic">Registered Students</p>
                                                                </td>
                                                            </tr>
                                                            {data.students.map(user => (
                                                                <UserRow key={user.id} user={user} selectedUser={selectedUser} activeTab={activeTab} onSelect={setSelectedUser} onDelete={handleDeleteUser} onUpdateRole={handleUpdateRole} />
                                                            ))}
                                                        </>
                                                    )}
                                                </Fragment>
                                            ))
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Detail Panel */}
                    <div className="lg:col-span-12 xl:col-span-4 sticky top-10">
                        <AnimatePresence mode="wait">
                            {selectedUser ? (
                                <motion.div
                                    key={`${activeTab}-${selectedUser.id}`}
                                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                    transition={{ duration: 0.35, ease: "circOut" }}
                                    className="rounded-2xl overflow-hidden"
                                    style={{ background: 'var(--bg-card)', border: '1px solid rgba(124,58,237,0.2)', boxShadow: '0 0 40px rgba(124,58,237,0.1), 0 20px 50px rgba(0,0,0,0.5)' }}
                                >
                                    {/* Header */}
                                    <div className="p-7 text-white relative overflow-hidden" style={{ background: 'var(--bg-main)' }}>
                                        <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-[60px] opacity-20 -mr-20 -mt-20"
                                            style={{ background: '#7c3aed' }} />
                                        <div className="relative z-10">
                                            <div className="flex items-center justify-between mb-8">
                                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                                                    style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)' }}>
                                                    <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#a78bfa' }} />
                                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: '#a78bfa' }}>Request Details</span>
                                                </div>
                                                <button onClick={() => setSelectedUser(null)}
                                                    className="p-2 rounded-xl transition-colors" style={{ color: '#475569' }}>
                                                    <X size={16} />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-5">
                                                <div className="w-18 h-18 w-16 h-16 rounded-xl flex items-center justify-center text-3xl font-black"
                                                    style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 0 20px rgba(124,58,237,0.4)' }}>
                                                    {selectedUser.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <h4 className="text-xl font-black tracking-tight uppercase text-white">{selectedUser.name}</h4>
                                                    <p className="text-xs font-black mt-1" style={{ color: '#a78bfa' }}>UID_{selectedUser.id.substring(0, 8)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-8 space-y-8">
                                        {/* Assign Role */}
                                        {activeTab === 'all' && (
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <ShieldCheck size={12} style={{ color: '#a78bfa' }} />
                                                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>Assign Role</h5>
                                                </div>
                                                <div className="flex flex-wrap p-1 rounded-xl gap-1" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                                                    {['Student', 'Teacher', 'HOD'].map(r => (
                                                        <button key={r}
                                                            disabled={(selectedUser.role === 'Admin' && r !== 'Admin') || (selectedUser.role === 'Student' && r !== 'Student')}
                                                            onClick={() => handleUpdateRole(selectedUser.id, r)}
                                                            className="flex-1 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-[0.1em] transition-all duration-300"
                                                            style={selectedUser.role === r
                                                                ? { background: 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(168,85,247,0.15))', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.3)' }
                                                                : { color: (selectedUser.role === 'Admin' && r !== 'Admin') || (selectedUser.role === 'Student' && r !== 'Student') ? 'rgba(124,58,237,0.1)' : 'var(--text-muted)' }}>
                                                            {r}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* User Details */}
                                        <div className="space-y-5">
                                            <div className="flex items-center gap-2">
                                                <UserCog size={12} style={{ color: '#a78bfa' }} />
                                                <h5 className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>User Details</h5>
                                            </div>

                                            <div className="grid grid-cols-1 gap-3">
                                                <div className="p-4 rounded-xl flex justify-between items-center transition-all"
                                                    style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                    <div className="space-y-1">
                                                        <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Department</p>
                                                        <p className="text-xs font-black uppercase tracking-tight text-white">{selectedUser.department || 'GENERAL'}</p>
                                                    </div>
                                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                                                        style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                        <Contact size={14} strokeWidth={2} />
                                                    </div>
                                                </div>

                                                <div className="p-4 rounded-xl" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                    <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Status</p>
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-2 h-2 rounded-full`}
                                                            style={selectedUser.is_active !== false
                                                                ? { background: '#34d399', boxShadow: '0 0 8px rgba(52,211,153,0.6)' }
                                                                : { background: '#fbbf24', animation: 'pulse 2s infinite' }} />
                                                        <p className="text-xs font-black uppercase tracking-tight text-white">
                                                            {selectedUser.is_active !== false ? 'Approved' : 'Pending Verification'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {selectedUser.role === 'Student' && (
                                                    <div className="space-y-4">
                                                        <div className="p-4 rounded-xl grid grid-cols-2 gap-4" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                            <div className="space-y-1">
                                                                <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Roll Number</p>
                                                                <p className="text-xs font-black uppercase tracking-tight text-white">{selectedUser.roll_number || '---'}</p>
                                                            </div>
                                                            <div className="space-y-1 pl-4 border-l" style={{ borderColor: 'rgba(124,58,237,0.2)' }}>
                                                                <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Current Semester</p>
                                                                <p className="text-xs font-bold uppercase tracking-tight text-white">{selectedUser.semester || '---'}</p>
                                                            </div>
                                                        </div>
                                                        <div className="p-4 rounded-xl space-y-3" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                            <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Promote to Next Semester</p>
                                                            <select 
                                                                className="w-full bg-black/20 border border-white/5 rounded-lg px-3 py-1.5 text-[10px] text-white outline-none focus:border-violet-500/30 transition-all font-bold"
                                                                disabled={loadingSemesters}
                                                                value={selectedUser.semester}
                                                                onChange={(e) => handleUpdateSemester(selectedUser.id, e.target.value)}
                                                            >
                                                                <option value="" disabled className="bg-[#162032]">Select Semester...</option>
                                                                {userSemesters.map(sem => 
                                                                    <option key={sem._id} value={sem.semester_name} className="bg-[#162032]">{sem.semester_name}</option>
                                                                )}
                                                            </select>
                                                        </div>
                                                    </div>
                                                )}

                                                {(selectedUser.role === 'Teacher' || selectedUser.role === 'HOD') && (
                                                    <div className="space-y-4">
                                                        <div className="p-4 rounded-xl bg-black/20 border border-white/5">
                                                            <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-slate-500">Employee ID</p>
                                                            <p className="text-xs font-black text-white italic">{selectedUser.employee_id || '---'}</p>
                                                        </div>
                                                        <div className="p-4 rounded-xl space-y-3" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                            <div className="flex justify-between items-center">
                                                                <div className="space-y-1">
                                                                    <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Assigned Courses</p>
                                                                    <div className="flex flex-wrap gap-2 pt-1">
                                                                        {selectedUser.courses && selectedUser.courses.length > 0 ? (
                                                                            selectedUser.courses.map((c: string) => (
                                                                                <span key={c} className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-tight bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center gap-1">
                                                                                    {c}
                                                                                    <button onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        handleUpdateCourses(selectedUser.id, selectedUser.courses.filter((cls: string) => cls !== c));
                                                                                    }} className="hover:text-rose-400">×</button>
                                                                                </span>
                                                                            ))
                                                                        ) : (
                                                                            <p className="text-xs font-bold text-slate-600">No courses assigned</p>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                                                    style={{ background: 'rgba(124,58,237,0.1)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.2)' }}>
                                                                    <LayoutGrid size={14} strokeWidth={2} />
                                                                </div>
                                                            </div>
                                                            
                                                            <div className="flex gap-2">
                                                                <select 
                                                                    className="flex-1 bg-black/20 border border-white/5 rounded-lg px-3 py-1.5 text-[10px] text-white outline-none focus:border-teal-500/30 transition-all font-bold"
                                                                    onChange={(e) => {
                                                                        const val = e.target.value;
                                                                        if (val && !selectedUser.courses?.includes(val)) {
                                                                            handleUpdateCourses(selectedUser.id, [...(selectedUser.courses || []), val]);
                                                                            e.target.value = '';
                                                                        }
                                                                    }}
                                                                >
                                                                    <option value="" className="bg-[#162032]">Add Course...</option>
                                                                    {allCoursesList.map(c => 
                                                                        <option key={c._id} value={c.course_name} className="bg-[#162032]">{c.course_name}</option>
                                                                    )}
                                                                </select>
                                                            </div>
                                                        </div>

                                                        <div className="p-4 rounded-xl flex justify-between items-center" style={{ background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.12)' }}>
                                                            <div className="space-y-1">
                                                                <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Employee ID</p>
                                                                <p className="text-xs font-black uppercase tracking-tight text-white">{selectedUser.employee_id || '---'}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* ID Card */}
                                        {(activeTab === 'pending' || selectedUser.id_card) && (
                                            <div className="space-y-5">
                                                <div className="flex items-center gap-2">
                                                    <ShieldCheck size={12} style={{ color: '#a78bfa' }} />
                                                    <h5 className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>ID Card Preview</h5>
                                                </div>

                                                <div className="aspect-[16/10] rounded-2xl border-2 border-dashed overflow-hidden group cursor-pointer transition-all duration-300 relative"
                                                    style={{ background: 'rgba(124,58,237,0.04)', borderColor: 'rgba(124,58,237,0.2)' }}
                                                    onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(124,58,237,0.5)'}
                                                    onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(124,58,237,0.2)'}>
                                                    {selectedUser.id_card ? (
                                                        <>
                                                            <img src={`http://localhost:5050/${selectedUser.id_card.replace(/\\/g, '/')}`}
                                                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="ID Card" />
                                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
                                                                style={{ background: 'rgba(11,20,31,0.6)' }}>
                                                                <ExternalLink className="text-white" size={28} />
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                                                            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                                                                style={{ background: 'rgba(124,58,237,0.08)', color: 'rgba(124,58,237,0.4)', border: '1px solid rgba(124,58,237,0.15)' }}>
                                                                <Contact size={22} />
                                                            </div>
                                                            <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed" style={{ color: 'var(--text-muted)' }}>No ID Card uploaded</p>
                                                        </div>
                                                    )}
                                                </div>
                                                <button 
                                                    onClick={() => handleViewFullImage(selectedUser.id_card)}
                                                    className="w-full flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] transition-colors group"
                                                    style={{ color: '#a78bfa' }}>
                                                    View Full Image
                                                    <ArrowUpRight size={12} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                                </button>
                                            </div>
                                        )}

                                        {/* Action Buttons */}
                                        <div className="pt-5 border-t" style={{ borderColor: 'rgba(124,58,237,0.12)' }}>
                                            {activeTab === 'pending' ? (
                                                <div className="grid grid-cols-2 gap-3">
                                                    <button onClick={() => handleReject(selectedUser.id)}
                                                        className="py-3.5 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all duration-300"
                                                        style={{ background: 'rgba(239,68,68,0.06)', color: '#f87171', border: '1px solid rgba(239,68,68,0.15)' }}
                                                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.12)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.3)'; }}
                                                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.06)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,68,68,0.15)'; }}>
                                                        REJECT
                                                    </button>
                                                    <button onClick={() => handleApprove(selectedUser.id)}
                                                        className="py-3.5 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all duration-300 text-white"
                                                        style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 6px 20px rgba(124,58,237,0.35)' }}>
                                                        APPROVE
                                                    </button>
                                                </div>
                                            ) : (
                                                <button onClick={() => handleDeleteUser(selectedUser.id)}
                                                    className="w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] border transition-all duration-300 flex items-center justify-center gap-3"
                                                    style={{ background: 'rgba(239,68,68,0.06)', color: '#f87171', borderColor: 'rgba(239,68,68,0.15)' }}
                                                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.12)'; }}
                                                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.06)'; }}>
                                                    <Trash2 size={16} strokeWidth={2.5} />
                                                    DELETE USER
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <div className="h-[600px] flex flex-col items-center justify-center text-center p-12 rounded-2xl border-2 border-dashed"
                                    style={{ borderColor: 'rgba(124,58,237,0.12)', opacity: 0.4 }}>
                                    <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-7"
                                        style={{ background: 'rgba(124,58,237,0.08)', color: 'rgba(124,58,237,0.4)', border: '1px solid rgba(124,58,237,0.15)' }}>
                                        <UserCog size={38} strokeWidth={1} />
                                    </div>
                                    <h4 className="text-lg font-black text-white uppercase tracking-widest mb-3">User Details</h4>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] leading-loose max-w-xs" style={{ color: 'var(--text-muted)' }}>
                                        Select a user from the list to view their details and manage their access.
                                    </p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                    </>
                )}
            </div>
            </div>
        </DashboardLayout>
    );
};

export default AdminDashboard;
