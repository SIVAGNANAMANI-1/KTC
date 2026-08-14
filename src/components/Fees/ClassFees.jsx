import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ArrowLeft, CheckCircle, AlertCircle, Clock, Edit2, X, Plus, IndianRupee } from 'lucide-react';
import './ClassFees.css';

// Convert 'July 2025' => 'YYYY-MM'
const monthStrToKey = (monthStr) => {
    const d = new Date(monthStr + ' 1');
    if (isNaN(d)) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Is this student liable for fees in the given month?
const isMonthApplicable = (student, monthStr) => {
    const monthKey = monthStrToKey(monthStr);
    if (!monthKey) return true;
    if (student.admissionMonth && monthKey < student.admissionMonth) return false;
    if (!student.isScholarship && student.scholarshipChangedMonth) {
        if (monthKey < student.scholarshipChangedMonth) return false;
    }
    return true;
};

const ClassFees = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const { classes, students, fees, updateFee } = useData();

    const [selectedStudent, setSelectedStudent] = useState(null);
    const [status, setStatus] = useState('Unpaid');
    const [amount, setAmount] = useState('');
    const [balance, setBalance] = useState('');
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const targetClass = classes.find(c => c.id === classId);

    // Helper to get sortable month value
    const getMonthValue = (monthStr) => {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const [m, y] = monthStr.split(' ');
        return parseInt(y) * 12 + months.indexOf(m);
    };

    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    const currentMonthVal = getMonthValue(currentMonth);

    const classStudents = students
        .filter(s => s.classId === classId && s.status !== 'past')
        .filter(s => isMonthApplicable(s, currentMonth));

    const getPreviousArrears = (studentId) => {
        const student = classStudents.find(s => s.id === studentId);
        // Find all past records with a remaining balance
        const pastRecords = fees
            .filter(f => {
                if (f.studentId !== studentId) return false;
                if (getMonthValue(f.month) >= currentMonthVal) return false;
                // Only include records for months where the student was liable
                if (student && !isMonthApplicable(student, f.month)) return false;
                return true;
            })
            .sort((a, b) => getMonthValue(b.month) - getMonthValue(a.month));

        // The balance of the most recent past record is the current arrears
        return pastRecords.length > 0 ? pastRecords[0].balance : 0;
    };

    const openEditModal = (student) => {
        const feeRecord = fees.find(f => f.studentId === student.id && f.month === currentMonth);
        const arrears = getPreviousArrears(student.id);
        // Use scholarship fee if student has one, otherwise class default
        const effectiveFee = student.isScholarship && student.scholarshipFee != null
            ? student.scholarshipFee
            : (targetClass?.defaultFee || 0);

        setSelectedStudent({ ...student, arrears, effectiveFee });

        if (feeRecord) {
            setStatus(feeRecord.status ? feeRecord.status.charAt(0).toUpperCase() + feeRecord.status.slice(1) : 'Unpaid');
            setAmount((feeRecord.amount ?? feeRecord.amountPaid ?? '').toString());
            setBalance(feeRecord.balance.toString());
            setPaymentDate(feeRecord.paymentDate || feeRecord.lastPaymentDate || new Date().toISOString().split('T')[0]);
        } else {
            setStatus('Unpaid');
            setAmount('');
            const initialBalance = arrears + effectiveFee;
            setBalance(initialBalance.toString());
            setPaymentDate(new Date().toISOString().split('T')[0]);
        }
        setIsModalOpen(true);
    };

    const handleAmountChange = (val) => {
        setAmount(val);
        const paid = parseFloat(val) || 0;
        const totalDue = (selectedStudent?.arrears || 0) + (selectedStudent?.effectiveFee || 0);

        if (totalDue > 0) {
            const remaining = Math.max(0, totalDue - paid);
            setBalance(remaining.toString());

            if (remaining === 0 && paid >= totalDue) {
                setStatus('Paid');
            } else if (paid > 0) {
                setStatus('Partial');
            } else {
                setStatus('Unpaid');
            }
        }
    };

    const handleStatusChange = (newStatus) => {
        setStatus(newStatus);
        const totalDue = (selectedStudent?.arrears || 0) + (selectedStudent?.effectiveFee || 0);

        if (newStatus === 'Paid' && totalDue > 0) {
            setAmount(totalDue.toString());
            setBalance('0');
        } else if (newStatus === 'Unpaid') {
            setAmount('');
            setBalance(totalDue.toString());
        } else if (newStatus === 'Partial' && totalDue > 0) {
            const currentAmount = parseFloat(amount) || 0;
            setAmount(currentAmount.toString());
            setBalance((totalDue - currentAmount).toString());
            if (paymentDate === '') {
                setPaymentDate(new Date().toISOString().split('T')[0]);
            }
        }
    };

    const handleSave = () => {
        updateFee(
            selectedStudent.id,
            currentMonth,
            status,
            parseFloat(amount) || 0,
            parseFloat(balance) || 0,
            paymentDate
        );
        setIsModalOpen(false);
    };

    return (
        <div className="class-fees-container animate-fade-in">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate('/fees')} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>{targetClass?.name} Fees</h1>
                        <p>{currentMonth}</p>
                    </div>
                </div>
                {targetClass?.defaultFee > 0 && (
                    <div className="class-fee-banner">
                        <IndianRupee size={14} />
                        <span>Monthly Target Fee: <strong>₹{targetClass.defaultFee}</strong></span>
                    </div>
                )}
            </header>

            <div className="students-fee-list">
                {classStudents.map(student => {
                    const feeRecord = fees.find(f => f.studentId === student.id && f.month === currentMonth);
                    const feeStatus = feeRecord?.status || 'Unpaid';

                    return (
                        <div key={student.id} className="fee-card glass" onClick={() => openEditModal(student)}>
                            <div className="student-main">
                                <div className="student-avatar">
                                    {student.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="student-details">
                                    <h3>{student.name}</h3>
                                    <p>{student.rollNumber ? `Roll: ${student.rollNumber}` : 'Active Student'}</p>
                                </div>
                            </div>

                            <div className="fee-status-section">
                                <div className={`status-badge ${feeStatus.toLowerCase()}`}>
                                    {feeStatus.toLowerCase() === 'paid' && <CheckCircle size={14} />}
                                    {feeStatus.toLowerCase() === 'partial' && <Clock size={14} />}
                                    {feeStatus.toLowerCase() === 'unpaid' && <AlertCircle size={14} />}
                                    <span>{feeStatus.charAt(0).toUpperCase() + feeStatus.slice(1)}</span>
                                </div>
                                <div className="fee-amounts">
                                    {feeRecord ? (
                                        <>
                                            <span className="paid-amt">₹{feeRecord.amount} Collected</span>
                                            {feeRecord.balance > 0 && <span className="bal-amt">Balance: ₹{feeRecord.balance}</span>}
                                        </>
                                    ) : (
                                        <span className="pending-amt">Due: ₹{getPreviousArrears(student.id) + (student.isScholarship && student.scholarshipFee != null ? student.scholarshipFee : (targetClass?.defaultFee || 0))}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content glass animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>{selectedStudent?.name}</h2>
                                <p className="modal-subtitle">Fee Management • {currentMonth}</p>
                            </div>
                            <button className="close-btn" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
                        </div>

                        <div className="modal-body">
                            <div className="arrears-summary glass">
                                <div className="summary-row">
                                    <span>Monthly Fee {selectedStudent?.isScholarship && <span className="scholarship-inline-badge">Scholarship</span>}</span>
                                    <span>₹{selectedStudent?.effectiveFee || 0}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Previous Arrears</span>
                                    <span className={selectedStudent?.arrears > 0 ? 'text-danger' : ''}>₹{selectedStudent?.arrears || 0}</span>
                                </div>
                                <div className="summary-row total-row">
                                    <span>Total Outstanding</span>
                                    <span>₹{(selectedStudent?.arrears || 0) + (selectedStudent?.effectiveFee || 0)}</span>
                                </div>
                            </div>

                            <div className="status-selection">
                                <label>Payment Status</label>
                                <div className="status-grid">
                                    {['Unpaid', 'Partial', 'Paid'].map(s => (
                                        <button
                                            key={s}
                                            className={`status-opt ${status === s ? 'active' : ''} ${s.toLowerCase()}`}
                                            onClick={() => handleStatusChange(s)}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="input-group">
                                <label>Date of Payment</label>
                                <div className="input-with-icon glass">
                                    <Clock size={16} />
                                    <input
                                        type="date"
                                        value={paymentDate}
                                        onChange={(e) => setPaymentDate(e.target.value)}
                                        max={new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                            </div>

                            {status !== 'Unpaid' && (
                                <>
                                    <div className="fee-input-grid">
                                        <div className="input-group">
                                            <label>Amount Paid (₹)</label>
                                            <div className="input-with-icon glass focused">
                                                <IndianRupee size={16} />
                                                <input
                                                    type="number"
                                                    value={amount}
                                                    onChange={(e) => handleAmountChange(e.target.value)}
                                                    placeholder="Amount"
                                                    autoFocus
                                                />
                                            </div>
                                        </div>

                                        <div className="input-group">
                                            <label>Balance Amount (₹)</label>
                                            <div className="input-with-icon glass">
                                                <IndianRupee size={16} />
                                                <input
                                                    type="number"
                                                    value={balance}
                                                    onChange={(e) => setBalance(e.target.value)}
                                                    placeholder="Balance"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="auto-calc-notice">
                                        <AlertCircle size={14} />
                                        <span>Remaining Balance will be: <strong>₹{balance}</strong></span>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                            <button className="btn-primary" onClick={handleSave}>Confirm Payment</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClassFees;
