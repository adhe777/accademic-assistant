import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { 
    User, 
    Mail, 
    Shield, 
    GraduationCap, 
    Book, 
    Calendar, 
    Users, 
    ArrowRight,
    Sparkles,
    Briefcase,
    Building,
    Camera,
    CheckCircle2,
    Clock,
    FileImage,
    HeartPulse,
    MapPin,
    Phone,
    Pencil,
    Activity,
    AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProfileData {
    full_name: string;
    email: string;
    role: string;
    department: string;
    year_class?: string;
    semester?: string;
    courses?: string[];
    id_card?: string;
    pending_id_card?: string;
    pending_full_name?: string;
    age?: number;
    blood_group?: string;
    address?: string;
    phone_number?: string;
}

interface Teacher {
    _id: string;
    full_name: string;
    email: string;
    department: string;
}

const Profile = () => {
    const { token, role } = useAuth();
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [managedTeachers, setManagedTeachers] = useState<Teacher[]>([]);
    const [loading, setLoading] = useState(true);
    const [isEditingInfo, setIsEditingInfo] = useState(false);
    const [isRequestingName, setIsRequestingName] = useState(false);
    const [newName, setNewName] = useState('');
    const [infoForm, setInfoForm] = useState({
        age: '',
        blood_group: '',
        address: '',
        phone_number: ''
    });

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/auth/me');
                setProfile(res.data);
                setInfoForm({
                    age: res.data.age || '',
                    blood_group: res.data.blood_group || '',
                    address: res.data.address || '',
                    phone_number: res.data.phone_number || ''
                });
                setNewName(res.data.full_name || '');

                if (role === 'HOD') {
                    const teachersRes = await api.get('/api/hod/teachers');
                    setManagedTeachers(teachersRes.data);
                }
            } catch (err) {
                console.error('Error fetching profile:', err);
            } finally {
                setLoading(false);
            }
        };

        if (token) fetchProfile();
    }, [token, role]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex-1 flex items-center justify-center min-h-[60vh]">
                    <div className="w-12 h-12 border-4 border-violet-500/20 border-t-violet-500 rounded-full animate-spin"></div>
                </div>
            </DashboardLayout>
        );
    }

    if (!profile) return null;

    const ProfileField = ({ icon: Icon, label, value, color }: any) => (
        <div className="flex items-center gap-4 p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-500/30 transition-all group">
            <div className={`p-3 rounded-xl bg-${color}/10 group-hover:scale-110 transition-transform`}>
                <Icon size={20} className={`text-${color}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{label}</p>
                <p className="text-sm font-bold text-white truncate">{value || 'Not Assigned'}</p>
            </div>
        </div>
    );

    const isProfileComplete = profile.age && profile.blood_group && profile.address && profile.phone_number;
    const completenessScore = [profile.age, profile.blood_group, profile.address, profile.phone_number].filter(Boolean).length;
    const completenessPercent = (completenessScore / 4) * 100;

    return (
        <DashboardLayout>
            <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Header Card */}
                <div className="relative overflow-hidden p-10 rounded-[2.5rem] border border-white/10 shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-600/20 via-fuchsia-600/10 to-transparent pointer-events-none" />
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-violet-600/20 blur-[100px] rounded-full pointer-events-none" />
                        <div className="relative flex flex-col md:flex-row items-center gap-8">
                            {/* Profile Image & Upload Logic */}
                            <div className="relative group">
                                <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 p-1 shadow-2xl shadow-violet-500/20 group-hover:scale-105 transition-transform duration-500">
                                    <div className="w-full h-full rounded-[1.4rem] bg-[#0f172a] flex items-center justify-center border border-white/10 overflow-hidden relative">
                                        {profile.id_card ? (
                                            <img 
                                                src={`${api.defaults.baseURL || 'http://127.0.0.1:5050'}/${profile.id_card.replace(/\\/g, '/')}`} 
                                                alt="Profile ID" 
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <User size={64} className="text-violet-400 opacity-50" />
                                        )}
                                        {profile.pending_id_card && (
                                            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-center p-2">
                                                <Clock size={20} className="text-amber-400 mb-1 animate-pulse" />
                                                <span className="text-[8px] font-black uppercase text-amber-400 tracking-tighter">ID Update Pending</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <label className="absolute -bottom-2 -right-2 p-2.5 bg-violet-600 rounded-xl border-4 border-[#080c18] shadow-lg cursor-pointer hover:bg-violet-500 hover:scale-110 transition-all active:scale-95 group/upload">
                                    <input 
                                        type="file" 
                                        className="hidden" 
                                        accept="image/*"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            const formData = new FormData();
                                            formData.append('file', file);
                                            try {
                                                await api.post('/auth/profile/update-request', formData, {
                                                    headers: { 'Content-Type': 'multipart/form-data' }
                                                });
                                                window.location.reload();
                                            } catch (err) {
                                                console.error('ID Request Error:', err);
                                                alert("Failed to submit ID request");
                                            }
                                        }}
                                    />
                                    <Camera size={14} className="text-white" />
                                </label>
                            </div>
                            
                            <div className="text-center md:text-left flex-1">
                                <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                                    <Sparkles size={16} className="text-violet-400" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-400/80">Personal Profile System</span>
                                </div>
                                
                                {isRequestingName ? (
                                    <div className="flex items-center gap-3 mb-2">
                                        <input 
                                            type="text"
                                            value={newName}
                                            onChange={e => setNewName(e.target.value)}
                                            className="bg-white/5 border border-violet-500/30 rounded-xl px-4 py-2 text-xl font-black uppercase outline-none focus:border-violet-500 w-full max-w-sm italic"
                                        />
                                        <button 
                                            onClick={async () => {
                                                try {
                                                    await api.post('/auth/profile/update-request', { full_name: newName });
                                                    window.location.reload();
                                                } catch (err) {
                                                    alert("Request failed");
                                                }
                                            }}
                                            className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 transition-colors"
                                        >
                                            <CheckCircle2 size={20} />
                                        </button>
                                        <button 
                                            onClick={() => setIsRequestingName(false)}
                                            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                                        >
                                            <ArrowRight size={20} className="rotate-180" />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center md:justify-start gap-4 group/name mb-2">
                                        <h1 className="text-4xl font-black tracking-tight italic uppercase">
                                            {profile.full_name}
                                        </h1>
                                        {role !== 'Admin' && !profile.pending_full_name && (
                                            <button 
                                                onClick={() => setIsRequestingName(true)}
                                                className="opacity-0 group-hover/name:opacity-100 transition-opacity p-2 rounded-lg bg-white/5 hover:bg-violet-500/20 text-violet-400"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                        )}
                                        {profile.pending_full_name && (
                                            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[8px] font-black uppercase text-amber-500">
                                                <Clock size={10} /> Name Change Pending
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                                        <Mail size={12} className="text-violet-400" />
                                        {profile.email}
                                    </div>
                                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-[10px] font-black uppercase tracking-widest text-violet-400">
                                        <Shield size={12} />
                                        {profile.role}
                                    </div>
                                </div>
                            </div>

                            {/* Completeness Meter */}
                            <div className="hidden lg:block w-48 text-right space-y-2">
                                <p className="text-[10px] font-black uppercase text-slate-500 flex items-center justify-end gap-2">
                                    <Activity size={12} /> Profile Health
                                </p>
                                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${completenessPercent}%` }}
                                        className={`h-full rounded-full ${completenessPercent === 100 ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-violet-500'}`}
                                    />
                                </div>
                                <p className="text-[18px] font-black italic gradient-text">
                                    {Math.round(completenessPercent)}%
                                </p>
                            </div>
                        </div>

                        {!isProfileComplete && (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mt-8 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-4"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
                                        <AlertCircle size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-amber-300">Profile Not Fully Completed</p>
                                        <p className="text-[10px] text-amber-500 uppercase font-black tracking-widest">Missing: {[!profile.age && 'Age', !profile.blood_group && 'Blood Group', !profile.address && 'Address', !profile.phone_number && 'Phone'].filter(Boolean).join(', ')}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setIsEditingInfo(true)}
                                    className="px-6 py-2 rounded-xl bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/10"
                                >
                                    Complete Now
                                </button>
                            </motion.div>
                        )}
                    </div>

                    {/* Personal Information Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <ProfileField icon={Building} label="Department" value={profile.department} color="violet-400" />
                        <ProfileField icon={Activity} label="Age" value={profile.age ? `${profile.age} Years` : null} color="fuchsia-400" />
                        <ProfileField icon={HeartPulse} label="Blood Group" value={profile.blood_group} color="rose-400" />
                        <ProfileField icon={Phone} label="Phone Number" value={profile.phone_number} color="emerald-400" />
                        <div className="lg:col-span-2">
                            <ProfileField icon={MapPin} label="Residential Address" value={profile.address} color="amber-400" />
                        </div>

                        {role === 'Student' && (
                            <>
                                <ProfileField icon={Book} label="Course" value={profile.year_class} color="fuchsia-400" />
                                <ProfileField icon={Calendar} label="Current Semester" value={profile.semester} color="cyan-400" />
                            </>
                        )}
                    </div>

                    {/* Edit Info Modal */}
                    <AnimatePresence>
                        {isEditingInfo && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-2xl bg-[#080c18]/80">
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                    className="w-full max-w-2xl bg-[#0f172a] border border-white/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600/10 blur-[100px] pointer-events-none" />
                                    <h2 className="text-3xl font-black italic uppercase mb-8 flex items-center gap-4">
                                        <Activity className="text-violet-400" /> Complete <span className="gradient-text">Profile</span>
                                    </h2>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Your Age</label>
                                            <input 
                                                type="number" 
                                                value={infoForm.age}
                                                onChange={e => setInfoForm({...infoForm, age: e.target.value})}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-violet-500 transition-all font-bold"
                                                placeholder="e.g. 20"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Blood Group</label>
                                            <select 
                                                value={infoForm.blood_group}
                                                onChange={e => setInfoForm({...infoForm, blood_group: e.target.value})}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-violet-500 transition-all font-bold appearance-none"
                                            >
                                                <option value="" className="bg-[#0f172a]">Select Group</option>
                                                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => (
                                                    <option key={g} value={g} className="bg-[#0f172a]">{g}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Phone Number</label>
                                            <input 
                                                type="text" 
                                                value={infoForm.phone_number}
                                                onChange={e => setInfoForm({...infoForm, phone_number: e.target.value})}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-violet-500 transition-all font-bold"
                                                placeholder="+91 XXXXX XXXXX"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Full Residential Address</label>
                                            <textarea 
                                                value={infoForm.address}
                                                onChange={e => setInfoForm({...infoForm, address: e.target.value})}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-violet-500 transition-all font-bold h-32 resize-none"
                                                placeholder="Enter your complete address..."
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-4">
                                        <button 
                                            onClick={() => setIsEditingInfo(false)}
                                            className="flex-1 py-4 rounded-2xl border border-white/10 font-bold hover:bg-white/5 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            onClick={async () => {
                                                try {
                                                    await api.post('/auth/profile/update-info', infoForm);
                                                    window.location.reload();
                                                } catch (err) {
                                                    alert("Update failed");
                                                }
                                            }}
                                            className="flex-[2] py-4 rounded-2xl bg-violet-600 text-white font-black uppercase tracking-widest shadow-xl shadow-violet-500/20 hover:bg-violet-500 transition-all"
                                        >
                                            Save Information
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {/* Teacher List Placeholder (Existing) */}
                    {role === 'Teacher' && (
                        <div className="md:col-span-2 p-5 rounded-2xl bg-white/5 border border-white/10">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                                <Briefcase size={12} /> Assigned Courses
                            </p>
                            <div className="flex flex-wrap gap-3">
                                {profile.courses && profile.courses.length > 0 ? (
                                    profile.courses.map((course, idx) => (
                                        <span key={idx} className="px-5 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs font-bold text-violet-300">
                                            {course}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-slate-500 italic text-sm">No courses assigned</span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* HOD Specific Section */}
                    {role === 'HOD' && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-black italic uppercase tracking-tight flex items-center gap-3">
                                    <Users className="text-fuchsia-400" /> Managed <span className="gradient-text">Teachers</span>
                                </h3>
                                <span className="px-4 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/20 text-[10px] font-black text-fuchsia-400 uppercase tracking-widest">
                                    {managedTeachers.length} Active Members
                                </span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {managedTeachers.map((teacher: any) => (
                                    <div key={teacher._id} className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-fuchsia-500/30 transition-all flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-fuchsia-500/10 flex items-center justify-center text-fuchsia-400 font-bold">
                                                {teacher.full_name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold">{teacher.full_name}</p>
                                                <p className="text-[10px] text-slate-500 font-medium tracking-tight">{teacher.email}</p>
                                            </div>
                                        </div>
                                        <ArrowRight size={14} className="text-slate-600 group-hover:text-fuchsia-400 transition-colors" />
                                    </div>
                                ))}
                                {managedTeachers.length === 0 && (
                                    <div className="md:col-span-2 p-10 rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center opacity-40">
                                        <Users size={32} className="mb-3" />
                                        <p className="text-sm font-medium italic">No teachers managed in this department yet.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                </div>
        </DashboardLayout>
    );
};

export default Profile;
