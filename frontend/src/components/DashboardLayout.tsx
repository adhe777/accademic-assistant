import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import AnnouncementBanner from './AnnouncementBanner';

interface DashboardLayoutProps {
    children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
    return (
        <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-main)' }}>
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
                {/* Ambient background orbs */}
                <div className="fixed pointer-events-none" style={{ inset: 0, zIndex: 0 }}>
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] opacity-20"
                        style={{ background: 'radial-gradient(ellipse, rgba(124,58,237,0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />
                    <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] opacity-15"
                        style={{ background: 'radial-gradient(ellipse, rgba(236,72,153,0.4) 0%, transparent 70%)', filter: 'blur(80px)' }} />
                </div>

                {/* Grid pattern overlay */}
                <div className="fixed inset-0 pointer-events-none opacity-[0.03]" 
                    style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }} 
                />

                <Header />
                <AnnouncementBanner />
                
                <main className="flex-1 relative overflow-y-auto overflow-x-hidden pt-8 px-4 sm:px-8 lg:px-12 scroll-smooth">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
