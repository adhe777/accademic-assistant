import { useAuth } from '../context/AuthContext';
import StudentDashboard from '../components/StudentDashboard';
import TeacherDashboard from '../components/TeacherDashboard';
import DashboardLayout from '../components/DashboardLayout';

const Dashboard = () => {
    const { user } = useAuth();

    return (
        <DashboardLayout>
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.sub}</h1>
                <p className="text-gray-500 mt-1">Here's what's happening with your academic projects today.</p>
            </div>

            {user?.role === 'Student' && <StudentDashboard />}
            {user?.role === 'Teacher' && <TeacherDashboard />}
            {user?.role === 'Admin' && (
                <div className="card">
                    <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>
                    <p className="text-gray-600">Please use the dedicated Admin Portal via the sidebar for user management.</p>
                </div>
            )}
        </DashboardLayout>
    );
};

export default Dashboard;

