import { useAuth } from '../context/AuthContext';
import StudentDashboard from '../components/StudentDashboard';
import TeacherDashboard from '../components/TeacherDashboard';
import HODDashboard from '../components/HODDashboard';
import DashboardLayout from '../components/DashboardLayout';

const Dashboard = () => {
    const { user } = useAuth();

    return (
        <DashboardLayout>
            {user?.role === 'Student' && <StudentDashboard />}
            {user?.role === 'Teacher' && <TeacherDashboard />}
            {user?.role === 'HOD' && <HODDashboard />}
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
