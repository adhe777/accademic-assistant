import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import StudentDashboard from '../components/StudentDashboard';
import TeacherDashboard from '../components/TeacherDashboard';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <nav className="bg-white shadow p-4 flex justify-between items-center sticky top-0 z-10">
                <h1 className="text-xl font-bold text-gray-800">Academic Platform</h1>
                <div className="flex items-center space-x-4">
                    <div className="text-right">
                        <p className="font-semibold text-gray-800">{user?.sub}</p>
                        <p className="text-xs text-gray-500 uppercase">{user?.role}</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-colors"
                    >
                        Logout
                    </button>
                </div>
            </nav>
            <main className="p-8 max-w-7xl mx-auto">
                {user?.role === 'Student' && <StudentDashboard />}
                {user?.role === 'Teacher' && <TeacherDashboard />}
                {user?.role === 'Admin' && (
                    <div className="bg-white p-6 rounded shadow">
                        <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>
                        <p>Please use the dedicated Admin Portal for user management.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Dashboard;
