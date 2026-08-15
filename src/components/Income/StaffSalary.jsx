import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ArrowLeft, Calendar, Users, Award, BookOpen } from 'lucide-react';
import './StaffSalary.css';

const StaffSalary = () => {
  const navigate = useNavigate();
  const { staff, staffAttendance } = useData();

  // Date filters state - defaults to current month/year
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1-indexed (1-12)
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // Generate lists for filters
  const monthsList = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  const currentYear = now.getFullYear();
  const yearsList = Array.from({ length: 5 }, (_, i) => currentYear - i);

  // Filter staff members to active or those who were active during the month
  const activeStaffList = staff.filter(s => {
    if (s.status !== 'past') return true;
    if (s.leftDate) {
      const leftDateObj = new Date(s.leftDate);
      const filterDateObj = new Date(selectedYear, selectedMonth - 1, 28); // end of month approx
      return leftDateObj >= filterDateObj;
    }
    return false;
  });

  // Calculate detailed salary and session statistics for each staff member
  const staffSalaryData = activeStaffList.map(member => {
    // Count attendance sessions for the member in the selected month and year
    const sessions = staffAttendance.filter(a => {
      if (a.staffId !== member.id) return false;
      const dateObj = new Date(a.date);
      return (dateObj.getMonth() + 1) === selectedMonth && dateObj.getFullYear() === selectedYear;
    });

    const classesConducted = sessions.length;

    // Calculate payout
    let monthlyPayout = 0;
    if (member.salaryType === 'fixed') {
      monthlyPayout = member.fixedSalary || 0;
    } else {
      monthlyPayout = (member.ratePerClass || 0) * classesConducted;
    }

    return {
      ...member,
      classesConducted,
      monthlyPayout
    };
  });

  const totalPayroll = staffSalaryData.reduce((acc, curr) => acc + curr.monthlyPayout, 0);
  const totalClassesConducted = staffSalaryData.reduce((acc, curr) => acc + curr.classesConducted, 0);

  return (
    <div className="staff-salary-container animate-fade-in">
      <header className="page-header sticky-header glass">
        <div className="header-top">
          <button onClick={() => navigate('/income')} className="back-btn" title="Back to Income Dashboard">
            <ArrowLeft size={20} />
          </button>
          <div className="header-title">
            <h1>Staff Salaries</h1>
            <p>Calculate payroll and sessions conducted</p>
          </div>
        </div>
      </header>

      {/* Monthly Filter Controls */}
      <div className="filters-row">
        <select 
          value={selectedMonth} 
          onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
          title="Select Month"
        >
          {monthsList.map(m => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>

        <select 
          value={selectedYear} 
          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          title="Select Year"
        >
          {yearsList.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Payroll Overview Summary */}
      <div className="payroll-summary-banner">
        <div className="summary-stat-card payroll glass">
          <div className="summary-stat-icon">
            <Calendar size={22} />
          </div>
          <div className="summary-stat-content">
            <span className="summary-stat-label">Total Payroll</span>
            <span className="summary-stat-value">₹{totalPayroll}</span>
          </div>
        </div>

        <div className="summary-stat-card active-staff glass">
          <div className="summary-stat-icon">
            <Users size={22} />
          </div>
          <div className="summary-stat-content">
            <span className="summary-stat-label">Paid Staff</span>
            <span className="summary-stat-value">{activeStaffList.length}</span>
          </div>
        </div>

        <div className="summary-stat-card classes-count glass">
          <div className="summary-stat-icon">
            <BookOpen size={22} />
          </div>
          <div className="summary-stat-content">
            <span className="summary-stat-label">Sessions Taught</span>
            <span className="summary-stat-value">{totalClassesConducted}</span>
          </div>
        </div>
      </div>

      {/* Detailed Staff list */}
      <div className="staff-salary-list-card glass">
        <h2>Detailed Payroll Breakdown</h2>
        {staffSalaryData.length > 0 ? (
          <div className="staff-salary-list">
            {staffSalaryData.map(s => (
              <div key={s.id} className="staff-salary-item">
                
                {/* Staff Name and role */}
                <div className="staff-info-col">
                  <span className="name">{s.name}</span>
                  <span className="role">{s.role || 'Instructor'}</span>
                </div>

                {/* Salary details and sessions */}
                <div className="staff-stats-col">
                  <div className="stat-group">
                    <span className="label">Salary Rate</span>
                    <span className="value">
                      {s.salaryType === 'fixed'
                        ? `₹${s.fixedSalary}/mo`
                        : `₹${s.ratePerClass}/class`}
                    </span>
                  </div>

                  <div className="stat-group">
                    <span className="label">Sessions</span>
                    <span className={`value ${s.salaryType !== 'fixed' ? 'highlight' : ''}`}>
                      {s.classesConducted}
                    </span>
                  </div>
                </div>

                {/* Total Calculated Payout */}
                <div className="staff-payout-col">
                  <span className="payout-label">Payout</span>
                  <span className="payout-value">₹{s.monthlyPayout}</span>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No staff records found for the selected month/year.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffSalary;
