import React from 'react';
import Sidebar from './Sidebar';
import { motion } from 'framer-motion';

interface DashboardLayoutProps {
    children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
    return (
        <div className="flex min-h-screen" style={{ background: 'var(--bg-main)' }}>
            <Sidebar />
            <main className="flex-1 ml-72 min-h-screen relative overflow-hidden">
                {/* Ambient background orbs */}
                <div className="fixed pointer-events-none" style={{ inset: 0, zIndex: 0 }}>
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] opacity-20 animate-aurora"
                        style={{ background: 'radial-gradient(ellipse, rgba(124,58,237,0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />
                    <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] opacity-15 animate-aurora"
                        style={{ background: 'radial-gradient(ellipse, rgba(236,72,153,0.4) 0%, transparent 70%)', filter: 'blur(80px)', animationDelay: '-4s' }} />
                    <div className="absolute top-1/2 right-1/4 w-[300px] h-[300px] opacity-10"
                        style={{ background: 'radial-gradient(ellipse, rgba(6,182,212,0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />
                </div>

                {/* Grid pattern overlay */}
                <div className="fixed inset-0 pointer-events-none" style={{
                    backgroundImage: 'linear-gradient(rgba(124,58,237,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.03) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                    zIndex: 0
                }} />

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="relative z-10 max-w-[1600px] mx-auto p-10 pt-12"
                >
                    {children}
                </motion.div>
            </main>
        </div>
    );
};

export default DashboardLayout;
