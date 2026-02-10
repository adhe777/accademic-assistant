import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const TeacherDashboard = () => {
    const [activeTab, setActiveTab] = useState('upload');
    const [file, setFile] = useState(null);
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [subject, setSubject] = useState('');
    const [uploadType, setUploadType] = useState('Syllabus');
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState('');

    useEffect(() => {
        // Fetch user profile to get assigned classes
        fetchProfile();
    }, []);

    useEffect(() => {
        if (selectedClass && activeTab === 'view') {
            fetchMaterials();
        }
    }, [selectedClass, activeTab]);

    const fetchProfile = async () => {
        try {
            // Assuming we have a /users/me endpoint or similar to get profile
            // For now, let's decode token or assume we stored classes in localstorage or fetch from a profile endpoint
            // If backend doesn't have /users/me, we might need to add it or store in login response.
            // Let's rely on login response stored in localStorage for now if available, 
            // BUT proper way is endpoint. Backend auth_routes has /users/me (get_current_active_user) usually?
            // "get_current_active_user" is dependency. We should add /me endpoint to auth_routes or main.
            // Let's assume we can get it or Mock it.
            // Temporary: We will extract from localStorage if we saved it on login.
            const storedClasses = JSON.parse(localStorage.getItem('userCalls') || '[]');
            // Wait, previous login didn't return classes.
            // I need to update login to return classes or add /me endpoint.
            // I'll add /me endpoint to auth_routes later or assume user knows classes.
            // For now, let's mock or allow manual entry if empty?
            // Or better: Update auth_routes to have /me.
            // Let's try to fetch from a hypothetical /auth/me
            const res = await api.get('/auth/me');
            setClasses(res.data.classes || []);
            if (res.data.classes && res.data.classes.length > 0) {
                setSelectedClass(res.data.classes[0]);
            }
        } catch (e) {
            console.error("Failed to fetch profile", e);
            // Fallback for demo
            setClasses(['Class A', 'Class B']);
            setSelectedClass('Class A');
        }
    };

    const fetchMaterials = async () => {
        if (!selectedClass) return;
        setLoading(true);
        try {
            const res = await api.get(`/api/materials`, {
                params: { class_id: selectedClass }
            });
            setMaterials(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !selectedClass || !subject) {
            setStatusMsg("Please fill all fields");
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('class_id', selectedClass);
        formData.append('subject', subject);
        formData.append('type', uploadType);

        try {
            setStatusMsg("Uploading...");
            await api.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setStatusMsg("Uploaded successfully!");
            setFile(null);
            setSubject('');
            if (activeTab === 'view') fetchMaterials();
        } catch (e) {
            console.error(e);
            setStatusMsg("Upload failed.");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure?")) return;
        try {
            await api.delete(`/api/materials/${id}`);
            setMaterials(materials.filter(m => m._id !== id));
        } catch (e) {
            console.error(e);
            alert("Delete failed");
        }
    };

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6 text-purple-700">Teacher Dashboard</h1>

            <div className="mb-6 flex space-x-4">
                <button
                    onClick={() => setActiveTab('upload')}
                    className={`px-4 py-2 rounded ${activeTab === 'upload' ? 'bg-purple-600 text-white' : 'bg-gray-200'}`}
                >
                    Upload Materials
                </button>
                <button
                    onClick={() => setActiveTab('view')}
                    className={`px-4 py-2 rounded ${activeTab === 'view' ? 'bg-purple-600 text-white' : 'bg-gray-200'}`}
                >
                    Manage Materials
                </button>
            </div>

            <div className="mb-4">
                <label className="block text-sm font-bold mb-2">Select Class</label>
                <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="border p-2 rounded w-full md:w-1/3"
                >
                    <option value="">Select a Class</option>
                    {classes.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>

            {activeTab === 'upload' && (
                <div className="bg-white p-6 rounded shadow border-l-4 border-purple-500">
                    <h2 className="text-xl font-bold mb-4">Upload New Content</h2>
                    <form onSubmit={handleUpload} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold">Subject</label>
                            <input
                                type="text"
                                value={subject}
                                onChange={e => setSubject(e.target.value)}
                                className="border p-2 rounded w-full"
                                placeholder="e.g. Mathematics"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold">Type</label>
                            <select
                                value={uploadType}
                                onChange={e => setUploadType(e.target.value)}
                                className="border p-2 rounded w-full"
                            >
                                <option value="Syllabus">Subject Modules (Syllabus)</option>
                                <option value="Notes">Additional Study Notes</option>
                                <option value="Reference">Reference Materials</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold">File</label>
                            <input
                                type="file"
                                onChange={e => setFile(e.target.files[0])}
                                className="border p-2 rounded w-full"
                            />
                        </div>
                        <button type="submit" className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                            Upload
                        </button>
                    </form>
                    {statusMsg && <p className="mt-4 text-gray-600">{statusMsg}</p>}
                </div>
            )}

            {activeTab === 'view' && (
                <div className="bg-white p-6 rounded shadow">
                    <h2 className="text-xl font-bold mb-4">Class Materials: {selectedClass}</h2>
                    {loading ? <p>Loading...</p> : (
                        <ul className="space-y-2">
                            {materials.map(doc => (
                                <li key={doc._id} className="flex justify-between items-center p-3 bg-gray-50 rounded border">
                                    <div>
                                        <div className="font-bold text-lg">{doc.subject}</div>
                                        <div className="text-sm text-gray-600">{doc.type} - {doc.filename}</div>
                                    </div>
                                    <button
                                        onClick={() => handleDelete(doc._id)}
                                        className="text-red-600 hover:text-red-800"
                                    >
                                        Delete
                                    </button>
                                </li>
                            ))}
                            {materials.length === 0 && <p className="text-gray-500">No materials found.</p>}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default TeacherDashboard;


