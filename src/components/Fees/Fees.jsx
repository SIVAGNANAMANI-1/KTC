import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IndianRupee, ArrowLeft, Users, ChevronRight, Settings, X, History, CheckCircle, Clock } from 'lucide-react';
import { useData } from '../../context/DataContext';
import './Fees.css';

// Convert 'July 2025' => 'YYYY-MM'
const monthStrToKey = (monthStr) => {
    const d = new Date(monthStr + ' 1');
    if (isNaN(d)) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const isMonthApplicable = (student, monthStr) => {
    const monthKey = monthStrToKey(monthStr);
    if (!monthKey) return true;
    if (student.admissionMonth && monthKey < student.admissionMonth) return false;
    if (!student.isScholarship && student.scholarshipChangedMonth) {
        if (monthKey < student.scholarshipChangedMonth) return false;
    }
    return true;
};

const Fees = () => {
    const navigate = useNavigate();
    const { classes, students, fees, updateClassFee } = useData();
    const [activeTab, setActiveTab] = useState('classes');
    const [isSettingModalOpen, setIsSettingModalOpen] = useState(false);
    const [selectedClass, setSelectedClass] = useState(null);
    const [tempFee, setTempFee] = useState('');

    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

    // Build payment history: current month only
    const paymentHistory = classes.map(cls => {
        const classStudents = students.filter(s => s.classId === cls.id);
        const activeStudents = classStudents.filter(s => s.status !== 'past');

        // Only fees from the current month that are paid or partial
        const payments = fees
            .filter(f => {
                const student = classStudents.find(s => s.id === f.studentId);
                return student
                    && f.month === currentMonth
                    && (f.status?.toLowerCase() === 'paid' || f.status?.toLowerCase() === 'partial');
            })
            .map(f => {
                const student = classStudents.find(s => s.id === f.studentId);
                return {
                    studentName: student?.name || 'Unknown',
                    month: f.month,
                    amount: f.amount ?? f.amountPaid ?? 0,
                    balance: f.balance ?? 0,
                    status: (f.status || '').toLowerCase(),
                    date: f.paymentDate || f.lastPaymentDate || '—',
                };
            })
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        // Totals for current month only
        let totalCollected = 0;
        let totalExpected = 0;
        activeStudents.forEach(s => {
            // Skip this student if the current month is not applicable (pre-admission)
            if (!isMonthApplicable(s, currentMonth)) return;
            const effectiveFee = s.isScholarship && s.scholarshipFee != null
                ? s.scholarshipFee
                : (cls.defaultFee || 0);
            totalExpected += effectiveFee;
            const record = fees.find(f => f.studentId === s.id && f.month === currentMonth);
            if (record) {
                const paid = record.amount ?? record.amountPaid ?? 0;
                totalCollected += Math.min(paid, effectiveFee);
            }
        });
        const totalPending = Math.max(0, totalExpected - totalCollected);

        return { cls, payments, totalCollected, totalExpected, totalPending };
    }).filter(g => g.totalExpected > 0);

    // Grand totals across all classes
    const grandCollected = paymentHistory.reduce((s, g) => s + g.totalCollected, 0);
    const grandExpected  = paymentHistory.reduce((s, g) => s + g.totalExpected,  0);
    const grandPending   = paymentHistory.reduce((s, g) => s + g.totalPending,   0);

    const openSettings = (e, cls) => {
        e.stopPropagation();
        setSelectedClass(cls);
        setTempFee(cls.defaultFee || '');
        setIsSettingModalOpen(true);
    };

    const saveDefaultFee = () => {
        updateClassFee(selectedClass.id, parseFloat(tempFee) || 0);
        setIsSettingModalOpen(false);
    };

    return (
        <div className="fees-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate('/')} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Fees Management</h1>
                        <p>Select a class to manage fees</p>
                    </div>
                </div>
                <div className="fees-tabs">
                    <button
                        className={`fees-tab ${activeTab === 'classes' ? 'active' : ''}`}
                        onClick={() => setActiveTab('classes')}
                    >
                        <Users size={15} /> Classes
                    </button>
                    <button
                        className={`fees-tab ${activeTab === 'history' ? 'active' : ''}`}
                        onClick={() => setActiveTab('history')}
                    >
                        <History size={15} /> Payment History
                        {paymentHistory.reduce((acc, g) => acc + g.payments.length, 0) > 0 && (
                            <span className="tab-badge">{paymentHistory.reduce((acc, g) => acc + g.payments.length, 0)}</span>
                        )}
                    </button>
                </div>
            </header>

            {activeTab === 'classes' && (
                <div className="classes-grid">
                    {classes.length > 0 ? (
                        classes.map((cls) => {
                            const classStudentsCount = students.filter(s => s.classId === cls.id && s.status !== 'past').length;
                            return (
                                <div key={cls.id} className="class-card glass" onClick={() => navigate(`/fees/${cls.id}`)}>
                                    <div className="class-info">
                                        <div className="class-icon-wrapper">
                                            <Users size={20} />
                                        </div>
                                        <div>
                                            <h3>{cls.name}</h3>
                                            <span className="student-count">{classStudentsCount} Active Students</span>
                                            {cls.defaultFee > 0 && <p className="default-fee-label">Rate: ₹{cls.defaultFee}</p>}
                                        </div>
                                    </div>
                                    <div className="class-actions">
                                        <button className="settings-btn" onClick={(e) => openSettings(e, cls)}>
                                            <Settings size={18} />
                                        </button>
                                        <ChevronRight size={20} className="chevron" />
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="empty-state glass">
                            <IndianRupee size={48} className="icon-gold" />
                            <h3>No Classes Found</h3>
                            <p>Go to the Classes tab to create your first class.</p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'history' && (
                <div className="payment-history-section">

                    {/* ── Grand Total Banner ── */}
                    {grandExpected > 0 && (
                        <div className="history-grand-total glass">
                            <div className="hgt-month-label">{currentMonth}</div>
                            <div className="hgt-stats">
                                <div className="hgt-item">
                                    <span className="hgt-label">Collected</span>
                                    <span className="hgt-value collected">₹{grandCollected.toLocaleString()}</span>
                                </div>
                                <div className="hgt-divider" />
                                <div className="hgt-item">
                                    <span className="hgt-label">Pending</span>
                                    <span className="hgt-value pending">₹{grandPending.toLocaleString()}</span>
                                </div>
                                <div className="hgt-divider" />
                                <div className="hgt-item">
                                    <span className="hgt-label">Expected</span>
                                    <span className="hgt-value expected">₹{grandExpected.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {paymentHistory.length === 0 ? (
                        <div className="empty-state glass">
                            <History size={48} className="icon-gold" />
                            <h3>No Payments Yet</h3>
                            <p>Paid fee records will appear here.</p>
                        </div>
                    ) : (
                        paymentHistory.map(({ cls, payments, totalCollected, totalExpected, totalPending }) => (
                            <div key={cls.id} className="history-class-group glass">

                                {/* ── Class header with fee summary ── */}
                                <div className="history-class-header">
                                    <div className="class-icon-wrapper"><Users size={16} /></div>
                                    <h3>{cls.name}</h3>
                                    <span className="history-count">{payments.length} payment{payments.length !== 1 ? 's' : ''}</span>
                                </div>

                                {/* ── Per-class totals strip ── */}
                                <div className="class-fee-summary-strip">
                                    <div className="cfs-item">
                                        <span className="cfs-label">Collected</span>
                                        <span className="cfs-value collected">₹{totalCollected.toLocaleString()}</span>
                                    </div>
                                    <div className="cfs-sep" />
                                    <div className="cfs-item">
                                        <span className="cfs-label">Pending</span>
                                        <span className={`cfs-value ${totalPending > 0 ? 'pending' : 'collected'}`}>₹{totalPending.toLocaleString()}</span>
                                    </div>
                                    <div className="cfs-sep" />
                                    <div className="cfs-item">
                                        <span className="cfs-label">Expected</span>
                                        <span className="cfs-value expected">₹{totalExpected.toLocaleString()}</span>
                                    </div>
                                    <div className="cfs-progress-wrap">
                                        <div
                                            className="cfs-progress-fill"
                                            style={{ width: `${totalExpected > 0 ? Math.min(100, Math.round((totalCollected / totalExpected) * 100)) : 0}%` }}
                                        />
                                    </div>
                                </div>

                                {payments.length === 0 ? (
                                    <p className="no-payments-text">No payments recorded yet</p>
                                ) : (
                                    <div className="history-table">
                                        <div className="history-table-head">
                                            <span>Student</span>
                                            <span>Month</span>
                                            <span>Amount</span>
                                            <span>Date</span>
                                            <span>Status</span>
                                        </div>
                                        {payments.map((p, i) => (
                                            <div key={i} className="history-table-row">
                                                <span className="ht-student">{p.studentName}</span>
                                                <span className="ht-month">{p.month}</span>
                                                <span className="ht-amount">₹{p.amount}</span>
                                                <span className="ht-date">{p.date !== '—' ? new Date(p.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                                                <span className={`status-badge ${p.status}`}>
                                                    {p.status === 'paid' ? <CheckCircle size={12} /> : <Clock size={12} />}
                                                    {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {isSettingModalOpen && (
                <div className="modal-overlay" onClick={() => setIsSettingModalOpen(false)}>
                    <div className="modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Set Default Fee: {selectedClass?.name}</h2>
                            <button className="close-btn" onClick={() => setIsSettingModalOpen(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group">
                                <label>Standard Monthly Fee (₹)</label>
                                <div className="input-with-icon glass">
                                    <IndianRupee size={16} />
                                    <input
                                        type="number"
                                        value={tempFee}
                                        onChange={(e) => setTempFee(e.target.value)}
                                        placeholder="e.g. 1500"
                                        autoFocus
                                    />
                                </div>
                                <p className="helper-text">This value will be used as the total fee for all students in this class.</p>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => setIsSettingModalOpen(false)}>Cancel</button>
                            <button className="btn-primary" onClick={saveDefaultFee}>Save Target</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Fees;
