import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface User {
    id: string;
    name: string;
    email: string;
    role: string;
    department: string;
    status: string;
    id_card_path: string;
}

const AdminDashboard = () => {
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const { logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchPendingUsers();
    }, []);

    const fetchPendingUsers = async () => {
        try {
            const response = await api.get('/auth/pending-users');
            setPendingUsers(response.data);
        } catch (error) {
            console.error("Failed to fetch users", error);
        }
    };

    const handleApprove = async (userId: string) => {
        try {
            await api.put(`/auth/approve/${userId}`); // Changed to PUT and /auth prefix
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
        } catch (error) {
            alert("Failed to approve user");
        }
    };

    const handleReject = async (userId: string) => {
        try {
            await api.put(`/auth/reject/${userId}`); // Changed to PUT and /auth prefix
            setPendingUsers(pendingUsers.filter(u => u.id !== userId));
        } catch (error) {
            alert("Failed to reject user");
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <nav className="bg-white shadow p-4 flex justify-between items-center">
                <h1 className="text-xl font-bold">Admin Dashboard</h1>
                <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600">
                    Logout
                </button>
            </nav>
            <main className="p-8">
                <h2 className="text-2xl font-bold mb-6">Pending Approvals</h2>
                {pendingUsers.length === 0 ? (
                    <p className="text-gray-500">No pending users.</p>
                ) : (
                    <div className="grid gap-6">
                        {pendingUsers.map((user) => (
                            <div key={user.id} className="bg-white p-6 rounded shadow flex flex-col md:flex-row gap-6">
                                <div className="w-full md:w-1/3">
                                    <h3 className="font-bold text-lg mb-2">ID Card</h3>
                                    <img
                                        src={`http://localhost:8090/${user.id_card_path}`}
                                        alt="ID Card"
                                        className="w-full h-48 object-cover rounded border"
                                    />
                                </div>
                                <div className="w-full md:w-2/3 flex flex-col justify-between">
                                    <div>
                                        <h3 className="text-xl font-bold">{user.name}</h3>
                                        <p className="text-gray-600">{user.email}</p>
                                        <div className="mt-2 grid grid-cols-2 gap-2">
                                            <p><strong>Role:</strong> {user.role}</p>
                                            <p><strong>Department:</strong> {user.department}</p>
                                            <p><strong>Status:</strong> <span className="text-yellow-600 font-bold">{user.status}</span></p>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex space-x-4">
                                        <button
                                            onClick={() => handleApprove(user.id)}
                                            className="bg-green-500 text-white px-6 py-2 rounded hover:bg-green-600"
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() => handleReject(user.id)}
                                            className="bg-red-500 text-white px-6 py-2 rounded hover:bg-red-600"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
