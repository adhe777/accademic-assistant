import React, { useState } from 'react';
import api from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';

const Register = () => {
    const [role, setRole] = useState<'Student' | 'Teacher'>('Student');
    const [formData, setFormData] = useState({
        username: '',
        name: '',
        email: '',
        password: '',
        department: '',
        roll_number: '',
        year_class: '',
        employee_id: '',
    });
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Submit clicked");
        setError('');

        if (!file) {
            console.log("No file selected");
            setError('Please upload your ID card.');
            return;
        }

        const data = new FormData();
        data.append('role', role);
        data.append('username', formData.username);
        data.append('full_name', formData.name);
        data.append('email', formData.email);
        data.append('password', formData.password);
        data.append('department', formData.department);
        data.append('file', file);

        if (role === 'Student') {
            data.append('roll_number', formData.roll_number);
            data.append('year_class', formData.year_class);
        } else {
            data.append('employee_id', formData.employee_id);
        }

        console.log("Sending request to:", api.defaults.baseURL + '/auth/register');
        console.log("Payload:", Object.fromEntries(data));

        try {
            const res = await api.post('/auth/register', data);
            console.log("Registration Response:", res);
            alert('Registration successful! Please wait for admin approval.');
            navigate('/login');
        } catch (err: any) {
            console.error("Registration Error:", err);
            setError(err.response?.data?.detail || 'Registration failed. Check console.');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 py-10">
            <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
                <h2 className="text-2xl font-bold mb-6 text-center">Register</h2>
                {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

                <div className="mb-4 flex justify-center space-x-4">
                    <button
                        type="button"
                        className={`px-4 py-2 rounded ${role === 'Student' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                        onClick={() => setRole('Student')}
                    >
                        Student
                    </button>
                    <button
                        type="button"
                        className={`px-4 py-2 rounded ${role === 'Teacher' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
                        onClick={() => setRole('Teacher')}
                    >
                        Teacher
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-gray-700 mb-2">Username</label>
                        <input name="username" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 mb-2">Name</label>
                        <input name="name" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 mb-2">Email</label>
                        <input name="email" type="email" className="w-full p-2 border rounded" onChange={handleChange} required />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 mb-2">Password</label>
                        <input name="password" type="password" className="w-full p-2 border rounded" onChange={handleChange} required />
                    </div>
                    <div className="mb-4">
                        <label className="block text-gray-700 mb-2">Department</label>
                        <input name="department" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                    </div>

                    {role === 'Student' && (
                        <>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">Roll Number</label>
                                <input name="roll_number" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                            </div>
                            <div className="mb-4">
                                <label className="block text-gray-700 mb-2">Year / Class</label>
                                <input name="year_class" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                            </div>
                        </>
                    )}

                    {role === 'Teacher' && (
                        <div className="mb-4">
                            <label className="block text-gray-700 mb-2">Employee ID</label>
                            <input name="employee_id" type="text" className="w-full p-2 border rounded" onChange={handleChange} required />
                        </div>
                    )}

                    <div className="mb-6">
                        <label className="block text-gray-700 mb-2">Upload ID Card</label>
                        <input type="file" accept="image/*" className="w-full p-2 border rounded" onChange={handleFileChange} required />
                    </div>

                    <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
                        Register
                    </button>
                </form>
                <div className="mt-4 text-center">
                    <p>Already have an account? <Link to="/login" className="text-blue-600">Login</Link></p>
                </div>
            </div>
        </div>
    );
};

export default Register;
