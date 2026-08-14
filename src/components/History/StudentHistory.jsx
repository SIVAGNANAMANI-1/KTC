import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, TrendingUp, AlertCircle, ArrowLeft, IndianRupee, BookOpen, Award, Clipboard, Share2, Download, FileText, Loader2 } from 'lucide-react';
import html2pdf from 'html2pdf.js';
import './StudentHistory.css';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';

const StudentHistory = () => {
    const { studentId } = useParams();
    const navigate = useNavigate();
    const { students, attendance, classes, fees, subjects, marks } = useData();

    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [summaryType, setSummaryType] = useState('overall'); // 'monthly' or 'overall'
    const [showCopyToast, setShowCopyToast] = useState(false);
    const [selectedSubjectId, setSelectedSubjectId] = useState('all');
    const [selectedMarks, setSelectedMarks] = useState([]); // Array of strings: "subjectId-date"
    const [viewMode, setViewMode] = useState('history'); // 'history' or 'progress'
    const progressRef = useRef(null);

    // Progress filter modal state
    const [isProgressFilterModalOpen, setIsProgressFilterModalOpen] = useState(false);
    const [progressMonth, setProgressMonth] = useState('all'); // 'all' or 1-12
    const [progressYear, setProgressYear] = useState(new Date().getFullYear());
    const [reportReady, setReportReady] = useState(false);
    const [reportMonth, setReportMonth] = useState('all');
    const [reportYear, setReportYear] = useState(new Date().getFullYear());

    const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
    const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
    const [whatsAppInputPhone, setWhatsAppInputPhone] = useState('');

    const student = students.find(s => s.id === studentId);
    const currentClass = student ? classes.find(c => c.id === student.classId) : null;

    if (!student) return <div className="p-4">Student not found</div>;

    // Attendance data for this student
    const getStudentDayData = (dateStr) => {
        const dayAttendance = attendance.filter(a => a.classId === student.classId && a.date === dateStr);

        const sessions = dayAttendance.map(session => ({
            name: session.session,
            status: session.records.find(r => r.studentId === studentId)?.status || 'not_conducted'
        }));

        const hasMorning = sessions.some(s => s.name === 'Morning');
        const hasEvening = sessions.some(s => s.name === 'Evening');

        const morningStatus = sessions.find(s => s.name === 'Morning')?.status || 'not_conducted';
        const eveningStatus = sessions.find(s => s.name === 'Evening')?.status || 'not_conducted';

        const conductedSessions = sessions.filter(s => s.status !== 'not_conducted');
        if (conductedSessions.length === 0) return { status: 'none', hasMorning, hasEvening, morningStatus, eveningStatus };

        const allPresent = conductedSessions.every(s => s.status === 'present');
        const anyPresent = conductedSessions.some(s => s.status === 'present');

        let indicator = 'absent_all'; // Red
        if (allPresent) indicator = 'present_all'; // Green
        else if (anyPresent) indicator = 'partial'; // Yellow

        return { status: indicator, hasMorning, hasEvening, morningStatus, eveningStatus };
    };

    // Calendar logic
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();

    const prevMonth = () => setCurrentMonth(new Date(year, month - 1));
    const nextMonth = () => setCurrentMonth(new Date(year, month + 1));

    const calendarDays = [];
    for (let i = 0; i < firstDay; i++) calendarDays.push(null);
    for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);

    // Summary calculation
    const allStudentRecords = attendance
        .filter(a => a.classId === student.classId)
        .map(a => ({
            date: a.date,
            status: a.records.find(r => r.studentId === studentId)?.status
        }))
        .filter(r => r.status);

    const filterRecords = (records) => {
        if (summaryType === 'monthly') {
            const startOfMonth = new Date(year, month, 1);
            const endOfMonth = new Date(year, month + 1, 0);
            return records.filter(r => {
                const d = new Date(r.date);
                return d >= startOfMonth && d <= endOfMonth;
            });
        }
        return records;
    };

    const displayRecords = filterRecords(allStudentRecords);
    const totalSessions = displayRecords.length;
    const sessionsPresent = displayRecords.filter(r => r.status === 'present').length;
    const sessionsAbsent = displayRecords.filter(r => r.status === 'absent').length;
    const attendancePercentage = totalSessions > 0 ? Math.round((sessionsPresent / totalSessions) * 100) : 0;

    const handleDateClick = (day) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        setSelectedDate(dateStr);
    };

    const handleExportPDF = () => {
        if (!progressRef.current) return;
        
        const element = progressRef.current;
        const originalBg = element.style.backgroundColor;
        const actionsDiv = element.querySelector('.pdf-actions');
        
        // Hide buttons during export
        if (actionsDiv) {
            actionsDiv.style.display = 'none';
        }
        
        // White background for print
        element.style.backgroundColor = '#ffffff';
        
        const opt = {
            margin: [0.3, 0.3, 0.3, 0.3],
            filename: `${student.name}_progress_${currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2, 
                useCORS: true,
                backgroundColor: '#ffffff'
            },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };
        
        html2pdf().set(opt).from(element).save().then(() => {
            // Restore original background and show buttons
            element.style.backgroundColor = originalBg;
            if (actionsDiv) {
                actionsDiv.style.display = 'flex';
            }
        });
    };

    const getReportMonthLabel = () => {
        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        if (reportMonth === 'all') return `${reportYear}`;
        return `${monthNames[Number(reportMonth) - 1]} ${reportYear}`;
    };

    const handleOpenWhatsAppModal = () => {
        if (!progressRef.current || isGeneratingPDF) return;
        setWhatsAppInputPhone(student.phone ? student.phone.trim() : '');
        setIsWhatsAppModalOpen(true);
    };

    const handleShareClick = () => {
        if (!progressRef.current || isGeneratingPDF) return;
        
        const studentPhone = student.phone ? student.phone.trim() : '';
        if (studentPhone) {
            const cleanedPhone = studentPhone.replace(/\D/g, '');
            if (cleanedPhone.length >= 10 && cleanedPhone.length <= 15) {
                handleDirectSharePDF(cleanedPhone);
                return;
            }
        }
        
        // Open modal if phone number is missing or invalid
        setWhatsAppInputPhone(studentPhone);
        setIsWhatsAppModalOpen(true);
    };

    const downloadPDFLocally = (blob, filename) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleDirectSharePDF = async (confirmedPhone) => {
        if (!progressRef.current || isGeneratingPDF) return;

        const label = getReportMonthLabel();
        const sanitizedLabel = label.replace(/[^a-zA-Z0-9]/g, '_');
        const filename = `${student.name.replace(/[^a-zA-Z0-9]/g, '_')}_progress_${sanitizedLabel}_${Date.now()}.pdf`;

        // Check if Web Share API is available and can share this file (typically true on mobile)
        let canUseWebShare = false;
        if (navigator.share && navigator.canShare) {
            const testFile = new File([new Blob([''])], 'test.pdf', { type: 'application/pdf' });
            if (navigator.canShare({ files: [testFile] })) {
                canUseWebShare = true;
            }
        }

        let newWindow = null;
        if (!canUseWebShare) {
            // Open a new tab immediately in the synchronous click phase to prevent popup blocking on desktop
            newWindow = window.open('', '_blank');
            if (!newWindow) {
                alert("Please allow pop-ups for this website to share via WhatsApp.");
                return;
            }
            
            // Render a loading state in the new window so the user doesn't close it
            newWindow.document.write(`
                <html>
                    <head>
                        <title>Preparing Report...</title>
                        <style>
                            body {
                                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                height: 100vh;
                                margin: 0;
                                background: #0f172a;
                                color: #f8fafc;
                                text-align: center;
                            }
                            .loader {
                                border: 4px solid #334155;
                                border-top: 4px solid #3b82f6;
                                border-radius: 50%;
                                width: 40px;
                                height: 40px;
                                animation: spin 1s linear infinite;
                                margin: 0 auto 20px;
                            }
                            @keyframes spin {
                                0% { transform: rotate(0deg); }
                                100% { transform: rotate(360deg); }
                            }
                        </style>
                    </head>
                    <body>
                        <div>
                            <div class="loader"></div>
                            <h2 style="font-weight: 600; margin-bottom: 8px;">Generating Progress Report PDF...</h2>
                            <p style="color: #94a3b8; font-size: 14px; margin: 0;">Please wait, opening WhatsApp shortly.</p>
                        </div>
                    </body>
                </html>
            `);
            newWindow.document.close();
        }

        setIsGeneratingPDF(true);

        const element = progressRef.current;
        const originalBg = element.style.backgroundColor;
        const actionsDiv = element.querySelector('.pdf-actions');

        if (actionsDiv) actionsDiv.style.display = 'none';
        element.style.backgroundColor = '#ffffff';

        const opt = {
            margin: [0.3, 0.3, 0.3, 0.3],
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        let blob;
        try {
            blob = await html2pdf().set(opt).from(element).output('blob');
        } catch (error) {
            console.error("Failed to generate PDF:", error);
            alert("Error: Failed to generate progress report PDF.");
            element.style.backgroundColor = originalBg;
            if (actionsDiv) actionsDiv.style.display = 'flex';
            setIsGeneratingPDF(false);
            if (newWindow) newWindow.close();
            return;
        }

        // Restore page style and buttons immediately after blob is ready
        element.style.backgroundColor = originalBg;
        if (actionsDiv) actionsDiv.style.display = 'flex';

        // 1. If Web Share is supported (mobile), share the PDF file directly
        if (canUseWebShare) {
            try {
                const file = new File([blob], filename, { type: 'application/pdf' });
                await navigator.share({
                    files: [file],
                    title: `Progress Report - ${student.name}`,
                    text: `Progress report for ${student.name} for ${label}`
                });
                setIsGeneratingPDF(false);
                return;
            } catch (shareError) {
                console.warn("Web Share failed, falling back to local download:", shareError);
                if (shareError.name === 'AbortError') {
                    setIsGeneratingPDF(false);
                    return; // User cancelled
                }
                // Open new window for the fallback redirect since we didn't open one yet
                newWindow = window.open('', '_blank');
            }
        }

        // 2. Desktop/Fallback: Download PDF locally (instant) and redirect the new window to WhatsApp
        try {
            downloadPDFLocally(blob, filename);

            const message = `Hi, here is the progress report for ${student.name} for ${label}. Please find the downloaded PDF file (${filename}) attached.`;
            const normalizedPhone = confirmedPhone.startsWith('91') && confirmedPhone.length > 10 ? confirmedPhone : (confirmedPhone.length === 10 ? '91' + confirmedPhone : confirmedPhone);
            const url = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
            
            if (newWindow) {
                newWindow.location.href = url;
            } else {
                window.open(url, '_blank');
            }
        } catch (shareError) {
            console.error("Failed to open WhatsApp:", shareError);
            alert("Unable to open WhatsApp chat. Please check your browser's pop-up blocker settings.");
            if (newWindow) newWindow.close();
        } finally {
            setIsGeneratingPDF(false);
        }
    };

    return (
        <div className="student-history-container animate-fade-in">
        {showCopyToast && <div className="copy-toast-student">✓ Copied to clipboard!</div>}
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(-1)} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Student History</h1>
                        <p>{student.name} • {currentClass?.name}</p>
                    </div>
                    <button
                        className={`view-toggle-btn ${viewMode === 'progress' ? 'active' : ''}`}
                        onClick={() => {
                            if (viewMode === 'progress') {
                                setViewMode('history');
                                setReportReady(false);
                            } else {
                                setIsProgressFilterModalOpen(true);
                            }
                        }}
                    >
                        <FileText size={18} />
                        <span>{viewMode === 'history' ? 'Progress' : 'History'}</span>
                    </button>
                </div>
            </header>

            {/* Progress Filter Modal */}
            {isProgressFilterModalOpen && (() => {
                // Derive available years from marks for this student's class
                const classSubjectsForYears = subjects.filter(s => s.classId === student.classId);
                const classSubjectIds = new Set(classSubjectsForYears.map(s => s.id));
                const yearSet = new Set();
                marks.forEach(m => {
                    if (classSubjectIds.has(m.subjectId)) {
                        const yr = new Date(m.date).getFullYear();
                        if (!isNaN(yr)) yearSet.add(yr);
                    }
                });
                const availableYears = Array.from(yearSet).sort((a, b) => b - a);
                if (availableYears.length === 0) availableYears.push(new Date().getFullYear());

                const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];

                return (
                    <div className="modal-overlay">
                        <div className="modal-content glass animate-slide-up progress-filter-modal">
                            <div className="modal-header">
                                <h2>Progress Report Filters</h2>
                                <button onClick={() => setIsProgressFilterModalOpen(false)}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                <div className="input-group">
                                    <label>Month</label>
                                    <select
                                        className="progress-filter-select"
                                        value={progressMonth}
                                        onChange={e => setProgressMonth(e.target.value)}
                                    >
                                        <option value="all">All Months</option>
                                        {monthNames.map((name, idx) => (
                                            <option key={idx + 1} value={idx + 1}>{name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="input-group">
                                    <label>Year</label>
                                    <select
                                        className="progress-filter-select"
                                        value={progressYear}
                                        onChange={e => setProgressYear(Number(e.target.value))}
                                    >
                                        {availableYears.map(yr => (
                                            <option key={yr} value={yr}>{yr}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={() => setIsProgressFilterModalOpen(false)}>Cancel</button>
                                <button
                                    className="btn-primary"
                                    onClick={() => {
                                        setReportMonth(progressMonth);
                                        setReportYear(progressYear);
                                        setReportReady(true);
                                        setViewMode('progress');
                                        setIsProgressFilterModalOpen(false);
                                    }}
                                >
                                    View Report
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* WhatsApp Confirmation Modal */}
            {isWhatsAppModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up progress-filter-modal">
                        <div className="modal-header">
                            <h2>Share via WhatsApp</h2>
                            <button onClick={() => setIsWhatsAppModalOpen(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ marginBottom: '1.5rem', fontSize: '0.95rem', color: '#94a3b8', lineHeight: '1.5' }}>
                                Send progress report PDF for <strong>{student.name}</strong> directly to WhatsApp.
                            </p>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>WhatsApp Number</label>
                                <input
                                    type="tel"
                                    placeholder="e.g. 9876543210 (10 digits)"
                                    className="progress-filter-input"
                                    value={whatsAppInputPhone}
                                    onChange={e => setWhatsAppInputPhone(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => setIsWhatsAppModalOpen(false)}>Cancel</button>
                            <button
                                className="btn-primary"
                                onClick={() => {
                                    const cleanedPhone = whatsAppInputPhone.replace(/\D/g, '');
                                    if (cleanedPhone.length < 10 || cleanedPhone.length > 15) {
                                        alert("Please enter a valid WhatsApp number (at least 10 digits).");
                                        return;
                                    }
                                    setIsWhatsAppModalOpen(false);
                                    handleDirectSharePDF(cleanedPhone);
                                }}
                            >
                                Send Report
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="history-main-content">
                {viewMode === 'progress' && reportReady ? (
                    <div className="progress-view-container" ref={progressRef}>
                        {/* PDF Header */}
                        <div className="pdf-header">
                            <div className="pdf-logo">
                                <img src="/logo.jpg" alt="KTC Logo" className="pdf-logo-img" />
                            </div>
                            <div className="pdf-title">
                                <h1>KAMAKSHI TUITION CENTRE</h1>
                                <p>Student Progress Report</p>
                            </div>
                        </div>

                        {/* Student Details Header */}
                        <div className="progress-card glass student-details-card">
                            <div className="progress-card-header">
                                <FileText size={20} className="icon-blue" />
                                <h3>Student Progress Report</h3>
                            </div>
                            <div className="student-details-grid">
                                {/* Row 1: Name + Class */}
                                <div className="detail-row">
                                    <div className="detail-cell">
                                        <span className="detail-label">Student Name</span>
                                        <span className="detail-value">{student.name}</span>
                                    </div>
                                    <div className="detail-cell">
                                        <span className="detail-label">Class</span>
                                        <span className="detail-value">{currentClass?.name}</span>
                                    </div>
                                </div>
                                {/* Row 2: Month + Year */}
                                <div className="detail-row">
                                    {reportMonth !== 'all' && (
                                        <div className="detail-cell">
                                            <span className="detail-label">Month</span>
                                            <span className="detail-value">
                                                {new Date(reportYear, Number(reportMonth) - 1).toLocaleString('default', { month: 'long' })}
                                            </span>
                                        </div>
                                    )}
                                    <div className="detail-cell">
                                        <span className="detail-label">Year</span>
                                        <span className="detail-value">{reportYear}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Subject Performance Summary - All subjects with tests */}
                        {(() => {
                            const classSubjects = subjects.filter(s => s.classId === student.classId);
                            const monthStart = reportMonth !== 'all' ? new Date(reportYear, Number(reportMonth) - 1, 1) : new Date(reportYear, 0, 1);
                            const monthEnd = reportMonth !== 'all' ? new Date(reportYear, Number(reportMonth), 0) : new Date(reportYear, 11, 31);

                            const subjectPerformance = [];
                            classSubjects.forEach(subject => {
                                const subjectMarks = marks.filter(m => {
                                    const d = new Date(m.date);
                                    return m.subjectId === subject.id && d >= monthStart && d <= monthEnd;
                                });

                                let testCount = 0;
                                let totalObtained = 0;
                                let totalMax = 0;

                                subjectMarks.forEach(m => {
                                    const rec = m.records.find(r => r.studentId === studentId);
                                    if (rec && rec.marks !== 'NA') {
                                        testCount++;
                                        const obtained = rec.marks === 'AB' ? 0 : (parseFloat(rec.marks) || 0);
                                        const total = parseFloat(rec.totalMarks) || 100;
                                        totalObtained += obtained;
                                        totalMax += total;
                                    }
                                });

                                const avgPercentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;

                                // Only include subjects that have test data
                                if (testCount > 0) {
                                    subjectPerformance.push({
                                        name: subject.name,
                                        testCount,
                                        avgPercentage: avgPercentage.toFixed(1)
                                    });
                                }
                            });

                            // Sort by subject name
                            subjectPerformance.sort((a, b) => a.name.localeCompare(b.name));

                            if (subjectPerformance.length === 0) return null;

                            return (
                                <div className="progress-card glass">
                                    <div className="progress-card-header">
                                        <Award size={20} className="icon-purple" />
                                        <h3>Subject Performance</h3>
                                    </div>
                                    <div className="subject-performance-grid">
                                        {subjectPerformance.map(sp => (
                                            <div key={sp.name} className="subject-performance-item">
                                                <span className="sp-label">{sp.name}</span>
                                                <div className="sp-stats">
                                                    <span className="sp-tests">{sp.testCount} tests</span>
                                                    <span className={`sp-percentage ${sp.avgPercentage >= 75 ? 'pct-high' : sp.avgPercentage >= 40 ? 'pct-mid' : 'pct-low'}`}>
                                                        {sp.avgPercentage}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* ── SPECIFIC MONTH REPORT ── */}
                        {reportMonth !== 'all' && (() => {
                            const classSubjects = subjects.filter(s => s.classId === student.classId);
                            const monthStart = new Date(reportYear, Number(reportMonth) - 1, 1);
                            const monthEnd = new Date(reportYear, Number(reportMonth), 0);

                            // Attendance for this month — split by session
                            const monthAttRecords = allStudentRecords.filter(r => {
                                const d = new Date(r.date);
                                return d.getMonth() + 1 === Number(reportMonth) && d.getFullYear() === reportYear;
                            });
                            const attTotal = monthAttRecords.length;
                            const attPresent = monthAttRecords.filter(r => r.status === 'present').length;
                            const attAbsent = monthAttRecords.filter(r => r.status === 'absent').length;
                            const attPct = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 0;

                            // Per-session attendance
                            const getSessionAtt = (sessionName) => {
                                const sessRecs = attendance
                                    .filter(a => a.classId === student.classId && a.session === sessionName)
                                    .filter(a => { const d = new Date(a.date); return d.getMonth()+1 === Number(reportMonth) && d.getFullYear() === reportYear; });
                                const total = sessRecs.length;
                                const present = sessRecs.filter(a => a.records.find(r => r.studentId === studentId && r.status === 'present')).length;
                                const pct = total > 0 ? Math.round((present / total) * 100) : null;
                                return { total, present, pct };
                            };
                            const morningAtt = getSessionAtt('Morning');
                            const eveningAtt = getSessionAtt('Evening');

                            const rows = [];
                            classSubjects.forEach(subject => {
                                const subjectMarks = marks.filter(m => {
                                    const d = new Date(m.date);
                                    return m.subjectId === subject.id && d >= monthStart && d <= monthEnd;
                                });
                                subjectMarks.forEach(m => {
                                    const rec = m.records.find(r => r.studentId === studentId);
                                    if (rec) {
                                        const obtained = (rec.marks === 'AB' || rec.marks === 'NA') ? null : parseFloat(rec.marks);
                                        const total = parseFloat(rec.totalMarks) || 100;
                                        const pct = obtained !== null ? ((obtained / total) * 100) : null;
                                        rows.push({
                                            date: m.date,
                                            subject: subject.name,
                                            chapter: rec.chapter || '-',
                                            testNo: rec.testNo || '-',
                                            obtained,
                                            total,
                                            pct,
                                            isAbsent: rec.marks === 'AB',
                                            isNotAttended: rec.marks === 'NA'
                                        });
                                    }
                                });
                            });
                            rows.sort((a, b) => new Date(b.date) - new Date(a.date));

                            const monthLabel = new Date(reportYear, Number(reportMonth) - 1).toLocaleString('default', { month: 'long' });

                            return (
                                <>
                                {/* Attendance Card */}
                                {attTotal > 0 && (
                                    <div className="progress-card glass">
                                        <div className="progress-card-header">
                                            <TrendingUp size={20} className="icon-blue" />
                                            <h3>Attendance — {monthLabel} {reportYear}</h3>
                                        </div>
                                        <div className="pr-att-session-table">
                                            <div className="pr-att-session-head">
                                                <span>Session</span>
                                                <span>Total</span>
                                                <span>Present</span>
                                                <span>%</span>
                                            </div>
                                            {morningAtt.total > 0 && (
                                                <div className="pr-att-session-row">
                                                    <span className="pr-sess-name morning-tag">Morning</span>
                                                    <span>{morningAtt.total}</span>
                                                    <span className="pct-high">{morningAtt.present}</span>
                                                    <span className={morningAtt.pct >= 75 ? 'pct-high' : morningAtt.pct >= 40 ? 'pct-mid' : 'pct-low'}>{morningAtt.pct}%</span>
                                                </div>
                                            )}
                                            {eveningAtt.total > 0 && (
                                                <div className="pr-att-session-row">
                                                    <span className="pr-sess-name evening-tag">Evening</span>
                                                    <span>{eveningAtt.total}</span>
                                                    <span className="pct-high">{eveningAtt.present}</span>
                                                    <span className={eveningAtt.pct >= 75 ? 'pct-high' : eveningAtt.pct >= 40 ? 'pct-mid' : 'pct-low'}>{eveningAtt.pct}%</span>
                                                </div>
                                            )}
                                            <div className="pr-att-session-row total-row">
                                                <span className="pr-sess-name">Overall</span>
                                                <span>{attTotal}</span>
                                                <span className="pct-high">{attPresent}</span>
                                                <span className={attPct >= 75 ? 'pct-high' : attPct >= 40 ? 'pct-mid' : 'pct-low'}>{attPct}%</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Marks Card */}
                                <div className="progress-card glass">
                                    <div className="progress-card-header">
                                        <BookOpen size={20} className="icon-green" />
                                        <h3>Marks — {monthLabel} {reportYear}</h3>
                                    </div>
                                    {rows.length > 0 ? (
                                        <div className="pr-marks-table">
                                            <div className="pr-marks-thead">
                                                <span>DATE</span>
                                                <span>SUBJECT</span>
                                                <span>CHAPTER</span>
                                                <span>TEST NO</span>
                                                <span>MARKS</span>
                                            </div>
                                            {rows.map((row, idx) => {
                                                const markClass = row.isAbsent ? 'mk-absent' : row.isNotAttended ? 'mk-not-attended' : row.pct >= 75 ? 'mk-high' : row.pct >= 40 ? 'mk-mid' : 'mk-low';
                                                return (
                                                    <div key={idx} className="pr-marks-row">
                                                        <span className="mk-date">{new Date(row.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                                        <span className="mk-subject">{row.subject}</span>
                                                        <span className="mk-chapter">{row.chapter}</span>
                                                        <span className="mk-chapter">{row.testNo}</span>
                                                        <span className={`mk-marks ${markClass}`}>
                                                            {row.isAbsent ? 'Absent' : row.isNotAttended ? 'Not Attended' : `${row.obtained}/${row.total}`}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="no-tests">No marks recorded for this month.</div>
                                    )}
                                </div>
                                </>
                            );
                        })()}

                        {/* ── ALL MONTHS REPORT ── */}
                        {reportMonth === 'all' && (() => {
                            const classSubjects = subjects.filter(s => s.classId === student.classId);
                            const yearStart = new Date(reportYear, 0, 1);
                            const yearEnd = new Date(reportYear, 11, 31);

                            const allRows = [];
                            classSubjects.forEach(subject => {
                                const subjectMarks = marks.filter(m => {
                                    const d = new Date(m.date);
                                    return m.subjectId === subject.id && d >= yearStart && d <= yearEnd;
                                });
                                subjectMarks.forEach(m => {
                                    const rec = m.records.find(r => r.studentId === studentId);
                                    if (rec) {
                                        const obtained = (rec.marks === 'AB' || rec.marks === 'NA') ? null : parseFloat(rec.marks);
                                        const total = parseFloat(rec.totalMarks) || 100;
                                        const pct = obtained !== null ? ((obtained / total) * 100) : null;
                                        const d = new Date(m.date);
                                        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                                        allRows.push({
                                            date: m.date, monthKey,
                                            subject: subject.name,
                                            chapter: rec.chapter || '-',
                                            testNo: rec.testNo || '-',
                                            obtained, total, pct,
                                            isAbsent: rec.marks === 'AB',
                                            isNotAttended: rec.marks === 'NA'
                                        });
                                    }
                                });
                            });
                            allRows.sort((a, b) => new Date(b.date) - new Date(a.date));

                            const monthGroups = {};
                            allRows.forEach(r => {
                                if (!monthGroups[r.monthKey]) monthGroups[r.monthKey] = [];
                                monthGroups[r.monthKey].push(r);
                            });
                            const sortedMonthKeys = Object.keys(monthGroups).sort((a, b) => b.localeCompare(a));
                            const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];

                            // Attendance helper
                            const getMonthAtt = (mo, yr) => {
                                const recs = allStudentRecords.filter(r => {
                                    const d = new Date(r.date);
                                    return d.getMonth() + 1 === mo && d.getFullYear() === yr;
                                });
                                const total = recs.length;
                                const present = recs.filter(r => r.status === 'present').length;
                                const absent = recs.filter(r => r.status === 'absent').length;
                                const pct = total > 0 ? Math.round((present / total) * 100) : null;
                                return { total, present, absent, pct };
                            };

                            // Overall attendance for the year
                            const yearAttRecs = allStudentRecords.filter(r => {
                                const d = new Date(r.date);
                                return d.getFullYear() === reportYear;
                            });
                            const yrTotal = yearAttRecs.length;
                            const yrPresent = yearAttRecs.filter(r => r.status === 'present').length;
                            const yrAbsent = yearAttRecs.filter(r => r.status === 'absent').length;
                            const yrPct = yrTotal > 0 ? Math.round((yrPresent / yrTotal) * 100) : null;

                            return (
                                <>
                                    {/* Overall Attendance Card */}
                                    {yrTotal > 0 && (
                                        <div className="progress-card glass">
                                            <div className="progress-card-header">
                                                <TrendingUp size={20} className="icon-blue" />
                                                <h3>Overall Attendance — {reportYear}</h3>
                                            </div>
                                            {(() => {
                                                const getYrSessionAtt = (sessionName) => {
                                                    const sessRecs = attendance
                                                        .filter(a => a.classId === student.classId && a.session === sessionName)
                                                        .filter(a => new Date(a.date).getFullYear() === reportYear);
                                                    const total = sessRecs.length;
                                                    const present = sessRecs.filter(a => a.records.find(r => r.studentId === studentId && r.status === 'present')).length;
                                                    const pct = total > 0 ? Math.round((present / total) * 100) : null;
                                                    return { total, present, pct };
                                                };
                                                const mAtt = getYrSessionAtt('Morning');
                                                const eAtt = getYrSessionAtt('Evening');
                                                return (
                                                    <div className="pr-att-session-table">
                                                        <div className="pr-att-session-head">
                                                            <span>Session</span>
                                                            <span>Total</span>
                                                            <span>Present</span>
                                                            <span>%</span>
                                                        </div>
                                                        {mAtt.total > 0 && (
                                                            <div className="pr-att-session-row">
                                                                <span className="pr-sess-name morning-tag">Morning</span>
                                                                <span>{mAtt.total}</span>
                                                                <span className="pct-high">{mAtt.present}</span>
                                                                <span className={mAtt.pct >= 75 ? 'pct-high' : mAtt.pct >= 40 ? 'pct-mid' : 'pct-low'}>{mAtt.pct}%</span>
                                                            </div>
                                                        )}
                                                        {eAtt.total > 0 && (
                                                            <div className="pr-att-session-row">
                                                                <span className="pr-sess-name evening-tag">Evening</span>
                                                                <span>{eAtt.total}</span>
                                                                <span className="pct-high">{eAtt.present}</span>
                                                                <span className={eAtt.pct >= 75 ? 'pct-high' : eAtt.pct >= 40 ? 'pct-mid' : 'pct-low'}>{eAtt.pct}%</span>
                                                            </div>
                                                        )}
                                                        <div className="pr-att-session-row total-row">
                                                            <span className="pr-sess-name">Overall</span>
                                                            <span>{yrTotal}</span>
                                                            <span className="pct-high">{yrPresent}</span>
                                                            <span className={yrPct >= 75 ? 'pct-high' : yrPct >= 40 ? 'pct-mid' : 'pct-low'}>{yrPct}%</span>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    )}

                                    {/* Per-month marks with attendance header */}
                                    {sortedMonthKeys.length > 0 ? (
                                        <div className="progress-card glass">
                                            <div className="progress-card-header">
                                                <CalendarIcon size={20} className="icon-blue" />
                                                <h3>All Marks — {reportYear}</h3>
                                            </div>
                                            <div className="pr-marks-table">
                                                <div className="pr-marks-thead">
                                                    <span>DATE</span>
                                                    <span>SUBJECT</span>
                                                    <span>CHAPTER</span>
                                                    <span>TEST NO</span>
                                                    <span>MARKS</span>
                                                </div>
                                                {sortedMonthKeys.map(key => {
                                                    const [yr, mo] = key.split('-').map(Number);
                                                    const groupRows = monthGroups[key];
                                                    return (
                                                        <React.Fragment key={key}>
                                                            {/* Month header row */}
                                                            <div className="pr-month-separator">
                                                                <span className="pr-month-name">{monthNames[mo - 1]} {yr}</span>
                                                            </div>
                                                            {/* Marks rows */}
                                                            {groupRows.map((row, idx) => {
                                                                const markClass = row.isAbsent ? 'mk-absent' : row.isNotAttended ? 'mk-not-attended' : row.pct >= 75 ? 'mk-high' : row.pct >= 40 ? 'mk-mid' : 'mk-low';
                                                                return (
                                                                    <div key={idx} className="pr-marks-row">
                                                                        <span className="mk-date">{new Date(row.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                                                        <span className="mk-subject">{row.subject}</span>
                                                                        <span className="mk-chapter">{row.chapter}</span>
                                                                        <span className="mk-chapter">{row.testNo}</span>
                                                                        <span className={`mk-marks ${markClass}`}>
                                                                            {row.isAbsent ? 'Absent' : row.isNotAttended ? 'Not Attended' : `${row.obtained}/${row.total}`}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="progress-card glass">
                                            <div className="no-tests">No marks recorded for {reportYear}.</div>
                                        </div>
                                    )}
                                </>
                            );
                        })()}

                        {/* Export PDF Button */}
                        <div className="pdf-actions">
                            <button className="export-pdf-btn glass" onClick={handleExportPDF}>
                                <Download size={20} />
                                <span>Export as PDF</span>
                            </button>
                            <button
                                className="share-pdf-btn glass"
                                onClick={handleShareClick}
                                disabled={isGeneratingPDF}
                                style={isGeneratingPDF ? { opacity: 0.7, cursor: 'not-allowed' } : {}}
                            >
                                {isGeneratingPDF ? (
                                    <>
                                        <Loader2 size={20} className="loading-spinner" />
                                        <span>Generating...</span>
                                    </>
                                ) : (
                                    <>
                                        <Share2 size={20} />
                                        <span>Share as PDF</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                {/* Fee Status Card */}
                <div className="fee-status-summary-card glass">
                    <div className="summary-header">
                        <div className="title-group">
                            <IndianRupee size={20} className="text-primary" />
                            <h3>Fees Summary</h3>
                        </div>
                    </div>
                    {(() => {
                        const currentMonthStr = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
                        const feeRecord = fees.find(f => f.studentId === student.id && f.month === currentMonthStr);

                        return (
                            <div className="fee-summary-content">
                                <div className="current-status-row">
                                    <div className="status-label-group">
                                        <span className="month-label">{currentMonthStr}</span>
                                        <span className={`status-pill ${feeRecord?.status.toLowerCase() || 'unpaid'}`}>
                                            {feeRecord?.status || 'Unpaid'}
                                        </span>
                                    </div>
                                    <div className="amount-info-group">
                                        <span className="amt-val">₹{feeRecord?.amount || 0} Paid</span>
                                        {feeRecord?.balance > 0 && <span className="bal-val">Pending: ₹{feeRecord.balance}</span>}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>
                <div className={`attendance-summary-card glass ${attendancePercentage < 75 && totalSessions > 0 ? 'warning-border' : ''}`}>
                    <div className="summary-header">
                        <div className="title-group">
                            <TrendingUp size={20} className="primary-color" />
                            <h3>Attendance Summary</h3>
                        </div>
                        <div className="toggle-group glass">
                            <button
                                className={summaryType === 'overall' ? 'active' : ''}
                                onClick={() => setSummaryType('overall')}
                            >Overall</button>
                            <button
                                className={summaryType === 'monthly' ? 'active' : ''}
                                onClick={() => setSummaryType('monthly')}
                            >Monthly</button>
                        </div>
                    </div>

                    <div className="summary-stats">
                        <div className="stat-circle-container">
                            <div className={`percentage-circle ${attendancePercentage < 75 && totalSessions > 0 ? 'danger' : ''}`}>
                                <span className="pct-val">{attendancePercentage}%</span>
                                <span className="pct-label">Score</span>
                            </div>
                        </div>
                        <div className="stat-details-grid">
                            <div className="detail-item">
                                <span className="val">{totalSessions}</span>
                                <span className="lbl">Total</span>
                            </div>
                            <div className="detail-item">
                                <span className="val success">{sessionsPresent}</span>
                                <span className="lbl text-success">Present</span>
                            </div>
                            <div className="detail-item">
                                <span className="val danger">{sessionsAbsent}</span>
                                <span className="lbl text-danger">Absent</span>
                            </div>
                        </div>
                    </div>

                    {attendancePercentage < 75 && totalSessions > 0 && (
                        <div className="low-attendance-alert">
                            <AlertCircle size={16} />
                            <span>Warning: Attendance is below 75% target</span>
                        </div>
                    )}
                </div>

                <div className="calendar-section glass">
                    <div className="calendar-header">
                        <button onClick={prevMonth} className="nav-btn"><ChevronLeft size={20} /></button>
                        <h2>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                        <button onClick={nextMonth} className="nav-btn"><ChevronRight size={20} /></button>
                    </div>

                    <div className="calendar-grid student-grid">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="weekday">{day}</div>
                        ))}
                        {calendarDays.map((day, idx) => {
                            if (day === null) return <div key={`empty-${idx}`} className="calendar-day empty"></div>;
                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const { status, hasMorning, hasEvening } = getStudentDayData(dateStr);
                            const isSelected = selectedDate === dateStr;

                            return (
                                <div
                                    key={day}
                                    className={`calendar-day stud-day ${status} ${isSelected ? 'selected' : ''}`}
                                    onClick={() => handleDateClick(day)}
                                >
                                    <span className="day-num">{day}</span>
                                    <div className="day-indicators">
                                        {hasMorning && <span className="min-lbl">M</span>}
                                        {hasEvening && <span className="min-lbl">E</span>}
                                    </div>
                                    <div className={`status-dot ${status}`}></div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="calendar-legend-small">
                        <div className="leg-item"><div className="dot present_all"></div> Present</div>
                        <div className="leg-item"><div className="dot partial"></div> Partial</div>
                        <div className="dot absent_all"></div> Absent
                    </div>

                    {selectedDate && (
                        <div className="selected-date-details animate-slide-up">
                            <div className="date-details-header">
                                <CalendarIcon size={18} />
                                <h4>Details: {new Date(selectedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</h4>
                            </div>
                            <div className="sessions-details-grid">
                                {['Morning', 'Evening'].map(sessionName => {
                                    const data = getStudentDayData(selectedDate);
                                    const status = sessionName === 'Morning' ? data.morningStatus : data.eveningStatus;

                                    return (
                                        <div key={sessionName} className={`session-info-box glass ${status}`}>
                                            <div className="box-top">
                                                <Clock size={16} />
                                                <span>{sessionName}</span>
                                            </div>
                                            <div className="box-status">
                                                {status === 'present' && <span className="status-tag present">Present</span>}
                                                {status === 'absent' && <span className="status-tag absent">Absent</span>}
                                                {status === 'not_conducted' && <span className="status-tag none">Not Conducted</span>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Fees History List */}
                <div className="fees-history-section glass">
                    <div className="section-header">
                        <IndianRupee size={18} className="text-primary" />
                        <h3>Full Payment History</h3>
                    </div>

                    <div className="fees-list">
                        {fees
                            .filter(f => f.studentId === student.id)
                            .sort((a, b) => {
                                const parseMonth = (m) => {
                                    const [name, year] = m.split(' ');
                                    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                                    return parseInt(year) * 12 + months.indexOf(name);
                                };
                                return parseMonth(b.month) - parseMonth(a.month);
                            })
                            .map(record => (
                                <div key={record.id} className="fee-history-item glass">
                                    <div className="item-left">
                                        <span className="month-name">{record.month}</span>
                                        <span className="payment-date">{record.paymentDate ? `Paid on ${new Date(record.paymentDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'No date recorded'}</span>
                                    </div>
                                    <div className="item-right">
                                        <div className="item-main">
                                            <div className="amt-badge">₹{record.amount}</div>
                                            <span className={`status-txt ${record.status.toLowerCase()}`}>{record.status}</span>
                                        </div>
                                        {record.balance > 0 && <span className="pending-txt">Balance: ₹{record.balance}</span>}
                                    </div>
                                </div>
                            ))
                        }
                        {fees.filter(f => f.studentId === student.id).length === 0 && (
                            <div className="empty-history">No fee records found for this student</div>
                        )}
                    </div>
                </div>

                {/* Marks Report Section */}
                {(() => {
                    const classSubjects = subjects.filter(s => s.classId === student.classId);

                    // Collect all marks for this student across all subjects
                    const allStudentMarksData = classSubjects.map(subject => {
                        const subjectRecords = marks
                            .filter(m => m.subjectId === subject.id)
                            .map(m => {
                                const studentRecord = m.records.find(r => r.studentId === studentId);
                                return studentRecord ? {
                                    date: m.date,
                                    marks: studentRecord.marks,
                                    totalMarks: studentRecord.totalMarks || '100',
                                    chapter: studentRecord.chapter || '',
                                    testNo: studentRecord.testNo || ''
                                } : null;
                            })
                            .filter(Boolean)
                            .sort((a, b) => new Date(b.date) - new Date(a.date));
                        return { subject, records: subjectRecords };
                    }).filter(s => s.records.length > 0);

                    const studentMarksData = selectedSubjectId === 'all'
                        ? allStudentMarksData
                        : allStudentMarksData.filter(s => s.subject.id === selectedSubjectId);

                    const getMarksColorClass = (m, total) => {
                        if (m === 'AB') return 'marks-low';
                        if (m === 'NA') return 'marks-neutral';
                        const pct = (Number(m) / Number(total)) * 100;
                        if (pct >= 75) return 'marks-high';
                        if (pct >= 40) return 'marks-medium';
                        return 'marks-low';
                    };

                    const toggleMarkSelection = (id) => {
                        setSelectedMarks(prev =>
                            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
                        );
                    };

                    const toggleSubjectAll = (subject, records) => {
                        const allIds = records.map(r => `${subject.id}-${r.date}`);
                        const allSelected = allIds.every(id => selectedMarks.includes(id));

                        if (allSelected) {
                            setSelectedMarks(prev => prev.filter(id => !allIds.includes(id)));
                        } else {
                            setSelectedMarks(prev => [...new Set([...prev, ...allIds])]);
                        }
                    };

                    const getFormattedMarksText = () => {
                        const hasSelection = selectedMarks.length > 0;
                        let text = `Student: ${student.name}\n`;
                        text += `Class: ${currentClass?.name || 'N/A'}\n\n`;

                        if (allStudentMarksData.length === 0) {
                            return text + 'No marks recorded yet.';
                        }

                        let contentAdded = false;
                        allStudentMarksData.forEach(({ subject, records }) => {
                            const subjectSelectedRecords = hasSelection
                                ? records.filter(r => selectedMarks.includes(`${subject.id}-${r.date}`))
                                : (selectedSubjectId === 'all' || selectedSubjectId === subject.id ? records : []);

                            if (subjectSelectedRecords.length > 0) {
                                text += `${subject.name}\n`;
                                subjectSelectedRecords.forEach(r => {
                                    const dateStr = new Date(r.date).toLocaleDateString('en-GB');
                                    text += `   ${dateStr}: ${r.marks === 'AB' ? 'Absent' : r.marks === 'NA' ? 'Not Attended' : `${r.marks}/${r.totalMarks}`}\n`;
                                });
                                text += '\n';
                                contentAdded = true;
                            }
                        });

                        if (!contentAdded && hasSelection) {
                            return "No selected marks found.";
                        }
                        return text;
                    };

                    const copyMarksReport = () => {
                        const text = getFormattedMarksText();
                        navigator.clipboard.writeText(text);
                        setShowCopyToast(true);
                        setTimeout(() => setShowCopyToast(false), 2000);
                    };

                    const shareViaWhatsApp = () => {
                        const text = getFormattedMarksText();
                        const phone = student.phone ? student.phone.replace(/\D/g, '') : '';
                        const url = `https://wa.me/${phone ? '91' + phone : ''}?text=${encodeURIComponent(text)}`;
                        window.open(url, '_blank');
                    };

                    return (
                        <div className="marks-report-section glass">
                            <div className="section-header marks-report-header">
                                <div className="title-left">
                                    <BookOpen size={18} className="text-accent" />
                                    <h3>Marks Report</h3>
                                </div>
                                <div className="header-actions-row">
                                    <select
                                        className="subject-select-dropdown glass"
                                        value={selectedSubjectId}
                                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                                    >
                                        <option value="all">All Subjects</option>
                                        {allStudentMarksData.map(s => (
                                            <option key={s.subject.id} value={s.subject.id}>{s.subject.name}</option>
                                        ))}
                                    </select>
                                    <button className={`copy-marks-btn ${selectedMarks.length > 0 ? 'highlight' : ''}`} onClick={copyMarksReport} title="Copy marks report">
                                        <Clipboard size={16} />
                                    </button>
                                    <button className="whatsapp-share-btn" onClick={shareViaWhatsApp} title="Share via WhatsApp">
                                        <Share2 size={16} />
                                    </button>
                                </div>
                            </div>

                            {studentMarksData.length > 0 ? (
                                <div className="marks-subjects-list">
                                    {studentMarksData.map(({ subject, records }) => (
                                        <div key={subject.id} className="marks-subject-block">
                                            <div className="subject-label" onClick={() => toggleSubjectAll(subject, records)}>
                                                <div className="label-left">
                                                    <input
                                                        type="checkbox"
                                                        className="mark-checkbox subject-check"
                                                        checked={records.every(r => selectedMarks.includes(`${subject.id}-${r.date}`))}
                                                        onChange={() => { }} // Handled by div click
                                                    />
                                                    <Award size={14} />
                                                    <span>{subject.name}</span>
                                                </div>
                                            </div>
                                            <div className="marks-records-list">
                                                {records.map((r, idx) => {
                                                    const recordId = `${subject.id}-${r.date}`;
                                                    const isSelected = selectedMarks.includes(recordId);
                                                    return (
                                                        <div
                                                            key={`${subject.id}-${r.date}-${idx}`}
                                                            className={`marks-record-row ${isSelected ? 'selected' : ''}`}
                                                            onClick={() => toggleMarkSelection(recordId)}
                                                        >
                                                            <div className="record-row-left">
                                                                <input
                                                                    type="checkbox"
                                                                    className="mark-checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => { }} // Handled by row click
                                                                />
                                                                <span className="record-date">
                                                                    {new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                                </span>
                                                                {r.chapter && <span className="record-meta-tag">Ch.{r.chapter}</span>}
                                                                {r.testNo && <span className="record-meta-tag test-no">T.{r.testNo}</span>}
                                                            </div>
                                                            <span className={`record-marks ${getMarksColorClass(r.marks, r.totalMarks)}`}>
                                                                {r.marks === 'AB' ? 'Absent' : r.marks === 'NA' ? 'Not Attended' : `${r.marks} / ${r.totalMarks}`}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-history">No marks recorded for this student yet</div>
                            )}
                        </div>
                    );
                })()}
                    </>
                )}
            </div>


        </div>
    );
};

export default StudentHistory;
