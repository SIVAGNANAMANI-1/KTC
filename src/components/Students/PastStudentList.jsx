import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ArrowLeft, Search, RotateCcw, Trash2, X, Archive, ChevronDown, ChevronUp, Users, UserCheck, CalendarX2 } from 'lucide-react';
import './PastStudentList.css';

const PastStudentList = () => {
    const navigate = useNavigate();
    const { students, staff, classes, toggleStudentStatus, removeStudent, toggleStaffStatus, removeStaff } = useData();

    const [studentSearch, setStudentSearch] = useState('');
    const [staffSearch, setStaffSearch] = useState('');
    const [studentsOpen, setStudentsOpen] = useState(true);
    const [staffOpen, setStaffOpen] = useState(true);

    // Modals
    const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState(null);
    const [currentType, setCurrentType] = useState(''); // 'student' or 'staff'

    // Filter past students
    const pastStudents = students
        .filter(s => s.status === 'past')
        .filter(s => s.name.toLowerCase().includes(studentSearch.toLowerCase()))
        .map(s => ({
            ...s,
            className: classes.find(c => c.id === s.classId)?.name || 'Unknown Class'
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

    // Filter past staff
    const pastStaff = staff
        .filter(s => s.status === 'past')
        .filter(s => s.name.toLowerCase().includes(staffSearch.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));

    const closeModal = () => {
        setIsRestoreModalOpen(false);
        setIsDeleteModalOpen(false);
        setCurrentItem(null);
        setCurrentType('');
    };

    const openRestore = (item, type) => {
        setCurrentItem(item);
        setCurrentType(type);
        setIsRestoreModalOpen(true);
    };

    const confirmRestore = () => {
        if (currentType === 'student') {
            toggleStudentStatus(currentItem.id, 'active');
        } else {
            toggleStaffStatus(currentItem.id, 'active');
        }
        closeModal();
    };

    const openDelete = (item, type) => {
        setCurrentItem(item);
        setCurrentType(type);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        if (currentType === 'student') {
            removeStudent(currentItem.id);
        } else {
            removeStaff(currentItem.id);
        }
        closeModal();
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return 'N/A';
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const totalPast = pastStudents.length + pastStaff.length;

    return (
        <div className="past-member-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="header-title">
                        <h1>Past Members</h1>
                        <p>{totalPast} Archived</p>
                    </div>
                </div>
            </header>

            {/* ─── Past Students Dropdown ────────────────────────── */}
            <div className="past-section">
                <button
                    className={`section-toggle glass ${studentsOpen ? 'open' : ''}`}
                    onClick={() => setStudentsOpen(!studentsOpen)}
                >
                    <div className="toggle-left">
                        <div className="toggle-icon student-icon">
                            <Users size={20} />
                        </div>
                        <div className="toggle-info">
                            <span className="toggle-title">Past Students</span>
                            <span className="toggle-count">{students.filter(s => s.status === 'past').length} archived</span>
                        </div>
                    </div>
                    <div className={`chevron-wrap ${studentsOpen ? 'rotated' : ''}`}>
                        <ChevronDown size={20} />
                    </div>
                </button>

                {studentsOpen && (
                    <div className="section-content animate-expand">
                        <div className="section-search">
                            <Search size={16} className="search-icon" />
                            <input
                                type="text"
                                placeholder="Search past students..."
                                value={studentSearch}
                                onChange={(e) => setStudentSearch(e.target.value)}
                            />
                        </div>

                        <div className="member-list">
                            {pastStudents.length > 0 ? (
                                pastStudents.map((student) => (
                                    <div key={student.id} className="member-card glass">
                                        <div className="member-avatar archived-student">
                                            <Archive size={18} />
                                        </div>
                                        <div className="member-info">
                                            <h3>{student.name}</h3>
                                            <span className="member-subtitle">Previously in: {student.className}</span>
                                            {student.leftDate && (
                                                <span className="left-date">
                                                    <CalendarX2 size={12} />
                                                    Left: {formatDate(student.leftDate)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="member-actions">
                                            <button onClick={() => openRestore(student, 'student')} className="action-btn rejoin" title="Rejoin Class">
                                                <RotateCcw size={16} />
                                            </button>
                                            <button onClick={() => openDelete(student, 'student')} className="action-btn delete" title="Delete Permanently">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <Archive size={36} className="empty-icon" />
                                    <p>{studentSearch ? 'No students match your search.' : 'No archived students.'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* ─── Past Staff Dropdown ────────────────────────── */}
            <div className="past-section">
                <button
                    className={`section-toggle glass ${staffOpen ? 'open' : ''}`}
                    onClick={() => setStaffOpen(!staffOpen)}
                >
                    <div className="toggle-left">
                        <div className="toggle-icon staff-icon">
                            <UserCheck size={20} />
                        </div>
                        <div className="toggle-info">
                            <span className="toggle-title">Past Staff</span>
                            <span className="toggle-count">{staff.filter(s => s.status === 'past').length} archived</span>
                        </div>
                    </div>
                    <div className={`chevron-wrap ${staffOpen ? 'rotated' : ''}`}>
                        <ChevronDown size={20} />
                    </div>
                </button>

                {staffOpen && (
                    <div className="section-content animate-expand">
                        <div className="section-search">
                            <Search size={16} className="search-icon" />
                            <input
                                type="text"
                                placeholder="Search past staff..."
                                value={staffSearch}
                                onChange={(e) => setStaffSearch(e.target.value)}
                            />
                        </div>

                        <div className="member-list">
                            {pastStaff.length > 0 ? (
                                pastStaff.map((member) => (
                                    <div key={member.id} className="member-card glass">
                                        <div className="member-avatar archived-staff">
                                            <UserCheck size={18} />
                                        </div>
                                        <div className="member-info">
                                            <h3>{member.name}</h3>
                                            <span className="member-subtitle">{member.role || 'Staff Member'}</span>
                                            {member.leftDate && (
                                                <span className="left-date">
                                                    <CalendarX2 size={12} />
                                                    Left: {formatDate(member.leftDate)}
                                                </span>
                                            )}
                                        </div>
                                        <div className="member-actions">
                                            <button onClick={() => openRestore(member, 'staff')} className="action-btn rejoin" title="Rejoin Staff">
                                                <RotateCcw size={16} />
                                            </button>
                                            <button onClick={() => openDelete(member, 'staff')} className="action-btn delete" title="Delete Permanently">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state">
                                    <UserCheck size={36} className="empty-icon" />
                                    <p>{staffSearch ? 'No staff match your search.' : 'No archived staff.'}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Rejoin Modal */}
            {isRestoreModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Rejoin {currentType === 'student' ? 'Class' : 'Staff'}?</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>
                                Bring <strong>{currentItem?.name}</strong> back to{' '}
                                {currentType === 'student'
                                    ? <strong>{currentItem?.className}</strong>
                                    : <strong>active staff</strong>
                                }?
                            </p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-primary" onClick={confirmRestore}>Rejoin</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Permanent Delete Modal */}
            {isDeleteModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Delete Permanently?</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>This will permanently remove <strong>{currentItem?.name}</strong> and cannot be undone.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-danger" onClick={confirmDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PastStudentList;
