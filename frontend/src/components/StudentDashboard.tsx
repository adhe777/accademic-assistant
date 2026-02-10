import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const StudentDashboard = () => {
    const [mode, setMode] = useState('SYLLABUS MODE');
    const [query, setQuery] = useState('');
    const [chatHistory, setChatHistory] = useState<{ role: string, content: string }[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [uploadStatus, setUploadStatus] = useState('');
    const [contextStatus, setContextStatus] = useState({ syllabus_length: 0, personal_length: 0 });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchContextStatus();
    }, []);

    const fetchContextStatus = async () => {
        try {
            // Ensure endpoint exists or handle error gracefully
            const response = await api.get('/api/context/status');
            setContextStatus(response.data);
        } catch (error) {
            console.error("Error fetching context status", error);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('context_type', 'Personal'); // Needed for backend

        try {
            setUploadStatus('Uploading...');
            await api.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadStatus('Upload successful!');
            setFile(null);
            fetchContextStatus();
        } catch (error) {
            console.error("Upload failed", error);
            setUploadStatus('Upload failed. Please try again.');
        }
    };

    const handleQuery = async () => {
        if (!query.trim()) return;

        const newHistory = [...chatHistory, { role: 'user', content: query }];
        setChatHistory(newHistory);
        setLoading(true);

        try {
            const response = await api.post('/api/query', {
                mode: mode,
                query: query
            });
            setChatHistory([...newHistory, { role: 'assistant', content: response.data.response }]);
            setQuery('');
        } catch (error) {
            console.error("Query failed", error);
            setChatHistory([...newHistory, { role: 'assistant', content: "Error processing query." }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Mode Selection */}
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">Select Learning Mode</h2>
                <div className="flex space-x-4">
                    {['SYLLABUS MODE', 'PERSONAL STUDY MODE'].map((m) => (
                        <button
                            key={m}
                            onClick={() => setMode(m)}
                            className={`px-4 py-2 rounded-md transition-colors ${mode === m
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                }`}
                        >
                            {m}
                        </button>
                    ))}
                </div>
                <p className="mt-2 text-sm text-gray-600">
                    Current Mode: <span className="font-medium">{mode}</span>
                </p>
            </div>

            {/* Context Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
                    <h3 className="font-semibold text-blue-800">Syllabus Content</h3>
                    <p className="text-sm text-blue-600">
                        {contextStatus.syllabus_length > 0 ? 'Available' : 'Not Available'}
                        ({contextStatus.syllabus_length} chars)
                    </p>
                </div>
                <div className="bg-green-50 p-4 rounded-md border border-green-200">
                    <h3 className="font-semibold text-green-800">Personal Notes</h3>
                    <p className="text-sm text-green-600">
                        {contextStatus.personal_length > 0 ? 'Available' : 'Not Available'}
                        ({contextStatus.personal_length} chars)
                    </p>
                </div>
            </div>

            {/* Upload Section (Personal Only) */}
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">Upload Personal Study Material</h2>
                <div className="flex items-center space-x-4">
                    <input
                        type="file"
                        onChange={handleFileChange}
                        className="block w-full text-sm text-gray-500
                            file:mr-4 file:py-2 file:px-4
                            file:rounded-full file:border-0
                            file:text-sm file:font-semibold
                            file:bg-blue-50 file:text-blue-700
                            hover:file:bg-blue-100"
                    />
                    <button
                        onClick={handleUpload}
                        disabled={!file}
                        className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
                    >
                        Upload
                    </button>
                </div>
                {uploadStatus && <p className="mt-2 text-sm text-gray-600">{uploadStatus}</p>}
            </div>

            {/* Chat Interface */}
            <div className="bg-white p-6 rounded-lg shadow-md h-[500px] flex flex-col">
                <h2 className="text-xl font-semibold mb-4">AI Assistant</h2>
                <div className="flex-1 overflow-y-auto mb-4 space-y-4 border p-4 rounded-md bg-gray-50">
                    {chatHistory.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user'
                                ? 'bg-blue-600 text-white rounded-br-none'
                                : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'
                                }`}>
                                <p className="whitespace-pre-wrap">{msg.content}</p>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="bg-gray-200 p-3 rounded-lg rounded-bl-none animate-pulse">
                                Thinking...
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex space-x-2">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleQuery()}
                        placeholder="Ask a question about your materials..."
                        className="flex-1 border border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        onClick={handleQuery}
                        disabled={loading || !query.trim()}
                        className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
                    >
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
