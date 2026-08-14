import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, TrendingUp, Info, Sun, Moon, ArrowLeft, Edit2, Plus } from 'lucide-react';
import './StaffHistory.css';

const StaffHistory = () => {
    const { staffId } = useParams();
    const navigate = useNavigate();
    const { staff, staffAttendance, updateStaffAttendance, markStaffAttendance, deleteStaffAttendance } = useData();

    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [editDate, setEditDate] = useState('');
    const [editSession, setEditSession] = useState('Morning');
    const [editStatus, setEditStatus] = useState('present');

    // For adding attendance on a day with no record
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [addDate, setAddDate] = useState('');
    const [addSession, setAddSession] = useState('Morning');

    const member = staff.find(s => s.id === staffId);
    if (!member) return <div className="p-4">Staff member not found</div>;

    const records = staffAttendance.filter(a => a.staffId === staffId);

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const todayStr = new Date().toISOString().split('T')[0];

    const prevMonth = () => setCurrentMonth(new Date(year, month - 1));
    const nextMonth = () => setCurrentMonth(new Date(year, month + 1));

    const calendarDays = [];
    for (let i = 0; i < firstDay; i++) calendarDays.push(null);
    for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

    const getDayRecords = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return records.filter(r => r.date === dateStr);
    };

    const isFutureDate = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return dateStr > todayStr;
    };

    // Lifetime Stats
    const lifetimeSessions = records.length;
    const lifetimeMorning = records.filter(r => r.session === 'Morning').length;
    const lifetimeEvening = records.filter(r => r.session === 'Evening').length;

    // Month Stats
    const displayMonthRecords = records.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() === month && d.getFullYear() === year;
    });
    const monthTotal = displayMonthRecords.length;
    const monthMorning = displayMonthRecords.filter(r => r.session === 'Morning').length;
    const monthEvening = displayMonthRecords.filter(r => r.session === 'Evening').length;

    // Edit existing record
    const openEditModal = (record) => {
        setEditingRecord(record);
        setEditDate(record.date);
        setEditSession(record.session);
        setEditStatus('present');
        setIsEditModalOpen(true);
    };

    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setEditingRecord(null);
        setEditDate('');
        setEditSession('Morning');
        setEditStatus('present');
    };

    const handleSaveEdit = () => {
        if (!editingRecord) return;

        const sessions = editSession === 'Both' ? ['Morning', 'Evening'] : [editSession];

        // Always remove the original record first
        deleteStaffAttendance(staffId, editingRecord.date, editingRecord.session);

        if (editStatus === 'present') {
            sessions.forEach(s => markStaffAttendance(staffId, editDate, s));
        }
        // If absent, the delete above is sufficient

        setSelectedDate(editDate);
        closeEditModal();
    };

    // Add new attendance for a day
    const openAddModal = (dateStr) => {
        setAddDate(dateStr);
        setAddSession('Morning');
        setIsAddModalOpen(true);
    };

    const closeAddModal = () => {
        setIsAddModalOpen(false);
        setAddDate('');
        setAddSession('Morning');
    };

    const handleAddAttendance = () => {
        const sessions = addSession === 'Both' ? ['Morning', 'Evening'] : [addSession];
        sessions.forEach(s => markStaffAttendance(staffId, addDate, s));
        closeAddModal();
    };

    const handleDayClick = (day) => {
        if (isFutureDate(day)) return;
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        setSelectedDate(dateStr);
    };

    return (
        <div className="staff-history-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Staff History</h1>
                        <p>{member.name} • {member.role}</p>
                    </div>
                </div>
            </header>

            <div className="history-main-content">
                <div className="staff-stats-card glass">
                    <div className="title-row">
                        <TrendingUp size={20} className="primary-color" />
                        <h3>Lifetime Summary</h3>
                    </div>
                    <div className="stats-display-grid">
                        <div className="stat-block morning-accent">
                            <span className="v">{lifetimeMorning}</span>
                            <span className="l">Morning</span>
                        </div>
                        <div className="stat-block evening-accent">
                            <span className="v">{lifetimeEvening}</span>
                            <span className="l">Evening</span>
                        </div>
                        <div className="stat-block total-accent">
                            <span className="v">{lifetimeSessions}</span>
                            <span className="l">Total Worked</span>
                        </div>
                    </div>
                </div>

                <div className="month-stats-banner glass animate-fade-in" key={month}>
                    <div className="month-stats-content">
                        <div className="m-stat">
                            <span className="m-val">{monthMorning}</span>
                            <span className="m-lbl">Morning ({currentMonth.toLocaleString('default', { month: 'short' })})</span>
                        </div>
                        <div className="m-stat">
                            <span className="m-val">{monthEvening}</span>
                            <span className="m-lbl">Evening ({currentMonth.toLocaleString('default', { month: 'short' })})</span>
                        </div>
                        <div className="m-stat highlight">
                            <span className="m-val">{monthTotal}</span>
                            <span className="m-lbl">Monthly Total</span>
                        </div>
                    </div>
                </div>

                <div className="calendar-section glass">
                    <div className="calendar-header">
                        <button onClick={prevMonth} className="nav-btn"><ChevronLeft size={20} /></button>
                        <h2>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                        <button onClick={nextMonth} className="nav-btn"><ChevronRight size={20} /></button>
                    </div>

                    <div className="calendar-grid staff-cal-grid">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                            <div key={i} className="weekday">{day}</div>
                        ))}
                        {calendarDays.map((day, idx) => {
                            if (day === null) return <div key={`empty-${idx}`} className="calendar-day empty"></div>;
                            const dayRecords = getDayRecords(day);
                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const isSelected = selectedDate === dateStr;
                            const future = isFutureDate(day);

                            return (
                                <div
                                    key={day}
                                    className={`calendar-day staff-day ${dayRecords.length > 0 ? 'came' : ''} ${isSelected ? 'selected' : ''} ${future ? 'future-day' : ''}`}
                                    onClick={() => handleDayClick(day)}
                                    title={future ? 'Future date' : dayRecords.length > 0 ? 'Click to view / edit' : 'Click to add attendance'}
                                >
                                    <span className="day-num">{day}</span>
                                    <div className="session-indicators">
                                        {dayRecords.some(r => r.session === 'Morning') && <div className="s-dot morning"></div>}
                                        {dayRecords.some(r => r.session === 'Evening') && <div className="s-dot evening"></div>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="calendar-legend-staff">
                        <div className="leg-item"><div className="dot morning"></div> Morning</div>
                        <div className="leg-item"><div className="dot evening"></div> Evening</div>
                        <div className="leg-item"><div className="dot empty"></div> Not Marked</div>
                    </div>
                </div>

                {selectedDate && (
                    <div className="selected-date-details animate-slide-up">
                        <div className="date-details-header">
                            <CalendarIcon size={18} />
                            <h4>
                                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </h4>
                            <button
                                className="add-session-btn"
                                onClick={() => openAddModal(selectedDate)}
                                title="Add attendance for this day"
                            >
                                <Plus size={16} />
                                <span>Add Session</span>
                            </button>
                        </div>

                        <div className="day-sessions-list">
                            {records.filter(r => r.date === selectedDate).length === 0 ? (
                                <div className="no-attendance-msg glass">
                                    <span>No attendance marked for this day.</span>
                                    <button className="btn-primary sm" onClick={() => openAddModal(selectedDate)}>
                                        <Plus size={14} /> Add Attendance
                                    </button>
                                </div>
                            ) : (
                                records.filter(r => r.date === selectedDate).map(record => (
                                    <div key={record.id} className="staff-attend-detail glass-premium session-item-card">
                                        <div className="session-card-header">
                                            {record.session === 'Morning' ? <Sun size={18} className="sun-icon" /> : <Moon size={18} className="moon-icon" />}
                                            <span className="session-label">{record.session} Session</span>
                                            <div className="status-badge-present">Present</div>
                                            <button
                                                className="edit-attendance-btn"
                                                onClick={() => openEditModal(record)}
                                                title="Edit Attendance"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                        </div>
                                        {record.remarks && (
                                            <div className="detail-row">
                                                <Info size={16} />
                                                <span>Remarks: {record.remarks}</span>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* Edit Attendance Modal */}
                {isEditModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content glass animate-slide-up">
                            <div className="modal-header">
                                <h2>Edit Attendance</h2>
                                <button onClick={closeEditModal}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                <div className="input-group">
                                    <label>Staff Name</label>
                                    <input type="text" value={member.name} readOnly className="readonly-input" />
                                </div>
                                <div className="input-group">
                                    <label>Date</label>
                                    <input
                                        type="date"
                                        value={editDate}
                                        max={todayStr}
                                        onChange={(e) => setEditDate(e.target.value)}
                                    />
                                </div>
                                <div className="input-group">
                                    <label>Session</label>
                                    <select value={editSession} onChange={(e) => setEditSession(e.target.value)}>
                                        <option value="Morning">Morning</option>
                                        <option value="Evening">Evening</option>
                                        <option value="Both">Both</option>
                                    </select>
                                </div>
                                <div className="input-group">
                                    <label>Attendance Status</label>
                                    <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                                        <option value="present">Present</option>
                                        <option value="absent">Absent (Remove)</option>
                                    </select>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={closeEditModal}>Cancel</button>
                                <button className="btn-primary" onClick={handleSaveEdit}>Save Changes</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Add Attendance Modal */}
                {isAddModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content glass animate-slide-up">
                            <div className="modal-header">
                                <h2>Add Attendance</h2>
                                <button onClick={closeAddModal}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                <div className="input-group">
                                    <label>Staff Name</label>
                                    <input type="text" value={member.name} readOnly className="readonly-input" />
                                </div>
                                <div className="input-group">
                                    <label>Date</label>
                                    <input
                                        type="date"
                                        value={addDate}
                                        max={todayStr}
                                        onChange={(e) => setAddDate(e.target.value)}
                                    />
                                </div>
                                <div className="input-group">
                                    <label>Session</label>
                                    <select value={addSession} onChange={(e) => setAddSession(e.target.value)}>
                                        <option value="Morning">Morning</option>
                                        <option value="Evening">Evening</option>
                                        <option value="Both">Both</option>
                                    </select>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={closeAddModal}>Cancel</button>
                                <button className="btn-primary" onClick={handleAddAttendance}>Mark Present</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffHistory;
