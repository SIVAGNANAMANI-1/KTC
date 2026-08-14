import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { Plus, Edit2, ArrowLeft, X, ClipboardList, TrendingUp, Archive, Search, Users, BookOpen } from 'lucide-react';
import './StudentList.css';

const StudentList = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const { classes, students, addStudent, updateStudent, toggleStudentStatus } = useData();

    const currentClass = classes.find(c => c.id === classId);
    const [searchQuery, setSearchQuery] = useState('');
    const [isStudentHistoryModalOpen, setIsStudentHistoryModalOpen] = useState(false);
    const [historySearchQuery, setHistorySearchQuery] = useState('');

    if (!currentClass) return <div>Class not found</div>;

    // Sort and filter students (only active and matching search)
    const classStudents = students
        .filter(s => s.classId === classId && (s.status === 'active' || !s.status))
        .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));

    const pastStudentsCount = students.filter(s => s.classId === classId && s.status === 'past').length;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
    const [currentStudent, setCurrentStudent] = useState(null);
    const [studentData, setStudentData] = useState({ name: '', rollNumber: '', phone: '', isScholarship: false, scholarshipFee: '' });

    const handleSave = () => {
        if (studentData.name.trim()) {
            const updates = {
                name: studentData.name.trim(),
                rollNumber: studentData.rollNumber,
                phone: studentData.phone.trim(),
                isScholarship: studentData.isScholarship,
                scholarshipFee: studentData.isScholarship ? (parseFloat(studentData.scholarshipFee) || 0) : null
            };
            if (currentStudent) {
                // Track when scholarship status changes, so backlogs ignore months before the change
                const scholarshipChanged = (
                    (currentStudent.isScholarship || false) !== updates.isScholarship
                );
                if (scholarshipChanged) {
                    const now = new Date();
                    updates.scholarshipChangedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                }
                updateStudent(currentStudent.id, updates);
            } else {
                addStudent(classId, updates.name, updates.rollNumber, {
                    phone: updates.phone,
                    isScholarship: updates.isScholarship,
                    scholarshipFee: updates.scholarshipFee,
                });
            }
            closeModal();
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSave();
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setIsArchiveModalOpen(false);
        setCurrentStudent(null);
        setStudentData({ name: '', rollNumber: '', phone: '', isScholarship: false, scholarshipFee: '' });
    };

    const openEdit = (student) => {
        setCurrentStudent(student);
        setStudentData({
            name: student.name,
            rollNumber: student.rollNumber || '',
            phone: student.phone || '',
            isScholarship: student.isScholarship || false,
            scholarshipFee: student.scholarshipFee != null ? student.scholarshipFee.toString() : ''
        });
        setIsModalOpen(true);
    };

    const openArchive = (student) => {
        setCurrentStudent(student);
        setIsArchiveModalOpen(true);
    };

    const confirmArchive = () => {
        toggleStudentStatus(currentStudent.id, 'past');
        closeModal();
    };

    return (
        <div className="student-list-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-content-box">
                    <div className="header-row top-row">
                        <button onClick={() => navigate('/classes')} className="back-btn">
                            <ArrowLeft size={20} />
                        </button>
                        <div className="header-title">
                            <h1>{currentClass.name}</h1>
                            <p>{classStudents.length} Active Students</p>
                        </div>
                    </div>

                    <div className="header-row middle-row">
                        <button className="history-link-btn" onClick={() => setIsStudentHistoryModalOpen(true)} title="Detailed Student History">
                            <Users size={18} />
                            <span>Student</span>
                        </button>
                        <button className="history-link-btn" onClick={() => navigate(`/calendar/${classId}`)} title="Class Attendance History">
                            <TrendingUp size={18} />
                            <span>Class</span>
                        </button>
                    </div>

                    <div className="header-row bottom-row">
                        <button className="add-student-header-btn" onClick={() => setIsModalOpen(true)} title="Add New Student">
                            <Plus size={20} />
                        </button>
                        <button className="history-link-btn" onClick={() => navigate(`/subjects/${classId}`)} title="Subjects & Marks">
                            <BookOpen size={18} />
                            <span>Subjects</span>
                        </button>
                        <button className="attendance-btn" onClick={() => navigate(`/attendance/${classId}`)} title="Mark Attendance">
                            <ClipboardList size={20} />
                        </button>
                    </div>
                </div>

                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Search Students..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Search size={18} className="search-icon" />
                </div>
            </header>

            <div className="students-list">
                {classStudents.length > 0 ? (
                    classStudents.map((student) => (
                        <div key={student.id} className="student-card glass">
                            <div className="student-avatar" onClick={() => navigate(`/student/${student.id}`)}>
                                {student.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="student-info" onClick={() => navigate(`/student/${student.id}`)}>
                                <h3>{student.name}</h3>
                                <div className="student-meta">
                                    {student.rollNumber && <span className="roll-number">Roll: {student.rollNumber}</span>}
                                    {student.isScholarship && <span className="scholarship-badge">Scholarship</span>}
                                </div>
                            </div>
                            <div className="student-actions">
                                <button onClick={() => navigate(`/student/${student.id}`)} className="action-btn history" title="View History">
                                    <TrendingUp size={16} />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); openEdit(student); }} className="action-btn edit" title="Edit Student">
                                    <Edit2 size={16} />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); openArchive(student); }} className="action-btn archive" title="Move to Past">
                                    <Archive size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="empty-state">
                        <p>{searchQuery ? 'No students match your search.' : 'No active students in this class.'}</p>
                    </div>
                )}

                {pastStudentsCount > 0 && (
                    <div className="past-students-link-container">
                        <Link to="/past-students" className="past-students-link glass">
                            <Archive size={16} />
                            View Past Students of this class ({pastStudentsCount})
                        </Link>
                    </div>
                )}
            </div>

            {/* Add/Edit Student Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>{currentStudent ? 'Edit Student' : 'Add Student'}</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group">
                                <label>Name</label>
                                <input
                                    type="text"
                                    placeholder="Student Name"
                                    value={studentData.name}
                                    onChange={(e) => setStudentData({ ...studentData, name: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                    autoFocus
                                />
                            </div>
                            <div className="input-group">
                                <label>Roll Number (Optional)</label>
                                <input
                                    type="text"
                                    placeholder="Roll Number"
                                    value={studentData.rollNumber}
                                    onChange={(e) => setStudentData({ ...studentData, rollNumber: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                            <div className="input-group">
                                <label>Parent's WhatsApp Number (Optional)</label>
                                <input
                                    type="tel"
                                    placeholder="e.g. 9876543210"
                                    value={studentData.phone}
                                    onChange={(e) => setStudentData({ ...studentData, phone: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>

                            <div className="input-group scholarship-toggle">
                                <label>Scholarship Student?</label>
                                <div className="toggle-options">
                                    <button
                                        type="button"
                                        className={`toggle-btn ${studentData.isScholarship ? 'active' : ''}`}
                                        onClick={() => setStudentData({ ...studentData, isScholarship: true })}
                                    >
                                        Yes
                                    </button>
                                    <button
                                        type="button"
                                        className={`toggle-btn ${!studentData.isScholarship ? 'active' : ''}`}
                                        onClick={() => setStudentData({ ...studentData, isScholarship: false, scholarshipFee: '' })}
                                    >
                                        No
                                    </button>
                                </div>
                            </div>

                            {studentData.isScholarship && (
                                <div className="input-group">
                                    <label>Scholarship Fee (₹ / month)</label>
                                    <input
                                        type="number"
                                        placeholder="Concession fee amount"
                                        value={studentData.scholarshipFee}
                                        onChange={(e) => setStudentData({ ...studentData, scholarshipFee: e.target.value })}
                                        min="0"
                                        autoFocus
                                    />
                                    {currentClass?.defaultFee > 0 && studentData.scholarshipFee !== '' && (
                                        <span className="concession-hint">
                                            Concession: ₹{Math.max(0, currentClass.defaultFee - (parseFloat(studentData.scholarshipFee) || 0))} off regular fee
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-primary" onClick={handleSave}>
                                {currentStudent ? 'Update' : 'Add Student'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Archive Student Modal */}
            {isArchiveModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Keep in Past Students?</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>Are you sure you want to move <strong>{currentStudent?.name}</strong> to the Past Students list?</p>
                            <p className="subtext">You can rejoin them to the class at any time.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-primary" onClick={confirmArchive}>Archive</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Student Selection Modal for History */}
            {isStudentHistoryModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up student-selection-modal">
                        <div className="modal-header">
                            <h2>Select Student</h2>
                            <button onClick={() => { setIsStudentHistoryModalOpen(false); setHistorySearchQuery(''); }}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="search-bar history-search">
                                <Search size={18} className="search-icon" />
                                <input
                                    type="text"
                                    placeholder="Search student..."
                                    value={historySearchQuery}
                                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="student-selection-list">
                                {students
                                    .filter(s => s.classId === classId && (s.status === 'active' || !s.status))
                                    .filter(s => s.name.toLowerCase().includes(historySearchQuery.toLowerCase()))
                                    .sort((a, b) => a.name.localeCompare(b.name))
                                    .map(student => (
                                        <div
                                            key={student.id}
                                            className="selection-item glass"
                                            onClick={() => {
                                                navigate(`/student/${student.id}`);
                                                setIsStudentHistoryModalOpen(false);
                                            }}
                                        >
                                            <div className="student-avatar-small">
                                                {student.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="selection-info">
                                                <span className="selection-name">{student.name}</span>
                                                {student.rollNumber && <span className="selection-roll">Roll: {student.rollNumber}</span>}
                                            </div>
                                        </div>
                                    ))}
                                {students.filter(s => s.classId === classId && (s.status === 'active' || !s.status)).length === 0 && (
                                    <p className="empty-msg">No active students to select.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentList;
