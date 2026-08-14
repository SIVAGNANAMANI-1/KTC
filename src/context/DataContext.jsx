import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

export const DataProvider = ({ children }) => {
  // All state starts empty — populated only from Firestore
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffAttendance, setStaffAttendance] = useState([]);
  const [fees, setFees] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [marks, setMarks] = useState([]);

  // Loading state — true until initial Firestore data is received
  const [isLoading, setIsLoading] = useState(true);

  // Track which collections have received their FIRST snapshot from Firestore
  // Save effects will NOT write until the collection has been initialized from cloud
  const initializedRef = useRef(new Set());

  // Flag to skip write-back when data came FROM the Firestore listener
  const isFromFirestoreRef = useRef(new Set());

  // Firestore Real-time Sync — LISTEN for changes from cloud
  useEffect(() => {
    const unsubscribeList = [];
    const collectionsToSync = [
      { name: 'classes', setter: setClasses },
      { name: 'students', setter: setStudents },
      { name: 'attendance', setter: setAttendance },
      { name: 'staff', setter: setStaff },
      { name: 'staff_attendance', setter: setStaffAttendance },
      { name: 'fees', setter: setFees },
      { name: 'subjects', setter: setSubjects },
      { name: 'marks', setter: setMarks }
    ];

    const totalCollections = collectionsToSync.length;
    let loadedCount = 0;

    collectionsToSync.forEach(({ name, setter }) => {
      const unsub = onSnapshot(doc(db, 'tuition_data', name), (docSnap) => {
        const data = docSnap.exists() ? (docSnap.data().items || []) : [];
        // Mark as coming from Firestore so save effect skips write-back
        isFromFirestoreRef.current.add(name);
        setter(data);
        // Mark this collection as initialized (safe to write to cloud from now on)
        if (!initializedRef.current.has(name)) {
          initializedRef.current.add(name);
          loadedCount++;
          if (loadedCount >= totalCollections) {
            setIsLoading(false);
          }
        }
      }, (error) => {
        console.error(`Error syncing ${name}:`, error);
        // Still mark as initialized so app doesn't hang forever
        if (!initializedRef.current.has(name)) {
          initializedRef.current.add(name);
          loadedCount++;
          if (loadedCount >= totalCollections) {
            setIsLoading(false);
          }
        }
      });
      unsubscribeList.push(unsub);
    });

    return () => unsubscribeList.forEach(unsub => unsub());
  }, []);

  // Helper to save to Firestore
  const saveToCloud = useCallback(async (collectionName, data) => {
    try {
      await setDoc(doc(db, 'tuition_data', collectionName), { items: data }, { merge: true });
    } catch (error) {
      console.error(`Cloud save error (${collectionName}):`, error);
    }
  }, []);

  // ──────────────────────────────────────────────────────────
  // Save effects — ONLY write to Firestore when:
  //   1. The collection has been initialized from Firestore (first snapshot received)
  //   2. The change was LOCAL (not from the Firestore listener itself)
  // ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (!initializedRef.current.has('classes')) return;
    if (isFromFirestoreRef.current.has('classes')) { isFromFirestoreRef.current.delete('classes'); return; }
    saveToCloud('classes', classes);
  }, [classes, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('students')) return;
    if (isFromFirestoreRef.current.has('students')) { isFromFirestoreRef.current.delete('students'); return; }
    saveToCloud('students', students);
  }, [students, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('attendance')) return;
    if (isFromFirestoreRef.current.has('attendance')) { isFromFirestoreRef.current.delete('attendance'); return; }
    saveToCloud('attendance', attendance);
  }, [attendance, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('staff')) return;
    if (isFromFirestoreRef.current.has('staff')) { isFromFirestoreRef.current.delete('staff'); return; }
    saveToCloud('staff', staff);
  }, [staff, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('staff_attendance')) return;
    if (isFromFirestoreRef.current.has('staff_attendance')) { isFromFirestoreRef.current.delete('staff_attendance'); return; }
    saveToCloud('staff_attendance', staffAttendance);
  }, [staffAttendance, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('fees')) return;
    if (isFromFirestoreRef.current.has('fees')) { isFromFirestoreRef.current.delete('fees'); return; }
    saveToCloud('fees', fees);
  }, [fees, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('subjects')) return;
    if (isFromFirestoreRef.current.has('subjects')) { isFromFirestoreRef.current.delete('subjects'); return; }
    saveToCloud('subjects', subjects);
  }, [subjects, saveToCloud]);

  useEffect(() => {
    if (!initializedRef.current.has('marks')) return;
    if (isFromFirestoreRef.current.has('marks')) { isFromFirestoreRef.current.delete('marks'); return; }
    saveToCloud('marks', marks);
  }, [marks, saveToCloud]);

  // ──────────────────────────────────────────────────────────
  // Class Management
  // ──────────────────────────────────────────────────────────
  const addClass = (name, defaultFee = 0) => {
    const newClass = { id: Date.now().toString(), name, defaultFee };
    setClasses(prev => [...prev, newClass]);
  };

  const updateClassFee = (id, defaultFee) => {
    setClasses(prev => prev.map(c => c.id === id ? { ...c, defaultFee } : c));
  };

  const renameClass = (id, newName) => {
    setClasses(prev => prev.map(c => c.id === id ? { ...c, name: newName } : c));
  };

  const deleteClass = (id) => {
    setClasses(prev => prev.filter(c => c.id !== id));
    setStudents(prev => prev.filter(s => s.classId !== id));
    setAttendance(prev => prev.filter(a => a.classId !== id));
  };

  // ──────────────────────────────────────────────────────────
  // Student Management
  // ──────────────────────────────────────────────────────────
  const addStudent = (classId, name, rollNumber = '', extraFields = {}) => {
    const now = new Date();
    // admissionMonth: 'YYYY-MM' — fees before this month are not applicable
    const admissionMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const newStudent = { id: Date.now().toString(), classId, name, rollNumber, status: 'active', admissionMonth, ...extraFields };
    setStudents(prev => [...prev, newStudent]);
  };

  const updateStudent = (id, updates) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const toggleStudentStatus = (id, newStatus) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, status: newStatus, leftDate: newStatus === 'past' ? new Date().toISOString().split('T')[0] : undefined } : s));
  };

  const removeStudent = (id) => {
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  // ──────────────────────────────────────────────────────────
  // Attendance Management
  // ──────────────────────────────────────────────────────────
  const saveAttendance = (classId, date, session, records) => {
    const id = `${classId}-${date}-${session}`;
    const newRecord = { id, classId, date, session, records };
    setAttendance(prev => {
      const exists = prev.some(a => a.id === id);
      return exists ? prev.map(a => a.id === id ? newRecord : a) : [...prev, newRecord];
    });
  };

  const deleteAttendance = (classId, date, session) => {
    const id = `${classId}-${date}-${session}`;
    setAttendance(prev => prev.filter(a => a.id !== id));
  };

  // ──────────────────────────────────────────────────────────
  // Staff Management
  // ──────────────────────────────────────────────────────────
  const addStaff = (name, role = '', salaryType = 'fixed', fixedSalary = 0, ratePerClass = 0, assignedClassIds = []) => {
    const newStaff = { id: Date.now().toString(), name, role, status: 'active', salaryType, fixedSalary, ratePerClass, assignedClassIds };
    setStaff(prev => [...prev, newStaff]);
  };

  const updateStaff = (id, updates) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteStaff = (id) => {
    setStaff(prev => prev.filter(s => s.id !== id));
    setStaffAttendance(prev => prev.filter(a => a.staffId !== id));
  };

  const removeStaff = (id) => {
    setStaff(prev => prev.filter(s => s.id !== id));
    setStaffAttendance(prev => prev.filter(a => a.staffId !== id));
  };

  const toggleStaffStatus = (id, newStatus) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, status: newStatus, leftDate: newStatus === 'past' ? new Date().toISOString().split('T')[0] : undefined } : s));
  };

  // ──────────────────────────────────────────────────────────
  // Staff Attendance Management (Count‑based)
  // ──────────────────────────────────────────────────────────
  const markStaffAttendance = (staffId, date, session, remarks = '') => {
    const id = `${staffId}-${date}-${session}`;
    const newRecord = { id, staffId, date, session, remarks };
    setStaffAttendance(prev => {
      const exists = prev.some(a => a.id === id);
      return !exists ? [...prev, newRecord] : prev;
    });
  };

  const deleteStaffAttendance = (staffId, date, session) => {
    const id = `${staffId}-${date}-${session}`;
    setStaffAttendance(prev => prev.filter(a => a.id !== id));
  };

  const updateStaffAttendance = (staffId, date, session, status, remarks = '') => {
    const id = `${staffId}-${date}-${session}`;
    if (status === 'absent') {
      // Remove the record to mark as absent (since absence is the default state)
      setStaffAttendance(prev => prev.filter(a => a.id !== id));
    } else {
      // Mark as present by adding/updating the record
      const newRecord = { id, staffId, date, session, remarks };
      setStaffAttendance(prev => {
        const exists = prev.some(a => a.id === id);
        return exists ? prev.map(a => a.id === id ? newRecord : a) : [...prev, newRecord];
      });
    }
  };

  // ──────────────────────────────────────────────────────────
  // Fees Management
  // ──────────────────────────────────────────────────────────
  const recordFeePayment = (studentId, month, amountPaid, notes = '') => {
    const id = `${studentId}-${month}`;
    const existing = fees.find(f => f.id === id);
    const paymentDate = new Date().toISOString().split('T')[0];
    const updatedRecord = existing ? {
      ...existing,
      amountPaid: (existing.amountPaid || 0) + amountPaid,
      balance: (existing.balance || 0) - amountPaid,
      status: ((existing.balance || 0) - amountPaid) <= 0 ? 'paid' : 'partial',
      lastPaymentDate: paymentDate,
      notes: notes || existing.notes,
      updatedAt: new Date().toISOString()
    } : {
      id,
      studentId,
      month,
      amountPaid,
      balance: 0,
      status: 'paid',
      lastPaymentDate: paymentDate,
      notes,
      updatedAt: new Date().toISOString()
    };
    setFees(prev => {
      const exists = prev.some(f => f.id === id);
      return exists ? prev.map(f => f.id === id ? updatedRecord : f) : [...prev, updatedRecord];
    });
  };

  // Full upsert used by ClassFees — stores exact amount/balance/status as entered
  const updateFee = (studentId, month, status, amountPaid, balance, paymentDate) => {
    const id = `${studentId}-${month}`;
    const updatedRecord = {
      id,
      studentId,
      month,
      status: status.toLowerCase(),
      amount: amountPaid,       // raw amount entered (for display in ClassFees)
      amountPaid,               // used by income dashboard totals
      balance,
      paymentDate,
      lastPaymentDate: paymentDate,
      updatedAt: new Date().toISOString()
    };
    setFees(prev => {
      const exists = prev.some(f => f.id === id);
      return exists ? prev.map(f => f.id === id ? updatedRecord : f) : [...prev, updatedRecord];
    });
  };

  // ──────────────────────────────────────────────────────────
  // Salary Calculation
  // ──────────────────────────────────────────────────────────
  const calculateSalary = (staffId, month, year) => {
    const staffMember = staff.find(s => s.id === staffId);
    if (!staffMember) return 0;
    if (staffMember.salaryType === 'fixed') {
      // Fixed salary is only paid if staff attended at least one session in the month
      const attended = staffAttendance.some(a => {
        const d = new Date(a.date);
        return a.staffId === staffId && (d.getMonth() + 1) === month && d.getFullYear() === year;
      });
      return attended ? (staffMember.fixedSalary || 0) : 0;
    }
    // per‑class salary based on attended sessions
    const attendances = staffAttendance.filter(a => {
      const d = new Date(a.date);
      return a.staffId === staffId && (d.getMonth() + 1) === month && d.getFullYear() === year;
    });
    const classesConducted = attendances.length;
    return (staffMember.ratePerClass || 0) * classesConducted;
  };

  // ──────────────────────────────────────────────────────────
  // Subjects Management
  // ──────────────────────────────────────────────────────────
  const addSubject = (classId, name) => {
    const newSubject = { id: Date.now().toString(), classId, name };
    setSubjects(prev => [...prev, newSubject]);
  };

  const removeSubject = (subjectId) => {
    setSubjects(prev => prev.filter(s => s.id !== subjectId));
    setMarks(prev => prev.filter(m => m.subjectId !== subjectId));
  };

  // ──────────────────────────────────────────────────────────
  // Marks Management
  // ──────────────────────────────────────────────────────────
  const saveMarks = (subjectId, date, records) => {
    const id = `${subjectId}-${date}`;
    const newRecord = { id, subjectId, date, records };
    setMarks(prev => {
      const exists = prev.some(m => m.id === id);
      return exists ? prev.map(m => m.id === id ? newRecord : m) : [...prev, newRecord];
    });
  };

  const deleteMarksRecord = (subjectId, date) => {
    const id = `${subjectId}-${date}`;
    setMarks(prev => prev.filter(m => m.id !== id));
  };

  // ──────────────────────────────────────────────────────────
  // Context Provider Export
  // ──────────────────────────────────────────────────────────
  return (
    <DataContext.Provider value={{
      isLoading,
      classes, addClass, renameClass, deleteClass, updateClassFee,
      students, addStudent, updateStudent, removeStudent, toggleStudentStatus,
      attendance, saveAttendance, deleteAttendance,
      staff, addStaff, updateStaff, deleteStaff, removeStaff, toggleStaffStatus,
      staffAttendance, markStaffAttendance, deleteStaffAttendance, updateStaffAttendance,
      fees, recordFeePayment, updateFee, calculateSalary,
      subjects, addSubject, removeSubject,
      marks, saveMarks, deleteMarksRecord
    }}>
      {children}
    </DataContext.Provider>
  );
};

export default DataProvider;
