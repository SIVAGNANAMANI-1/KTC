import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, LogIn, Sparkles, Mail, Loader2 } from 'lucide-react';
import './Login.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        // login() calls Firebase signInWithEmailAndPassword on the server.
        // The password is never compared in this file or anywhere in the bundle.
        const errorMsg = await login(email.trim(), password);

        setIsLoading(false);
        if (errorMsg) {
            setError(errorMsg);
        }
        // On success, onAuthStateChanged in AuthContext updates isAdmin → App redirects
    };

    return (
        <div className="login-root">
            <div className="mesh-background">
                <div className="mesh-ball ball-1"></div>
                <div className="mesh-ball ball-2"></div>
                <div className="mesh-ball ball-3"></div>
            </div>

            <div className="login-container animate-fade-in">
                <div className="login-card glass-premium">
                    <div className="login-header">
                        <div className="logo-wrapper">
                            <div className="logo-glow"></div>
                            <img src="/logo.jpg" alt="App Logo" className="logo-icon" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        </div>
                        <h1 className="login-title">Tutor Tally <span>Hub</span></h1>
                        <p className="login-subtitle">Attendance Management System</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        {/* Email field */}
                        <div className="input-field-group">
                            <label className="input-label">Admin Email</label>
                            <div className={`input-wrapper ${error ? 'is-invalid' : ''}`}>
                                <input
                                    type="email"
                                    placeholder="Enter Admin Email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoFocus
                                    required
                                    disabled={isLoading}
                                />
                                <Mail size={18} className="input-icon" />
                            </div>
                        </div>

                        {/* Password field */}
                        <div className="input-field-group">
                            <label className="input-label">Admin Password</label>
                            <div className={`input-wrapper ${error ? 'is-invalid' : ''}`}>
                                <input
                                    type="password"
                                    placeholder="Enter Admin Password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    disabled={isLoading}
                                />
                                <Sparkles size={18} className="input-icon" />
                            </div>
                            {error && <p className="error-hint">{error}</p>}
                        </div>

                        <button
                            type="submit"
                            className="button-login-premium"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <>
                                    <span>Authenticating...</span>
                                    <Loader2 size={20} className="spin" />
                                </>
                            ) : (
                                <>
                                    <span>Authenticate</span>
                                    <LogIn size={20} />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="login-footer">
                        <p>© 2026 Advanced Tuition Portal</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
