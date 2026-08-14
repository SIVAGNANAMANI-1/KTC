import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ArrowLeft, AlertTriangle, ChevronDown, ChevronUp, IndianRupee, X, CheckCircle } from 'lucide-react';
import './PreviousBacklogs.css';

const getAcademicYearStart = () => {
    const now = new Date();
    const academicStartYear = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
    return new Date(academicStartYear, 5, 1);
};

const getPastMonths = () => {
    const months = [];
    const now = new Date();
    const academicStart = getAcademicYearStart();
    const cur = new Date(now.getFullYear(), now.getMonth(), 1);
    const iter = new Date(academicStart);
    while (iter < cur) {
        months.push(iter.toLocaleString('default', { month: 'long', year: 'numeric' }));
        iter.setMonth(iter.getMonth() + 1);
    }
    return months.reverse();
};

// Convert 'July 2025' => 'YYYY-MM'
const monthStrToKey = (monthStr) => {
    const d = new Date(monthStr + ' 1');
    if (isNaN(d)) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Is the student liable to pay fees for this month?
// Rules:
//  1. Month must be >= student's admissionMonth (students only pay from the month they join)
//  2. If admissionMonth is missing, derive it from the student's ID (timestamp-based)
const isMonthApplicable = (student, monthStr) => {
    const monthKey = monthStrToKey(monthStr);
    if (!monthKey) return true;

    // Determine admission month — prefer stored value, fall back to ID timestamp
    let admissionMonth = student.admissionMonth;
    if (!admissionMonth && student.id && /^\d{13}$/.test(student.id)) {
        const d = new Date(parseInt(student.id, 10));
        if (!isNaN(d)) {
            admissionMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        }
    }

    // Rule 1: skip months before the student was admitted
    if (admissionMonth && monthKey < admissionMonth) return false;

    // Rule 2: scholarship removal filter
    if (!student.isScholarship && student.scholarshipChangedMonth) {
        if (monthKey < student.scholarshipChangedMonth) return false;
    }

    return true;
};

const PreviousBacklogs = () => {
    const navigate = useNavigate();
    const { classes, students, fees, updateFee } = useData();
    const [expandedClasses, setExpandedClasses] = useState({});

    // Payment modal state
    const [payModal, setPayModal] = useState(null); // { student, month, balance, amountPaid, effectiveFee }
    const [payAmount, setPayAmount] = useState('');
    const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
    const [paid, setPaid] = useState(false);

    const pastMonths = getPastMonths();

    const toggleClass = (classId) => {
        setExpandedClasses(prev => ({ ...prev, [classId]: !prev[classId] }));
    };

    const openPayModal = (student, monthEntry, effectiveFee) => {
        setPayModal({ student, monthEntry, effectiveFee });
        setPayAmount(monthEntry.balance.toString());
        setPayDate(new Date().toISOString().split('T')[0]);
        setPaid(false);
    };

    const closeModal = () => {
        setPayModal(null);
        setPayAmount('');
        setPaid(false);
    };

    const handleCollect = () => {
        const amount = parseFloat(payAmount) || 0;
        if (amount <= 0) return;
        const { student, monthEntry, effectiveFee } = payModal;
        const totalDue = monthEntry.balance;
        const alreadyPaid = monthEntry.amountPaid || 0;
        const newTotalPaid = alreadyPaid + amount;
        const newBalance = Math.max(0, effectiveFee - newTotalPaid);
        const newStatus = newBalance <= 0 ? 'Paid' : 'Partial';
        updateFee(student.id, monthEntry.month, newStatus, newTotalPaid, newBalance, payDate);
        setPaid(true);
        setTimeout(() => closeModal(), 1200);
    };

    // Build backlog data
    const backlogData = classes.map(cls => {
        const classStudents = students.filter(s => s.classId === cls.id && s.status !== 'past');

        const studentBacklogs = classStudents.map(student => {
            // Current effective fee (scholarship or default)
            const effectiveFee = student.isScholarship && student.scholarshipFee != null
                ? student.scholarshipFee
                : (cls.defaultFee || 0);

            const unpaidMonths = pastMonths.map(month => {
                if (!isMonthApplicable(student, month)) return null;

                // Determine the fee that applied in this specific month
                // If the student was a scholarship student during this month (before scholarshipChangedMonth),
                // use their scholarship fee — NOT the current full class fee
                const monthKey = monthStrToKey(month);
                const wasScholarship = student.scholarshipChangedMonth
                    ? monthKey < student.scholarshipChangedMonth
                    : student.isScholarship;
                const feeForMonth = wasScholarship && student.scholarshipFee != null
                    ? student.scholarshipFee
                    : (cls.defaultFee || 0);

                const record = fees.find(f => f.studentId === student.id && f.month === month);
                if (!record) {
                    // No record: only create a phantom backlog if the student had a non-zero fee this month
                    // AND it's not a month when scholarship was active (scholarship = waived/reduced, record must exist to show balance)
                    if (wasScholarship) return null; // no phantom for scholarship months without a record
                    if (feeForMonth > 0) return { month, amountPaid: 0, balance: feeForMonth, status: 'unpaid' };
                    return null;
                }
                const status = (record.status || '').toLowerCase();
                if (status === 'paid') return null;
                const paid = record.amount ?? record.amountPaid ?? 0;
                // Use stored balance if valid; otherwise compute against the fee that applied that month
                const storedBalance = record.balance ?? 0;
                const balance = storedBalance > 0 ? storedBalance : Math.max(0, feeForMonth - paid);
                if (balance <= 0) return null;
                return { month, amountPaid: paid, balance, status: status || 'unpaid' };
            }).filter(Boolean);

            if (unpaidMonths.length === 0) return null;
            const totalDue = unpaidMonths.reduce((s, m) => s + m.balance, 0);
            return { student, unpaidMonths, totalDue, effectiveFee };
        }).filter(Boolean);

        const classTotalDue = studentBacklogs.reduce((s, b) => s + b.totalDue, 0);
        return { cls, studentBacklogs, classTotalDue };
    }).filter(g => g.studentBacklogs.length > 0);

    const grandTotal = backlogData.reduce((s, g) => s + g.classTotalDue, 0);

    return (
        <div className="backlogs-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate('/income')} className="back-btn">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="header-title">
                        <h1>Previous Month Backlogs</h1>
                        <p>Unpaid fees from past months</p>
                    </div>
                </div>
                {grandTotal > 0 && (
                    <div className="backlogs-total-banner">
                        <AlertTriangle size={15} />
                        <span>Total Outstanding: <strong>₹{grandTotal.toLocaleString()}</strong></span>
                    </div>
                )}
            </header>

            <div className="backlogs-list">
                {backlogData.length === 0 ? (
                    <div className="empty-state glass">
                        <AlertTriangle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
                        <h3>No Backlogs</h3>
                        <p>All students are up to date on previous months.</p>
                    </div>
                ) : (
                    backlogData.map(({ cls, studentBacklogs, classTotalDue }) => {
                        const isExpanded = expandedClasses[cls.id] !== false;
                        return (
                            <div key={cls.id} className="backlog-class-group glass">
                                <button className="backlog-class-header" onClick={() => toggleClass(cls.id)}>
                                    <div className="backlog-class-left">
                                        <span className="backlog-class-name">{cls.name}</span>
                                        <span className="backlog-student-count">{studentBacklogs.length} student{studentBacklogs.length !== 1 ? 's' : ''}</span>
                                    </div>
                                    <div className="backlog-class-right">
                                        <span className="backlog-class-due">₹{classTotalDue.toLocaleString()}</span>
                                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                </button>

                                {isExpanded && (
                                    <div className="backlog-students">
                                        {studentBacklogs.map(({ student, unpaidMonths, totalDue, effectiveFee }) => (
                                            <div key={student.id} className="backlog-student-card">
                                                <div className="backlog-student-header">
                                                    <div className="backlog-avatar">
                                                        {student.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="backlog-student-info">
                                                        <span className="backlog-student-name">{student.name}</span>
                                                        {student.rollNumber && <span className="backlog-roll">Roll {student.rollNumber}</span>}
                                                    </div>
                                                    <div className="backlog-student-total">
                                                        <span className="backlog-total-label">Total Due</span>
                                                        <span className="backlog-total-amt">₹{totalDue.toLocaleString()}</span>
                                                    </div>
                                                </div>

                                                <div className="backlog-months">
                                                    {unpaidMonths.map((m, i) => (
                                                        <div key={i} className="backlog-month-row">
                                                            <span className="bm-month">{m.month}</span>
                                                            <div className="bm-right">
                                                                {m.amountPaid > 0 && (
                                                                    <span className="bm-partial-paid">₹{m.amountPaid} paid</span>
                                                                )}
                                                                <span className="bm-due">₹{m.balance} due</span>
                                                                <span className={`bm-status ${m.status}`}>
                                                                    {m.status === 'partial' ? 'Partial' : 'Unpaid'}
                                                                </span>
                                                                <button
                                                                    className="bm-collect-btn"
                                                                    onClick={() => openPayModal(student, m, effectiveFee)}
                                                                >
                                                                    Collect
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Payment Modal */}
            {payModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>{payModal.student.name}</h2>
                                <p className="modal-subtitle">Backlog Payment · {payModal.monthEntry.month}</p>
                            </div>
                            <button className="close-btn" onClick={closeModal}><X size={20} /></button>
                        </div>

                        {paid ? (
                            <div className="pay-success">
                                <CheckCircle size={44} className="pay-success-icon" />
                                <p>Payment recorded!</p>
                            </div>
                        ) : (
                            <div className="modal-body">
                                <div className="arrears-summary glass">
                                    <div className="summary-row">
                                        <span>Month</span>
                                        <span>{payModal.monthEntry.month}</span>
                                    </div>
                                    {payModal.monthEntry.amountPaid > 0 && (
                                        <div className="summary-row">
                                            <span>Already Paid</span>
                                            <span className="text-success">₹{payModal.monthEntry.amountPaid}</span>
                                        </div>
                                    )}
                                    <div className="summary-row total-row">
                                        <span>Balance Due</span>
                                        <span className="text-danger">₹{payModal.monthEntry.balance}</span>
                                    </div>
                                </div>

                                <div className="input-group" style={{ marginTop: '1rem' }}>
                                    <label>Amount Collecting (₹)</label>
                                    <div className="input-with-icon glass focused">
                                        <IndianRupee size={16} />
                                        <input
                                            type="number"
                                            value={payAmount}
                                            onChange={e => setPayAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                <div className="input-group" style={{ marginTop: '0.75rem' }}>
                                    <label>Date of Payment</label>
                                    <div className="input-with-icon glass">
                                        <IndianRupee size={16} />
                                        <input
                                            type="date"
                                            value={payDate}
                                            onChange={e => setPayDate(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {!paid && (
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                                <button
                                    className="btn-primary"
                                    onClick={handleCollect}
                                    disabled={!payAmount || parseFloat(payAmount) <= 0}
                                >
                                    Confirm Payment
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PreviousBacklogs;
