import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, UserCheck, Archive, Banknote, TrendingUp } from 'lucide-react';
import './Navbar.css';

const Navbar = () => {

    return (
        <nav className="bottom-nav glass">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={24} />
                <span>Home</span>
            </NavLink>
            <NavLink to="/classes" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Users size={24} />
                <span>Classes</span>
            </NavLink>
            <NavLink to="/staff" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <UserCheck size={24} className="staff-icon-nav" />
                <span>Staff</span>
            </NavLink>
            <NavLink to="/past-students" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Archive size={24} />
                <span>Past</span>
            </NavLink>
            <NavLink to="/fees" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Banknote size={24} />
                <span>Fees</span>
            </NavLink>
            <NavLink to="/income" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <TrendingUp size={24} />
                <span>Income</span>
            </NavLink>
        </nav>
    );
};

export default Navbar;
