import React, { createContext, useContext, useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    // null = loading, object = logged in, false = logged out
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // Retrieve the authenticated user from sessionStorage.
    // This is cleared when the browser tab/window is closed, forcing
    // the user to enter the password every time they try to open the app.
    useEffect(() => {
        try {
            const storedUser = sessionStorage.getItem('ktc_admin_user');
            if (storedUser) {
                setUser(JSON.parse(storedUser));
            } else {
                setUser(null);
            }
        } catch (err) {
            console.error("Failed to read auth state from sessionStorage:", err);
            setUser(null);
        } finally {
            setAuthLoading(false);
        }
    }, []);

    // Returns null on success, or an error message string on failure
    const login = async (email, password) => {
        // Enforce the specific password "KTC@2011"
        if (password === 'KTC@2011') {
            const adminUser = { email: email.trim() || 'admin@ktc.com', uid: 'mock-admin' };
            try {
                sessionStorage.setItem('ktc_admin_user', JSON.stringify(adminUser));
            } catch (err) {
                console.error("Failed to save auth state to sessionStorage:", err);
            }
            setUser(adminUser);
            return null; // success
        } else {
            return 'Invalid password. Please use the correct password.';
        }
    };

    const logout = () => {
        try {
            sessionStorage.removeItem('ktc_admin_user');
        } catch (err) {
            console.error("Failed to remove auth state from sessionStorage:", err);
        }
        setUser(null);
        // Also sign out from Firebase Auth just in case
        signOut(auth).catch(() => {});
    };

    // isAdmin is true whenever there is a signed-in user
    const isAdmin = Boolean(user);

    return (
        <AuthContext.Provider value={{ isAdmin, user, authLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
