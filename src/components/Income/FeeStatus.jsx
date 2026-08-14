import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { ArrowLeft, CheckCircle, AlertCircle, Clock, MessageCircle } from 'lucide-react';
import './FeeStatus.css';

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

const sendWhatsApp = (student, balance, month, className) => {
  const phone = student.phone ? student.phone.replace(/\D/g, '') : '';
  const msg = `Hello, this is a reminder that *${student.name}*'s fees for *${month}* (${className}) is pending.\n\nAmount Due: *₹${balance}*\n\nKindly pay at the earliest. Thank you!`;
  const url = `https://wa.me/${phone ? '91' + phone : ''}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
};

const FeeStatus = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get('tab') || 'collected';
  const filterClassId = searchParams.get('classId') || null;

  const { classes, students, fees } = useData();
  const [activeTab, setActiveTab] = useState(defaultTab);

  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  // Build per-class data
  const allClassData = classes.map(cls => {
    const classStudents = students.filter(s => s.classId === cls.id && s.status !== 'past');

    const studentRows = classStudents.map(student => {
      // If this month is not applicable for the student (pre-admission), skip entirely
      if (!isMonthApplicable(student, currentMonth)) return null;
      const record = fees.find(f => f.studentId === student.id && f.month === currentMonth);
      const expectedFee = student.isScholarship && student.scholarshipFee != null
        ? student.scholarshipFee
        : (cls.defaultFee || 0);
      // Cap paid at expectedFee — scholarship students should never contribute more than their fee
      const rawPaid = record ? (record.amountPaid || record.amount || 0) : 0;
      const paid = Math.min(rawPaid, expectedFee);
      const balance = Math.max(0, expectedFee - paid);
      const status = balance === 0 && paid > 0 ? 'paid' : (paid > 0 ? 'partial' : (record?.status?.toLowerCase() || 'unpaid'));
      return { ...student, paid, balance, expectedFee, status, paymentDate: record?.paymentDate || record?.lastPaymentDate || null };
    }).filter(Boolean);

    const paidStudents    = studentRows.filter(s => s.status === 'paid');
    const partialStudents = studentRows.filter(s => s.status === 'partial');
    const dueStudents     = studentRows.filter(s => s.status === 'unpaid');

    const totalCollected = studentRows.reduce((s, r) => s + r.paid, 0);
    const totalPending   = studentRows.reduce((s, r) => s + r.balance, 0);
    const totalExpected  = studentRows.reduce((s, r) => s + r.expectedFee, 0);
    const progress       = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    return { ...cls, studentRows, paidStudents, partialStudents, dueStudents, totalCollected, totalPending, totalExpected, progress };
  });

  // ── Class detail view ──────────────────────────────────────
  if (filterClassId) {
    const cls = allClassData.find(c => c.id === filterClassId);

    const statusIcon = (status) => {
      if (status === 'paid')    return <CheckCircle size={14} className="icon-paid" />;
      if (status === 'partial') return <Clock size={14} className="icon-partial" />;
      return <AlertCircle size={14} className="icon-unpaid" />;
    };

    return (
      <div className="fee-status-container animate-fade-in">
        <header className="page-header sticky-header glass">
          <div className="header-top">
            <button onClick={() => navigate('/income')} className="back-btn"><ArrowLeft size={20} /></button>
            <div className="header-title">
              <h1>{cls?.name}</h1>
              <p>Fee Status · {currentMonth}</p>
            </div>
          </div>

          {cls && (
            <div className="fs-class-summary">
              <div className="fs-summary-stat">
                <span className="fs-summary-label">Collected</span>
                <span className="fs-summary-val collected">₹{cls.totalCollected}</span>
              </div>
              <div className="fs-summary-stat">
                <span className="fs-summary-label">Pending</span>
                <span className="fs-summary-val pending">₹{cls.totalPending}</span>
              </div>
              <div className="fs-summary-stat">
                <span className="fs-summary-label">Progress</span>
                <span className="fs-summary-val">{cls.progress}%</span>
              </div>
            </div>
          )}
        </header>

        <div className="fs-class-list">
          {cls ? cls.studentRows.map(student => (
            <div key={student.id} className="fs-student-card glass">
              <div className="fs-student-left">
                <div className="fs-avatar">{student.name.charAt(0).toUpperCase()}</div>
                <div className="fs-student-info">
                  <span className="fs-student-name">{student.name}</span>
                  <div className="fs-student-meta">
                    {student.rollNumber && <span className="fs-roll">Roll {student.rollNumber}</span>}
                    {student.isScholarship && <span className="fs-scholarship-badge">Scholarship · ₹{student.scholarshipFee}</span>}
                  </div>
                </div>
              </div>
              <div className="fs-student-right">
                <div className={`fs-status-badge ${student.status}`}>
                  {statusIcon(student.status)}
                  <span>{student.status.charAt(0).toUpperCase() + student.status.slice(1)}</span>
                </div>
                <div className="fs-amounts">
                  {student.paid > 0 && <span className="fs-paid">₹{student.paid} paid</span>}
                  {student.balance > 0 && <span className="fs-due">₹{student.balance} due</span>}
                  {student.paid === 0 && student.balance === 0 && <span className="fs-muted">—</span>}
                </div>
              </div>
            </div>
          )) : (
            <div className="empty-state glass"><p>Class not found.</p></div>
          )}
        </div>
      </div>
    );
  }

  // ── All-classes tab view ───────────────────────────────────
  const statusIcon = (status) => {
    if (status === 'paid')    return <CheckCircle size={14} className="icon-paid" />;
    if (status === 'partial') return <Clock size={14} className="icon-partial" />;
    return <AlertCircle size={14} className="icon-unpaid" />;
  };

  return (
    <div className="fee-status-container animate-fade-in">
      <header className="page-header sticky-header glass">
        <div className="header-top">
          <button onClick={() => navigate('/income')} className="back-btn"><ArrowLeft size={20} /></button>
          <div className="header-title">
            <h1>Fee Status</h1>
            <p>{currentMonth}</p>
          </div>
        </div>

        <div className="fs-tabs">
          <button className={`fs-tab ${activeTab === 'collected' ? 'active' : ''}`} onClick={() => setActiveTab('collected')}>
            <CheckCircle size={15} /> Paid
          </button>
          <button className={`fs-tab ${activeTab === 'partial' ? 'active partial' : ''}`} onClick={() => setActiveTab('partial')}>
            <Clock size={15} /> Partial
          </button>
          <button className={`fs-tab ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>
            <AlertCircle size={15} /> Unpaid
          </button>
        </div>
      </header>

      <div className="fs-class-list">
        {allClassData.map(cls => {
          const list =
            activeTab === 'collected' ? cls.paidStudents :
            activeTab === 'partial'   ? cls.partialStudents :
                                        cls.dueStudents;
          if (list.length === 0) return null;

          return (
            <div key={cls.id} className="fs-class-block glass">
              <div className="fs-class-header">
                <div className="fs-class-title">
                  <span className="fs-class-name">{cls.name}</span>
                  <span className={`fs-count-badge ${activeTab}`}>{list.length} student{list.length !== 1 ? 's' : ''}</span>
                </div>
              </div>

              <div className="fs-student-list">
                {list.map(student => (
                  <div key={student.id} className="fs-student-row">
                    <div className="fs-student-left">
                      <div className="fs-avatar">{student.name.charAt(0).toUpperCase()}</div>
                      <div className="fs-student-info">
                        <span className="fs-student-name">{student.name}</span>
                        <div className="fs-student-meta">
                          {student.rollNumber && <span className="fs-roll">Roll {student.rollNumber}</span>}
                          {student.isScholarship && <span className="fs-scholarship-badge">Scholarship · ₹{student.scholarshipFee}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="fs-student-right">
                      <div className={`fs-status-badge ${student.status}`}>
                        {statusIcon(student.status)}
                        <span>{student.status.charAt(0).toUpperCase() + student.status.slice(1)}</span>
                      </div>
                      <div className="fs-amounts">
                        {student.paid > 0 && <span className="fs-paid">₹{student.paid} paid</span>}
                        {student.balance > 0 && <span className="fs-due">₹{student.balance} due</span>}
                        {student.paid === 0 && student.balance === 0 && <span className="fs-muted">—</span>}
                      </div>
                      {student.balance > 0 && (
                        <button
                          className="fs-wa-btn"
                          title={student.phone ? 'Send WhatsApp reminder' : 'No phone number saved'}
                          onClick={() => sendWhatsApp(student, student.balance, currentMonth, cls.name)}
                        >
                          <MessageCircle size={13} />
                          {student.phone ? 'Remind' : 'WhatsApp'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {allClassData.every(cls => {
          const list =
            activeTab === 'collected' ? cls.paidStudents :
            activeTab === 'partial'   ? cls.partialStudents :
                                        cls.dueStudents;
          return list.length === 0;
        }) && (
          <div className="empty-state glass">
            <p>
              {activeTab === 'collected' ? 'No payments recorded this month.' :
               activeTab === 'partial'   ? 'No partial payments this month.' :
                                           'All students are up to date.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeeStatus;
