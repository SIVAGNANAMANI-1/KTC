import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { X, Users, GraduationCap, Calendar, TrendingUp, AlertCircle, BarChart3, UserCheck, Briefcase, Search, ArrowRight, FileText } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
    const navigate = useNavigate();
    const { classes, students, attendance, staff, staffAttendance, fees } = useData();
    const [searchQuery, setSearchQuery] = useState('');
    const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
    const [isLowAttendanceListModalOpen, setIsLowAttendanceListModalOpen] = useState(false);
    const [viewSession, setViewSession] = useState(null);

    const handleOpenModal = (session) => {
        setViewSession(session);
        setIsAttendanceModalOpen(true);
    };

    // Calculate Stats
    const totalClasses = classes.length;
    const activeStudents = students.filter(s => s.status !== 'past');
    const totalStudents = activeStudents.length;
    const totalStaff = staff.length;

    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance.filter(a => a.date === today);
    const todayStaffAttendance = staffAttendance.filter(a => a.date === today);

    const morningPresent = todayAttendance
        .filter(a => a.session === 'Morning')
        .reduce((acc, curr) => acc + curr.records.filter(r => r.status === 'present').length, 0);

    const eveningPresent = todayAttendance
        .filter(a => a.session === 'Evening')
        .reduce((acc, curr) => acc + curr.records.filter(r => r.status === 'present').length, 0);

    const morningAbsent = todayAttendance
        .filter(a => a.session === 'Morning')
        .reduce((acc, curr) => acc + curr.records.filter(r => r.status === 'absent').length, 0);

    const eveningAbsent = todayAttendance
        .filter(a => a.session === 'Evening')
        .reduce((acc, curr) => acc + curr.records.filter(r => r.status === 'absent').length, 0);

    const totalStudentsPresentToday = Array.from(new Set(
        todayAttendance.flatMap(a => a.records.filter(r => r.status === 'present').map(r => r.studentId))
    )).length;

    const staffPresentToday = todayStaffAttendance.length;

    // Monthly Stats
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthlyAttendance = attendance.filter(a => {
        const d = new Date(a.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const monthlyStaffDays = staffAttendance.filter(a => {
        const d = new Date(a.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;

    const totalSessions = monthlyAttendance.length;

    let totalPossibleEntries = 0;
    let totalPresentEntries = 0;

    monthlyAttendance.forEach(a => {
        const classStudentsCount = activeStudents.filter(s => s.classId === a.classId).length;
        totalPossibleEntries += classStudentsCount;
        totalPresentEntries += a.records.filter(r => r.status === 'present').length;
    });

    const avgAttendance = totalPossibleEntries > 0
        ? Math.round((totalPresentEntries / totalPossibleEntries) * 100)
        : 0;

    // Low Attendance Calculation (< 75%)
    const lowAttendanceStudentsList = activeStudents.map(student => {
        const studentRecords = attendance.filter(a => a.classId === student.classId);
        const attendedSessions = studentRecords.filter(a =>
            a.records.find(r => r.studentId === student.id && r.status === 'present')
        ).length;
        const totalStudentSessions = studentRecords.filter(a =>
            a.records.find(r => r.studentId === student.id)
        ).length;

        const percentage = totalStudentSessions === 0 ? 100 : Math.round((attendedSessions / totalStudentSessions) * 100);
        return { ...student, attendancePercentage: percentage };
    }).filter(s => s.attendancePercentage < 75);

    // Student Search Filtering
    const searchResults = searchQuery.trim().length > 0
        ? activeStudents
            .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || (s.rollNumber && s.rollNumber.includes(searchQuery)))
            .slice(0, 5)
            .map(s => {
                const currentMonthStr = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
                const feeRecord = fees.find(f => f.studentId === s.id && f.month === currentMonthStr);
                return {
                    ...s,
                    className: classes.find(c => c.id === s.classId)?.name || 'Unknown',
                    feeStatus: feeRecord?.status || 'Unpaid'
                };
            })
        : [];

    return (
        <div className="dashboard-container animate-fade-in">
            <header className="dashboard-header glass sticky-header">
                <div className="header-top">
                    <div className="header-title">
                        <h1>Tuition Dashboard</h1>
                        <p>{new Date().toLocaleDateString('en-GB', { dateStyle: 'full' })}</p>
                    </div>

                </div>

                <div className="dashboard-search-container">
                    <div className="search-bar glass">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Track student attendance..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button className="clear-search" onClick={() => setSearchQuery('')}>
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {searchQuery && (
                        <div className="search-results-overlay glass animate-slide-up">
                            {searchResults.length > 0 ? (
                                searchResults.map(s => (
                                    <div
                                        key={s.id}
                                        className="search-result-item"
                                        onClick={() => navigate(`/student/${s.id}`)}
                                    >
                                        <div className="result-avatar">
                                            {s.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="result-info">
                                            <span className="name">{s.name}</span>
                                            <span className="metadata">{s.className} {s.rollNumber ? `• Roll: ${s.rollNumber}` : ''}</span>
                                        </div>
                                        <div className={`result-fee-badge ${s.feeStatus.toLowerCase()}`}>
                                            {s.feeStatus}
                                        </div>
                                        <ArrowRight size={16} className="arrow-icon" />
                                    </div>
                                ))
                            ) : (
                                <div className="no-results-msg">No students found matching "{searchQuery}"</div>
                            )}
                        </div>
                    )}
                </div>
            </header>

            <div className="stats-grid">
                <div className="stat-card glass" onClick={() => navigate('/classes')}>
                    <div className="stat-icon class-icon">
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Classes</span>
                        <span className="stat-value">{totalClasses}</span>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon student-icon">
                        <span className="student-count-indicator">{totalStudents}</span>
                        <GraduationCap size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Students</span>
                        <span className="stat-value">{totalStudents}</span>
                    </div>
                </div>

                <div className="stat-card glass" onClick={() => navigate('/staff')}>
                    <div className="stat-icon staff-icon-db">
                        <Briefcase size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Staff</span>
                        <span className="stat-value">{totalStaff}</span>
                    </div>
                </div>

                <div className="stat-card glass came-today-card" onClick={() => handleOpenModal(null)}>
                    <div className="stat-icon highlight-icon">
                        <UserCheck size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-label">Came Today</span>
                        <div className="came-today-sessions">
                            <div className="came-session-col">
                                <span className="came-session-label">Morning</span>
                                <span className="came-session-val morning-val">
                                    {todayAttendance.some(a => a.session === 'Morning') ? morningPresent : '—'}
                                </span>
                            </div>
                            <div className="came-session-divider" />
                            <div className="came-session-col">
                                <span className="came-session-label">Evening</span>
                                <span className="came-session-val evening-val">
                                    {todayAttendance.some(a => a.session === 'Evening') ? eveningPresent : '—'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <section className="dashboard-section">
                <h2>Today's Attendance</h2>
                <div className="summary-cards">
                    <div className="summary-card morning glass clickable" onClick={() => handleOpenModal('Morning')}>
                        <div className="summary-info">
                            <span className="summary-label">Morning Session</span>
                            <div className="summary-values-row">
                                <span className="summary-value present">{morningPresent} Present</span>
                                <span className="summary-value absent">{morningAbsent} Absent</span>
                            </div>
                        </div>
                        <div className="summary-dot morning-dot"></div>
                    </div>

                    <div className="summary-card evening glass clickable" onClick={() => handleOpenModal('Evening')}>
                        <div className="summary-info">
                            <span className="summary-label">Evening Session</span>
                            <div className="summary-values-row">
                                <span className="summary-value present">{eveningPresent} Present</span>
                                <span className="summary-value absent">{eveningAbsent} Absent</span>
                            </div>
                        </div>
                        <div className="summary-dot evening-dot"></div>
                    </div>
                </div>
            </section>

            <section className="dashboard-section">
                <h2>Monthly Stats ({new Date().toLocaleString('default', { month: 'long' })})</h2>
                <div className="monthly-stats-grid">
                    <div className="stat-item glass">
                        <Calendar size={18} className="icon-blue" />
                        <div>
                            <span className="item-label">Sessions</span>
                            <span className="item-value">{totalSessions}</span>
                        </div>
                    </div>
                    <div className="stat-item glass">
                        <TrendingUp size={18} className="icon-green" />
                        <div>
                            <span className="item-label">Avg Attendance</span>
                            <span className="item-value">{avgAttendance}%</span>
                        </div>
                    </div>
                    <div className="stat-item glass">
                        <UserCheck size={18} className="icon-purple" />
                        <div>
                            <span className="item-label">Staff-Days</span>
                            <span className="item-value">{monthlyStaffDays}</span>
                        </div>
                    </div>
                </div>
                <button className="student-progress-btn glass" onClick={() => navigate('/classes')}>
                    <FileText size={20} />
                    <span>Student Progress</span>
                    <ArrowRight size={18} />
                </button>
            </section>

            <section className="dashboard-section">
                <h2>Low Attendance Alerts</h2>
                <div className="insights-list">
                    {lowAttendanceStudentsList.length > 5 ? (
                        <div
                            className="insight-item glass border-red clickable summary-alert"
                            onClick={() => setIsLowAttendanceListModalOpen(true)}
                        >
                            <AlertCircle size={20} className="danger-icon" />
                            <span><strong>{lowAttendanceStudentsList.length} students</strong> have attendance below 75%</span>
                            <ArrowRight size={16} className="arrow-icon ml-auto" />
                        </div>
                    ) : lowAttendanceStudentsList.length > 0 ? (
                        lowAttendanceStudentsList.map(student => (
                            <div
                                key={student.id}
                                className="insight-item glass border-red clickable"
                                onClick={() => navigate(`/student/${student.id}`)}
                            >
                                <AlertCircle size={20} className="danger-icon" />
                                <span><strong>{student.name}</strong> is at {student.attendancePercentage}% attendance</span>
                            </div>
                        ))
                    ) : (
                        <div className="insight-item glass">
                            <BarChart3 size={20} className="info-icon" />
                            <span>All students above attendance target!</span>
                        </div>
                    )}
                </div>
            </section>
            {isAttendanceModalOpen && (
                <div className="attendance-modal-overlay animate-fade-in" onClick={() => setIsAttendanceModalOpen(false)}>
                    <div className="attendance-modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>{viewSession ? `${viewSession} Attendance` : "Today's Attendance Detail"}</h2>
                                <p>{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} • {viewSession ? (viewSession === 'Morning' ? morningPresent : eveningPresent) : totalStudentsPresentToday} Students Came</p>
                            </div>
                            <button className="close-btn" onClick={() => setIsAttendanceModalOpen(false)}>
                                <X size={24} />
                            </button>
                        </div>

                        <div className="modal-body scrollable">
                            {classes.map(cls => {
                                let classAttendance = todayAttendance.filter(a => a.classId === cls.id);

                                if (viewSession) {
                                    classAttendance = classAttendance.filter(a => a.session === viewSession);
                                }

                                if (classAttendance.length === 0) return null;

                                return (
                                    <div key={cls.id} className="class-attendance-group">
                                        <div className="class-name-banner">
                                            <TrendingUp size={16} />
                                            <h3>{cls.name}</h3>
                                        </div>

                                        {classAttendance.map(sessionAtt => (
                                            <div key={sessionAtt.session} className="session-detail-box">
                                                <div className="session-head">
                                                    <span className={`session-tag ${sessionAtt.session.toLowerCase()}`}>
                                                        {sessionAtt.session}
                                                    </span>
                                                    <div className="session-stats">
                                                        <span className="p">{sessionAtt.records.filter(r => r.status === 'present').length} Present</span>
                                                        <span className="a">{sessionAtt.records.filter(r => r.status === 'absent').length} Absent</span>
                                                    </div>
                                                </div>

                                                <div className="student-status-lists">
                                                    <div className="status-col">
                                                        <h4>Present</h4>
                                                        <div className="student-tags">
                                                            {sessionAtt.records.filter(r => r.status === 'present').map(r => {
                                                                const s = students.find(stud => stud.id === r.studentId);
                                                                return <span key={r.studentId} className="s-tag p">{s?.name || 'Unknown'}</span>;
                                                            })}
                                                        </div>
                                                    </div>
                                                    <div className="status-col">
                                                        <h4>Absent</h4>
                                                        <div className="student-tags">
                                                            {sessionAtt.records.filter(r => r.status === 'absent').map(r => {
                                                                const s = students.find(stud => stud.id === r.studentId);
                                                                return <span key={r.studentId} className="s-tag a">{s?.name || 'Unknown'}</span>;
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {isLowAttendanceListModalOpen && (
                <div className="attendance-modal-overlay animate-fade-in" onClick={() => setIsLowAttendanceListModalOpen(false)}>
                    <div className="attendance-modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>Low Attendance List</h2>
                                <p>{lowAttendanceStudentsList.length} Students Below 75%</p>
                            </div>
                            <button className="close-btn" onClick={() => setIsLowAttendanceListModalOpen(false)}>
                                <X size={24} />
                            </button>
                        </div>

                        <div className="modal-body scrollable">
                            <div className="low-attendance-full-list">
                                {lowAttendanceStudentsList
                                    .sort((a, b) => a.attendancePercentage - b.attendancePercentage)
                                    .map(student => (
                                        <div
                                            key={student.id}
                                            className="low-att-list-item glass clickable"
                                            onClick={() => {
                                                navigate(`/student/${student.id}`);
                                                setIsLowAttendanceListModalOpen(false);
                                            }}
                                        >
                                            <div className="item-main">
                                                <span className="student-name">{student.name}</span>
                                                <span className="student-class">{classes.find(c => c.id === student.classId)?.name}</span>
                                            </div>
                                            <div className="item-percent">
                                                <span className={`percent-badge ${student.attendancePercentage < 50 ? 'critical' : 'warning'}`}>
                                                    {student.attendancePercentage}%
                                                </span>
                                                <ArrowRight size={14} className="arrow" />
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
