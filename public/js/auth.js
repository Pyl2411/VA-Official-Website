// auth.js - Updated for MySQL backend
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value.trim();
        const statusElement = document.getElementById('loginStatus');

        // Validate form
        if (!email || !password) {
            showStatus('Please fill in all fields.', 'error', statusElement);
            return;
        }

        if (!isValidEmail(email)) {
            showStatus('Please enter a valid email address.', 'error', statusElement);
            return;
        }

        // Show loading state
        showStatus('Signing in...', 'loading', statusElement);

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                showStatus(data.message + ' Redirecting...', 'success', statusElement);
                
                // Store user data in localStorage
                localStorage.setItem('user', JSON.stringify(data.user));
                localStorage.setItem('isLoggedIn', 'true');
                
                // Redirect to home page after successful login
                setTimeout(() => {
                    window.location.href = '/';
                }, 1500);
            } else {
                showStatus(data.error || 'Login failed. Please try again.', 'error', statusElement);
            }
        } catch (error) {
            console.error('Login error:', error);
            showStatus('Network error. Please check your connection and try again.', 'error', statusElement);
        }
    });
}

if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const company = document.getElementById('company').value.trim();
        const password = document.getElementById('password').value.trim();
        const confirmPassword = document.getElementById('confirmPassword').value.trim();
        const statusElement = document.getElementById('registerStatus');

        // Validate form
        if (!name || !email || !company || !password || !confirmPassword) {
            showStatus('Please fill in all fields.', 'error', statusElement);
            return;
        }

        if (!isValidEmail(email)) {
            showStatus('Please enter a valid email address.', 'error', statusElement);
            return;
        }

        if (password !== confirmPassword) {
            showStatus('Passwords do not match.', 'error', statusElement);
            return;
        }

        if (password.length < 6) {
            showStatus('Password must be at least 6 characters long.', 'error', statusElement);
            return;
        }

        // Show loading state
        showStatus('Creating your account...', 'loading', statusElement);

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, company, password })
            });
            
            const data = await response.json();
            
            if (response.ok && data.success) {
                showStatus(data.message + ' Redirecting to login...', 'success', statusElement);
                
                // Redirect to login page after successful registration
                setTimeout(() => {
                    window.location.href = '/login';
                }, 1500);
            } else {
                showStatus(data.error || 'Registration failed. Please try again.', 'error', statusElement);
            }
        } catch (error) {
            console.error('Registration error:', error);
            showStatus('Network error. Please check your connection and try again.', 'error', statusElement);
        }
    });
}

// Email validation function
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Show status message
function showStatus(message, type, element) {
    if (!element) return;
    
    element.textContent = message;
    
    switch (type) {
        case 'success':
            element.style.color = 'green';
            break;
        case 'error':
            element.style.color = 'red';
            break;
        case 'loading':
            element.style.color = 'var(--primary)';
            break;
        default:
            element.style.color = 'var(--gray)';
    }
}

// Check if user is logged in and update UI
function checkAuthStatus() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    const authLinks = document.querySelectorAll('.auth-link');
    
    if (isLoggedIn === 'true' && user.name) {
        // Update navigation to show user info
        authLinks.forEach(link => {
            if (link.classList.contains('register-btn')) {
                link.textContent = `Welcome, ${user.name}`;
                link.style.color = 'var(--accent)';
                link.style.fontWeight = '600';
                link.href = '#';
                link.addEventListener('click', (e) => e.preventDefault());
            } else {
                link.textContent = 'Logout';
                link.href = '#';
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    localStorage.removeItem('isLoggedIn');
                    localStorage.removeItem('user');
                    window.location.reload();
                });
            }
        });
    }
}

// Run auth status check when page loads
document.addEventListener('DOMContentLoaded', checkAuthStatus);