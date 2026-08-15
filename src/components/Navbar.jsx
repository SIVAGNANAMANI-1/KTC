import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, Users, UserCheck, Archive, Banknote, TrendingUp, LogOut, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
    const { logout, isAdmin } = useAuth();

    const navLinks = [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard, shortLabel: 'Home' },
        { to: '/classes', label: 'Classes', icon: Users, shortLabel: 'Classes' },
        { to: '/staff', label: 'Staff Management', icon: UserCheck, shortLabel: 'Staff' },
        { to: '/past-students', label: 'Past Students', icon: Archive, shortLabel: 'Past' },
        { to: '/fees', label: 'Fees Collection', icon: Banknote, shortLabel: 'Fees' },
        { to: '/income', label: 'Income & Reports', icon: TrendingUp, shortLabel: 'Income' },
    ];

    return (
        <>
            {/* Desktop / Tablet Header Navigation */}
            <header className="top-header-nav">
                <div className="top-header-container">
                    <Link to="/" className="nav-brand">
                        <div className="brand-icon-bg">
                            <GraduationCap size={20} />
                        </div>
                        <span className="brand-name">KTC <strong>Hub</strong></span>
                    </Link>

                    <nav className="desktop-nav-menu">
                        {navLinks.map((item) => {
                            const IconComponent = item.icon;
                            return (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    className={({ isActive }) => `desktop-nav-link ${isActive ? 'active' : ''}`}
                                    end={item.to === '/'}
                                >
                                    <IconComponent size={18} />
                                    <span>{item.label}</span>
                                </NavLink>
                            );
                        })}
                    </nav>

                    {isAdmin && (
                        <div className="header-user-actions">
                            <button onClick={logout} className="nav-logout-btn" title="Logout">
                                <LogOut size={16} />
                                <span>Logout</span>
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Mobile Bottom Navigation Bar */}
            <nav className="bottom-nav">
                {navLinks.map((item) => {
                    const IconComponent = item.icon;
                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                            end={item.to === '/'}
                        >
                            <IconComponent size={20} />
                            <span>{item.shortLabel}</span>
                        </NavLink>
                    );
                })}
            </nav>
        </>
    );
};

export default Navbar;

