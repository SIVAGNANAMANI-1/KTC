import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ChevronLeft, ChevronRight, X, ArrowLeft } from 'lucide-react';
import './CalendarView.css';

const CalendarView = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const { classes, attendance } = useData();

    const currentClass = classes.find(c => c.id === classId);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    if (!currentClass) return <div>Class not found</div>;

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
    const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const days = daysInMonth(year, month);
    const startDay = firstDayOfMonth(year, month);

    const getAttendanceData = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayAttendance = attendance.filter(a => a.classId === classId && a.date === dateStr);

        const hasMorning = dayAttendance.some(a => a.session === 'Morning');
        const hasEvening = dayAttendance.some(a => a.session === 'Evening');

        let status = 'none'; // red
        if (hasMorning && hasEvening) status = 'both'; // green
        else if (hasMorning || hasEvening) status = 'partial'; // yellow

        return { status, hasMorning, hasEvening };
    };

    const handleDateClick = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        navigate(`/history/${classId}/${dateStr}`);
    };

    const calendarDays = [];
    for (let i = 0; i < startDay; i++) calendarDays.push(null);
    for (let i = 1; i <= days; i++) calendarDays.push(i);

    return (
        <div className="calendar-view-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Attendance History</h1>
                        <p>{currentClass.name}</p>
                    </div>
                </div>
            </header>

            <div className="calendar-card glass">
                <div className="calendar-header">
                    <button onClick={prevMonth} className="nav-btn"><ChevronLeft size={20} /></button>
                    <h2>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                    <button onClick={nextMonth} className="nav-btn"><ChevronRight size={20} /></button>
                </div>

                <div className="calendar-grid">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="weekday">{day}</div>
                    ))}
                    {calendarDays.map((day, idx) => {
                        if (day === null) return <div key={`empty-${idx}`} className="calendar-day empty"></div>;
                        const { status, hasMorning, hasEvening } = getAttendanceData(day);
                        return (
                            <div
                                key={day}
                                className={`calendar-day ${status}`}
                                onClick={() => handleDateClick(day)}
                            >
                                <span className="day-number">{day}</span>
                                <div className="session-indicators">
                                    {hasMorning && <span className="session-marker morning">M</span>}
                                    {hasEvening && <span className="session-marker evening">E</span>}
                                </div>
                                <div className={`status-circle ${status}`}></div>
                            </div>
                        );
                    })}
                </div>

                <div className="calendar-legend">
                    <div className="legend-item"><div className="circle both"></div> Both (M+E)</div>
                    <div className="legend-item"><div className="circle partial"></div> One Session</div>
                    <div className="legend-item"><div className="circle none"></div> No Records</div>
                </div>
            </div>
        </div>
    );
};

export default CalendarView;
