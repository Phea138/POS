'use client';
/* the <nav> of index.php + its inline <script> (menu button on phones):
   the script toggled class "open" on #navLinks and set aria-expanded - same thing with state */
import { useState } from 'react';

export default function NavBar() {
    const [open, setOpen] = useState(false);

    return (
        <nav className="navbar">
            <div className="nav-inner">
                <a href="#" className="logo">
                    <span className="logo-mark">MT</span>
                    <span className="logo-text">Center</span>
                </a>

                <button className="nav-toggle" id="navToggle" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                    <span></span><span></span><span></span>
                </button>

                <ul className={"nav-links" + (open ? " open" : "")} id="navLinks">
                    <li><a href="#home">Home</a></li>
                    <li><a href="#features">Features</a></li>
                    <li><a href="#plans">Plans</a></li>
                    <li><a href="#about">About</a></li>
                </ul>

                <div className="nav-actions">
                    <a href="/login" className="nav-signin">Sign in</a>
                    <a href="#" className="btn btn-primary btn-small">Sign up</a>
                </div>
            </div>
        </nav>
    );
}
