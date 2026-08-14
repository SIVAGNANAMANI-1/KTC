import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { Plus, Edit2, Trash2, Calendar, CheckCircle, Clock, X, Search, UserCheck, Sun, Moon, ArrowLeft, Archive } from 'lucide-react';
import './StaffList.css';

const StaffList = () => {
    const navigate = useNavigate();
    const { staff, staffAttendance, addStaff, updateStaff, deleteStaff, toggleStaffStatus, markStaffAttendance, deleteStaffAttendance } = useData();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
    const [selectedStaffForAttendance, setSelectedStaffForAttendance] = useState(null);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [currentStaff, setCurrentStaff] = useState(null);
    const [staffData, setStaffData] = useState({ name: '', role: '', salaryType: 'fixed', fixedSalary: '', ratePerClass: '' });
    const [searchQuery, setSearchQuery] = useState('');
    const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
    const [archiveStaff, setArchiveStaff] = useState(null);

    const todayStr = new Date().toISOString().split('T')[0];

    const filteredStaff = staff
        .filter(s => s.status !== 'past')
        .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));

    const getStaffStats = (staffId) => {
        const attendance = staffAttendance.filter(a => a.staffId === staffId);

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const monthAttendance = attendance.filter(a => {
            const d = new Date(a.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        const totalSessions = monthAttendance.length;
        const morningSessions = monthAttendance.filter(a => a.session === 'Morning').length;
        const eveningSessions = monthAttendance.filter(a => a.session === 'Evening').length;

        const lastAttended = attendance.length > 0
            ? attendance.sort((a, b) => new Date(b.date) - new Date(a.date))[0].date
            : 'Never';

        return { totalSessions, lastAttended, morningSessions, eveningSessions };
    };

    const getMarkedSessionsForDate = (staffId, date) => {
        return staffAttendance
            .filter(a => a.staffId === staffId && a.date === date)
            .map(a => a.session);
    };

    const handleSaveStaff = () => {
        if (staffData.name.trim()) {
            const salaryFields = {
                salaryType: staffData.salaryType,
                fixedSalary: parseFloat(staffData.fixedSalary) || 0,
                ratePerClass: parseFloat(staffData.ratePerClass) || 0,
            };
            if (currentStaff) {
                updateStaff(currentStaff.id, { ...staffData, ...salaryFields });
            } else {
                addStaff(
                    staffData.name,
                    staffData.role,
                    staffData.salaryType,
                    parseFloat(staffData.fixedSalary) || 0,
                    parseFloat(staffData.ratePerClass) || 0
                );
            }
            closeModal();
        }
    };

    const openEdit = (s) => {
        setCurrentStaff(s);
        setStaffData({
            name: s.name,
            role: s.role || '',
            salaryType: s.salaryType || 'fixed',
            fixedSalary: s.fixedSalary ?? '',
            ratePerClass: s.ratePerClass ?? '',
        });
        setIsModalOpen(true);
    };

    const openAttendanceModal = (s) => {
        setSelectedStaffForAttendance(s);
        setSelectedDate(todayStr); // Reset to today when opening
        setIsSessionModalOpen(true);
    };

    const handleMarkAttendance = (session) => {
        const markedSessions = getMarkedSessionsForDate(selectedStaffForAttendance.id, selectedDate);
        
        if (session === 'Both') {
            const bothMarked = markedSessions.includes('Morning') && markedSessions.includes('Evening');
            if (bothMarked) {
                // Remove both
                deleteStaffAttendance(selectedStaffForAttendance.id, selectedDate, 'Morning');
                deleteStaffAttendance(selectedStaffForAttendance.id, selectedDate, 'Evening');
            } else {
                // Mark both
                markStaffAttendance(selectedStaffForAttendance.id, selectedDate, 'Morning');
                markStaffAttendance(selectedStaffForAttendance.id, selectedDate, 'Evening');
            }
        } else {
            const isMarked = markedSessions.includes(session);
            if (isMarked) {
                // Remove present
                deleteStaffAttendance(selectedStaffForAttendance.id, selectedDate, session);
            } else {
                // Add present
                markStaffAttendance(selectedStaffForAttendance.id, selectedDate, session);
            }
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setCurrentStaff(null);
        setStaffData({ name: '', role: '', salaryType: 'fixed', fixedSalary: '', ratePerClass: '' });
    };

    const openArchiveStaff = (s) => {
        setArchiveStaff(s);
        setIsArchiveModalOpen(true);
    };

    const confirmArchiveStaff = () => {
        toggleStaffStatus(archiveStaff.id, 'past');
        setIsArchiveModalOpen(false);
        setArchiveStaff(null);
    };

    return (
        <div className="staff-list-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate('/')} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Staff Management</h1>
                        <p>{filteredStaff.length} Active Members</p>
                    </div>
                    <div className="header-actions">
                        <button className="add-staff-header-btn" onClick={() => setIsModalOpen(true)}>
                            <Plus size={20} />
                        </button>
                    </div>
                </div>

                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Search Staff..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Search size={18} className="search-icon" />
                </div>
            </header>

            <div className="staff-grid">
                {filteredStaff.map(member => {
                    const stats = getStaffStats(member.id);
                    const markedToday = getMarkedSessionsForDate(member.id, todayStr);
                    const isFullyMarkedToday = markedToday.includes('Morning') && markedToday.includes('Evening');

                    return (
                        <div key={member.id} className="staff-card-premium glass">
                            <div className="staff-card-main">
                                <div className="staff-avatar-large">
                                    {member.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="staff-info-primary">
                                    <div className="title-row">
                                        <h3>{member.name}</h3>
                                        <div className="quick-actions">
                                            <button className="icon-btn edit" onClick={() => openEdit(member)}><Edit2 size={16} /></button>
                                            <button className="icon-btn delete" onClick={() => openArchiveStaff(member)} title="Move to Past"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                    <p className="role-badge">{member.role || 'Staff Member'}</p>
                                    <p className="salary-info-badge">
                                        {member.salaryType === 'per-class'
                                            ? `₹${member.ratePerClass || 0}/class`
                                            : `₹${member.fixedSalary || 0}/month`}
                                    </p>

                                    <div className="staff-mini-stats">
                                        <div className="mini-stat">
                                            <span className="stat-v">{stats.morningSessions}</span>
                                            <span className="stat-l">Morning</span>
                                        </div>
                                        <div className="mini-stat">
                                            <span className="stat-v">{stats.eveningSessions}</span>
                                            <span className="stat-l">Evening</span>
                                        </div>
                                        <div className="mini-stat">
                                            <span className="stat-v" style={{ color: 'var(--primary)' }}>{stats.totalSessions}</span>
                                            <span className="stat-l">Monthly</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="staff-card-footer">
                                <div className="last-attended">
                                    <Clock size={14} />
                                    <span>Last: {stats.lastAttended !== 'Never' ? new Date(stats.lastAttended).toLocaleDateString('en-GB') : 'Never'}</span>
                                </div>

                                <div className="action-row">
                                    <button
                                        className="mark-attendance-btn"
                                        onClick={() => openAttendanceModal(member)}
                                    >
                                        <Edit2 size={18} />
                                        <span>Edit Attendance</span>
                                    </button>

                                    <button className="history-btn-small glass" onClick={() => navigate(`/staff/history/${member.id}`)}>
                                        <Calendar size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Staff Edit Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>{currentStaff ? 'Edit Staff' : 'Add New Staff'}</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter name"
                                    value={staffData.name}
                                    onChange={(e) => setStaffData({ ...staffData, name: e.target.value })}
                                    autoFocus
                                />
                            </div>
                            <div className="input-group">
                                <label>Role / Position</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Teacher, Cleaner"
                                    value={staffData.role}
                                    onChange={(e) => setStaffData({ ...staffData, role: e.target.value })}
                                />
                            </div>

                            {/* Salary Type Selector */}
                            <div className="input-group">
                                <label>Salary Type</label>
                                <div className="salary-type-selector">
                                    <button
                                        type="button"
                                        className={`salary-type-option ${staffData.salaryType === 'fixed' ? 'active' : ''}`}
                                        onClick={() => setStaffData({ ...staffData, salaryType: 'fixed' })}
                                    >
                                        Fixed Monthly
                                    </button>
                                    <button
                                        type="button"
                                        className={`salary-type-option ${staffData.salaryType === 'per-class' ? 'active' : ''}`}
                                        onClick={() => setStaffData({ ...staffData, salaryType: 'per-class' })}
                                    >
                                        Per Class
                                    </button>
                                </div>
                            </div>

                            {/* Fixed Salary Input */}
                            {staffData.salaryType === 'fixed' && (
                                <div className="input-group">
                                    <label>Monthly Salary (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="e.g. 8000"
                                        value={staffData.fixedSalary}
                                        min="0"
                                        onChange={(e) => setStaffData({ ...staffData, fixedSalary: e.target.value })}
                                    />
                                </div>
                            )}

                            {/* Per Class Rate Input */}
                            {staffData.salaryType === 'per-class' && (
                                <div className="input-group">
                                    <label>Rate per Class (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="e.g. 300"
                                        value={staffData.ratePerClass}
                                        min="0"
                                        onChange={(e) => setStaffData({ ...staffData, ratePerClass: e.target.value })}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-primary" onClick={handleSaveStaff}>
                                {currentStaff ? 'Update Member' : 'Add Member'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Attendance Modal (Date + Session) */}
            {isSessionModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up attendance-marking-modal">
                        <div className="modal-header">
                            <h2>Mark / Edit Attendance</h2>
                            <button onClick={() => setIsSessionModalOpen(false)}><X size={20} /></button>
                        </div>

                        <div className="modal-body">
                            <p className="staff-target-name">Marking for: <strong>{selectedStaffForAttendance?.name}</strong></p>

                            <div className="date-picker-group">
                                <label className="input-label">Select Date</label>
                                <div className="date-input-wrapper glass">
                                    <Calendar className="date-icon" size={18} />
                                    <input
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) => setSelectedDate(e.target.value)}
                                        max={todayStr}
                                    />
                                </div>
                            </div>

                            {/* Current attendance for the selected date */}
                            {(() => {
                                const markedSessions = getMarkedSessionsForDate(selectedStaffForAttendance.id, selectedDate);
                                return (
                                    <div className="session-selection-group">
                                        <label className="input-label">SELECT SESSION</label>
                                        <div className="session-options-list">
                                            {['Morning', 'Evening', 'Both'].map(s => {
                                                let isMarked = false;
                                                if (s === 'Both') {
                                                    isMarked = markedSessions.includes('Morning') && markedSessions.includes('Evening');
                                                } else {
                                                    isMarked = markedSessions.includes(s);
                                                }
                                                return (
                                                    <div
                                                        key={s}
                                                        className={`session-option glass ${isMarked ? 'session-marked' : ''}`}
                                                        onClick={() => handleMarkAttendance(s)}
                                                    >
                                                        <span className="session-option-name">{s}</span>
                                                        {isMarked && <span className="session-option-status">MARKED</span>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary full-width" onClick={() => setIsSessionModalOpen(false)}>Done</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Archive Staff Modal */}
            {isArchiveModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Move to Past Staff?</h2>
                            <button onClick={() => { setIsArchiveModalOpen(false); setArchiveStaff(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>Are you sure you want to move <strong>{archiveStaff?.name}</strong> to the Past Staff list?</p>
                            <p className="subtext">You can rejoin them at any time from the Past page.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => { setIsArchiveModalOpen(false); setArchiveStaff(null); }}>Cancel</button>
                            <button className="btn-primary" onClick={confirmArchiveStaff}>Archive</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffList;
