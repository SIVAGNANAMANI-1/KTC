import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { X, Clipboard, Plus, Calendar, Clock, ArrowLeft } from 'lucide-react';
import './AttendanceHistory.css';

const AttendanceHistory = () => {
    const { classId, date } = useParams();
    const navigate = useNavigate();
    const { classes, students, attendance } = useData();

    const currentClass = classes.find(c => c.id === classId);
    const dayAttendance = attendance.filter(a => a.classId === classId && a.date === date);

    if (!currentClass) return <div>Class not found</div>;

    const formattedDate = new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    const copyAbsentees = (sessionData) => {
        const sessionAbsentees = students
            .filter(s => sessionData.records.find(r => r.studentId === s.id && r.status === 'absent'))
            .map((s, i) => `${i + 1}. ${s.name}`)
            .join('\n');

        const text = `📅 ${formattedDate}\n🏫 ${currentClass.name}\n⏰ ${sessionData.session} Session\n\n❌ Absentees:\n${sessionAbsentees || 'None'}`;

        navigator.clipboard.writeText(text);
        alert(`${sessionData.session} absentees copied!`);
    };

    const hasAnyAttendance = dayAttendance.length > 0;

    return (
        <div className="history-detail-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Daily History</h1>
                        <p>{formattedDate} • {currentClass.name}</p>
                    </div>
                </div>
            </header>

            <div className="history-content">
                {hasAnyAttendance ? (
                    <div className="sessions-list">
                        {['Morning', 'Evening'].map(sessionName => {
                            const sessionData = dayAttendance.find(a => a.session === sessionName);
                            if (!sessionData) return (
                                <div key={sessionName} className="no-session-card glass">
                                    <div className="card-header">
                                        <div className="title-with-icon">
                                            <Clock size={18} />
                                            <h3>{sessionName} Session</h3>
                                        </div>
                                    </div>
                                    <div className="card-body">
                                        <p>No records found.</p>
                                        <button
                                            className="quick-add-btn"
                                            onClick={() => navigate(`/attendance/${classId}`)}
                                        >
                                            <Plus size={16} />
                                            Take Attendance
                                        </button>
                                    </div>
                                </div>
                            );

                            const presentCount = sessionData.records.filter(r => r.status === 'present').length;
                            const absentCount = sessionData.records.filter(r => r.status === 'absent').length;
                            const absenteeList = students.filter(s => sessionData.records.find(r => r.studentId === s.id && r.status === 'absent'));

                            return (
                                <div key={sessionName} className="session-detail-card glass highlight-card">
                                    <div className="session-header">
                                        <div className="title-with-icon">
                                            <Clock size={18} className={sessionName.toLowerCase()} />
                                            <h3>{sessionName} Session</h3>
                                        </div>
                                        <button className="copy-action-btn" onClick={() => copyAbsentees(sessionData)} title="Copy Absentees for WhatsApp">
                                            <Clipboard size={18} />
                                            <span>Copy</span>
                                        </button>
                                    </div>

                                    <div className="stats-grid">
                                        <div className="stat-box present">
                                            <span className="stat-value">{presentCount}</span>
                                            <span className="stat-label">Present</span>
                                        </div>
                                        <div className="stat-box absent">
                                            <span className="stat-value">{absentCount}</span>
                                            <span className="stat-label">Absent</span>
                                        </div>
                                    </div>

                                    <div className="absentees-section">
                                        <h4>Absentees List</h4>
                                        {absenteeList.length > 0 ? (
                                            <ul className="absentee-list">
                                                {absenteeList.map(s => (
                                                    <li key={s.id} className="absentee-item">
                                                        <span className="bullet"></span>
                                                        {s.name}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="all-present-msg">✨ All students were present!</p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="empty-history-state glass animate-slide-up">
                        <Calendar size={48} className="empty-icon" />
                        <h2>No Data Found</h2>
                        <p>No attendance records exist for this date.</p>
                        <div className="empty-actions">
                            <button
                                className="btn-primary"
                                onClick={() => navigate(`/attendance/${classId}`)}
                            >
                                <Plus size={20} />
                                Take Attendance
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AttendanceHistory;
