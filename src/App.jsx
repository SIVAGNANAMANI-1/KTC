import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { LogOut, Loader2 } from 'lucide-react';

// Components
import Login from './components/Auth/Login';
import Dashboard from './components/Dashboard/Dashboard';
import ClassList from './components/Classes/ClassList';
import StudentList from './components/Students/StudentList';
import AttendanceMarking from './components/Attendance/AttendanceMarking';
import CalendarView from './components/History/CalendarView';
import AttendanceHistory from './components/History/AttendanceHistory';
import StudentHistory from './components/History/StudentHistory';
import PastStudentList from './components/Students/PastStudentList';
import StaffList from './components/Staff/StaffList';
import StaffHistory from './components/Staff/StaffHistory';
import Fees from './components/Fees/Fees';
import ClassFees from './components/Fees/ClassFees';
import SubjectMarks from './components/Subjects/SubjectMarks';
import IncomeDashboard from './components/Income/Dashboard';
import FeeCollection from './components/Income/FeeCollection';
import StaffManagement from './components/Income/StaffManagement';
import StaffSalary from './components/Income/StaffSalary';
import FinancialReports from './components/Income/FinancialReports';
import FeeStatus from './components/Income/FeeStatus';
import PreviousBacklogs from './components/Income/PreviousBacklogs';
import Navbar from './components/Navbar';

// Styles
import './styles/global.css';
import SimpleHome from './components/SimpleHome';

const ProtectedRoute = ({ children }) => {
  const { isAdmin, authLoading } = useAuth();
  if (authLoading) return <LoadingScreen />;
  return isAdmin ? children : <Navigate to="/login" />;
};

// Loading screen shown while Firestore data is loading
const LoadingScreen = () => (
  <div className="loading-screen">
    <div className="loading-content">
      <Loader2 size={40} className="loading-spinner" />
      <h2>Loading Data...</h2>
      <p>Syncing with cloud database</p>
    </div>
  </div>
);

const AppContent = () => {
  const { isAdmin, authLoading, logout } = useAuth();
  const { isLoading } = useData();

  // Wait for Firebase Auth to resolve before rendering routes
  if (authLoading) return <LoadingScreen />;

  // Show loading screen while Firestore data is being fetched
  if (isAdmin && isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="app-container">
      <Routes>
        <Route path="/login" element={!isAdmin ? <Login /> : <Navigate to="/" />} />

        {/* Debug route */}
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/classes" element={<ProtectedRoute><ClassList /></ProtectedRoute>} />
        <Route path="/class/:classId" element={<ProtectedRoute><StudentList /></ProtectedRoute>} />
        <Route path="/attendance/:classId" element={<ProtectedRoute><AttendanceMarking /></ProtectedRoute>} />
        <Route path="/calendar/:classId" element={<ProtectedRoute><CalendarView /></ProtectedRoute>} />
        <Route path="/history/:classId/:date" element={<ProtectedRoute><AttendanceHistory /></ProtectedRoute>} />
        <Route path="/student/:studentId" element={<ProtectedRoute><StudentHistory /></ProtectedRoute>} />
        <Route path="/past-students" element={<ProtectedRoute><PastStudentList /></ProtectedRoute>} />
        <Route path="/staff" element={<ProtectedRoute><StaffList /></ProtectedRoute>} />
        <Route path="/staff/history/:staffId" element={<ProtectedRoute><StaffHistory /></ProtectedRoute>} />
        <Route path="/fees" element={<ProtectedRoute><Fees /></ProtectedRoute>} />
        <Route path="/fees/:classId" element={<ProtectedRoute><ClassFees /></ProtectedRoute>} />
        <Route path="/subjects/:classId" element={<ProtectedRoute><SubjectMarks /></ProtectedRoute>} />
        {/* Income routes */}
        <Route path="/income" element={<ProtectedRoute><IncomeDashboard /></ProtectedRoute>} />
        <Route path="/income/fees" element={<ProtectedRoute><FeeCollection /></ProtectedRoute>} />
        <Route path="/income/staff" element={<ProtectedRoute><StaffManagement /></ProtectedRoute>} />
        <Route path="/income/salaries" element={<ProtectedRoute><StaffSalary /></ProtectedRoute>} />
        <Route path="/income/reports" element={<ProtectedRoute><FinancialReports /></ProtectedRoute>} />
        <Route path="/income/fee-status" element={<ProtectedRoute><FeeStatus /></ProtectedRoute>} />
        <Route path="/income/backlogs" element={<ProtectedRoute><PreviousBacklogs /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {isAdmin && (
        <button onClick={logout} className="logout-button-fixed" title="Logout">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      )}
      {isAdmin && <Navbar />}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Router>
          <AppContent />
        </Router>
      </DataProvider>
    </AuthProvider>
  );
}

export default App;
