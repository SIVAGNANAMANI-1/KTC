import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import {
    ArrowLeft, Plus, X, Trash2, BookOpen, Save,
    Clipboard, Share2, ChevronRight, Calendar, Award, Edit2
} from 'lucide-react';
import './SubjectMarks.css';

const SubjectMarks = () => {
    const { classId } = useParams();
    const navigate = useNavigate();
    const {
        classes, students, subjects, marks,
        addSubject, removeSubject, saveMarks, deleteMarksRecord
    } = useData();

    const currentClass = classes.find(c => c.id === classId);
    const classStudents = students
        .filter(s => s.classId === classId && s.status !== 'past')
        .sort((a, b) => a.name.localeCompare(b.name));
    const classSubjects = subjects.filter(s => s.classId === classId);

    // View states: 'subjects' | 'marks' | 'summary' | 'history'
    const [view, setView] = useState('subjects');
    const [selectedSubject, setSelectedSubject] = useState(null);

    // Add subject modal
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newSubjectName, setNewSubjectName] = useState('');

    // Delete subject modal
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [subjectToDelete, setSubjectToDelete] = useState(null);

    // Delete marks modal
    const [isDeleteMarksModalOpen, setIsDeleteMarksModalOpen] = useState(false);
    const [marksToDelete, setMarksToDelete] = useState(null);

    // Marks entry
    const [marksDate, setMarksDate] = useState(new Date().toISOString().split('T')[0]);
    const [totalMarks, setTotalMarks] = useState('100');
    const [chapterNumber, setChapterNumber] = useState('');
    const [testNumber, setTestNumber] = useState('');
    const [marksRecords, setMarksRecords] = useState({});

    // Summary
    const [showSummary, setShowSummary] = useState(false);
    const [savedRecords, setSavedRecords] = useState([]);
    const [savedDate, setSavedDate] = useState('');
    const [savedTotalMarks, setSavedTotalMarks] = useState('100');

    // Toast
    const [showToast, setShowToast] = useState(false);
    const [toastMsg, setToastMsg] = useState('');
    const [toastType, setToastType] = useState('success');

    if (!currentClass) return <div>Class not found</div>;

    // ─── Subject List Handlers ───
    const handleAddSubject = () => {
        if (newSubjectName.trim()) {
            addSubject(classId, newSubjectName.trim());
            setNewSubjectName('');
            setIsAddModalOpen(false);
        }
    };

    const handleDeleteSubject = () => {
        if (subjectToDelete) {
            removeSubject(subjectToDelete.id);
            setSubjectToDelete(null);
            setIsDeleteModalOpen(false);
        }
    };

    const openSubjectMarks = (subject) => {
        setSelectedSubject(subject);
        setMarksDate(new Date().toISOString().split('T')[0]);
        setTotalMarks('100');
        setChapterNumber('');
        setTestNumber('');
        // Initialize marks records
        const initial = {};
        classStudents.forEach(s => { initial[s.id] = ''; });
        setMarksRecords(initial);
        setShowSummary(false);
        setView('marks');
    };

    const openSubjectHistory = (subject) => {
        setSelectedSubject(subject);
        setView('history');
    };

    // ─── Marks Entry Handlers ───
    const handleMarksChange = (studentId, value) => {
        if (value === '') {
            setMarksRecords(prev => ({ ...prev, [studentId]: '' }));
            return;
        }

        // Restriction 1: Max 2 decimal points
        if (value.includes('.')) {
            const decimals = value.split('.')[1];
            if (decimals && decimals.length > 2) return;
        }

        const numValue = parseFloat(value);
        const max = parseFloat(totalMarks) || 100;

        // Restriction 2: Cannot exceed total marks
        if (numValue > max) {
            setMarksRecords(prev => ({ ...prev, [studentId]: max.toString() }));
            return;
        }

        setMarksRecords(prev => ({ ...prev, [studentId]: value }));
    };

    const handleStatusChange = (studentId, status) => {
        setMarksRecords(prev => {
            const next = { ...prev };
            if (status === 'absent') {
                next[studentId] = 'AB';
            } else if (status === 'not_attended') {
                next[studentId] = 'NA';
            } else {
                next[studentId] = '';
            }
            return next;
        });
    };

    const handleSaveMarks = () => {
        const max = parseFloat(totalMarks) || 100;
        const recordsArray = [];
        let hasError = false;

        for (const [studentId, m] of Object.entries(marksRecords)) {
            let val = m;
            if (val === '') {
                val = 'NA';
            }

            if (val !== 'AB' && val !== 'NA') {
                const num = parseFloat(val);
                if (num > max) {
                    hasError = true;
                    break;
                }
            }

            recordsArray.push({
                studentId,
                marks: val,
                totalMarks: totalMarks,
                chapter: chapterNumber || '',
                testNo: testNumber || ''
            });
        }

        if (hasError) {
            setToastMsg('Some marks exceed the total marks!');
            setToastType('error');
            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);
            return;
        }

        saveMarks(selectedSubject.id, marksDate, recordsArray);
        setSavedRecords(recordsArray);
        setSavedDate(marksDate);
        setSavedTotalMarks(totalMarks);
        setShowSummary(true);
        setView('summary');
    };

    // Load existing marks for history detail
    const loadMarksForDate = (subject, date) => {
        const record = marks.find(m => m.subjectId === subject.id && m.date === date);
        if (record) {
            setSelectedSubject(subject);
            setSavedRecords(record.records);
            setSavedDate(date);
            setSavedTotalMarks(record.records[0]?.totalMarks || '100');
            setView('summary');
            setShowSummary(true);
        }
    };

    const handleDeleteMarks = () => {
        if (marksToDelete) {
            deleteMarksRecord(marksToDelete.subjectId, marksToDelete.date);
            setIsDeleteMarksModalOpen(false);
            setMarksToDelete(null);
            if (view === 'summary') {
                setView('history');
                setShowSummary(false);
            }
            setToastMsg('Marks deleted successfully');
            setToastType('success');
            setShowToast(true);
            setTimeout(() => setShowToast(false), 2000);
        }
    };

    // Edit marks - load saved data back into entry form
    const editMarksForDate = () => {
        const total = savedTotalMarks || '100';
        setMarksDate(savedDate);
        setTotalMarks(total);
        setChapterNumber(savedRecords[0]?.chapter || '');
        setTestNumber(savedRecords[0]?.testNo || '');
        const initial = {};
        classStudents.forEach(s => { initial[s.id] = ''; });
        // Fill with saved marks
        savedRecords.forEach(r => {
            if (Object.prototype.hasOwnProperty.call(initial, r.studentId)) {
                initial[r.studentId] = r.marks;
            }
        });
        setMarksRecords(initial);
        setShowSummary(false);
        setView('marks');
    };

    // ─── Copy / Share ───
    const getFormattedText = (records, date, total) => {
        const dateStr = new Date(date).toLocaleDateString('en-GB');
        const chapter = records[0]?.chapter || '';
        let text = `Subject: ${selectedSubject.name}\n`;
        text += `Date: ${dateStr}\n`;
        text += `Class: ${currentClass.name}\n`;
        text += `Total Marks: ${total}\n`;
        if (chapter) {
            text += `Chapter: ${chapter}\n`;
        }
        const testNo = records[0]?.testNo || '';
        if (testNo) {
            text += `Test No: ${testNo}\n`;
        }
        text += `\n`;

        const sorted = [...records].sort((a, b) => {
            const studentA = classStudents.find(s => s.id === a.studentId);
            const studentB = classStudents.find(s => s.id === b.studentId);
            return (studentA?.name || '').localeCompare(studentB?.name || '');
        });

        sorted.forEach((r, i) => {
            const student = classStudents.find(s => s.id === r.studentId);
            if (student) {
                text += `${student.name}: ${r.marks === 'AB' ? 'Absent' : r.marks === 'NA' ? 'Not Attended' : `${r.marks}/${total}`}\n`;
            }
        });

        return text;
    };

    const copyToClipboard = () => {
        const text = getFormattedText(savedRecords, savedDate, savedTotalMarks);
        navigator.clipboard.writeText(text);
        setToastMsg('Copied to clipboard!');
        setToastType('success');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
    };

    const getWhatsAppLink = () => {
        const text = getFormattedText(savedRecords, savedDate, savedTotalMarks);
        return `https://wa.me/?text=${encodeURIComponent(text)}`;
    };

    const getMarksClass = (m, total) => {
        if (m === 'AB' || m === 'NA') return 'low';
        const pct = (Number(m) / Number(total)) * 100;
        if (pct >= 75) return 'high';
        if (pct >= 40) return 'medium';
        return 'low';
    };

    // ─── History View ───
    if (view === 'history' && selectedSubject) {
        const subjectMarks = marks
            .filter(m => m.subjectId === selectedSubject.id)
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        return (
            <div className="subject-marks-container animate-slide-up">
                <header className="page-header sticky-header glass">
                    <div className="header-top">
                        <button onClick={() => { setView('subjects'); setSelectedSubject(null); }} className="back-btn">
                            <ArrowLeft size={20} />
                        </button>
                        <div className="header-title">
                            <h1>{selectedSubject.name}</h1>
                            <p>Marks History</p>
                        </div>
                    </div>
                </header>

                {subjectMarks.length > 0 ? (
                    <div className="history-records">
                        {subjectMarks.map(record => {
                            const filled = record.records.filter(r => r.marks !== 'AB').length;
                            return (
                                <div
                                    key={record.id}
                                    className="history-record-card glass"
                                    onClick={() => loadMarksForDate(selectedSubject, record.date)}
                                >
                                    <div className="history-record-info">
                                        <span className="date-label">
                                            {new Date(record.date).toLocaleDateString('en-GB', {
                                                weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
                                            })}
                                        </span>
                                        <span className="record-stats">
                                            {filled} of {record.records.length} students scored
                                        </span>
                                    </div>
                                    <div className="record-actions">
                                        <button
                                            className="record-delete-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setMarksToDelete({ subjectId: selectedSubject.id, date: record.date });
                                                setIsDeleteMarksModalOpen(true);
                                            }}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                        <ChevronRight size={18} color="var(--text-muted)" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="empty-state">
                        <Award size={48} className="empty-icon" />
                        <p>No marks recorded yet for this subject.</p>
                    </div>
                )}

                {/* Confirm Delete Marks Modal */}
                {isDeleteMarksModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content glass animate-slide-up">
                            <div className="modal-header">
                                <h2>Delete Marks Record?</h2>
                                <button onClick={() => { setIsDeleteMarksModalOpen(false); setMarksToDelete(null); }}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                <p>Are you sure you want to delete the marks for <strong>{new Date(marksToDelete?.date).toLocaleDateString('en-GB')}</strong>?</p>
                                <p className="subtext">This action cannot be undone.</p>
                            </div>
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={() => { setIsDeleteMarksModalOpen(false); setMarksToDelete(null); }}>Cancel</button>
                                <button className="btn-danger" onClick={handleDeleteMarks}>Delete Marks</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // ─── Summary View ───
    if (view === 'summary' && showSummary && selectedSubject) {
        return (
            <div className="marks-summary-container animate-slide-up">
                {showToast && (
                    <div className={`copy-toast ${toastType === 'error' ? 'toast-error' : ''}`}>
                        {toastType === 'success' ? '✓ ' : '⚠️ '}{toastMsg}
                    </div>
                )}

                <header className="page-header sticky-header glass">
                    <div className="header-top">
                        <button onClick={() => { setView('subjects'); setSelectedSubject(null); setShowSummary(false); }} className="back-btn">
                            <ArrowLeft size={20} />
                        </button>
                        <div className="header-title">
                            <h1>Marks Summary</h1>
                            <p>Saved successfully</p>
                        </div>
                    </div>
                </header>

                <div className="marks-summary-card glass">
                    <div className="summary-title">
                        <BookOpen size={22} color="var(--accent)" />
                        <h2>{selectedSubject.name}</h2>
                    </div>

                    <div className="summary-meta">
                        <div className="meta-tag">
                            <Calendar size={14} /> {new Date(savedDate).toLocaleDateString('en-GB')}
                        </div>
                        <div className="meta-tag">
                            <Award size={14} /> Total: {savedTotalMarks}
                        </div>
                        {savedRecords[0]?.chapter && (
                            <div className="meta-tag">
                                📖 Chapter: {savedRecords[0].chapter}
                            </div>
                        )}
                        {savedRecords[0]?.testNo && (
                            <div className="meta-tag">
                                🔢 Test No: {savedRecords[0].testNo}
                            </div>
                        )}
                        <div className="meta-tag">
                            🏫 {currentClass.name}
                        </div>
                    </div>

                    <div className="summary-marks-list">
                        {[...savedRecords]
                            .sort((a, b) => {
                                const sA = classStudents.find(s => s.id === a.studentId);
                                const sB = classStudents.find(s => s.id === b.studentId);
                                return (sA?.name || '').localeCompare(sB?.name || '');
                            })
                            .map((r, i) => {
                                const student = classStudents.find(s => s.id === r.studentId);
                                if (!student) return null;
                                return (
                                    <div key={r.studentId} className="summary-marks-item">
                                        <span className="student-name">{i + 1}. {student.name}</span>
                                        <span className={`student-marks ${getMarksClass(r.marks, savedTotalMarks)}`}>
                                            {r.marks === 'AB' ? 'Absent' : r.marks === 'NA' ? 'Not Attended' : `${r.marks}/${savedTotalMarks}`}
                                        </span>
                                    </div>
                                );
                            })}
                    </div>

                    <div className="summary-actions">
                        <button className="btn-copy" onClick={copyToClipboard}>
                            <Clipboard size={18} />
                            Copy
                        </button>
                        <a href={getWhatsAppLink()} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
                            <Share2 size={18} />
                            WhatsApp
                        </a>
                    </div>

                    <div className="summary-actions" style={{ marginTop: '0.75rem', gap: '0.75rem' }}>
                        <button className="btn-edit-marks" style={{ flex: 2 }} onClick={editMarksForDate}>
                            <Edit2 size={18} />
                            Edit Marks
                        </button>
                        <button
                            className="btn-delete-marks"
                            style={{ flex: 1 }}
                            onClick={() => {
                                setMarksToDelete({ subjectId: selectedSubject.id, date: savedDate });
                                setIsDeleteMarksModalOpen(true);
                            }}
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                </div>

                <button className="btn-block-primary" onClick={() => { setView('subjects'); setSelectedSubject(null); setShowSummary(false); }}>
                    Back to Subjects
                </button>

                {/* Confirm Delete Marks Modal */}
                {isDeleteMarksModalOpen && (
                    <div className="modal-overlay">
                        <div className="modal-content glass animate-slide-up">
                            <div className="modal-header">
                                <h2>Delete Marks Record?</h2>
                                <button onClick={() => { setIsDeleteMarksModalOpen(false); setMarksToDelete(null); }}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                <p>Are you sure you want to delete the marks for <strong>{new Date(marksToDelete?.date).toLocaleDateString('en-GB')}</strong>?</p>
                                <p className="subtext">This action cannot be undone.</p>
                            </div>
                            <div className="modal-footer">
                                <button className="btn-secondary" onClick={() => { setIsDeleteMarksModalOpen(false); setMarksToDelete(null); }}>Cancel</button>
                                <button className="btn-danger" onClick={handleDeleteMarks}>Delete Marks</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // ─── Marks Entry View ───
    if (view === 'marks' && selectedSubject) {
        const filledCount = Object.values(marksRecords).filter(v => v !== '').length;

        return (
            <div className="marks-entry-container animate-slide-up">
                <header className="page-header sticky-header glass">
                    <div className="header-top">
                        <button onClick={() => { setView('subjects'); setSelectedSubject(null); }} className="back-btn">
                            <ArrowLeft size={20} />
                        </button>
                        <div className="header-title">
                            <h1>{selectedSubject.name}</h1>
                            <p>{currentClass.name} — Enter Marks</p>
                        </div>
                    </div>
                </header>

                <div className="marks-controls glass">
                    <div className="control-row">
                        <div className="control-group">
                            <label>Date</label>
                            <input
                                type="date"
                                value={marksDate}
                                onChange={e => setMarksDate(e.target.value)}
                            />
                        </div>
                        <div className="control-group">
                            <label>Total Marks</label>
                            <input
                                type="number"
                                className="total-marks-input"
                                value={totalMarks}
                                onChange={e => setTotalMarks(e.target.value)}
                                min="1"
                                placeholder="100"
                            />
                        </div>
                    </div>
                    <div className="control-row">
                        <div className="control-group">
                            <label>Chapter</label>
                            <input
                                type="number"
                                className="chapter-input"
                                value={chapterNumber}
                                onChange={e => setChapterNumber(e.target.value)}
                                min="0"
                                placeholder="—"
                            />
                        </div>
                        <div className="control-group">
                            <label>Test No</label>
                            <input
                                type="number"
                                className="chapter-input"
                                value={testNumber}
                                onChange={e => setTestNumber(e.target.value)}
                                min="1"
                                placeholder="—"
                            />
                        </div>
                    </div>
                </div>

                <div className="marks-list">
                    <div className="marks-header">
                        <span>Student Name</span>
                        <span>Marks Status / Score</span>
                    </div>
                    {classStudents.map(student => {
                        const val = marksRecords[student.id] || '';
                        const status = val === 'AB' ? 'absent' : (val === 'NA' ? 'not_attended' : 'mark');

                        return (
                            <div key={student.id} className={`marks-item glass ${status === 'absent' ? 'student-absent' : status === 'not_attended' ? 'student-not-attended' : ''}`}>
                                <span className="student-name">{student.name}</span>
                                <div className="marks-input-wrapper">
                                    <select
                                        className="marks-status-dropdown"
                                        value={status}
                                        onChange={e => handleStatusChange(student.id, e.target.value)}
                                    >
                                        <option value="mark">Mark</option>
                                        <option value="absent">Absent</option>
                                        <option value="not_attended">Not Attended</option>
                                    </select>

                                    {status === 'mark' ? (
                                        <>
                                            <input
                                                type="number"
                                                value={val}
                                                onChange={e => handleMarksChange(student.id, e.target.value)}
                                                placeholder="—"
                                                min="0"
                                                max={totalMarks}
                                                step="0.01"
                                            />
                                            <span className="marks-total-label">/ {totalMarks}</span>
                                        </>
                                    ) : (
                                        <span className={`status-text-label ${status}`}>
                                            {status === 'absent' ? 'Absent' : 'Not Attended'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {(() => {
                    const markCount = Object.values(marksRecords).filter(v => v !== '' && v !== 'AB' && v !== 'NA').length;
                    const absentCount = Object.values(marksRecords).filter(v => v === 'AB').length;
                    const notAttendedCount = Object.values(marksRecords).filter(v => v === 'NA' || v === '').length;

                    return (
                        <div className="marks-inline-footer glass">
                            <div className="stats">
                                <span className="filled">Marks: {markCount}</span>
                                <span style={{ color: '#ef4444' }}>Absent: {absentCount}</span>
                                <span style={{ color: '#9ca3af' }}>Not Attended: {notAttendedCount}</span>
                            </div>
                            <button className="btn-primary" onClick={handleSaveMarks}>
                                <Save size={18} />
                                Save Marks
                            </button>
                        </div>
                    );
                })()}
            </div>
        );
    }

    // ─── Subjects List View (default) ───
    return (
        <div className="subject-marks-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate(`/class/${classId}`)} className="back-btn">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="header-title">
                        <h1>Subjects</h1>
                        <p>{currentClass.name} — {classSubjects.length} Subjects</p>
                    </div>
                </div>
            </header>

            <div className="subjects-grid">
                {classSubjects.length > 0 ? (
                    classSubjects.map(subject => {
                        const subjectMarksCount = marks.filter(m => m.subjectId === subject.id).length;
                        return (
                            <div key={subject.id} className="subject-card glass">
                                <div className="subject-icon" onClick={() => openSubjectMarks(subject)}>
                                    <BookOpen size={20} />
                                </div>
                                <div className="subject-info" onClick={() => openSubjectMarks(subject)}>
                                    <h3>{subject.name}</h3>
                                    <span>{subjectMarksCount} record{subjectMarksCount !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="subject-actions">
                                    <button
                                        className="action-btn history"
                                        title="View History"
                                        onClick={(e) => { e.stopPropagation(); openSubjectHistory(subject); }}
                                    >
                                        <Calendar size={16} />
                                    </button>
                                    <button
                                        className="action-btn delete"
                                        title="Delete Subject"
                                        onClick={(e) => { e.stopPropagation(); setSubjectToDelete(subject); setIsDeleteModalOpen(true); }}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="empty-state">
                        <BookOpen size={48} className="empty-icon" />
                        <p>No subjects added yet. Tap + to add a subject.</p>
                    </div>
                )}
            </div>

            <button className="add-subject-fab" onClick={() => setIsAddModalOpen(true)} title="Add Subject">
                <Plus size={24} />
            </button>

            {/* Add Subject Modal */}
            {isAddModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Add Subject</h2>
                            <button onClick={() => { setIsAddModalOpen(false); setNewSubjectName(''); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group">
                                <label>Subject Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Mathematics"
                                    value={newSubjectName}
                                    onChange={e => setNewSubjectName(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') handleAddSubject(); }}
                                    autoFocus
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => { setIsAddModalOpen(false); setNewSubjectName(''); }}>Cancel</button>
                            <button className="btn-primary" onClick={handleAddSubject}>Add Subject</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Subject Modal */}
            {isDeleteModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Delete Subject?</h2>
                            <button onClick={() => { setIsDeleteModalOpen(false); setSubjectToDelete(null); }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>Are you sure you want to delete <strong>{subjectToDelete?.name}</strong>? All marks data for this subject will be lost.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={() => { setIsDeleteModalOpen(false); setSubjectToDelete(null); }}>Cancel</button>
                            <button className="btn-danger" onClick={handleDeleteSubject}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SubjectMarks;
