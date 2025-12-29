// Login.js
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import "./Register.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch("http://localhost:5000/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();
            setMessage(data.message);

            if (data.token) {
                localStorage.setItem('token', data.token);
                navigate('/dashboard');
            }
        } catch (error) {
            setMessage("Login failed. Please try again.");
        }
    };

    const handleForgotPasswordSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage("");

        try {
            const response = await fetch("http://localhost:5000/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotPasswordEmail })
            });
            const data = await response.json();
            setMessage(data.message || "Password reset link has been sent to your email.");
            
           
            if (response.ok) {
                setForgotPasswordEmail("");
                setTimeout(() => {
                    setIsForgotPassword(false);
                    setMessage("");
                }, 3000);
            }
        } catch (error) {
            setMessage("Failed to send reset link. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="register-card">
                {!isForgotPassword ? (
                    <>
                        <div className="register-header">
                            <h2>Login</h2>
                            <p className="subtitle">Kindly fill in this form to login to your account.</p>
                        </div>

                        <form className="register-form" onSubmit={handleLoginSubmit}>
                            <div className="form-group">
                                <label htmlFor="email">Email</label>
                                <input
                                    type="email"
                                    id="email"
                                    placeholder="Enter email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="password">Password</label>
                                <input
                                    type="password"
                                    id="password"
                                    placeholder="Enter password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                />
                                <div className="forgot-password">
                                    <button 
                                        type="button" 
                                        className="forgot-password-btn"
                                        onClick={() => setIsForgotPassword(true)}
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                            </div>

                            <button type="submit" className="register-btn">Login</button>

                            {message && (
                                <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
                                    {message}
                                </div>
                            )}

                            <div className="login-link">
                                Don't have an account? <Link to="/register">Register</Link>
                            </div>
                        </form>
                    </>
                ) : (
                    <>
                        <div className="register-header">
                            <h2>Forgot Password</h2>
                            <p className="subtitle">Enter your email to reset your password.</p>
                        </div>

                        <form className="register-form" onSubmit={handleForgotPasswordSubmit}>
                            <div className="form-group">
                                <label htmlFor="forgotEmail">Email</label>
                                <input
                                    type="email"
                                    id="forgotEmail"
                                    placeholder="Enter your email"
                                    value={forgotPasswordEmail}
                                    onChange={e => setForgotPasswordEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-buttons">
                                <button 
                                    type="submit" 
                                    className="register-btn"
                                    disabled={isLoading}
                                >
                                    {isLoading ? "Sending..." : "Send Reset Link"}
                                </button>
                                
                                <button 
                                    type="button"
                                    className="back-btn"
                                    onClick={() => {
                                        setIsForgotPassword(false);
                                        setForgotPasswordEmail("");
                                        setMessage("");
                                    }}
                                >
                                    Back to Login
                                </button>
                            </div>

                            {message && (
                                <div className={`message ${message.includes('sent') ? 'success' : 'error'}`}>
                                    {message}
                                </div>
                            )}
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}

export default Login;