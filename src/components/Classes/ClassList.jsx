import React, { useState } from 'react';
import { useData } from '../../context/DataContext';
import { Plus, Edit2, Trash2, ChevronRight, X, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './ClassList.css';

const ClassList = () => {
    const { classes, addClass, renameClass, deleteClass } = useData();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [currentClass, setCurrentClass] = useState(null);
    const [className, setClassName] = useState('');
    const navigate = useNavigate();

    const handleSave = () => {
        if (className.trim()) {
            if (currentClass) {
                renameClass(currentClass.id, className);
            } else {
                addClass(className);
            }
            closeModal();
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSave();
        }
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setIsDeleteModalOpen(false);
        setCurrentClass(null);
        setClassName('');
    };

    const openEdit = (cls) => {
        setCurrentClass(cls);
        setClassName(cls.name);
        setIsModalOpen(true);
    };

    const openDelete = (cls) => {
        setCurrentClass(cls);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        deleteClass(currentClass.id);
        closeModal();
    };

    return (
        <div className="class-list-container animate-slide-up">
            <header className="page-header sticky-header glass">
                <div className="header-top">
                    <button onClick={() => navigate('/')} className="back-btn"><ArrowLeft size={20} /></button>
                    <div className="header-title">
                        <h1>Classes</h1>
                        <p>Manage your tuition groups</p>
                    </div>
                </div>
            </header>

            <div className="classes-grid">
                {classes.length > 0 ? (
                    classes.map((cls) => (
                        <div key={cls.id} className="class-card glass" onClick={() => navigate(`/class/${cls.id}`)}>
                            <div className="class-info">
                                <h3>{cls.name}</h3>
                                <span className="student-count">Click to view students</span>
                            </div>
                            <div className="class-actions">
                                <button onClick={(e) => { e.stopPropagation(); openEdit(cls); }} className="action-btn edit" title="Rename Class">
                                    <Edit2 size={18} />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); openDelete(cls); }} className="action-btn delete" title="Delete Class">
                                    <Trash2 size={18} />
                                </button>
                                <ChevronRight size={20} className="chevron" />
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="empty-state">
                        <p>No classes found. Create your first class!</p>
                    </div>
                )}
            </div>

            <button className="fab" onClick={() => setIsModalOpen(true)}>
                <Plus size={24} />
            </button>

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>{currentClass ? 'Rename Class' : 'Create New Class'}</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <input
                                type="text"
                                placeholder="Class Name (e.g. XII-A)"
                                value={className}
                                onChange={(e) => setClassName(e.target.value)}
                                onKeyDown={handleKeyDown}
                                autoFocus
                            />
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-primary" onClick={handleSave}>Save</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content glass animate-slide-up">
                        <div className="modal-header">
                            <h2>Delete Class?</h2>
                            <button onClick={closeModal}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p>Are you sure you want to delete <strong>{currentClass?.name}</strong>? This will remove all students and attendance history for this class.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn-secondary" onClick={closeModal}>Cancel</button>
                            <button className="btn-danger" onClick={confirmDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClassList;
