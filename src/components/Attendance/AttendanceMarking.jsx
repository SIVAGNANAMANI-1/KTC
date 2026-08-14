import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { X, Save, AlertTriangle, Share2, Clipboard, CheckCircle2, Circle, ArrowLeft, Trash2 } from 'lucide-react';
import './AttendanceMarking.css';

const AttendanceMarking = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const { classes, students, attendance, saveAttendance, deleteAttendance } = useData();

    const currentClass = classes.find(c => c.id === classId);
    const classStudents = students.filter(s => s.classId === classId && s.status !== 'past');

    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [session, setSession] = useState('Morning');
    const [records, setRecords] = useState({}); // { studentId: 'present' | 'absent' }
    const [showSummary, setShowSummary] = useState(false);

    // Load attendance if it exists, otherwise initialize all as present
    React.useEffect(() => {
        const existingRecord = attendance.find(a =>
            a.classId === classId &&
            a.date === date &&
            a.session === session
        );

        const initialRecords = {};
        // Default everyone to present
        classStudents.forEach(s => initialRecords[s.id] = 'present');

        if (existingRecord && existingRecord.records) {
            // Apply saved records
            existingRecord.records.forEach(r => {
                // Only set status if student still exists in class
                if (initialRecords[r.studentId]) {
                    initialRecords[r.studentId] = r.status;
                }
            });
        }

        setRecords(initialRecords);
    }, [classId, students, attendance, date, session]);

    if (!currentClass) return <div>Class not found</div>;

    const attendanceExists = attendance.some(a => a.classId === classId && a.date === date && a.session === session);

    const toggleStatus = (studentId) => {
        setRecords(prev => ({
            ...prev,
            [studentId]: prev[studentId] === 'present' ? 'absent' : 'present'
        }));
    };

    const handleSave = () => {
        const recordsArray = Object.entries(records).map(([studentId, status]) => ({ studentId, status }));
        saveAttendance(classId, date, session, recordsArray);
        setShowSummary(true);
    };

    const absentees = classStudents.filter(s => records[s.id] === 'absent');

    const getWhatsAppLink = () => {
        const dateStr = new Date(date).toLocaleDateString('en-GB');
        const absenteeList = absentees.length > 0
            ? absentees.map((s, i) => `${i + 1}. ${s.name}`).join('\n')
            : 'None';

        const message = `Date: ${dateStr}\nClass: ${currentClass.name}\nSession: ${session}\n\nAbsentees:\n${absenteeList}`;
        return `https://wa.me/?text=${encodeURIComponent(message)}`;
    };

    const copyToClipboard = () => {
        const dateStr = new Date(date).toLocaleDateString('en-GB');
        const absenteeList = absentees.length > 0
            ? absentees.map((s, i) => `${i + 1}. ${s.name}`).join('\n')
            : 'None';

        const text = `Date: ${dateStr}\nClass: ${currentClass.name}\nSession: ${session}\n\nAbsentees:\n${absenteeList}`;
        navigator.clipboard.writeText(text);
        alert('Copied to clipboard!');
    };

    if (showSummary) {
        return (
            <div className="attendance-summary-container animate-slide-up">
                <header className="page-header">
                    <h1>Attendance Summary</h1>
                    <p>Saved successfully</p>
                </header>

                <div className="summary-card glass">
                    <div className="summary-details">
                        <div className="detail-item">
                            <span className="label">Date:</span>
                            <span className="value">{new Date(date).toLocaleDateString('en-GB')}</span>
                        </div>
                        <div className="detail-item">
                            <span className="label">Class:</span>
                            <span className="value">{currentClass.name}</span>
                        </div>
                        <div className="detail-item">
                            <span className="label">Session:</span>
                            <span className="value">{session}</span>
                        </div>
                    </div>

                    <div className="absentees-section">
                        <h3>❌ Absentees ({absentees.length})</h3>
                        <div className="absentees-list">
                            {absentees.length > 0 ? (
                                absentees.map((s, i) => (
                                    <div key={s.id} className="absentee-item">
                                        {i + 1}. {s.name}
                                    </div>
                                ))
                            ) : (
                                <p className="no-absentees">All students present! 🎉</p>
                            )}
                        </div>
                    </div>

                    <div className="summary-actions">
                        <button className="btn-copy" onClick={copyToClipboard}>
                            <Clipboard size={18} />
                            Copy to Clipboard
                        </button>
                        <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
                            <Share2 size={18} />
                            Share on WhatsApp
                        </a>
                    </div>
                </div>

                <button className="btn-block-primary" onClick={() => navigate('/classes')}>
                    Back to Classes
                </button>
            </div>
        );
    }

    const handleDelete = () => {
        if (window.confirm('Are you sure you want to cancel (delete) the attendance for this class?')) {
            deleteAttendance(classId, date, session);
            navigate(-1);
        }
    };

    return (
        <div className="attendance-marking-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Mark Attendance</h1>
                        <p>{currentClass.name}</p>
                    </div>
                </div>
            </header>

            <div className="marking-controls glass">
                <div className="control-group">
                    <label>Date</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div className="control-group">
                    <label>Session</label>
                    <div className="session-toggle">
                        <button
                            className={session === 'Morning' ? 'active' : ''}
                            onClick={() => setSession('Morning')}
                        >Morning</button>
                        <button
                            className={session === 'Evening' ? 'active' : ''}
                            onClick={() => setSession('Evening')}
                        >Evening</button>
                    </div>
                </div>

                {attendanceExists && (
                    <div className="warning-box">
                        <AlertTriangle size={20} />
                        <span>Attendance already taken for this session. Saving will overwrite.</span>
                    </div>
                )}
            </div>

            <div className="marking-list">
                <div className="marking-header">
                    <span>Student Name</span>
                    <span>Status</span>
                </div>
                {classStudents.sort((a, b) => a.name.localeCompare(b.name)).map((student) => {
                    const isPresent = records[student.id] === 'present';
                    return (
                        <div
                            key={student.id}
                            className={`marking-item glass ${isPresent ? 'present' : 'absent'}`}
                            onClick={() => toggleStatus(student.id)}
                        >
                            <div className="student-info">
                                <span className="name">{student.name}</span>
                                {student.rollNumber && <span className="roll">Roll: {student.rollNumber}</span>}
                            </div>
                            <div className="status-indicator">
                                {isPresent ? <CheckCircle2 className="status-icon" color="var(--success)" /> : <Circle className="status-icon" color="var(--danger)" />}
                                <span className="status-text">{isPresent ? 'Present' : 'Absent'}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="save-footer glass">
                <div className="count-summary">
                    <span>Present: {classStudents.length - absentees.length}</span>
                    <span>Absent: {absentees.length}</span>
                </div>
                <div className="footer-actions">
                    {attendanceExists && (
                        <button className="btn-danger-outline" onClick={handleDelete}>
                            <Trash2 size={20} />
                            Cancel Attendance
                        </button>
                    )}
                    <button className="btn-primary" onClick={handleSave}>
                        <Save size={20} />
                        Save Attendance
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AttendanceMarking;
